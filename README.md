# 沪郊乡音辞典 · 静态网页版

把「沪郊乡音」微信小程序 **2.3.1** 版本整理成一个可以部署在 GitHub Pages 的 React 静态网站。

> 本仓库根目录就是网页本身（相当于完整项目里的 `web/`），下面的命令直接在仓库根目录运行，不要再 `cd web`。所有查字、查词、变调与接龙功能都在浏览器本地完成，不需要数据库或后端。

- 字音库：**46,481** 条，覆盖 11 个方言点
- 词条库：**146,109** 条，294 种来源
- 晚清上海话：**33,787** 条（1905《法华字汇》）
- 三个工具：变调生成、词语接龙、晚清词汇
- 晚清词库支持法文检索，也支持用近代上海方言、普通话反查

> 按需求，本版不包含依赖外部接口的「方言大模型」页；没有引入任何位图，所有图标均为内联 SVG。数据值使用分片的 chFont webfont，界面文字保持系统默认字体。

## 技术栈

- React 19 + React Router 7（HashRouter）
- Vite 7
- 原生 CSS 设计系统（米白细网格、墨色、单一松绿；无 UI 组件库）
- 图标：内联 SVG，无位图资源
- 字体：chFont 按 Unicode 区段切成 10 个 WOFF2，仅数据值使用
- 数据：JSONL + gzip，浏览器端按需解压
- 部署：GitHub Actions → GitHub Pages

## 本地运行

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # 产出 dist/
npm run preview    # 本地预览 dist/
```

> 站点使用 HashRouter（`#/word` 这样的地址）和相对路径 `base: './'`，仓库名任意，都能部署在 `https://<user>.github.io/<repo>/` 子路径下。

## 数据：JSON → JSONL，并删除空字段

源数据 `../data/*.json` 实际是 JSON Lines（每行一个 JSON 对象）。本项目做了两件事：

1. **清洗为 JSONL**：删除空字段（`""`、`null`、`[]`、`{}`、`[暂无]`、`[释义暂无]([釋義暫無])` 等占位文案），并删除数据库内部字段 `_id`、`toggle`（这两个字段站点不使用）。
2. **按字段白名单裁剪**：`build-data.mjs` 只写入网页实际读取的字段；`whichTown` 等未使用字段、`meta.json` 中未读取的字段不会进入 `public/data/`。
3. **压缩与分块**：词条库按 2 万条切成 8 块，所有大数据文件同时生成 `.jsonl.gz`。站点优先读取 gzip 版本，在浏览器端用 `DecompressionStream` 解压；不支持时自动回退到明文 `.jsonl`。

通用清洗脚本可以单独使用：

```bash
# 输出 vocabulary.jsonl + vocabulary.jsonl.gz 到 public/data
node scripts/json-to-jsonl.mjs ../data/vocabulary.json \
  --out public/data --name vocabulary --chunk 20000 --gzip

# 保留 _id / toggle（默认删除）
node scripts/json-to-jsonl.mjs ../data/dictionary.json --out /tmp/dict --keep-internal
```

重新生成整个站点的数据：

```bash
npm run data
```

`scripts/build-data.mjs` 会读取：

- `../data/dictionary.json`
- `../data/vocabulary.json`
- `../data/jindai.json`
- `../data/aboutUs.json`
- `../release版本2.3.1/pages/ToneGeneration/ToneGeneration.js`（提取变调规则表）
- `../../font/font_packager/chFont.ttf`（生成字体分片）

并生成到 `public/data/`；字体分片由 `scripts/build-font-slices.py` 生成到 `src/assets/fonts/`。

> 如果把 `web/` 单独复制成一个仓库，`npm run data` 会因为找不到上层源数据而失败；此时直接使用已经生成好的 `public/data/` 即可，或者把源数据目录按上面的相对位置放好。

### 产物体积

| 文件 | 明文 | gzip |
| --- | ---: | ---: |
| `dictionary.jsonl` | 5.8 MB | 0.5 MB |
| `vocabulary-*.jsonl`（8 块） | 43.0 MB | 7.6 MB |
| `jindai.jsonl` | 4.6 MB | 1.1 MB |
| meta / 变调表 / 关于 | < 0.1 MB | — |

GitHub 单文件限制 100 MB，本仓库最大分块约 5.9 MB，可以直接提交。若只想减小仓库体积，可以只提交 `.jsonl.gz` 与 `meta.json`；站点会优先读取 gzip；但若缺少 `.jsonl`，不支持 `DecompressionStream` 的浏览器就无法载入。

## 部署到 GitHub Pages

### 方式一：`web/` 作为仓库根目录（推荐）

```bash
git init
git add .
git commit -m "沪郊乡音辞典静态版"
git branch -M main
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

1. 打开仓库 **Settings → Pages**；
2. **Build and deployment → Source** 选择 **GitHub Actions**；
3. 推送后 `.github/workflows/deploy.yml` 会自动构建并发布；
4. 站点地址为 `https://<user>.github.io/<repo>/`。

