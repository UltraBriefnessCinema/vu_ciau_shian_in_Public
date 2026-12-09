# 数据更新说明

本文说明以后新增「字典项」「词典词头」「近代项」时应当改哪里、怎么重新生成数据，以及哪些字段会进入网页。

## 一、三类数据分别在哪里

| 页面 | 源文件 | 说明 |
| --- | --- | --- |
| 字音（字典项） | `develop/data/dictionary.json` | 单字、方言点、读音、调值、释义 |
| 词条（词典词头） | `develop/data/vocabulary.json` | 词条、原条目、区县乡镇、释义、出处 |
| 晚清（近代项） | `develop/data/jindai.json` | 1905《法华字汇》的法文、近代上海话、普通话 |
| 关于页 | `develop/data/aboutUs.json` | 介绍、致谢、参考文献 |
| 变调表 | `develop/release版本2.3.1/pages/ToneGeneration/ToneGeneration.js` | 变调规则来源，通常不用改 |

源文件是 **JSON Lines**：一行一个 JSON 对象，文件整体也可以是 JSON 数组。推荐保持现在的一行一条，方便追加和 diff。

## 二、网页实际使用的字段

为了减小下载体积，`web/scripts/build-data.mjs` 里有一个字段白名单。**白名单以外的字段会在生成 `web/public/data/` 时被删除**。

### 字典项 `dictionary.json`

保留字段：

```text
where, word, pinYin, pinYinSearch, pinYinRadical, tone, mean, Pronunciation
```

其中：

- `where`：方言点，例如 `松江`、`奉贤`、`崇明`。新增方言点会自动进入筛选下拉框；想控制排序可改 `build-data.mjs` 里的 `preferredWhereOrder`。
- `word`：词头。推荐写成 `纸(紙)`，网页会自动把括号前作为正字、括号内作为异体字。
- `pinYin`：展示用拼音，例如 `tsy3(ʦɿ⁴⁴)`。
- `pinYinSearch`：检索用拼音，只能用小写字母和数字，例如 `tsy3`。吴拼检索走这个字段。
- `pinYinRadical`：声韵，例如 `ʦɿ`。变调生成会用到。
- `tone`：调值，例如 `44`。变调生成会用到。
- `mean`：释义，可空。
- `Pronunciation`：可选语音说明。

示例（一行）：

```json
{"where":"松江","word":"纸(紙)","pinYin":"tsy3(ʦɿ⁴⁴)","pinYinSearch":"tsy3","pinYinRadical":"ʦɿ","tone":44,"mean":"纸张。"}
```

### 词典词头 `vocabulary.json`

保留字段：

```text
vocabulary, id, originalEntry, location, source, place, whichCounty,
explanation, pinYin, example, wupin, fenlei
```

其中：

- `vocabulary`：词条正文。
- `id`：稳定、唯一的编号。接龙用它判断是否已经用过；建议保留且不要重复。
- `originalEntry`：原条目/旧写法，没有就省略。
- `place`：展示用地点，例如 `松江·松江`。
- `whichCounty`：区县代码，用于筛选，必须是 `build-data.mjs` 里 `countyLabels` 的键，例如 `songjiang`、`chongming`。
- `location`：片区，例如 `松江片`。
- `source`：出处。
- `explanation`：释义。
- `pinYin`：音标；`wupin`：吴拼。
- `example`：例句。
- `fenlei`：分类。

示例（一行）：

```json
{"vocabulary":"牵记","id":"900001","originalEntry":"牽記","place":"松江·松江","whichCounty":"songjiang","location":"松江片","source":"松江方言志","explanation":"挂念。","pinYin":"tɕʰi⁵³ tɕi³⁵","wupin":"qi1 ji3","example":"我牵记屋里。","fenlei":"心理活动"}
```

如果新增了区县代码，还要在 `build-data.mjs` 的 `countyLabels` 里加中文名，并在 `countyOrder` 里加排序位置，否则筛选框里没有这个名字。

### 近代项 `jindai.json`

保留字段：

```text
text, hanzi, madarian, romen, ro_correct, han_correct,
verb, explanation, description, page
```

其中：

- `text`：法文条目，默认检索字段。
- `hanzi`：近代上海方言写法。
- `madarian`：普通话释义，用于普通话反查。
- `romen`：原书罗马拼音。
- `ro_correct`：拼音校正。
- `han_correct`：沪文纠正。
- `verb`：词性。
- `explanation`：法文释义。
- `description`：校正说明。
- `page`：原书页码。

