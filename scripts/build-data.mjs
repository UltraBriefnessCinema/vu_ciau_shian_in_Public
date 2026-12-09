#!/usr/bin/env node
/**
 * build-data.mjs
 * ------------------------------------------------------------------
 * 从 ../data 的小程序数据生成静态站数据：
 *   - 所有记录清洗为 JSONL（删除空字段、_id / toggle）
 *   - 按字段白名单删除页面没有使用的字段
 *   - 词条库按 2 万条分块，并生成 .jsonl.gz
 *   - 生成关于页、变调规则表、meta
 *
 * 单独清洗数据可用：node scripts/json-to-jsonl.mjs <input> --out <dir> --gzip
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { readRecords, cleanRecord, writeJsonl } from './json-to-jsonl.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(__dirname, '..');
const DEVELOP_ROOT = path.resolve(WEB_ROOT, '..');
const REPO_ROOT = path.resolve(DEVELOP_ROOT, '..');
const DATA_DIR = path.join(DEVELOP_ROOT, 'data');
const RELEASE_DIR = path.join(DEVELOP_ROOT, 'release版本2.3.1');
const OUT_DATA = path.join(WEB_ROOT, 'public', 'data');

const WEB_VERSION = '1.0.0';
const CHUNK_SIZE = 20000;

// 只保留网页实际读取的字段；新增字段时，记得同时更新这里和对应卡片组件。
const FIELDS = {
  dictionary: new Set([
    'where', 'word', 'pinYin', 'pinYinSearch', 'pinYinRadical', 'tone', 'mean', 'Pronunciation',
  ]),
  vocabulary: new Set([
    'vocabulary', 'id', 'originalEntry', 'location', 'source', 'place', 'whichCounty',
    'explanation', 'pinYin', 'example', 'wupin', 'fenlei',
  ]),
  jindai: new Set([
    'text', 'hanzi', 'madarian', 'romen', 'ro_correct', 'han_correct',
    'verb', 'explanation', 'description', 'page',
  ]),
};

function projectFields(rows, fields, label) {
  const dropped = new Map();
  const out = rows.map((row) => {
    const picked = {};
    for (const [key, value] of Object.entries(row)) {
      if (fields.has(key)) picked[key] = value;
      else dropped.set(key, (dropped.get(key) || 0) + 1);
    }
    return picked;
  });
  if (dropped.size) {
    console.log(`  ${label}: dropped unused fields ${[...dropped.keys()].join(', ')}`);
  }
  return out;
}

fs.mkdirSync(OUT_DATA, { recursive: true });
// 清掉上一次生成的数据文件，避免旧分块或旧 JSON 残留
for (const file of fs.readdirSync(OUT_DATA)) {
  if (/\.(json|jsonl|jsonl\.gz)$/.test(file)) fs.rmSync(path.join(OUT_DATA, file));
}

const readSource = (file) => readRecords(path.join(DATA_DIR, file)).map((r) => cleanRecord(r)).filter(Boolean);
const writeJson = (name, value) => {
  const file = path.join(OUT_DATA, name);
  fs.writeFileSync(file, JSON.stringify(value));
  return file;
};
const mb = (n) => `${(n / 1024 / 1024).toFixed(2)} MB`;

console.log('Reading source data ...');
const dictionary = projectFields(readSource('dictionary.json'), FIELDS.dictionary, 'dictionary');
const vocabulary = projectFields(readSource('vocabulary.json'), FIELDS.vocabulary, 'vocabulary');
const jindai = projectFields(readSource('jindai.json'), FIELDS.jindai, 'jindai');
const aboutRaw = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'aboutUs.json'), 'utf8'));
console.log(`  dictionary ${dictionary.length}, vocabulary ${vocabulary.length}, jindai ${jindai.length}`);

/* ------------------------------ dictionary ------------------------------ */
const preferredWhereOrder = [
  '上海·市区(中新派)', '上海·南市(老派)', '松江', '青浦', '奉贤',
  '浦东·川沙', '南汇·周浦', '嘉定', '嘉定·真如(南)', '宝山·罗泾', '崇明',
];
const whereCounts = new Map();
for (const record of dictionary) {
  const where = record.where || '未知';
  whereCounts.set(where, (whereCounts.get(where) || 0) + 1);
}
const whereRegions = [...whereCounts.entries()]
  .map(([value, count]) => ({ value, count }))
  .sort((a, b) => {
    const ia = preferredWhereOrder.indexOf(a.value);
    const ib = preferredWhereOrder.indexOf(b.value);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
const dictionaryOut = writeJsonl(OUT_DATA, 'dictionary', dictionary, { gzip: true });
const dictionaryInfo = dictionaryOut.files[0];

/* ------------------------------ vocabulary ------------------------------ */
const countyLabels = {
  shanghaishi: '上海市区',
  shanghaixian: '上海县',
  songjiang: '松江',
  jinshan: '金山',
  qingpu: '青浦',
  fengxian: '奉贤',
  chuansha: '浦东·川沙',
  nanhui: '南汇',
  jiading: '嘉定',
  baoshan: '宝山',
  chongming: '崇明',
  comprehensive_search: '上海郊区方言词典',
  '': '未分类',
};
const countyOrder = ['shanghaishi', 'shanghaixian', 'songjiang', 'jinshan', 'qingpu', 'fengxian', 'chuansha', 'nanhui', 'jiading', 'baoshan', 'chongming', 'comprehensive_search', ''];
const countyCounts = new Map();
const placeCounts = new Map();
const placeCounty = new Map();
for (const record of vocabulary) {
  const county = record.whichCounty || '';
  countyCounts.set(county, (countyCounts.get(county) || 0) + 1);
  const place = record.place || '';
  placeCounts.set(place, (placeCounts.get(place) || 0) + 1);
  if (!placeCounty.has(place)) placeCounty.set(place, county);
}
const counties = countyOrder
  .map((code) => ({ code, label: countyLabels[code], count: countyCounts.get(code) || 0 }))
  .filter((c) => c.count > 0);
const places = [...placeCounts.entries()]
  .map(([value, count]) => ({ value, count, county: placeCounty.get(value) || '' }))
  .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'zh-CN'));
