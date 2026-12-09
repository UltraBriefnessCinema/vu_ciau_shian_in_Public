import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { loadJson, loadJsonl } from '../lib/data';

const DataContext = createContext(null);

const idle = { status: 'idle', loaded: 0, total: 0, error: '' };
const initialProgress = { dictionary: { ...idle }, vocabulary: { ...idle }, jindai: { ...idle } };

export function DataProvider({ children }) {
  const [meta, setMeta] = useState(null);
  const [toneMaps, setToneMaps] = useState(null);
  const [about, setAbout] = useState(null);
  const [bootError, setBootError] = useState('');
  const [dictionary, setDictionary] = useState(null);
  const [vocabulary, setVocabulary] = useState(null);
  const [jindai, setJindai] = useState(null);
  const [progress, setProgress] = useState(initialProgress);

  const dictionaryRef = useRef(null);
  const vocabularyRef = useRef(null);
  const jindaiRef = useRef(null);
  const inflight = useRef({});

  const patch = useCallback((key, next) => {
    setProgress((prev) => ({ ...prev, [key]: { ...prev[key], ...next } }));
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [m, t, a] = await Promise.all([
          loadJson('meta.json'),
          loadJson('tone-maps.json'),
          loadJson('about.json'),
        ]);
        if (!alive) return;
        setMeta(m);
        setToneMaps(t);
        setAbout(a);
      } catch (error) {
        if (alive) setBootError(error.message || '数据索引载入失败');
      }
    })();
    return () => { alive = false; };
  }, []);

  const ensureDictionary = useCallback(async () => {
    if (dictionaryRef.current) return dictionaryRef.current;
    if (inflight.current.dictionary) return inflight.current.dictionary;
    if (!meta) throw new Error('数据索引尚未就绪，请稍候再试。');
    patch('dictionary', { status: 'loading', loaded: 0, total: meta.dictionary.gzBytes || meta.dictionary.bytes, error: '' });
    const promise = loadJsonl(meta.dictionary.file, {
      gzName: meta.dictionary.gz,
      version: meta.dataVersion,
      onBytes: (n) => setProgress((prev) => ({
        ...prev,
        dictionary: { ...prev.dictionary, loaded: prev.dictionary.loaded + n },
      })),
    })
      .then((rows) => {
        dictionaryRef.current = rows;
        setDictionary(rows);
        patch('dictionary', { status: 'ready', loaded: 1, total: 1 });
        return rows;
      })
      .catch((error) => {
        patch('dictionary', { status: 'error', error: error.message });
        throw error;
      })
      .finally(() => { inflight.current.dictionary = null; });
    inflight.current.dictionary = promise;
    return promise;
  }, [meta, patch]);

  const ensureVocabulary = useCallback(async () => {
    if (vocabularyRef.current) return vocabularyRef.current;
    if (inflight.current.vocabulary) return inflight.current.vocabulary;
    if (!meta) throw new Error('数据索引尚未就绪，请稍候再试。');
    const total = meta.vocabulary.gzBytes || meta.vocabulary.bytes;
    patch('vocabulary', { status: 'loading', loaded: 0, total, error: '' });
    let received = 0;
    const promise = Promise.all(meta.vocabulary.chunks.map((chunk) =>
      loadJsonl(chunk.file, {
        gzName: chunk.gz,
        version: meta.dataVersion,
        onBytes: (n) => {
          received += n;
          setProgress((prev) => ({
            ...prev,
            vocabulary: { ...prev.vocabulary, loaded: received },
          }));
        },
      }),
    ))
      .then((chunks) => {
        patch('vocabulary', { status: 'loading', loaded: total, total });
        const rows = [];
        for (const chunk of chunks) {
          for (const row of chunk) {
            row.__i = rows.length;
            rows.push(row);
          }
        }
        vocabularyRef.current = rows;
        setVocabulary(rows);
        patch('vocabulary', { status: 'ready', loaded: 1, total: 1 });
        return rows;
      })
      .catch((error) => {
        patch('vocabulary', { status: 'error', error: error.message });
        throw error;
      })
      .finally(() => { inflight.current.vocabulary = null; });
    inflight.current.vocabulary = promise;
    return promise;
  }, [meta, patch]);

  const ensureJindai = useCallback(async () => {
    if (jindaiRef.current) return jindaiRef.current;
    if (inflight.current.jindai) return inflight.current.jindai;
    if (!meta) throw new Error('数据索引尚未就绪，请稍候再试。');
    patch('jindai', { status: 'loading', loaded: 0, total: meta.jindai.gzBytes || meta.jindai.bytes, error: '' });
    const promise = loadJsonl(meta.jindai.file, {
      gzName: meta.jindai.gz,
      version: meta.dataVersion,
      onBytes: (n) => setProgress((prev) => ({
        ...prev,
        jindai: { ...prev.jindai, loaded: prev.jindai.loaded + n },
      })),
    })
      .then((rows) => {
        jindaiRef.current = rows;
        setJindai(rows);
        patch('jindai', { status: 'ready', loaded: 1, total: 1 });
        return rows;
      })
      .catch((error) => {
        patch('jindai', { status: 'error', error: error.message });
        throw error;
      })
      .finally(() => { inflight.current.jindai = null; });
    inflight.current.jindai = promise;
    return promise;
  }, [meta, patch]);

  // 字音库很小，索引就绪后直接预载。
  useEffect(() => {
    if (meta) ensureDictionary().catch(() => {});
  }, [meta, ensureDictionary]);

  const value = useMemo(() => ({
    meta,
    toneMaps,
    about,
    bootError,
    dictionary,
    vocabulary,
    jindai,
    progress,
    ensureDictionary,
    ensureVocabulary,
    ensureJindai,
  }), [meta, toneMaps, about, bootError, dictionary, vocabulary, jindai, progress, ensureDictionary, ensureVocabulary, ensureJindai]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData 必须在 DataProvider 内使用');
  return context;
}
