# 部署到 GitHub Pages

站点是纯静态 React 页面，使用 HashRouter 和相对路径 `base: './'`，所以部署在 `https://<用户名>.github.io/<仓库名>/` 这样的子路径也能直接工作，不需要改仓库名。

> 本仓库根目录就是网页本身，对应下面的 **方案 B**；工作流是 `.github/workflows/deploy.yml`。如果使用完整 `develop/` 项目，才看方案 A。

先确认本地能构建：

```bash
npm install
npm run build
npm run preview
```

构建产物在 `dist/`。不要提交 `node_modules/` 和 `dist/`。

## 提交哪些文件

### 推荐：整个 develop/ 一起提交

```text
develop/
├── .github/workflows/deploy-web.yml   ✅ 必须
├── .gitignore                         ✅ 必须
├── data/                              ✅ 建议保留（以后重建数据要用）
├── release版本2.3.1/                  ✅ 建议保留（变调表来源）
└── web/
    ├── docs/                          ✅ 建议保留
    ├── public/data/*.jsonl            ✅ 必须
    ├── public/data/*.jsonl.gz         ✅ 必须
    ├── src/                           ✅ 必须
    ├── scripts/                       ✅ 必须
    ├── public/favicon.svg             ✅ 必须
    ├── package.json / package-lock.json ✅ 必须
    ├── index.html / vite.config.js    ✅ 必须
    ├── node_modules/                  ❌ 不要提交
    └── dist/                          ❌ 不要提交
```

`.jsonl` 和 `.jsonl.gz` **两个都要提交**：前者是回退和可读源文件，后者是站点实际优先下载的压缩数据。

### 如果只把 web/ 作为仓库根目录

只提交 `web/` 里的内容：

```text
web/（作为仓库根目录）
├── .github/workflows/deploy.yml       ✅
├── .gitignore                         ✅
├── docs/                              ✅
├── public/data/*.jsonl                ✅
├── public/data/*.jsonl.gz             ✅
├── src/ scripts/                      ✅
├── package.json / package-lock.json  ✅
├── index.html / vite.config.js       ✅
├── node_modules/                     ❌
└── dist/                             ❌
```

这时不要提交 `develop/data/`、`develop/release版本2.3.1/`，否则仓库会多出约 76 MB 源数据；但以后要运行 `npm run data` 时，需要回到完整项目里生成，再把 `web/public/data/` 提交回来。

### 明确不要提交

- `web/node_modules/`
- `web/dist/`
- `web/.npm-cache/`
- `.DS_Store`
- 浏览器调试目录、日志、临时截图
- `web/public/fonts/`（整字体已删除，页面只用 `src/assets/fonts/` 的分片）

## 方案 A：把 develop/ 作为仓库根目录（推荐）

这样仓库里同时有：

- `develop/data/`：源数据；
- `develop/web/`：网站；
- `develop/.github/workflows/deploy-web.yml`：部署工作流。

以后新增词条可以直接在同一个仓库里运行 `npm run data`。

### 1. 在本地初始化仓库

```bash
cd develop
git init
git add .
git commit -m "feat: 沪郊乡音辞典静态站"
git branch -M main
```

先确认没有把 `node_modules`、`dist` 加进去：

```bash
git status --short | grep -E 'node_modules|/dist/' || true
```

### 2. 在 GitHub 新建仓库

在 GitHub 新建一个空仓库，不要勾选自动生成 README。然后：

```bash
git remote add origin https://github.com/<用户名>/<仓库名>.git
git push -u origin main
```

如果使用 SSH：

```bash
git remote add origin git@github.com:<用户名>/<仓库名>.git
git push -u origin main
```

### 3. 打开 Pages

进入仓库 **Settings → Pages**：

- **Build and deployment → Source** 选择 **GitHub Actions**；
- 不需要选 branch，也不需要 `gh-pages` 分支。

### 4. 等待 Actions 完成

推送到 `main` 后，`.github/workflows/deploy-web.yml` 会自动：

1. 安装 `web/package.json` 依赖；
2. 执行 `npm run build`；
3. 上传 `web/dist`；
4. 发布到 GitHub Pages。

在仓库 **Actions** 页可以看到进度。第一次部署通常需要 1–3 分钟。

站点地址：

```text
https://<用户名>.github.io/<仓库名>/
```

### 5. 后续更新

```bash
# 如果改了 data/ 里的源数据
cd web
npm run data

cd ..
git add data web/public/data
git commit -m "data: add ..."
git push
```

只改网页代码时，直接 `git add`、`commit`、`push` 即可。

## 方案 B：只把 web/ 作为仓库根目录

如果希望仓库更小，只上传网站本身：

1. 把 `web/` 里的内容作为仓库根目录；
2. 使用 `web/.github/workflows/deploy.yml`；
3. Pages 的 Source 同样选择 **GitHub Actions**；
4. 推送 `main` 后工作流会构建根目录并发布。

> 本仓库已经初始化过 Git，也已经有 `.github/workflows/deploy.yml`；正常情况下不需要再 `git init`，只需要提交并 push。下面是给全新目录参考的完整命令。

```bash
git init
git add .
git commit -m "feat: 沪郊乡音辞典静态站"
git branch -M main
git remote add origin https://github.com/<用户名>/<仓库名>.git
git push -u origin main
```

这种方案的注意点：

- 本仓库已经有生成好的 `public/data/`，可以直接部署；
- 但 `npm run data` 需要 `../data`，单独把 `web/` 作为仓库时无法直接运行；请在完整项目里生成数据，再把 `web/public/data/` 一起提交；
- 以后更新数据时，不要只改 `public/data/*.jsonl` 而忘记更新 `meta.json`，推荐仍从完整项目运行 `npm run data`。

## 常见问题

### 页面 404

- 确认 Pages 的 Source 是 **GitHub Actions**，不是 “Deploy from a branch”；
- 确认工作流文件在仓库根目录的 `.github/workflows/` 下；
- 如果仓库根目录是 `develop/`，用 `deploy-web.yml`；如果是 `web/`，用 `deploy.yml`。

### 资源 404 / 样式丢失

项目已经使用：

```js
base: './'
```

和 `HashRouter`，一般不需要改 `vite.config.js`。不要把 `base` 改成 `/` 后部署到子路径。

### 更新后还是旧数据

- 确认已经运行 `npm run data`；
- 确认提交了 `web/public/data/meta.json` 和新的分块文件；
- `meta.json` 里的 `dataVersion` 变化会让浏览器重新请求数据；
- 浏览器强刷或清缓存后再试。

### 大文件推送失败

`data/vocabulary.json` 约 59 MB，`web/public/data/` 约 60 MB，单文件都低于 GitHub 的 100 MB 限制。建议用命令行 `git push`，不要用网页上传大文件。

### 想用自定义域名

在 **Settings → Pages → Custom domain** 填写域名，并按 GitHub 提示配置 DNS。项目使用相对路径，不需要改代码。

## 最小检查清单

- [ ] `npm run build` 成功
- [ ] 仓库里没有 `node_modules/`、`dist/`
- [ ] `.github/workflows/` 里有对应工作流
- [ ] Pages Source 已设为 GitHub Actions
- [ ] Actions 的 build 和 deploy 都是绿色
- [ ] 打开 `https://<用户名>.github.io/<仓库名>/` 能检索