const vocabularyOut = writeJsonl(OUT_DATA, 'vocabulary', vocabulary, { chunkSize: CHUNK_SIZE, gzip: true });

/* -------------------------------- jindai -------------------------------- */
const jindaiOut = writeJsonl(OUT_DATA, 'jindai', jindai, { gzip: true });
const jindaiInfo = jindaiOut.files[0];

/* --------------------------------- about -------------------------------- */
const lines = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
writeJson('about.json', {
  wechat: '沪郊乡音',
  intro: lines(aboutRaw.introduce),
  sections: [
    { key: 'input', title: '录入整理', paragraphs: lines(aboutRaw.input) },
    { key: 'fontMaker', title: '造字人员', paragraphs: lines(aboutRaw.fontMaker) },
    { key: 'pronunciation', title: '字表发音', paragraphs: lines(aboutRaw.pronunciation) },
    { key: 'uiDesign', title: '界面设计', paragraphs: lines(aboutRaw.uiDesign) },
    { key: 'programMaker', title: '程序制作', paragraphs: lines(aboutRaw.programMaker) },
    { key: 'acknowledge', title: '特别感谢', paragraphs: lines(aboutRaw.Acknowledge) },
    { key: 'references', title: '参考文献', paragraphs: lines(aboutRaw.data) },
  ],
});

