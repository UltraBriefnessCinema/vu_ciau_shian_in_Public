import { useCallback, useMemo, useState } from 'react';
import { humanMB, percent, cx, formatNumber } from '../lib/format';
import Icon from './Icon';

export function QueryHero({ eyebrow, title, intro, children }) {
  return (
    <section className="container query-hero">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      {intro && <p className="query-hero-intro">{intro}</p>}
      {children}
    </section>
  );
}

export function PageHeader({ eyebrow, title, intro, mark, aside }) {
  return (
    <header className="page-header">
      <div className="container page-header-inner">
        <div className="page-header-copy">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1 className="page-title">{title}</h1>
          {intro && <p className="page-intro">{intro}</p>}
        </div>
        {aside && <div className="page-header-aside">{aside}</div>}
        {mark && <span className="page-ghost" aria-hidden="true">{mark}</span>}
      </div>
    </header>
  );
}

export function SectionTitle({ eyebrow, title, note, action }) {
  return (
    <div className="section-title">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
        {note && <p className="section-note">{note}</p>}
      </div>
      {action && <div className="section-action">{action}</div>}
    </div>
  );
}

export function ProgressBar({ value, label }) {
  return (
    <div className="progress-wrap" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={value} aria-label={label}>
      <div className="progress-track">
        <span className="progress-value" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export function LoadingPanel({ title, description, progress, onRetry, compact = false }) {
  const status = progress?.status || 'idle';
  const pct = percent(progress?.loaded, progress?.total);
  if (status === 'error') {
    return (
      <div className={cx('state-panel', 'state-panel--error', compact && 'is-compact')}>
        <span className="state-icon"><Icon name="info" size={20} /></span>
        <div>
          <h3>数据载入失败</h3>
          <p>{progress?.error || '请检查网络后重试。'}</p>
          {onRetry && <button type="button" className="btn btn-ghost btn-small" onClick={onRetry}>重新载入</button>}
        </div>
      </div>
    );
  }
  if (status === 'idle') {
    return (
      <div className={cx('state-panel', compact && 'is-compact')}>
        <span className="state-icon"><Icon name="book" size={20} /></span>
        <div>
          <h3>{title || '尚未载入数据'}</h3>
          <p>{description}</p>
        </div>
      </div>
    );
  }
  return (
    <div className={cx('loading-panel', compact && 'is-compact')}>
      <div className="loading-head">
        <span className="loading-orbit" aria-hidden="true"><i /></span>
        <div>
          <h3>{title || '正在载入数据'}</h3>
          <p>{description}</p>
        </div>
        <span className="loading-percent">{pct}%</span>
      </div>
      <ProgressBar value={pct} label="数据载入进度" />
      <div className="loading-meta">
        <span>{humanMB(progress?.loaded)} / {humanMB(progress?.total)}</span>
        <span>{status === 'ready' ? '已就绪' : '首次载入后浏览器会缓存'}</span>
      </div>
    </div>
  );
}

export function EmptyState({ title, description, children }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon name="search" size={24} /></span>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {children}
    </div>
  );
}

export function Segmented({ options, value, onChange, ariaLabel }) {
  return (
    <div className="segmented" role="group" aria-label={ariaLabel}>
      {options.map((option) => (
        <button
          key={option.key}
          type="button"
          className={cx('segment', value === option.key && 'is-active')}
          onClick={() => onChange(option.key)}
          aria-pressed={value === option.key}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Chips({ options, value, onChange, allLabel = '全部', allValue = '', counts = true, className = '' }) {
  return (
    <div className={cx('chips', className)} role="group">
      {allLabel !== null && (
        <button type="button" className={cx('chip', value === allValue && 'is-active')} onClick={() => onChange(allValue)}>
          {allLabel}
        </button>
      )}
      {options.map((option) => {
        const key = typeof option === 'string' ? option : option.value;
        const label = typeof option === 'string' ? option : option.label;
        const count = typeof option === 'string' ? null : option.count;
        return (
          <button
            key={key}
            type="button"
            className={cx('chip', value === key && 'is-active')}
            onClick={() => onChange(key)}
          >
            <span>{label}</span>
            {counts && count != null && <small>{formatNumber(count)}</small>}
          </button>
        );
      })}
    </div>
  );
}

export function SearchField({
  value,
  onChange,
  onSubmit,
  placeholder,
  maxLength,
  buttonLabel = '查',
  disabled = false,
  loading = false,
  children,
}) {
  return (
    <form
      className="search-field"
      onSubmit={(event) => {
        event.preventDefault();
        if (!disabled) onSubmit?.();
      }}
    >
      <div className="search-input-wrap">
        <Icon name="search" size={18} className="search-input-icon" />
        <input
          className="search-input"
          type="search"
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          autoComplete="off"
          spellCheck="false"
          disabled={disabled}
          aria-label={placeholder}
        />
        {value && !disabled && (
          <button type="button" className="search-clear" onClick={() => onChange('')} aria-label="清空">
            <Icon name="close" size={15} />
          </button>
        )}
      </div>
      <button type="submit" className="btn btn-primary search-submit" disabled={disabled || loading}>
        {loading ? <span className="btn-spinner" aria-hidden="true" /> : <span>{buttonLabel}</span>}
      </button>
      {children}
    </form>
  );
}

export function Tag({ children, tone = 'pine', title }) {
  return <span className={cx('tag', `tag--${tone}`)} title={title}>{children}</span>;
}

export function Field({ label, children, mono = false, wide = false }) {
  if (children === null || children === undefined || children === '') return null;
  return (
    <div className={cx('field', wide && 'field--wide')}>
      <dt>{label}</dt>
      <dd className={mono ? 'mono' : undefined}>{children}</dd>
    </div>
  );
}

export function useExpandedKeys() {
  // mode = all 时，尚未载入的卡片也会保持展开；closed 记录其中被单独收起的卡片。
  const [state, setState] = useState(() => ({ mode: 'custom', open: new Set(), closed: new Set() }));

  const openAll = useCallback(() => setState({ mode: 'all', open: new Set(), closed: new Set() }), []);
  const closeAll = useCallback(() => setState({ mode: 'custom', open: new Set(), closed: new Set() }), []);
  const setOpen = useCallback((keys) => setState({ mode: 'custom', open: new Set(keys), closed: new Set() }), []);

  const api = useMemo(() => ({
    isOpen: (key) => (state.mode === 'all' ? !state.closed.has(key) : state.open.has(key)),
    toggle: (key) => setState((prev) => {
      if (prev.mode === 'all') {
        const closed = new Set(prev.closed);
        if (closed.has(key)) closed.delete(key); else closed.add(key);
        return { ...prev, closed };
      }
      const open = new Set(prev.open);
      if (open.has(key)) open.delete(key); else open.add(key);
      return { ...prev, open };
    }),
    openAll,
    closeAll,
    invert: (keys) => setState((prev) => {
      const nowOpen = (key) => (prev.mode === 'all' ? !prev.closed.has(key) : prev.open.has(key));
      return {
        mode: 'custom',
        open: new Set(keys.filter((key) => !nowOpen(key))),
        closed: new Set(),
      };
    }),
    setOpen,
  }), [state, openAll, closeAll, setOpen]);
  return api;
}

export function ExpandControls({ onOpenAll, onCloseAll, onInvert, disabled = false }) {
  return (
    <div className="expand-controls" role="group" aria-label="结果展开方式">
      <button type="button" className="expand-btn" onClick={onOpenAll} disabled={disabled}>全部展开</button>
      <button type="button" className="expand-btn" onClick={onCloseAll} disabled={disabled}>全部收拢</button>
      <button type="button" className="expand-btn" onClick={onInvert} disabled={disabled}>反选</button>
    </div>
  );
}

export function InfiniteSentinel({ sentinelRef, hasMore, shown, total }) {
  return (
    <div ref={sentinelRef} className="infinite-sentinel" aria-live="polite">
      {hasMore ? (
        <><span className="sentinel-dot" aria-hidden="true" />继续下滑，自动载入更多</>
      ) : total > 0 ? (
        `已显示全部 ${formatNumber(shown)} 条`
      ) : null}
    </div>
  );
}

export function DataNote({ children }) {
  return (
    <p className="data-note">
      <Icon name="info" size={15} />
      <span>{children}</span>
    </p>
  );
}
