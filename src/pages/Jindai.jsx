import { useEffect, useMemo, useRef, useState } from 'react';
import { useData } from '../context/DataContext';
import { searchJindai, JINDAI_FIELDS } from '../lib/search';
import { cardKey, JindaiCard } from '../components/RecordCards';
import Icon from '../components/Icon';
import {
  EmptyState, InfiniteSentinel, LoadingPanel, QueryHero, SearchField, Segmented, useExpandedKeys,
} from '../components/ui';
import { useDocumentTitle, useInfiniteScroll } from '../lib/hooks';
import { humanMB, formatNumber } from '../lib/format';

const PAGE_SIZE = 18;

export default function Jindai() {
  useDocumentTitle('晚清上海话词汇库');
  const { meta, jindai, progress, ensureJindai } = useData();
  const [query, setQuery] = useState('');
  const [field, setField] = useState('text');
  const [applied, setApplied] = useState(null);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [hint, setHint] = useState('');
  const { isOpen, toggle, closeAll } = useExpandedKeys();
  const sentinelRef = useRef(null);
  const status = progress.jindai.status;

  useEffect(() => { ensureJindai().catch(() => {}); }, [ensureJindai]);

  const results = useMemo(() => {
    if (!applied || !jindai) return null;
    return searchJindai(jindai, applied);
  }, [applied, jindai]);

  const shownCount = results ? Math.min(limit, results.length) : 0;
  const hasMore = Boolean(results && limit < results.length);
  useInfiniteScroll(sentinelRef, {
    hasMore,
    onLoad: () => setLimit((n) => (results ? Math.min(n + PAGE_SIZE, results.length) : n)),
    loadKey: limit,
  });

  const submit = () => {
    const value = query.trim();
    if (!value) return setHint('请输入要查的法文、上海话或普通话词语。');
    setHint('');
    setApplied({ query: value, field });
    setLimit(PAGE_SIZE);
    closeAll();
  };
  const changeField = (next) => {
    setField(next);
    if (applied) { setApplied((current) => ({ ...current, field: next })); setLimit(PAGE_SIZE); closeAll(); }
  };
  const clear = () => { setQuery(''); setApplied(null); setHint(''); };

  return (
    <div className="page query-page">
      <QueryHero
        eyebrow="晚清上海话 · 1905"
        title="一百二十年前，上海人哪能讲"
        intro="《法华字汇》全库检索：可查法文，也可用近代上海方言、普通话反查。"
      />

      <div className="container query-wrap">
        <div className="query-box">
          <div className="query-tabs">
            <Segmented
              ariaLabel="检索字段"
              value={field}
              onChange={changeField}
              options={JINDAI_FIELDS.map((item) => ({ key: item.key, label: item.label }))}
            />
          </div>
          <SearchField
            value={query}
            onChange={(value) => { setQuery(value); setHint(''); }}
            onSubmit={submit}
            placeholder={field === 'text' ? '输入法文词条' : field === 'hanzi' ? '输入旧时写法' : '输入普通话释义'}
            maxLength={40}
            loading={status === 'loading'}
            disabled={status === 'error'}
          />
          {hint && <p className="form-hint">{hint}</p>}
          <p className="search-guide">
            <Icon name="info" size={15} />
            <span>可查法文；若手头只有今音或普通话，也可切到「近代上海方言」「普通话」反查。</span>
          </p>
          <div className="query-options">
            <p className="query-meta">
              晚清词库 {meta ? formatNumber(meta.counts.jindai) : '—'} 条 · 1905《法华字汇》 · {meta ? humanMB(meta.jindai.gzBytes) : '1.1 MB'}
              <span className={status === 'ready' ? 'is-ok' : ''}>
                {status === 'ready' ? '已就绪' : status === 'loading' ? '载入中' : '按需载入'}
              </span>
            </p>
          </div>
        </div>

        {status === 'loading' && <LoadingPanel title="正在载入晚清词库" description="首次使用需读取约 1 MB 的压缩数据。" progress={progress.jindai} />}
        {status === 'error' && <LoadingPanel progress={progress.jindai} onRetry={() => ensureJindai().catch(() => {})} />}

        {applied ? (
          <section className="results-section" aria-live="polite">
            <div className="results-toolbar">
              <div>
                <h2>检索结果</h2>
                <p>「{applied.query}」共 <strong>{formatNumber(results?.length)}</strong> 条{results && results.length > 0 ? ` · 已显示 ${formatNumber(shownCount)}` : ''}</p>
              </div>
              <button type="button" className="btn btn-ghost btn-small" onClick={clear}>
                <Icon name="close" size={15} /> 清空
              </button>
            </div>
            {!jindai ? (
              <LoadingPanel progress={progress.jindai} />
            ) : results && results.length === 0 ? (
              <EmptyState title="没有查到结果" description="原书旧字形较多，试试更短的关键词或繁体写法。">
                <button type="button" className="btn btn-ghost btn-small" onClick={clear}>重新检索</button>
              </EmptyState>
            ) : (
              <>
                <div className="record-grid record-grid--2">
                  {results?.slice(0, limit).map((row) => {
                    const key = cardKey('jindai', row);
                    return <JindaiCard key={key} row={row} expanded={isOpen(key)} onToggle={() => toggle(key)} preview />;
                  })}
                </div>
                {results && results.length > 0 && (
                  <InfiniteSentinel sentinelRef={sentinelRef} hasMore={hasMore} shown={shownCount} total={results.length} />
                )}
              </>
            )}
          </section>
        ) : (
          <p className="query-empty">输入法文、旧时上海话或普通话，按「查询」开始检索。</p>
        )}
      </div>
    </div>
  );
}
