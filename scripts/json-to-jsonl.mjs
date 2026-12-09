#!/usr/bin/env node
/**
 * json-to-jsonl.mjs
 * ------------------------------------------------------------------
 * 把 JSON 数组 / JSON Lines 源文件清洗成 JSONL（每行一个对象）：
 *   - 删除空字段："" / null / undefined / [] / {} / "[暂无]"
 *   - 删除数据库内部字段：_id、toggle（可用 --keep-internal 保留）
 *   - 字符串统一 trim
 *   - 可选按行数分块（--chunk 20000，输出 xxx-0.jsonl、xxx-1.jsonl…）
 *   - 同时生成 gzip 版本（--gzip，输出 xxx.jsonl.gz）
 *
 * 用法：
 *   node scripts/json-to-jsonl.mjs ../../data/vocabulary.json --out public/data --name vocabulary --chunk 20000 --gzip
 *   node scripts/json-to-jsonl.mjs ../../data/dictionary.json ../../data/jindai.json --out public/data --gzip
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const INTERNAL_FIELDS = new Set(['_id', 'toggle']);
const EMPTY_STRINGS = new Set(['[暂无]', '暂无', 'NULL', 'null', '-']);

export function readRecords(file) {
  const text = fs.readFileSync(file, 'utf8').trim();
  if (!text) return [];
  // JSON 数组
  if (text.startsWith('[')) {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [parsed];
  }
  // JSON Lines（也兼容格式化过、跨行的 JSON 对象：按行失败时整体再试一次）
  const records = [];
  let bad = 0;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      records.push(JSON.parse(line));
    } catch {
      bad++;
    }
  }
  if (bad > 0) {
    try {
      const parsed = JSON.parse(text);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      // 保留能解析的行，忽略坏行
    }
  }
  return records;
}

export function isEmptyValue(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') {
    const s = value.trim();
    if (s === '' || EMPTY_STRINGS.has(s)) return true;
    // 小程序里的占位文案：[暂无] / [释义暂无]([釋義暫無]) 等
    if (/^\[?(?:释义|釋義)?暂无\]?(?:\(\[?(?:释义|釋義)?暂无\]?\))?$/.test(s)) return true;
    return false;
  }
  if (typeof value === 'number') return !Number.isFinite(value) || value === 0;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
}

export function cleanRecord(record, { keepInternal = false } = {}) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return null;
  const out = {};
  for (const [key, raw] of Object.entries(record)) {
    if (!keepInternal && INTERNAL_FIELDS.has(key)) continue;
    const value = typeof raw === 'string' ? raw.trim() : raw;
    if (isEmptyValue(value)) continue;
    out[key] = value;
  }
  return Object.keys(out).length ? out : null;
}

export function toJsonl(records, { keepInternal = false } = {}) {
  const lines = [];
  let dropped = 0;
  for (const record of records) {
    const clean = cleanRecord(record, { keepInternal });
    if (clean) {
      lines.push(JSON.stringify(clean));
    } else {
      dropped++;
    }
  }
  return { text: lines.join('\n') + (lines.length ? '\n' : ''), count: lines.length, dropped };
}

/**
 * 写出 JSONL（可分块、可 gzip）。
 * @returns {{files: {file:string, count:number, bytes:number, gz?:string, gzBytes?:number}[], count:number}}
 */
export function writeJsonl(outDir, baseName, records, { chunkSize = 0, gzip = false, keepInternal = false } = {}) {
  fs.mkdirSync(outDir, { recursive: true });
  const { text, count, dropped } = toJsonl(records, { keepInternal });
  const lines = text ? text.split('\n').filter(Boolean) : [];
  const chunks = chunkSize > 0
    ? Array.from({ length: Math.ceil(lines.length / chunkSize) }, (_, i) => lines.slice(i * chunkSize, (i + 1) * chunkSize))
    : [lines];

  const files = [];
  chunks.forEach((chunkLines, index) => {
    const name = chunks.length === 1 ? `${baseName}.jsonl` : `${baseName}-${index}.jsonl`;
    const file = path.join(outDir, name);
    const body = chunkLines.join('\n') + (chunkLines.length ? '\n' : '');
    fs.writeFileSync(file, body);
    const info = { file: name, count: chunkLines.length, bytes: Buffer.byteLength(body) };
    if (gzip) {
      const gzName = `${name}.gz`;
      const gz = zlib.gzipSync(Buffer.from(body), { level: 9 });
      fs.writeFileSync(path.join(outDir, gzName), gz);
      info.gz = gzName;
      info.gzBytes = gz.length;
    }
    files.push(info);
  });

  return { files, count, dropped };
}

/* ------------------------------- CLI ------------------------------- */
const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const args = process.argv.slice(2);
  const valueFlags = new Set(['--out', '--name', '--chunk']);
  const inputs = [];
  const options = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (valueFlags.has(arg)) {
      options[arg.slice(2)] = args[++i];
    } else if (arg.startsWith('--')) {
      options[arg.slice(2)] = true;
    } else {
      inputs.push(arg);
    }
  }
  const getOpt = (name, fallback) => options[name] ?? fallback;
  const outDir = path.resolve(getOpt('out', 'public/data'));
  const base = getOpt('name', '');
  const chunkSize = Number(getOpt('chunk', '0')) || 0;
  const gzip = args.includes('--gzip');
  const keepInternal = args.includes('--keep-internal');

  if (!inputs.length) {
    console.error('用法: node scripts/json-to-jsonl.mjs <input...> --out <dir> [--name <base>] [--chunk 20000] [--gzip] [--keep-internal]');
    process.exit(1);
  }
  for (const input of inputs) {
    const file = path.resolve(input);
    const baseName = base || path.basename(file).replace(/\.(json|jsonl)$/i, '');
    const records = readRecords(file);
    const result = writeJsonl(outDir, baseName, records, { chunkSize, gzip, keepInternal });
    const totalBytes = result.files.reduce((n, f) => n + f.bytes, 0);
    console.log(`${path.basename(file)} -> ${result.files.length} file(s), ${result.count} records, ${(totalBytes / 1048576).toFixed(2)} MB` + (gzip ? ` (+ gzip ${(result.files.reduce((n, f) => n + (f.gzBytes || 0), 0) / 1048576).toFixed(2)} MB)` : ''));
  }
}
