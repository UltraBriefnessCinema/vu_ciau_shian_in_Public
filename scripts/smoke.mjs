import { chromium } from 'playwright-core';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173';
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const errors = [];
const failed = [];

const browser = await chromium.launch({ executablePath: CHROME, headless: true });

async function newPage(options = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, ...options });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('requestfailed', (request) => failed.push(`${request.url()} :: ${request.failure()?.errorText}`));
  return page;
}

function check(condition, message) {
  if (!condition) throw new Error(`检查失败：${message}`);
  console.log(`  ✓ ${message}`);
}

const page = await newPage();

console.log('首页');
await page.goto(`${BASE}/#/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
check((await page.title()).includes('沪郊乡音'), '标题');
check(await page.locator('.entry-card').count() === 4, '四个入口');
check(await page.locator('.home-search').count() === 1, '首页检索框');
check((await page.locator('.home-counts').innerText()).includes('14,6109'), '四位一分计数');
check(!(await page.locator('.home-hero h1').evaluate((el) => getComputedStyle(el).fontFamily)).includes('HXChar'), '界面标题使用默认字体');

console.log('字音页');
await page.goto(`${BASE}/#/word?q=纸`, { waitUntil: 'networkidle' });
await page.waitForSelector('.results-section');
await page.waitForTimeout(500);
const wordCount = await page.locator('.record-card').count();
check(wordCount > 0, `汉字检索有结果（${wordCount} 张卡片）`);
check(await page.locator('.expand-btn').count() === 3, '三个展开按钮');
await page.locator('.expand-btn', { hasText: '全部展开' }).click();
check(await page.locator('.record-card.is-open').count() === wordCount, '全部展开');
await page.locator('.expand-btn', { hasText: '全部收拢' }).click();
check(await page.locator('.record-card.is-open').count() === 0, '全部收拢');
await page.locator('.expand-btn', { hasText: '反选' }).click();
check(await page.locator('.record-card.is-open').count() === wordCount, '反选');
await page.locator('.expand-btn', { hasText: '全部收拢' }).click();
await page.locator('.record-card .card-head').first().click();
check(await page.locator('.record-card.is-open').count() === 1, '卡片可展开');
const dataFont = await page.locator('.record-card .card-glyph').first().evaluate((el) => {
  const style = getComputedStyle(el);
  return { family: style.fontFamily, weight: style.fontWeight };
});
check(dataFont.family.includes('HXChar'), '数据值使用 chFont');
check(dataFont.weight === '400', '数据字体不套用字重');
const tagFont = await page.locator('.record-card .tag').first().evaluate((el) => {
  const style = getComputedStyle(el);
  return { family: style.fontFamily, weight: style.fontWeight };
});
check(tagFont.family.includes('HXChar') && tagFont.weight === '400', '结果标签也只用 400 字重');
await page.evaluate(() => window.scrollTo(0, 900));
await page.waitForTimeout(300);
const stickyTop = await page.locator('.query-sticky').evaluate((el) => el.getBoundingClientRect().top);
check(Math.abs(stickyTop - 64) < 2, `检索框与展开工具条固定在顶部（${stickyTop}px）`);

await page.locator('.segment', { hasText: '查吴拼' }).click();
check((await page.locator('.search-input').inputValue()) === '', '切换检索方式后清空输入');
await page.locator('.search-input').fill('tsy3');
await page.locator('.search-submit').click();
await page.waitForTimeout(700);
check(await page.locator('.record-card').count() > 0, '吴拼检索有结果');
await page.locator('.query-select select').selectOption('松江');
await page.waitForTimeout(500);
check(await page.locator('.results-section').count() === 1, '方言点筛选生效');

console.log('词条页');
await page.goto(`${BASE}/#/vocabulary?q=牵记`, { waitUntil: 'domcontentloaded' });
await page.waitForSelector('.results-section', { timeout: 90000 });
await page.waitForTimeout(500);
check((await page.locator('.query-meta').innerText()).includes('已就绪'), '词条库载入完成');
check(await page.locator('.record-card').count() > 0, '词条检索有结果');
check((await page.locator('.results-toolbar').innerText()).includes('13'), '「牵记」共 13 条');
await page.locator('.record-card .card-head').first().click();
check((await page.locator('.record-card.is-open').innerText()).includes('释义'), '词条卡片显示释义字段');
check((await page.locator('.record-card .card-title').first().evaluate((el) => getComputedStyle(el).fontWeight)) === '400', '词条标题不使用字体字重');

console.log('变调页');
await page.goto(`${BASE}/#/tone?q=上海`, { waitUntil: 'domcontentloaded' });
await page.waitForSelector('.tone-results', { timeout: 30000 });
check(await page.locator('.tone-group').count() === 4, '「上海」四个方言点结果');
await page.locator('.tone-region', { hasText: '松江镇' }).click();
check(await page.locator('.tone-results').count() === 0, '切换规则后清空结果');
await page.locator('.tone-submit').click();
await page.waitForSelector('.tone-results');
check(await page.locator('.tone-group').count() === 1, '松江镇单套规则');

console.log('晚清词库');
await page.goto(`${BASE}/#/jindai`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1500);
check(await page.locator('.search-guide').count() === 1, '晚清页说明可反查');
await page.locator('.search-input').fill('maison');
await page.locator('.search-submit').click();
await page.waitForSelector('.results-section');
await page.waitForTimeout(500);
check(await page.locator('.record-card').count() > 0, '法文检索有结果');
await page.locator('.segment', { hasText: '普通话' }).click();
await page.locator('.search-input').fill('吃饭');
await page.locator('.search-submit').click();
await page.waitForTimeout(500);
check(await page.locator('.record-card').count() > 0, '普通话检索有结果');

console.log('接龙');
await page.goto(`${BASE}/?t=jielong#/jielong`, { waitUntil: 'networkidle' });
await page.locator('.load-panel button', { hasText: '载入词库' }).click();
await page.waitForSelector('.chain-starter', { timeout: 120000 });
check(await page.locator('.chain-search').count() === 1, '词库载入后可起头');
await page.locator('#chain-input').fill('上海');
await page.waitForSelector('.suggestion');
check(await page.locator('.suggestion').count() > 0, '起头候选出现');
await page.locator('.suggestion').first().click();
await page.waitForSelector('.chain-card');
check(await page.locator('.chain-card').count() === 1, '接龙第一条');
await page.locator('button', { hasText: '再接一条' }).click();
await page.waitForTimeout(500);
check(await page.locator('.chain-card').count() === 2, '再接一条');

console.log('工具与关于');
await page.goto(`${BASE}/#/tools`, { waitUntil: 'networkidle' });
check(await page.locator('.tool-card').count() === 3, '三个工具');
check(await page.locator('.repo-card').count() === 1, 'GitHub 仓库入口');
check(await page.locator('a[download]').count() === 0, '工具页不再提供数据下载');
await page.goto(`${BASE}/#/about`, { waitUntil: 'networkidle' });
check(await page.locator('.credit-card').count() >= 6, '关于页致谢');
check((await page.locator('.about-migration').innerText()).includes('提 PR'), '关于页迁移说明');
check(await page.locator('a[download]').count() === 0, '关于页没有字体下载');
check((await page.locator('.footer-github').innerText()).includes('mahiro'), '页脚 GitHub 署名');
check((await page.locator('.footer-github').getAttribute('href')) === 'https://github.com/UltraBriefnessCinema', 'GitHub 链接');

console.log('手机视图');
const mobile = await newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await mobile.goto(`${BASE}/#/`, { waitUntil: 'networkidle' });
check(await mobile.locator('.bottom-nav').count() === 1, '移动端底部导航已恢复');
check(await mobile.locator('.bottom-link').count() === 5, '底部五个入口');
await mobile.locator('.bottom-link', { hasText: '字音' }).click();
await mobile.waitForTimeout(400);
check(mobile.url().includes('#/word'), '底部导航可切换页面');
await mobile.goto(`${BASE}/#/`, { waitUntil: 'networkidle' });
check(await mobile.locator('.simple-footer nav').evaluate((el) => getComputedStyle(el).display) === 'none', '移动端页脚只保留站名与版权');
check((await mobile.locator('.simple-footer').innerText()).includes('© 2026 沪郊乡音辞典'), '页脚版权');
for (const route of ['/', '/word?q=纸', '/vocabulary?q=牵记', '/tone?q=上海', '/jielong']) {
  await mobile.goto(`${BASE}/#${route}`, { waitUntil: 'domcontentloaded' });
  if (route.includes('vocabulary')) await mobile.waitForSelector('.results-section', { timeout: 90000 });
  if (route.includes('tone')) await mobile.waitForSelector('.tone-results', { timeout: 30000 });
  await mobile.waitForTimeout(800);
  const overflow = await mobile.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(overflow <= 1, `手机端 ${route} 无横向溢出（${overflow}px）`);
}
const tiny = await newPage({ viewport: { width: 320, height: 700 } });
for (const route of ['/', '/word', '/vocabulary', '/jindai', '/tools', '/about', '/jielong']) {
  await tiny.goto(`${BASE}/#${route}`, { waitUntil: 'domcontentloaded' });
  await tiny.waitForTimeout(600);
  const overflow = await tiny.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(overflow <= 1, `320px ${route} 无横向溢出（${overflow}px）`);
}

console.log('控制台错误', errors.length ? errors : '无');
console.log('失败请求', failed.length ? failed : '无');
await browser.close();

if (errors.length) {
  console.error('存在控制台错误');
  process.exitCode = 1;
}
