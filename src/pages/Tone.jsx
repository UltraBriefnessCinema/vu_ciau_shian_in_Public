import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { generateToneSandhi, TONE_REGIONS } from '../lib/tone';
import Icon from '../components/Icon';
import { EmptyState, LoadingPanel, QueryHero } from '../components/ui';
import { useDocumentTitle } from '../lib/hooks';
import { cx } from '../lib/format';

const examples = ['上海', '松江', '学堂', '落雨'];

export default function Tone() {
  useDocumentTitle('变调生成');
  const { dictionary, toneMaps, progress, ensureDictionary } = useData();
  const [searchParams, setSearchParams] = useSearchParams();
  const qParam = searchParams.get('q') || '';
  const autoRef = useRef('');
  const [text, setText] = useState(qParam);
  const [region, setRegion] = useState('all');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [hint, setHint] = useState('');
  const ready = Boolean(dictionary && toneMaps);
  const status = progress.dictionary.status;

  const groups = useMemo(() => {
    if (!result?.results?.length) return [];
    const map = new Map();
    for (const item of result.results) {
      if (!map.has(item.address)) map.set(item.address, []);
      map.get(item.address).push(item);
    }
    return [...map.entries()];
  }, [result]);

  const generate = (value = text) => {
    const input = value.trim();
    setHint('');
    if (!input) return setHint('请输入一个二字或三字词语。');
    const chars = [...input.replace(/\s+/g, '')];
    if (chars.length !== 2 && chars.length !== 3) return setHint('目前只支持二字词与三字词。');
    if (!ready) return setHint('字音库尚未就绪，请稍候。');
    autoRef.current = input;
    setSearchParams({ q: input }, { replace: true });
    const next = generateToneSandhi({ text: input, region, dictionary, maps: toneMaps });
    setResult(next);
    setError(next.error || '');
  };

  useEffect(() => {
    if (!qParam || !ready) return;
    if (autoRef.current === qParam) return;
    autoRef.current = qParam;
    setText(qParam);
    const next = generateToneSandhi({ text: qParam, region, dictionary, maps: toneMaps });
    setResult(next);
    setError(next.error || '');
  }, [qParam, ready, dictionary, toneMaps, region]);

  const chooseRegion = (key) => {
    setRegion(key);
    setResult(null);
    setError('');
  };
  const chooseExample = (value) => {
    setText(value);
    generate(value);
  };
  const clear = () => {
    setText('');
    setResult(null);
    setError('');
    setHint('');
    autoRef.current = '';
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="page tone-page">
      <QueryHero eyebrow="变调生成" title="两个字放在一道，调子会变" intro="按松江、奉贤、崇明的广用式规则推演连读调值。" />

      <div className="container query-wrap">
        <section className="tone-workbench tone-workbench--simple">
          <div className="tone-input-side">
            <label className="tone-label" htmlFor="tone-input">词语</label>
            <div className="tone-input-wrap">
              <input
                id="tone-input"
                className="tone-input"
                value={text}
                onChange={(event) => { setText(event.target.value); setResult(null); setError(''); setHint(''); }}
                onKeyDown={(event) => { if (event.key === 'Enter') generate(); }}
                placeholder="例如：上海"
                maxLength={3}
                disabled={status === 'error'}
              />
              <span className="tone-count">{text.replace(/\s+/g, '').length}/3</span>
            </div>
            <div className="tone-examples">
              {examples.map((example) => (
                <button key={example} type="button" className="chip" onClick={() => chooseExample(example)}>{example}</button>
              ))}
              {text && <button type="button" className="text-btn" onClick={clear}>清空</button>}
            </div>
          </div>

          <div className="tone-region-side">
            <span className="tone-label">规则</span>
            <div className="tone-regions">
              {TONE_REGIONS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={cx('tone-region', region === item.key && 'is-active')}
                  onClick={() => chooseRegion(item.key)}
                  aria-pressed={region === item.key}
                >
                  <strong>{item.label}</strong>
                  <small>{item.hint}</small>
                </button>
              ))}
            </div>
            <button type="button" className="btn btn-primary tone-submit" onClick={() => generate()} disabled={!ready}>
              <Icon name="spark" size={17} /> 生成调值
            </button>
          </div>
        </section>

        {status === 'loading' && !dictionary && (
          <LoadingPanel title="正在载入字音库" description="字音库载入后即可生成调值。" progress={progress.dictionary} />
        )}
        {status === 'error' && (
          <LoadingPanel progress={progress.dictionary} onRetry={() => ensureDictionary().catch(() => {})} />
        )}

        {hint && <p className="form-hint">{hint}</p>}
        {error && (
          <EmptyState title="暂时生成不了" description={error}>
            <button type="button" className="btn btn-ghost btn-small" onClick={clear}>重新输入</button>
          </EmptyState>
        )}

        {result && !result.error && (
          <section className="tone-results" aria-live="polite">
            <div className="results-toolbar">
              <div>
                <h2>调值</h2>
                <p>「{text.trim()}」共 {result.results.length} 种 · {groups.length} 处方言点</p>
              </div>
              <button type="button" className="btn btn-ghost btn-small" onClick={clear}>
                <Icon name="close" size={15} /> 清空
              </button>
            </div>
            {result.note && <p className="tone-note">{result.note}</p>}
            <div className="tone-result-groups">
              {groups.map(([address, items]) => (
                <section key={address} className="tone-group">
                  <header className="tone-group-head">
                    <h3>{address}</h3>
                    <span>{items.length} 种</span>
                  </header>
                  <div className="tone-result-list">
                    {items.map((item, index) => (
                      <div className="tone-result" key={`${item.address}-${item.tone}-${index}`}>
                        <span className="tone-value">{item.tone}</span>
                        <span className="tone-source">原调 <span className="tone-source-value">{item.source}</span></span>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </section>
        )}

        <p className="tone-help">
          变调为广用式推演，实际读音随语境变化；三字变调目前仅收录松江城厢镇。
        </p>
      </div>
    </div>
  );
}
