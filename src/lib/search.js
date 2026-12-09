const HAN = /\p{Script=Han}/u;

export const isHanText = (value) => {
  const chars = [...String(value || '').replace(/\s+/g, '')];
  return chars.length > 0 && chars.every((c) => HAN.test(c));
};

export function uniqueChars(value) {
  return [...new Set([...String(value || '').replace(/\s+/g, '')])];
}

/** 字音检索：按汉字（任一字符命中）或吴拼精确检索。 */
export function searchDictionary(rows, { query, mode = 'han', where = '' } = {}) {
  const q = query.trim();
  if (!q) return { groups: [], count: 0, mode };
  if (mode === 'pinyin') {
    const needle = q.toLowerCase();
    const list = rows.filter(
      (row) => (!where || row.where === where) && String(row.pinYinSearch || '').toLowerCase() === needle,
    );
    return { groups: [{ key: q, label: '吴拼', list, count: list.length }], count: list.length, mode };
  }
  const chars = uniqueChars(q).filter((c) => HAN.test(c));
  if (!chars.length) return { groups: [], count: 0, mode, invalid: true };
  const groups = chars.map((char) => {
    const seen = new Set();
    const list = [];
    for (const row of rows) {
      if (where && row.where !== where) continue;
      if (!String(row.word || '').includes(char)) continue;
      const key = `${row.word}|${row.where}|${row.pinYin}|${row.tone}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(row);
    }
    return { key: char, label: char, list, count: list.length };
  });
  return { groups, count: groups.reduce((n, g) => n + g.count, 0), mode };
}

export const VOCABULARY_FIELDS = [
  { key: 'vocabulary', label: '词条' },
  { key: 'originalEntry', label: '原条目' },
  { key: 'explanation', label: '释义' },
];

export function vocabularyValue(row, field) {
  if (field === 'originalEntry') return row.originalEntry || row.vocabulary || '';
  return row[field] || '';
}

export function filterVocabulary(rows, { county = '', place = '' } = {}) {
  if (!county && !place) return rows;
  return rows.filter((row) => {
    if (county && row.whichCounty !== county) return false;
    if (place && row.place !== place) return false;
    return true;
  });
}

export function searchVocabulary(rows, { query, field = 'vocabulary', county = '', place = '', sort = 'default' } = {}) {
  const q = query.trim();
  if (!q) return [];
  const needle = q.toLowerCase();
  const list = [];
  for (const row of rows) {
    if (county && row.whichCounty !== county) continue;
    if (place && row.place !== place) continue;
    const value = vocabularyValue(row, field).toLowerCase();
    if (value.includes(needle)) list.push(row);
  }
  if (sort === 'pinyin') {
    list.sort((a, b) => String(a.vocabulary || '').localeCompare(String(b.vocabulary || ''), 'zh-Hans-CN'));
  }
  return list;
}

export function vocabularyKey(row) {
  return `${row.id || ''}|${row.vocabulary || ''}|${row.place || ''}|${row.source || ''}`;
}

/** 接龙候选：以给定字开头的词条。 */
export function chainCandidates(rows, char, used = new Set()) {
  if (!char) return [];
  return rows.filter((row) => {
    if (used.has(vocabularyKey(row))) return false;
    const text = row.originalEntry || row.vocabulary || '';
    return text.startsWith(char);
  });
}

export function prefixSuggestions(rows, query, limit = 18) {
  const q = query.trim();
  if (!q) return [];
  const out = [];
  const seen = new Set();
  for (const row of rows) {
    const value = row.vocabulary || '';
    if (!value.startsWith(q)) continue;
    const key = `${value}|${row.place || ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
    if (out.length >= limit) break;
  }
  return out;
}

export const JINDAI_FIELDS = [
  { key: 'text', label: '法文' },
  { key: 'hanzi', label: '近代上海方言' },
  { key: 'madarian', label: '普通话' },
];

export function searchJindai(rows, { query, field = 'text' } = {}) {
  const q = query.trim();
  if (!q) return [];
  const needle = q.toLowerCase();
  return rows.filter((row) => String(row[field] || '').toLowerCase().includes(needle));
}

export function paginate(list, page, size = 24) {
  return list.slice(0, Math.max(size, page * size));
}
