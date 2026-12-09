import { useEffect, useMemo, useRef, useState } from 'react';
import { useData } from '../context/DataContext';
import { chainCandidates, filterVocabulary, prefixSuggestions, vocabularyKey } from '../lib/search';
import Icon from '../components/Icon';
import { LoadingPanel, QueryHero, Tag } from '../components/ui';
import { useDocumentTitle } from '../lib/hooks';
import { cx, humanMB, formatNumber } from '../lib/format';

function lastChar(record) {
  const text = record.originalEntry || record.vocabulary || '';
  const chars = [...text];
  return chars[chars.length - 1] || '';
}

function ChainCard({ record, index, isLast }) {
  const original = record.originalEntry || record.vocabulary;
  return (
    <article className={cx('chain-card', isLast && 'is-last')}>
      <span className="chain-index">{String(index + 1).padStart(2, '0')}</span>
      <div className="chain-rail" aria-hidden="true"><i /></div>
      <div className="chain-content">
        <div className="chain-title">
          <h3>{record.vocabulary}</h3>
          {record.place && <Tag>{record.place}</Tag>}
        </div>
        {original && original !== record.vocabulary && <p className="chain-original">原条目：<span className="chain-original-text">{original}</span></p>}
        {record.explanation && <p className="chain-explanation">{record.explanation}</p>}
        <div className="chain-meta">
          {record.pinYin && <span className="ipa">{record.pinYin}</span>}
          {record.wupin && <span><span className="chain-meta-label">吴拼</span> <span className="chain-meta-value">{record.wupin}</span></span>}
          {record.source && <span className="chain-meta-value">{record.source}</span>}
        </div>
      </div>
    </article>
  );
}