/* ------------------------- tone sandhi rule tables ---------------------- */
const toneSource = fs.readFileSync(path.join(RELEASE_DIR, 'pages', 'ToneGeneration', 'ToneGeneration.js'), 'utf8');
const functionBlock = (name) => {
  const start = toneSource.indexOf(`${name}: function`);
  if (start < 0) return '';
  const next = toneSource.indexOf('\n  generateTones', start + 10);
  return toneSource.slice(start, next > 0 ? next : undefined);
};
const parseTwoMap = (name, variants) => {
  const block = functionBlock(name);
  const map = {};
  const re = /case "([^"]+)":\s*this\.toneNewTwoList_\w+\("([^"]*)","([^"]*)"(?:\s*,\s*"([^"]*)","([^"]*)")?(?:\s*,\s*"([^"]*)","([^"]*)")?/g;
  for (const m of block.matchAll(re)) {
    const key = m[1];
    if (map[key]) continue;
    const outs = [[m[2], m[3]]];
    if (variants >= 2 && (m[4] || m[5])) outs.push([m[4], m[5]]);
    if (variants >= 3 && (m[6] || m[7])) outs.push([m[6], m[7]]);
    map[key] = outs;
  }
  return map;
};
const twoMaps = {
  songjiang: parseTwoMap('generateTonesTwo_SongjiangZhen', 1),
  xiaokunshan: parseTwoMap('generateTonesTwo_XiaoKunShan', 3),
  nanqiao: parseTwoMap('generateTonesTwo_NanQiao', 2),
  chenqiao: parseTwoMap('generateTonesTwo_ChenQiao', 3),
};
const threeBlock = functionBlock('generateTonesThree');
const threeMap = {};
for (const m of threeBlock.matchAll(/case "([^"]+)":\s*this\.toneNewThreeList\("([^"]*)","([^"]*)","([^"]*)"/g)) {
  if (!threeMap[m[1]]) threeMap[m[1]] = [[m[2], m[3], m[4]]];
}
writeJson('tone-maps.json', {
  two: twoMaps,
  three: threeMap,
});

/* --------------------------------- meta --------------------------------- */
const meta = {
  webVersion: WEB_VERSION,
  builtAt: new Date().toISOString(),
  counts: {
    dictionary: dictionary.length,
    vocabulary: vocabulary.length,
    jindai: jindai.length,
  },
  dictionary: {
    where: whereRegions,
    file: dictionaryInfo.file,
    gz: dictionaryInfo.gz,
    bytes: dictionaryInfo.bytes,
    gzBytes: dictionaryInfo.gzBytes,
  },
  vocabulary: {
    chunks: vocabularyOut.files,
    counties,
    places,
    bytes: vocabularyOut.files.reduce((n, f) => n + f.bytes, 0),
    gzBytes: vocabularyOut.files.reduce((n, f) => n + (f.gzBytes || 0), 0),
  },
  jindai: {
    file: jindaiInfo.file,
    gz: jindaiInfo.gz,
    bytes: jindaiInfo.bytes,
    gzBytes: jindaiInfo.gzBytes,
  },
};
const hash = crypto.createHash('sha1');
hash.update(JSON.stringify(meta.counts));
hash.update(JSON.stringify(meta.vocabulary.chunks));
hash.update(String(meta.dictionary.gzBytes));
hash.update(String(meta.jindai.gzBytes));
meta.dataVersion = hash.digest('hex').slice(0, 12);
writeJson('meta.json', meta);

const totalBytes = fs.readdirSync(OUT_DATA).reduce((n, f) => n + fs.statSync(path.join(OUT_DATA, f)).size, 0);
console.log('\nGenerated:');
console.log(`  dictionary : ${dictionary.length} rows, ${mb(meta.dictionary.bytes)} (gz ${mb(meta.dictionary.gzBytes)})`);
console.log(`  vocabulary : ${vocabulary.length} rows, ${meta.vocabulary.chunks.length} chunks, ${mb(meta.vocabulary.bytes)} (gz ${mb(meta.vocabulary.gzBytes)})`);
console.log(`  jindai     : ${jindai.length} rows, ${mb(meta.jindai.bytes)} (gz ${mb(meta.jindai.gzBytes)})`);
console.log(`  tone maps  : two ${Object.keys(twoMaps.songjiang).length}/${Object.keys(twoMaps.xiaokunshan).length}/${Object.keys(twoMaps.nanqiao).length}/${Object.keys(twoMaps.chenqiao).length}, three ${Object.keys(threeMap).length}`);
console.log(`  all files  : ${mb(totalBytes)}`);
console.log(`  dataVersion: ${meta.dataVersion}`);
