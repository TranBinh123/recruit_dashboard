export function fmtDate(d: Date | null | undefined): string {
  if (!d) return '';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}
export function fmtInt(n: number): string {
  return n.toLocaleString('vi-VN');
}
export function fmtPct(x: number | null, digits = 0): string {
  if (x === null || Number.isNaN(x)) return '—';
  return `${(x * 100).toFixed(digits).replace('.', ',')}%`;
}
export function fmtDays(x: number | null): string {
  if (x === null) return '—';
  return `${Math.round(x)} ngày`;
}
export function fmtDateTime(d: Date | null): string {
  if (!d) return 'Chưa đồng bộ';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${fmtDate(d)} ${hh}:${mm}`;
}
// Tạo query string từ tham số hiện tại, ghi đè một vài khóa (giá trị rỗng thì bỏ)
export function withParams(path: string, current: Record<string, string | string[] | undefined>, over: Record<string, string | undefined> = {}): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(current)) {
    if (k in over) continue;
    const s = Array.isArray(v) ? v[0] : v;
    if (s) sp.set(k, s);
  }
  for (const [k, v] of Object.entries(over)) if (v) sp.set(k, v);
  const q = sp.toString();
  return q ? `${path}?${q}` : path;
}