export default function Jielong() {
  useDocumentTitle('词语接龙');
  const { meta, vocabulary, progress, ensureVocabulary } = useData();
  const [county, setCounty] = useState('');
  const [place, setPlace] = useState('');
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [chain, setChain] = useState([]);
  const [message, setMessage] = useState('');
  const [hint, setHint] = useState('');
  const endRef = useRef(null);
  const status = progress.vocabulary.status;

  const counties = useMemo(
    () => (meta?.vocabulary.counties || [])
      .filter((item) => item.code)
      .map((item) => ({ value: item.code, label: item.label, count: item.count })),
    [meta],
  );
  const placeOptions = useMemo(
    () => (meta?.vocabulary.places || []).filter((item) => item.county === county),
    [meta, county],
  );
  const filtered = useMemo(
    () => (vocabulary ? filterVocabulary(vocabulary, { county, place }) : []),
    [vocabulary, county, place],
  );
  const used = useMemo(() => new Set(chain.map(vocabularyKey)), [chain]);
  const loaded = status === 'ready' && vocabulary;

  useEffect(() => {
    if (!chain.length) return;
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [chain]);

  const load = () => {
    setHint('');
    ensureVocabulary().catch(() => {});
  };
  const updateQuery = (value) => {
    setQuery(value);
    setMessage('');
    setHint('');
    if (!value.trim() || !vocabulary) return setSuggestions([]);
    setSuggestions(prefixSuggestions(filtered, value, 14));
  };
  const start = (record) => {
    setChain([record]);
    setQuery('');
    setSuggestions([]);
    setMessage('');
    setHint('');
  };
  const next = () => {
    if (!chain.length) return;
    const char = lastChar(chain[chain.length - 1]);
    if (!char) return setMessage('这一条没有可用的末字。');
    const candidates = chainCandidates(filtered, char, used);
    if (!candidates.length) return setMessage(`词库里没有以「${char}」开头的新词条了。`);
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    setChain((prev) => [...prev, picked]);
    setMessage('');
  };
  const reset = () => {
    setChain([]);
    setQuery('');
    setSuggestions([]);
    setMessage('');
    setHint('');
  };
  const changeCounty = (value) => {
    setCounty(value);
    setPlace('');
    reset();
  };
  const startFresh = () => {
    if (!query.trim()) return setHint('先输入一个词，再从候选里选一个起头。');
    if (!suggestions.length) return setHint('没有找到以这几个字开头的词条。');
    start(suggestions[0]);
  };

  return (
    <div className="page jielong-page">
      <QueryHero eyebrow="词语接龙" title="你说一个词，词库接下去" intro="沿上一条的末字，在词库里随机接下一条。" />

      <div className="container query-wrap">
        {!loaded && (
          <section className="load-panel">
            <div>
              <h2>载入词库</h2>
              <p>
                接龙需要完整词条库：{meta ? formatNumber(meta.counts.vocabulary) : '14,6109'} 条，
                压缩后约 {meta ? humanMB(meta.vocabulary.gzBytes) : '7.6 MB'}。载入一次后即可使用。
              </p>
            </div>
            <button type="button" className="btn btn-primary" onClick={load} disabled={status === 'loading'}>
              {status === 'loading' ? '正在载入…' : '载入词库'}
            </button>
          </section>
        )}

        {status === 'loading' && (
          <LoadingPanel title="正在载入词条库" description="八个分块并行读取，请稍候。" progress={progress.vocabulary} />
        )}
        {status === 'error' && <LoadingPanel progress={progress.vocabulary} onRetry={load} />}

        {loaded && (
          <>
            <section className="jielong-controls">
              <div className="query-options">
                <label className="select-field query-select">
                  <span>区县</span>
                  <select value={county} onChange={(event) => changeCounty(event.target.value)}>
                    <option value="">上海全境</option>
                    {counties.map((item) => (
                      <option key={item.value} value={item.value}>{item.label}（{formatNumber(item.count)}）</option>
                    ))}
                  </select>
                </label>
                <label className="select-field query-select">
                  <span>乡镇</span>
                  <select value={place} onChange={(event) => { setPlace(event.target.value); reset(); }} disabled={!county}>
                    <option value="">{county ? '该区县全部' : '先选区县'}</option>
                    {placeOptions.map((item) => (
                      <option key={item.value} value={item.value}>{item.value}（{formatNumber(item.count)}）</option>
                    ))}
                  </select>
                </label>
                <p className="search-meta">当前范围 {formatNumber(filtered.length)} 条</p>
              </div>
            </section>

            <section className="chain-starter">
              <label htmlFor="chain-input" className="chain-label">起一个头</label>
              <div className="chain-search">
                <Icon name="search" size={18} />
                <input
                  id="chain-input"
                  value={query}
                  onChange={(event) => updateQuery(event.target.value)}
                  onKeyDown={(event) => { if (event.key === 'Enter') startFresh(); }}
                  placeholder="输入一个词，如「上海」「落雨」"
                  autoComplete="off"
                />
                <button type="button" className="btn btn-primary btn-small" onClick={startFresh}>起头</button>
              </div>
              {hint && <p className="form-hint">{hint}</p>}
              {suggestions.length > 0 && (
                <div className="suggestion-list" role="listbox" aria-label="起头候选词">
                  {suggestions.map((record) => (
                    <button key={vocabularyKey(record)} type="button" className="suggestion" onClick={() => start(record)} role="option" aria-selected="false">
                      <span className="suggestion-word">{record.vocabulary}</span>
                      {record.place && <span className="suggestion-place">{record.place}</span>}
                      <Icon name="arrow" size={15} />
                    </button>
                  ))}
                </div>
              )}
            </section>

            {chain.length > 0 && (
              <section className="chain-section" aria-live="polite">
                <div className="chain-header">
                  <div>
                    <h2>这一条龙</h2>
                    <p>已接 {chain.length} 条 · 末字「{lastChar(chain[chain.length - 1])}」</p>
                  </div>
                  <button type="button" className="btn btn-ghost btn-small" onClick={reset}>
                    <Icon name="refresh" size={15} /> 重新开始
                  </button>
                </div>
                <div className="chain-list">
                  {chain.map((record, index) => (
                    <ChainCard key={`${vocabularyKey(record)}-${index}`} record={record} index={index} isLast={index === chain.length - 1} />
                  ))}
                  <div ref={endRef} />
                </div>
                <div className="chain-actions">
                  <button type="button" className="btn btn-primary" onClick={next}>
                    <Icon name="plus" size={16} /> 再接一条
                  </button>
                  <span className="chain-tip">沿末字随机取一条，不重复已接过的词条。</span>
                </div>
                {message && <p className="chain-message">{message}</p>}
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
