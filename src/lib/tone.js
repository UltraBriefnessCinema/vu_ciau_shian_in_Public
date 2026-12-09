const HAN = /\p{Script=Han}/u;

export const TONE_REGIONS = [
  { key: 'all', label: '上海全境', hint: '松江 · 奉贤 · 崇明' },
  { key: 'songjiang', label: '松江镇', hint: '城厢镇' },
  { key: 'xiaokunshan', label: '小昆山', hint: '松江' },
  { key: 'nanqiao', label: '奉贤南桥', hint: '奉贤' },
  { key: 'chenqiao', label: '崇明城桥', hint: '崇明' },
];

const generatorConfig = {
  songjiang: { where: '松江', map: 'songjiang', address: '松江城厢镇' },
  xiaokunshan: { where: '松江', map: 'xiaokunshan', address: '松江小昆山' },
  nanqiao: { where: '奉贤', map: 'nanqiao', address: '奉贤南桥' },
  chenqiao: { where: '崇明', map: 'chenqiao', address: '崇明城桥' },
};

function uniqueReadings(rows, char, where) {
  const seen = new Set();
  const out = [];
  for (const row of rows) {
    if (row.where !== where) continue;
    if (!String(row.word || '').includes(char)) continue;
    if (!row.tone || !row.pinYinRadical) continue;
    const key = `${row.tone}|${row.pinYinRadical}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }
  return out;
}

function compose2(first, second, outputs) {
  return outputs.map(([a, b]) => `${first.pinYinRadical}${a}-${second.pinYinRadical}${b}`);
}
function compose3(first, second, third, outputs) {
  return outputs.map(([a, b, c]) => `${first.pinYinRadical}${a}-${second.pinYinRadical}${b}-${third.pinYinRadical}${c}`);
}

/**
 * 依据小程序中的广用式变调表生成调值。
 * 两字：全境时同时给出松江镇、小昆山、南桥、城桥四套规则。
 * 三字：小程序仅收录松江城厢镇，故只生成城厢镇。
 */
export function generateToneSandhi({ text, region = 'all', dictionary, maps }) {
  const chars = [...String(text || '').replace(/\s+/g, '')];
  if (!chars.every((c) => HAN.test(c))) {
    return { error: '请输入全汉字。', results: [], chars };
  }
  if (chars.length !== 2 && chars.length !== 3) {
    return { error: '目前支持二字词与三字词。', results: [], chars };
  }
  const regionKey = region in generatorConfig ? region : 'all';
  const generators = chars.length === 3
    ? ['songjiang']
    : regionKey === 'all'
      ? ['songjiang', 'xiaokunshan', 'nanqiao', 'chenqiao']
      : [regionKey];

  const readings = chars.map((char) => {
    const map = {};
    for (const key of Object.keys(generatorConfig)) {
      map[key] = uniqueReadings(dictionary, char, generatorConfig[key].where);
    }
    return map;
  });

  const missing = chars.filter((char, index) =>
    generators.every((key) => readings[index][key].length === 0),
  );
  if (missing.length) {
    return { error: `字库中缺少「${missing.join('、')}」在所选方言点的读音。`, results: [], chars };
  }

  const results = [];
  const seen = new Set();
  const push = (address, first, second, third, tone) => {
    const dedupe = `${address}|${tone}`;
    if (seen.has(dedupe)) return;
    seen.add(dedupe);
    results.push({
      address,
      tone,
      source: [first, second, third].filter(Boolean).map((r) => r.tone).join(' + '),
      readings: [first, second, third].filter(Boolean).map((r) => r.pinYin || `${r.pinYinRadical}${r.tone}`),
    });
  };

  for (const generator of generators) {
    const config = generatorConfig[generator];
    const address = config.address;
    if (chars.length === 2) {
      const map = maps.two[config.map] || {};
      for (const first of readings[0][generator]) {
        for (const second of readings[1][generator]) {
          const key = `${first.tone},${second.tone}`;
          const outputs = map[key];
          if (!outputs) continue;
          for (const tone of compose2(first, second, outputs)) {
            push(address, first, second, null, tone);
          }
        }
      }
    } else {
      if (generator !== 'songjiang') continue;
      const map = maps.three;
      for (const first of readings[0].songjiang) {
        for (const second of readings[1].songjiang) {
          for (const third of readings[2].songjiang) {
            const key = `${first.tone},${second.tone},${third.tone}`;
            const outputs = map[key];
            if (!outputs) continue;
            for (const tone of compose3(first, second, third, outputs)) {
              push(address, first, second, third, tone);
            }
          }
        }
      }
    }
  }

  if (!results.length) {
    const source = chars.map((c) => `「${c}」`).join('');
    return { error: `未能匹配到${source}的变调规则，可能该组合未收录。`, results: [], chars };
  }
  const order = ['松江城厢镇', '松江小昆山', '奉贤南桥', '崇明城桥'];
  results.sort((a, b) => order.indexOf(a.address) - order.indexOf(b.address));
  return {
    error: '',
    results,
    chars,
    note: chars.length === 3 ? '三字变调目前仅收录松江城厢镇规则。' : '',
  };
}
