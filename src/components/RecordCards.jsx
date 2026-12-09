import { Field, Tag } from './ui';
import Icon from './Icon';
import { truncate, cx } from '../lib/format';

function splitWord(word) {
  const value = String(word || '');
  const match = /^(.+?)\((.+)\)$/.exec(value);
  if (match) return { main: match[1], alt: match[2] };
  return { main: value, alt: '' };
}

export function DictionaryCard({ row, expanded, onToggle, preview = false }) {
  const { main, alt } = splitWord(row.word);
  return (
    <article className={cx('record-card', 'dictionary-card', expanded && 'is-open')}>
      <button type="button" className="card-head" onClick={onToggle} aria-expanded={expanded}>
        <span className="card-head-main">
          <span className="card-glyph" lang="zh">{main}</span>
          {alt && <span className="card-glyph-alt" lang="zh">{alt}</span>}
          <span className="card-tags">
            <Tag>{row.where}</Tag>
            {row.tone ? <Tag tone="clay">调 {row.tone}</Tag> : null}
          </span>
        </span>
        <span className="card-chevron" aria-hidden="true"><Icon name="chevron" size={18} /></span>
      </button>
      {preview && !expanded && row.mean && <p className="card-preview">{truncate(row.mean, 56)}</p>}
      {row.pinYin && (
        <div className="card-pinyin">
          <span className="field-label">拼音</span>
          <span className="ipa">{row.pinYin}</span>
        </div>
      )}
      {expanded && (
        <div className="card-body">
          <dl className="field-list">
            <Field label="释义" wide>{row.mean || '—'}</Field>
            {row.pinYinRadical && <Field label="声韵" mono>{row.pinYinRadical}</Field>}
            {row.Pronunciation && <Field label="语音" wide>{row.Pronunciation}</Field>}
          </dl>
        </div>
      )}
    </article>
  );
}

export function VocabularyCard({ row, expanded, onToggle, preview = false }) {
  const original = row.originalEntry || row.vocabulary || '';
  const hasOriginal = original && original !== row.vocabulary;
  return (
    <article className={cx('record-card', 'vocabulary-card', expanded && 'is-open')}>
      <button type="button" className="card-head" onClick={onToggle} aria-expanded={expanded}>
        <span className="card-head-main">
          <span className="card-title" lang="zh">{row.vocabulary}</span>
          <span className="card-tags">
            {row.place && <Tag>{row.place}</Tag>}
            {row.whichCounty === 'comprehensive_search' && <Tag tone="clay">综合</Tag>}
          </span>
        </span>
        <span className="card-chevron" aria-hidden="true"><Icon name="chevron" size={18} /></span>
      </button>
      {preview && !expanded && row.explanation && <p className="card-preview">{truncate(row.explanation, 72)}</p>}
      {expanded && (
        <div className="card-body">
          <dl className="field-list">
            {hasOriginal && <Field label="原条目">{original}</Field>}
            <Field label="分类">{row.fenlei}</Field>
            <Field label="释义" wide>{row.explanation || '—'}</Field>
            <Field label="出处">{row.source}</Field>
            {row.location && <Field label="片区">{row.location}</Field>}
            <Field label="吴拼" mono>{row.wupin}</Field>
            <Field label="音标" mono>{row.pinYin}</Field>
            <Field label="例句" wide>{row.example}</Field>
          </dl>
        </div>
      )}
    </article>
  );
}

export function JindaiCard({ row, expanded, onToggle, preview = false }) {
  return (
    <article className={cx('record-card', 'jindai-card', expanded && 'is-open')}>
      <button type="button" className="card-head" onClick={onToggle} aria-expanded={expanded}>
        <span className="card-head-main">
          <span className="card-title jindai-hanzi" lang="zh">{row.hanzi || row.text}</span>
          <span className="card-french" lang="fr">{row.text}</span>
          <span className="card-tags">
            {row.page ? <Tag tone="clay">第 {row.page} 页</Tag> : null}
            {row.han_correct && <Tag>校</Tag>}
          </span>
        </span>
        <span className="card-chevron" aria-hidden="true"><Icon name="chevron" size={18} /></span>
      </button>
      {preview && !expanded && (row.madarian || row.explanation) && (
        <p className="card-preview">{truncate(row.madarian || row.explanation, 64)}</p>
      )}
      {expanded && (
        <div className="card-body">
          <dl className="field-list">
            <Field label="法文条目" mono>{row.text}</Field>
            <Field label="沪文纠正">{row.han_correct}</Field>
            <Field label="词性" mono>{row.verb}</Field>
            <Field label="法文释义" wide lang="fr">{row.explanation}</Field>
            <Field label="国文" wide>{row.madarian}</Field>
            <Field label="罗马拼音" mono>{row.romen}</Field>
            <Field label="拼音校正" mono>{row.ro_correct}</Field>
            <Field label="校正说明" wide>{row.description}</Field>
          </dl>
        </div>
      )}
    </article>
  );
}

export function cardKey(kind, row) {
  if (kind === 'dictionary') return `${row.word}|${row.where}|${row.pinYin}|${row.tone}`;
  if (kind === 'jindai') return `${row.hanzi}|${row.text}|${row.page}|${row.madarian}`;
  return `${row.vocabulary}|${row.place}|${row.source}|${row.originalEntry}`;
}
