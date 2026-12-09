import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../lib/hooks';
import { QueryHero } from '../components/ui';
import Icon from '../components/Icon';
import { GITHUB_REPO, GITHUB_REPO_LABEL } from '../lib/site';

const tools = [
  { to: '/tone', icon: 'tone', title: '变调生成', desc: '输入二字或三字词，按松江、奉贤、崇明的广用式规则推演连读调值。' },
  { to: '/jielong', icon: 'chain', title: '词语接龙', desc: '从任意一个词起头，沿末字在十四万条词条里一路接下去。' },
  { to: '/jindai', icon: 'book', title: '晚清上海话', desc: '1905 年《法华字汇》全文检索：法文、近代上海方言与普通话。' },
];

export default function Tools() {
  useDocumentTitle('方言工具');
  return (
    <div className="page query-page">
      <QueryHero eyebrow="方言工具" title="除了查，还可以玩" intro="变调生成、词语接龙、晚清词汇，全部在浏览器里运行。" />

      <div className="container query-wrap">
        <div className="tools-grid">
          {tools.map((tool) => (
            <Link key={tool.to} to={tool.to} className="tool-card">
              <span className="tool-icon"><Icon name={tool.icon} size={24} /></span>
              <h2>{tool.title}</h2>
              <p>{tool.desc}</p>
              <span className="tool-go"><Icon name="arrow" size={17} /></span>
            </Link>
          ))}
        </div>

        <section className="data-section">
          <h2>源码与数据</h2>
          <p className="data-lead">
            数据不再单独提供下载。JSONL 数据、清洗脚本和网页源码都在 GitHub 仓库，直接 clone 即可。
          </p>
          <a className="repo-card" href={GITHUB_REPO} target="_blank" rel="noreferrer">
            <span className="repo-card-copy">
              <strong>{GITHUB_REPO_LABEL}</strong>
              <small>{GITHUB_REPO.replace('https://', '')}</small>
            </span>
            <Icon name="external" size={18} />
          </a>
          <div className="clone-line">
            <code>git clone {GITHUB_REPO}.git</code>
          </div>
        </section>
      </div>
    </div>
  );
}
