import { useEffect, useRef } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · 沪郊乡音辞典` : '沪郊乡音辞典 · 上海地区乡土语言查询平台';
  }, [title]);
}

/**
 * 触底自动加载：把 ref 放在列表末尾，元素进入视口时调用 onLoad。
 * hasMore 变化时会重新挂载观察器，因此内容不足一屏时也能连续补载。
 */
export function useInfiniteScroll(ref, { hasMore, onLoad, loadKey = 0, rootMargin = '320px 0px' }) {
  const onLoadRef = useRef(onLoad);
  useEffect(() => { onLoadRef.current = onLoad; }, [onLoad]);

  useEffect(() => {
    const node = ref.current;
    if (!node || !hasMore) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onLoadRef.current?.();
      },
      { rootMargin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, hasMore, loadKey, rootMargin]);
}
