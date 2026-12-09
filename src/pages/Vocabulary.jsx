import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { searchVocabulary, VOCABULARY_FIELDS } from '../lib/search';
import { cardKey, VocabularyCard } from '../components/RecordCards';
import Icon from '../components/Icon';
import {
  EmptyState, ExpandControls, InfiniteSentinel, LoadingPanel, QueryHero, SearchField, Segmented, useExpandedKeys,
} from '../components/ui';
import { useDocumentTitle, useInfiniteScroll } from '../lib/hooks';
import { humanMB, formatNumber } from '../lib/format';

const PAGE_SIZE = 20;

export default function Vocabulary() {
  useDocumentTitle('词条');
  const [searchParams, setSearchParams] = useSearchParams();
  const { meta, vocabulary, progress, ensureVocabulary, bootError } = useData();
  const qParam = searchParams.get('q') || '';
  const fieldParam = searchParams.get('field') || 'vocabulary';

  const [query, setQuery] = useState(qParam);
  const [field, setField] = useState(VOCABULARY_FIELDS.some((f) => f.key === fieldParam) ? fieldParam : 'vocabulary');
  const [county, setCounty] = useState('');
  const [place, setPlace] = useState('');
  const [sort, setSort] = useState('default');
  const [applied, setApplied] = useState(null);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [hint, setHint] = useState('');
  const { isOpen, toggle, openAll, closeAll, invert } = useExpandedKeys();
  const lastUrlKey = useRef('');
  const sentinelRef = useRef(null);
  const status = progress.vocabulary.status;

  const counties = useMemo(() => (meta?.vocabulary.counties || []).filter((item) => item.code), [meta]);
  const placeOptions = useMemo(() => (meta?.vocabulary.places || []).filter((item) => item.county === county), [meta, county]);

  const runSearch = async () => {
    const value = query.trim();
    if (!value) return setHint('请输入要查的词条、原条目或释义。');
    if (!meta) return setHint('数据索引正在载入，请稍候再试。');
    setHint('');
    setApplied({ query: value, field, county, place, sort });
    setLimit(PAGE_SIZE);
    closeAll();
    lastUrlKey.current = `${value}|${field}`;
    setSearchParams({ q: value, ...(field !== 'vocabulary' ? { field } : {}) });
    try {
      await ensureVocabulary();
    } catch {
      /* progress 展示错误 */
    }
  };

  useEffect(() => {
    if (!qParam) return;
    const key = `${qParam}|${fieldParam}`;
    if (lastUrlKey.current !== key) {
      lastUrlKey.current = key;
      const nextField = VOCABULARY_FIELDS.some((f) => f.key === fieldParam) ? fieldParam : 'vocabulary';
      setQuery(qParam);
      setField(nextField);
      setApplied({ query: qParam, field: nextField, county: '', place: '', sort: 'default' });
      setLimit(PAGE_SIZE);
      closeAll();
    }
    if (meta) ensureVocabulary().catch(() => {});
  }, [qParam, fieldParam, ensureVocabulary, meta, closeAll]);

  const results = useMemo(() => {
    if (!applied || !vocabulary) return null;
    return searchVocabulary(vocabulary, applied);
  }, [applied, vocabulary]);

  const shownCount = results ? Math.min(limit, results.length) : 0;
  const hasMore = Boolean(results && limit < results.length);
  useInfiniteScroll(sentinelRef, {
    hasMore,
    onLoad: () => setLimit((n) => (results ? Math.min(n + PAGE_SIZE, results.length) : n)),
    loadKey: limit,
  });

  const allKeys = useMemo(() => {
    if (!results) return [];
    return [...new Set(results.map((row) => cardKey('vocabulary', row)))];
  }, [results]);

  const changeField = (next) => {
    setField(next);
    if (applied) { setApplied((current) => ({ ...current, field: next })); closeAll(); }
  };
  const changeCounty = (next) => {
    setCounty(next);
    setPlace('');
    if (applied) { setApplied((current) => ({ ...current, county: next, place: '' })); closeAll(); setLimit(PAGE_SIZE); }
  };
  const changePlace = (next) => {
    setPlace(next);
    if (applied) { setApplied((current) => ({ ...current, place: next })); closeAll(); setLimit(PAGE_SIZE); }
  };
  const changeSort = (next) => {
    setSort(next);
    if (applied) setApplied((current) => ({ ...current, sort: next }));
  };
  const clearSearch = () => {
    setQuery('');
    setApplied(null);
    setHint('');
    lastUrlKey.current = '';
    setSearchParams({});
  };

  return (
    <div className="page query-page">
      <QueryHero eyebrow="词条检索" title="寻一个词，问一方水土" intro="按词条、原条目或释义检索，可选定区县与乡镇。" />

      <div className="container query-wrap">
        <div className="query-sticky">
          <div className="query-box">
            <div className="query-tabs">
              <Segmented
                ariaLabel="检索字段"
                value={field}
                onChange={changeField}
                options={VOCABULARY_FIELDS.map((item) => ({ key: item.key, label: item.label }))}
              />
            </div>
            <SearchField
              value={query}
              onChange={(value) => { setQuery(value); setHint(''); }}
              onSubmit={runSearch}
              placeholder={field === 'explanation' ? '输入释义关键词' : field === 'originalEntry' ? '输入原条目' : '输入词条'}
              maxLength={40}
              loading={status === 'loading'}
              disabled={status === 'error'}
            />
            {hint && <p className="form-hint">{hint}</p>}
          </div>

          {applied && results && results.length > 0 && (
            <div className="results-toolbar results-toolbar--sticky">
              <div className="results-summary">
                <span className="results-query">「{applied.query}」{applied.place || counties.find((c) => c.code === applied.county)?.label || '上海全境'}</span>
                <span>共 <strong>{formatNumber(results.length)}</strong> 条 · 已显示 {formatNumber(shownCount)}</span>
              </div>
              <div className="results-actions">
                <ExpandControls
                  onOpenAll={openAll}
                  onCloseAll={closeAll}
                  onInvert={() => invert(allKeys)}
                  disabled={!allKeys.length}
                />
                <button type="button" className="btn btn-ghost btn-small results-clear" onClick={clearSearch}>
                  <Icon name="close" size={15} /> 清空
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="query-options query-options--below">
          <label className="select-field query-select">
            <span>区县</span>
            <select value={county} onChange={(event) => changeCounty(event.target.value)}>
              <option value="">上海全境</option>
              {counties.map((item) => (
                <option key={item.code} value={item.code}>{item.label}（{formatNumber(item.count)}）</option>
              ))}
            </select>
          </label>
          <label className="select-field query-select">
            <span>乡镇</span>
            <select value={place} onChange={(event) => changePlace(event.target.value)} disabled={!county}>
              <option value="">{county ? '该区县全部' : '先选区县'}</option>
              {placeOptions.map((item) => (
                <option key={item.value} value={item.value}>{item.value}（{formatNumber(item.count)}）</option>
              ))}
            </select>
          </label>
          {applied && (
            <label className="select-field query-select">
              <span>排序</span>
              <select value={sort} onChange={(event) => changeSort(event.target.value)}>
                <option value="default">词库原序</option>
                <option value="pinyin">按首字拼音</option>
              </select>
            </label>
          )}
          <p className="query-meta">
            词条库 {meta ? formatNumber(meta.counts.vocabulary) : '—'} 条 · 约 {meta ? humanMB(meta.vocabulary.gzBytes) : '7.6 MB'}
            <span className={status === 'ready' ? 'is-ok' : ''}>
              {status === 'ready' ? '已就绪' : status === 'loading' ? '载入中' : '按需载入'}
            </span>
          </p>
        </div>

        {status === 'loading' && (
          <LoadingPanel title="正在载入词条库" description="首次检索需要读取八个分块，之后本次会话即时检索。" progress={progress.vocabulary} />
        )}
        {status === 'error' && (
          <LoadingPanel progress={progress.vocabulary} onRetry={() => ensureVocabulary().catch(() => {})} />
        )}
        {bootError && <p className="form-hint">{bootError}</p>}

        {applied && vocabulary ? (
          <section className="results-section" aria-live="polite">
            <h2 className="section-heading">检索结果</h2>
            {results && results.length === 0 ? (
              <EmptyState title="没有查到结果" description="换一个关键词，或把区县切回「上海全境」再试。">
                <button type="button" className="btn btn-ghost btn-small" onClick={clearSearch}>重新检索</button>
              </EmptyState>
            ) : (
              <>
                <div className="record-grid record-grid--2">
                  {results?.slice(0, limit).map((row) => {
                    const key = cardKey('vocabulary', row);
                    return <VocabularyCard key={key} row={row} expanded={isOpen(key)} onToggle={() => toggle(key)} preview />;
                  })}
                </div>
                {results && results.length > 0 && (
                  <InfiniteSentinel sentinelRef={sentinelRef} hasMore={hasMore} shown={shownCount} total={results.length} />
                )}
              </>
            )}
          </section>
        ) : !applied ? (
          <p className="query-empty">输入词条、原条目或释义，按「查询」开始检索。</p>
        ) : null}
      </div>
    </div>
  );
}
