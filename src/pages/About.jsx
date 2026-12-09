import { useData } from '../context/DataContext';
import { useDocumentTitle } from '../lib/hooks';
import { formatNumber } from '../lib/format';
import { QueryHero } from '../components/ui';
import Icon from '../components/Icon';
import { GITHUB_REPO, GITHUB_REPO_LABEL } from '../lib/site';

const sectionNotes = {
  input: '资料的录入、校对与整理',
  fontMaker: '为乡音僻字专门造字',
  pronunciation: '字表读音的录制与校正',
  uiDesign: '界面与视觉的打磨',
  programMaker: '小程序与网页的实现',
  acknowledge: '一路给予帮助的人',
};

function Paragraphs({ paragraphs }) {
  if (!paragraphs?.length) return <p className="muted">暂未收录。</p>;
  return paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>);
}

export default function About() {
  useDocumentTitle('关于');
  const { about, meta } = useData();
  const sections = about?.sections || [];
  const references = sections.find((item) => item.key === 'references');
  const otherSections = sections.filter((item) => item.key !== 'references');

  return (
    <div className="page query-page">
      <QueryHero eyebrow="关于" title="一部辞典，许多人的乡音" intro="「沪郊乡音辞典」整合并修订了上海地区乡土语言方音、词汇的重要资料。" />

      <div className="container query-wrap about-simple">
        <section className="about-intro">
          <Paragraphs paragraphs={about?.intro} />
          <p className="about-meta">
            {meta ? formatNumber(meta.counts.vocabulary) : '—'} 词条 · {meta ? formatNumber(meta.counts.dictionary) : '—'} 字音 · {meta ? formatNumber(meta.counts.jindai) : '—'} 近代词 · 微信公众号 {about?.wechat || '沪郊乡音'}
          </p>
        </section>

        <section className="about-migration">
          <h2>从微信小程序到静态站</h2>
          <p>
            由于原数据受限于小程序，功能单一，许多想法难以实现，且云开发数据库成本日渐走高，所以将这些内容搬到 GitHub 静态站。
          </p>
          <p>
            如觉得功能有问题、数据有误，可在公众号「{about?.wechat || '沪郊乡音'}」内反馈，亦可直接在 GitHub 仓库提 PR。
          </p>
          <a className="btn btn-ghost btn-small" href={GITHUB_REPO} target="_blank" rel="noreferrer">
            <Icon name="external" size={15} /> {GITHUB_REPO_LABEL}
          </a>
        </section>

        <section className="about-sections">
          <h2>编例与致谢</h2>
          <div className="credits-grid">
            {otherSections.map((section) => (
              <article key={section.key} className="credit-card">
                <div className="credit-head">
                  <h3>{section.title}</h3>
                  <span>{sectionNotes[section.key] || ''}</span>
                </div>
                <div className="credit-body">
                  <Paragraphs paragraphs={section.paragraphs} />
                </div>
              </article>
            ))}
          </div>
        </section>

        {references && (
          <section className="references-section">
            <h2>参考文献</h2>
            <p className="data-lead">共 {references.paragraphs.length} 种方志、词典、村志与整理稿。</p>
            <details className="references-details">
              <summary>
                <span>展开参考文献目录</span>
                <Icon name="chevron" size={18} />
              </summary>
              <ol className="reference-list">
                {references.paragraphs.map((item, index) => <li key={index}>{item}</li>)}
              </ol>
            </details>
          </section>
        )}

        <section className="about-notes">
          <h2>关于网页版</h2>
          <p>
            本网页由「沪郊乡音」微信小程序 2.3.1 版本整理而成，使用 React 重写界面，数据以 JSONL 静态文件发布。
            空字段、空字符串与数据库内部字段已移除，并额外生成 gzip 版本供浏览器端解压。
          </p>
          <p>字音、词条、晚清词汇、变调生成与词语接龙都在浏览器本地运行，不上传检索内容，也不做用户追踪。</p>
          <h2>版权说明</h2>
          <p>
            本站为非商业性的学习与研究工具。词条、释义、读音与参考文献的著作权归原书作者、编纂者与整理者所有。
            若需引用，请回到原书与原始资料核对。
          </p>
          <p className="muted">数据构建于 {meta?.builtAt ? new Date(meta.builtAt).toLocaleDateString('zh-CN') : '—'} · 网页静态版 v{meta?.webVersion || '1.0.0'}</p>
        </section>
      </div>
    </div>
  );
}
