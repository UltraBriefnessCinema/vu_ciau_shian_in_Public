/** 数据加载：优先使用 .jsonl.gz（浏览器端解压），不支持时回退到 .jsonl 明文。 */
const DATA_ROOT = new URL('data/', document.baseURI);
const hasDecompressionStream = typeof DecompressionStream !== 'undefined';

export function dataUrl(name, version) {
  const url = new URL(name, DATA_ROOT);
  if (version) url.searchParams.set('v', version);
  return url.href;
}

async function readBody(response, onBytes) {
  const total = Number(response.headers.get('content-length')) || 0;
  if (!response.body || !onBytes) {
    return new Uint8Array(await response.arrayBuffer());
  }
  const reader = response.body.getReader();
  const chunks = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    onBytes(value.length, total);
  }
  const out = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

async function gunzip(bytes) {
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) {
    return new TextDecoder().decode(bytes);
  }
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(stream).text();
}

export async function loadText(name, { gzName, version, onBytes } = {}) {
  if (gzName && hasDecompressionStream) {
    try {
      const response = await fetch(dataUrl(gzName, version));
      if (response.ok) {
        const bytes = await readBody(response, onBytes);
        return await gunzip(bytes);
      }
    } catch {
      // 继续尝试明文
    }
  }
  const response = await fetch(dataUrl(name, version));
  if (!response.ok) {
    throw new Error(`载入 ${name} 失败（HTTP ${response.status}）`);
  }
  const bytes = await readBody(response, onBytes);
  return new TextDecoder().decode(bytes);
}

export function parseJsonl(text) {
  const rows = [];
  const lines = text.split('\n');
  for (const line of lines) {
    if (!line) continue;
    rows.push(JSON.parse(line));
  }
  return rows;
}

export async function loadJsonl(name, options) {
  const text = await loadText(name, options);
  return parseJsonl(text);
}

export async function loadJson(name) {
  const response = await fetch(dataUrl(name));
  if (!response.ok) throw new Error(`载入 ${name} 失败（HTTP ${response.status}）`);
  return response.json();
}

export { hasDecompressionStream };
