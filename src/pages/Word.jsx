import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { searchDictionary, isHanText } from '../lib/search';
import { cardKey, DictionaryCard } from '../components/RecordCards';
import Icon from '../components/Icon';
import {
  EmptyState, ExpandControls, InfiniteSentinel, LoadingPanel, QueryHero, SearchField, Segmented, useExpandedKeys,
} from '../components/ui';
import { useDocumentTitle, useInfiniteScroll } from '../lib/hooks';
import { formatNumber } from '../lib/format';

const GROUP_PAGE = 12;

export default function Word() {
  useDocumentTitle('字音');
  const [searchParams, setSearchParams] = useSearchParams();
  const { meta, dictionary, progress, ensureDictionary } = useData();
  const qParam = searchParams.get('q') || '';
  const modeParam = searchParams.get('mode') === 'pinyin' ? 'pinyin' : 'han';

  const [query, setQuery] = useState(qParam);
  const [mode, setMode] = useState(modeParam);
  const [where, setWhere] = useState('');
  const [applied, setApplied] = useState(qParam ? { query: qParam, mode: modeParam, where: '' } : null);
  const [hint, setHint] = useState('');
  const [limits, setLimits] = useState({});
  const { isOpen, toggle, openAll, closeAll, invert } = useExpandedKeys();
  const lastUrlKey = useRef(`${qParam}|${modeParam}`);
  const sentinelRef = useRef(null);

  useEffect(() => {
    if (!qParam) return;
    const key = `${qParam}|${modeParam}`;
    if (lastUrlKey.current === key) return;
    lastUrlKey.current = key;
    setQuery(qParam);
    setMode(modeParam);
    setWhere('');
    setApplied({ query: qParam, mode: modeParam, where: '' });
  }, [qParam, modeParam]);

  useEffect(() => {
    setLimits({});
    closeAll();
  }, [applied, closeAll]);

  const whereOptions = useMemo(() => meta?.dictionary.where || [], [meta]);
  const result = useMemo(() => {
    if (!applied || !dictionary) return null;
    return searchDictionary(dictionary, applied);
  }, [applied, dictionary]);

  const shownCount = useMemo(() => {
    if (!result) return 0;
    return result.groups.reduce((sum, group) => sum + Math.min(group.list.length, limits[group.key] || GROUP_PAGE), 0);
  }, [result, limits]);

  const hasMore = Boolean(result && result.groups.some((group) => group.list.length > (limits[group.key] || GROUP_PAGE)));

  const loadMore = () => {
    if (!result) return;
    setLimits((prev) => {
      const next = { ...prev };
      for (const group of result.groups) next[group.key] = (prev[group.key] || GROUP_PAGE) + GROUP_PAGE;
      return next;
    });
  };
  useInfiniteScroll(sentinelRef, { hasMore, onLoad: loadMore, loadKey: shownCount });

  const allKeys = useMemo(() => {
    if (!result) return [];
    return [...new Set(result.groups.flatMap((group) => group.list.map((row) => cardKey('dictionary', row))))];
  }, [result]);

  const submit = () => {
    const value = query.trim();
    if (!value) return setHint('请输入要查的汉字或吴拼。');
    if (mode === 'han' && !isHanText(value)) return setHint('查汉字模式下只能输入汉字。');
    if (mode === 'pinyin' && !/^[0-9A-Za-z]+$/.test(value)) return setHint('查吴拼请只输入字母和数字，如 tsy3。');
    setHint('');
    setApplied({ query: value, mode, where });
    lastUrlKey.current = `${value}|${mode}`;
    setSearchParams(mode === 'pinyin' ? { q: value, mode: 'pinyin' } : { q: value });
  };
  const changeMode = (next) => {
    if (next === mode) return;
    setMode(next);
    setApplied(null);
    setQuery('');
    lastUrlKey.current = '';
    setSearchParams({});
    setHint('');
  };
  const changeWhere = (next) => {
    setWhere(next);
    setApplied((current) => (current ? { ...current, where: next } : current));
  };
  const clearSearch = () => {
    setQuery('');
    setApplied(null);
    setHint('');
    lastUrlKey.current = '';
    setSearchParams({});
  };
  const status = progress.dictionary.status;

  return (
    <div className="page query-page">
      <QueryHero
        eyebrow="字音检索"
        title="查一个字，听一方音"
        intro="输入汉字或吴拼，可一次查多个汉字。"
      />

      <div className="container query-wrap">
        <div className="query-sticky">
          <div className="query-box">
            <div className="query-tabs">
              <Segmented
                ariaLabel="检索方式"
                value={mode}
                onChange={changeMode}
                options={[{ key: 'han', label: '查汉字' }, { key: 'pinyin', label: '查吴拼' }]}
              />
            </div>
            <SearchField
              value={query}
              onChange={(value) => { setQuery(value); setHint(''); }}
              onSubmit={submit}
              placeholder={mode === 'han' ? '输入汉字' : '输入吴拼，如 tsy3'}
              maxLength={9}
              loading={status === 'loading'}
              disabled={status === 'error'}
            />
            {hint && <p className="form-hint">{hint}</p>}
          </div>

          {applied && result && result.count > 0 && (
            <div className="results-toolbar results-toolbar--sticky">
              <div className="results-summary">
                <span className="results-query">「{applied.query}」{applied.where || '上海全境'}</span>
                <span>共 <strong>{formatNumber(result.count)}</strong> 条 · 已显示 {formatNumber(shownCount)}</span>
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
            <span>方言点</span>
            <select value={where} onChange={(event) => changeWhere(event.target.value)}>
              <option value="">上海全境</option>
              {whereOptions.map((item) => (
                <option key={item.value} value={item.value}>{item.value}（{formatNumber(item.count)}）</option>
              ))}
            </select>
          </label>
          <p className="query-meta">
            字音库 {meta ? formatNumber(meta.counts.dictionary) : '—'} 条
            <span className={status === 'ready' ? 'is-ok' : ''}>
              {status === 'ready' ? '已就绪' : status === 'loading' ? '载入中' : status === 'error' ? '载入失败' : '载入中'}
            </span>
          </p>
        </div>

        {status === 'error' && (
          <LoadingPanel progress={progress.dictionary} onRetry={() => ensureDictionary().catch(() => {})} />
        )}

        {applied ? (
          <section className="results-section" aria-live="polite">
            <h2 className="section-heading">检索结果</h2>

            {!dictionary ? (
              <LoadingPanel
                title="正在载入字音库"
                description="首次进入需要读取约 0.5 MB 的压缩数据。"
                progress={progress.dictionary}
                onRetry={() => ensureDictionary().catch(() => {})}
              />
            ) : result && result.count === 0 ? (
              <EmptyState
                title="没有查到结果"
                description={applied.mode === 'han' ? '换一个汉字，或把方言点切回「上海全境」再试。' : '吴拼需要与库中写法一致。'}
              >
                <button type="button" className="btn btn-ghost btn-small" onClick={clearSearch}>重新检索</button>
              </EmptyState>
            ) : result ? (
              <div className="result-groups">
                {result.groups.map((group) => {
                  const limit = limits[group.key] || GROUP_PAGE;
                  return (
                    <div className="result-group" key={group.key}>
                      {result.groups.length > 1 && (
                        <div className="group-heading">
                          <span className="group-char">{group.key}</span>
                          <span className="group-count">{formatNumber(group.count)} 条</span>
                        </div>
                      )}
                      {group.count === 0 ? (
                        <p className="group-empty">「{group.key}」没有收录。</p>
                      ) : (
                        <div className="record-grid record-grid--2">
                          {group.list.slice(0, limit).map((row) => {
                            const key = cardKey('dictionary', row);
                            return <DictionaryCard key={key} row={row} expanded={isOpen(key)} onToggle={() => toggle(key)} preview />;
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : null}

            {result && result.count > 0 && (
              <InfiniteSentinel sentinelRef={sentinelRef} hasMore={hasMore} shown={shownCount} total={result.count} />
            )}
          </section>
        ) : (
          <p className="query-empty">输入汉字或吴拼，按「查询」开始检索。</p>
        )}
      </div>
    </div>
  );
}