`vite.config.js` 使用 `base: './'`，不需要把仓库名写进配置；路由使用 HashRouter，刷新不会 404。

### 方式二：放在已有仓库的子目录

如果 `web/` 位于仓库根目录之下（例如 `develop/web`），本项目的 `develop/.github/workflows/deploy-web.yml` 已经按这个结构写好，直接把 `develop/` 作为仓库根目录即可。

也可以把 `web/.github/workflows/deploy.yml` 移到仓库根目录 `.github/workflows/`，并修改：

```yaml
defaults:
  run:
    working-directory: develop/web
# ...
      - uses: actions/upload-pages-artifact@v3
        with:
          path: develop/web/dist
```

也可以在本地构建后，把 `dist/` 推到 `gh-pages` 分支：

```bash
npm run build
npm run deploy       # 需要仓库已配置 origin
```

### 离线/内网预览

```bash
npm run build
npx serve dist       # 或任意静态文件服务器
```

## 字体：分片 webfont，仅检索结果卡片使用

`chFont` 是乡音僻字的专用字体。站点没有把它塞进全局字体栈，而是：

- 按 Unicode 区段切成 10 个 WOFF2，放在 `src/assets/fonts/`；
- 由 `src/styles/fontface.css` 用 `@font-face` + `unicode-range` 声明；
- 只有字音、词条、晚清页的**检索结果卡片**使用 `"HXChar"`；
- 导航、标题、按钮、说明文字全部使用系统默认字体。

这样浏览器只会下载当前结果实际用到的区段，而不是整包字体。重新生成分片：

```bash
python3 -m pip install fonttools brotli
python3 scripts/build-font-slices.py
```

完整字体只用于生成 10 个分片，不再作为独立文件提供下载。

## 界面与交互

- 参考简洁的检索站：顶部导航、居中检索、结果列表；查询页只保留检索框、必要筛选和结果。
- 字音、词条页的检索框与「全部展开 / 全部收拢 / 反选」工具条在滚动时固定在顶部。
- 字音、词条、晚清词库触底自动加载，不再需要点「再看几条」。
- 右下角有回到顶部按钮；移动端保留底部导航，页脚只保留站名和版权。
- 站内标题、导航、按钮、输入框、说明文字全部使用系统默认字体。
- 页面计数统一按中文习惯四位一分，例如 `146109` 显示为 `14,6109`。
- 正文字号不低于 15px；移动端 320px / 390px 均无横向溢出。
- 无位图；所有图标为内联 SVG（favicon 为 SVG 文件）。
- `HXChar` 只作用于检索结果卡片；固定 400 字重并关闭字体合成，页面其他位置不会加载或使用它。

## 维护文档

- [数据更新：新增字典项、词典词头、近代项](docs/DATA-UPDATE.md)
- [部署到 GitHub Pages](docs/DEPLOY.md)

## 浏览器支持

- 支持 `DecompressionStream` 的现代浏览器会加载 `.jsonl.gz`（Chrome/Edge 80+、Safari 16.4+、Firefox 113+）；
- 不支持时自动回退到明文 `.jsonl`，功能相同，只是首次流量更大；
- 首次检索词条库需要下载约 7.6 MB（gzip），之后由浏览器缓存，本次会话内检索即时完成。

## 数据与版权

「沪郊乡音辞典」由「沪郊乡音」团队与众多志愿者整理。词条、释义、读音、参考文献的著作权归原书作者、编纂者与整理者所有。本项目为非商业性的学习与研究工具，不提供任何形式的商业授权。

网页界面与前端代码为本项目整理；数据来自微信小程序 2.3.1 版本。若需引用词条内容，请回到原书与原始资料核对。

## 致谢

- 小程序作者：松江小昆山·谷水道人
- 录入整理、造字、发音、界面与程序：见站点「关于」页
- 微信公众号：沪郊乡音

## 目录

```
./
├── public/
│   ├── data/            # JSONL + .jsonl.gz + meta/tone-maps/about
│   ├── favicon.svg
│   ├── .nojekyll
│   └── robots.txt
├── scripts/
│   ├── json-to-jsonl.mjs
│   ├── build-data.mjs
│   ├── build-font-slices.py
│   └── smoke.mjs
├── docs/                # 数据更新与部署说明
├── src/
│   ├── assets/fonts/    # chFont-*.woff2（10 个 Unicode 区段）
│   ├── components/      # 布局、SVG 图标、卡片
│   ├── context/         # 数据载入与进度
│   ├── lib/             # 数据、检索、变调、格式化
│   ├── pages/           # 首页/字音/词条/晚清/变调/接龙/工具/关于
│   └── styles/          # global.css + fontface.css
├── .github/workflows/deploy.yml
├── vite.config.js
└── README.md
```
