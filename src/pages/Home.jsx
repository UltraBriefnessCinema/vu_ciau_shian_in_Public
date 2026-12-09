import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useDocumentTitle } from '../lib/hooks';
import { Segmented } from '../components/ui';
import { formatNumber } from '../lib/format';
import Icon from '../components/Icon';

const entries = [
  { to: '/word', icon: 'word', title: '字音查检', desc: '按汉字或吴拼，查上海各处的单字读音。' },
  { to: '/vocabulary', icon: 'vocabulary', title: '词条查检', desc: '按词条、原条目或释义，查十四万条词汇。' },
  { to: '/jindai', icon: 'book', title: '晚清上海话', desc: '1905 年《法华字汇》三万三千余条。' },
  { to: '/tools', icon: 'tools', title: '方言工具', desc: '变调生成与词语接龙，都在浏览器里完成。' },
];

export default function Home() {
  useDocumentTitle('首页');
  const navigate = useNavigate();
  const { meta, about } = useData();
  const [mode, setMode] = useState('word');
  const [query, setQuery] = useState('');
  const counts = meta?.counts;

  const submit = (event) => {
    event.preventDefault();
    const q = query.trim();
    const path = mode === 'word' ? '/word' : '/vocabulary';
    navigate(q ? `${path}?q=${encodeURIComponent(q)}` : path);
  };
  const example = (value, nextMode = mode) => {
    setMode(nextMode);
    setQuery(value);
  };

  return (
    <div className="home-simple">
      <section className="container home-hero">
        <p className="eyebrow">上海地区乡土语言查询</p>
        <h1>沪郊乡音辞典</h1>
        <p className="home-lead">
          一字一音，皆有来处。查字、寻词、听调、接龙，都在这里。
        </p>

        <form className="home-search" onSubmit={submit}>
          <Segmented
            ariaLabel="检索类型"
            value={mode}
            onChange={setMode}
            options={[{ key: 'word', label: '查字音' }, { key: 'vocab', label: '查词条' }]}
          />
          <div className="home-search-row">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={mode === 'word' ? '输入汉字或吴拼' : '输入词条、原条目或释义'}
              aria-label="检索内容"
            />
            <button type="submit" className="btn btn-primary">
              <Icon name="search" size={18} /> 查询
            </button>
          </div>
          <div className="home-examples">
            <span>试试</span>
            <button type="button" onClick={() => example('纸', 'word')}>纸</button>
            <button type="button" onClick={() => example('tsy3', 'word')}>tsy3</button>
            <button type="button" onClick={() => example('牵记', 'vocab')}>牵记</button>
            <button type="button" onClick={() => example('落雨', 'vocab')}>落雨</button>
          </div>
        </form>

        <p className="home-counts">
          {counts ? `${formatNumber(counts.vocabulary)} 词条` : '—'} · {counts ? `${formatNumber(counts.dictionary)} 字音` : '—'} · {counts ? `${formatNumber(counts.jindai)} 近代词` : '—'}
        </p>
      </section>

      <section className="container home-sections">
        {entries.map((entry) => (
          <Link key={entry.to} to={entry.to} className="entry-card">
            <span className="entry-icon"><Icon name={entry.icon} size={22} /></span>
            <span className="entry-copy">
              <strong>{entry.title}</strong>
              <small>{entry.desc}</small>
            </span>
            <Icon name="arrow" size={17} className="entry-arrow" />
          </Link>
        ))}
      </section>

      <section className="container home-about">
        <h2>关于辞典</h2>
        <p>
          {about?.intro?.[0] || '「沪郊乡音辞典」整合并修订了上海地区乡土语言方音、词汇的重要资料，供专业学者与爱好者使用。'}
        </p>
        <Link to="/about" className="link-arrow">编例、致谢与参考文献 <Icon name="arrow" size={16} /></Link>
      </section>
    </div>
  );
}
