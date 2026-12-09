// 中文计数习惯：每四位一分，例如 146109 -> 14,6109。
export function formatNumber(value) {
  if (value === null || value === undefined || value === '') return '—';
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  const sign = number < 0 ? '-' : '';
  const digits = String(Math.trunc(Math.abs(number)));
  return sign + digits.replace(/\B(?=(\d{4})+(?!\d))/g, ',');
}

export const cx = (...args) => args.filter(Boolean).join(' ');

export function truncate(text, length = 80) {
  const value = String(text || '').trim();
  return value.length > length ? `${value.slice(0, length)}…` : value;
}

export function percent(loaded, total) {
  if (!total) return 0;
  return Math.min(100, Math.round((loaded / total) * 100));
}

export function humanMB(bytes) {
  if (!bytes) return '0 MB';
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
