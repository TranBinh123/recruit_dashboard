// Thống kê hồ sơ đang trễ hạn (bước đã hoàn thành thì không tính). Dùng chung cho dashboard và API /api/tre-han.
import { Candidate, Delay, LateType, currentDelay } from './candidate';
import { AlertSettings } from './domain';
import { Raw, filtersFromParams, objectFromSlug } from './params';
import { applyFilters, countBy, toIso } from './stats';
import { CurrentUser, scopeCandidates } from './rbac';

export const LATE_PAGE_SIZE = 50;
export const LATE_TYPE_LABELS: Record<LateType, { label: string; unit: string }> = {
  interview: { label: 'Trễ phỏng vấn', unit: 'ngày' },
  minutes: { label: 'BP trễ biên bản', unit: 'ngày' },
  submit: { label: 'PNS trễ trình', unit: 'ngày làm việc' },
};
export const LATE_TYPE_KEYS = Object.keys(LATE_TYPE_LABELS) as LateType[];
export interface LateQuery {
  type?: LateType; // giai đoạn đang trễ
  page: number;
}

export interface LateRow {
  candidate: Candidate;
  delay: Delay;
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export function lateQuery(p: Raw): LateQuery {
  const type = one(p.ltype);
  return {
    type: LATE_TYPE_KEYS.find((t) => t === type),
    page: Math.max(1, Math.floor(Number(one(p.lpage))) || 1),
  };
}

// Tổng và từng giai đoạn luôn tính trên toàn danh sách; bộ lọc giai đoạn chỉ thu hẹp bảng chi tiết.
export function lateReport(list: Candidate[], today: Date, settings: AlertSettings, q: LateQuery) {
  const late: LateRow[] = list.flatMap((c) => {
    const delay = currentDelay(c, today, settings);
    return delay ? [{ candidate: c, delay }] : [];
  });

  const byType = LATE_TYPE_KEYS.map((type) => {
    const of = late.filter((r) => r.delay.type === type);
    const depts = countBy(of.map((r) => r.candidate), (c) => c.department).map((d): [string, number] => [d.label, d.count]);
    return { type, count: of.length, avgDays: of.length ? of.reduce((a, r) => a + r.delay.days, 0) / of.length : null, depts };
  });

  const rows = late
    .filter((r) => !q.type || r.delay.type === q.type)
    .sort((a, b) => b.delay.days - a.delay.days || a.candidate.code.localeCompare(b.candidate.code));
  const pages = Math.max(1, Math.ceil(rows.length / LATE_PAGE_SIZE));
  const page = Math.min(q.page, pages);

  return {
    total: list.length,
    late: late.length,
    byType,
    matched: rows.length,
    page,
    pages,
    rows: rows.slice((page - 1) * LATE_PAGE_SIZE, page * LATE_PAGE_SIZE),
  };
}
export type LateReport = ReturnType<typeof lateReport>;

// Phần xử lý của API, tách khỏi Next để test được. Phạm vi bộ phận luôn áp ở server.
export function lateApi(user: CurrentUser | null, candidates: Candidate[], settings: AlertSettings, p: Raw, today: Date) {
  const bad = (status: number, error: string) => ({ status, body: { error } });
  if (!user) return bad(401, 'Chưa đăng nhập');
  const object = objectFromSlug(one(p.object) ?? '');
  if (!object) return bad(400, 'Tham số object không hợp lệ (co-huu, dich-vu, dich-vu-tet)');
  const q = lateQuery(p);
  if (one(p.ltype) && !q.type) return bad(400, 'Tham số ltype không hợp lệ (interview, minutes, submit)');

  const list = applyFilters(scopeCandidates(user, candidates), filtersFromParams(p, object));
  const report = lateReport(list, today, settings, q);
  return {
    status: 200,
    body: {
      ...report,
      today: toIso(today),
      // Chỉ trả các cột cần hiển thị
      rows: report.rows.map(({ candidate: c, delay }) => ({
        code: c.code, name: c.name, department: c.department, position: c.position, status: c.status, delay,
      })),
    },
  };
}