示例（一行）：

```json
{"text":"maison","verb":"n.f.","explanation":"房屋。","madarian":"房子","hanzi":"房子","romen":"maison","page":1}
```

## 三、为什么同时有 .jsonl 和 .jsonl.gz

两者不是重复备份，而是同一份数据的两种传输形式：

- `.jsonl`：明文 JSON Lines，方便查看、检索、二次处理；在不支持浏览器端解压的环境里作为回退。
- `.jsonl.gz`：同一份数据的 gzip 压缩版，体积约为明文的 1/6。浏览器支持 `DecompressionStream` 时优先下载它，下载后在本地解压。

加载逻辑在 `web/src/lib/data.js`：先尝试 `.jsonl.gz`，失败或浏览器不支持时才回退到 `.jsonl`。

建议两个都保留。站点数据目前约 60 MB，其中明文约 51 MB、gzip 约 9 MB；只多占 9 MB，但能兼顾加载速度和兼容性。如果删掉 `.jsonl`，旧浏览器和不支持 `DecompressionStream` 的环境会打不开；如果删掉 `.jsonl.gz`，所有用户都会下载约 51 MB 明文，首次检索会明显变慢。

## 四、新增数据后的操作步骤

在完整项目目录（能看到 `develop/data`、`develop/web`）下操作：

```bash
cd web
npm install          # 第一次或依赖变化时
npm run data         # 读取 ../data，重新生成 public/data
```

`npm run data` 会：

- 重新读取 `../data/dictionary.json`、`vocabulary.json`、`jindai.json`、`aboutUs.json`；
- 删除空字段、`_id`、`toggle`；
- 按白名单删除网页没有用到的字段；
- 重新分块词条库；
- 重新生成 `.jsonl.gz`、`meta.json`、`about.json`、`tone-maps.json`；
- 更新 `meta.json` 里的数量、文件大小和 `dataVersion`。

然后本地检查：

```bash
npm run dev
```

建议至少试一遍：

- 字音：新字能否按汉字、吴拼查到；
- 词条：新词能否按词条、原条目、释义查到；
- 晚清：法文、近代上海方言、普通话三个字段是否都能反查；
- 新地点是否出现在筛选框；
- 变调是否需要新字音数据（`tone` 与 `pinYinRadical`）。

确认无误后提交：

```bash
git add ../data public/data
git commit -m "data: add ..."
git push
```

> 部署工作流只执行 `npm run build`，**不会自动运行 `npm run data`**。所以新增数据后必须在本地跑一次 `npm run data`，并提交 `web/public/data/`。

## 五、如果新增的是字段

当前白名单只保留网页确实读取的字段。新增字段时：

1. 在 `web/scripts/build-data.mjs` 的 `FIELDS.dictionary` / `FIELDS.vocabulary` / `FIELDS.jindai` 里加入字段名；
2. 在 `web/src/components/RecordCards.jsx` 或对应页面里把它显示出来；
3. 重新运行 `npm run data` 和 `npm run build`。

只改源数据、不改白名单，字段不会进入 `public/data`；只改白名单、不改组件，数据会下载但页面上看不到。

## 六、清洗规则与注意事项

- 空字符串、`null`、`[]`、`{}`、`[暂无]` 等会被删除。
- 当前清洗器把数字 `0` 也视为空值；如果新增字段确实需要 `0`（例如调值 0），要改 `web/scripts/json-to-jsonl.mjs` 里的 `isEmptyValue`。
- 源文件必须是合法 JSON；一行写坏会导致该行被跳过，建议改完用编辑器或 `node -e` 检查。
- 不要直接手改 `web/public/data/` 后再期待 `meta.json` 自动更新；应当改源文件后重新运行 `npm run data`。
- `public/data/` 是生成物，可以整个重新生成；不要在里面放临时文件。
- 仓库若只部署 `web/`，`npm run data` 会找不到 `../data`。此时请在完整项目里生成，再把 `web/public/data/` 一起提交。

## 七、快速检查数量

```bash
cd web
node -e "const m=require('./public/data/meta.json'); console.log(m.counts, m.dataVersion)"
```

数字应与源文件新增后的预期一致；`dataVersion` 变化后，浏览器会自动请求新数据。
