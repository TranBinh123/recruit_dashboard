import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Candidate, computeAlert, currentDelay, todayVN } from './candidate';
import { ALERT_DEFAULTS as S } from './domain';
import { lateApi, lateQuery, lateReport } from './late';
import { sampleCandidates } from './sample';
import type { CurrentUser } from './rbac';

const D = (y: number, m: number, d: number) => new Date(y, m - 1, d);
const TODAY = D(2026, 12, 23); // thứ Tư

function cand(p: Partial<Candidate>): Candidate {
  return {
    code: 'UV1', name: 'T', position: 'NV', department: 'Phòng A', object: 'dich_vu', source: 'PNS',
    status: 'Chờ phỏng vấn', applyDate: D(2026, 12, 1), interviewDate: null, minutesDate: null,
    submitDate: null, hireDate: null, education: '', school: '', major: '', ...p,
  };
}
const HR: CurrentUser = { email: 'h', role: 'hr', departments: [] };

test('đúng hạn thì chưa trễ, quá một ngày mới trễ', () => {
  assert.equal(currentDelay(cand({ applyDate: D(2026, 12, 16) }), TODAY), null);
  assert.deepEqual(currentDelay(cand({ applyDate: D(2026, 12, 15) }), TODAY), { type: 'interview', days: 1 });
});

test('trễ trình tính theo ngày làm việc; đã trình thì không còn trễ', () => {
  const c = cand({ interviewDate: D(2026, 12, 10), minutesDate: D(2026, 12, 18) }); // thứ Sáu, hạn thứ Hai 21/12
  assert.deepEqual(currentDelay(c, TODAY), { type: 'submit', days: 2 });
  assert.equal(currentDelay({ ...c, submitDate: D(2026, 12, 23) }, TODAY), null);
  assert.equal(currentDelay({ ...c, status: 'Nhận việc' }, TODAY), null);
});

test('ngưỡng cấu hình được áp', () => {
  assert.equal(currentDelay(cand({}), TODAY, { ...S, interviewDays: 30 }), null);
});

test('hôm nay tính theo giờ Việt Nam, không theo giờ máy chủ', () => {
  assert.deepEqual(todayVN(new Date('2026-12-25T18:00:00Z')), D(2026, 12, 26));
  assert.deepEqual(todayVN(new Date('2026-12-25T16:59:00Z')), D(2026, 12, 25));
});

// Trễ biên bản, trễ phỏng vấn, đúng hạn, và một hồ sơ từng trễ nhưng đã hoàn thành
const LIST = [
  cand({ code: 'A', status: 'Chờ biên bản PV', interviewDate: D(2026, 12, 10) }),
  cand({ code: 'B', department: 'Phòng B', source: 'Form online' }),
  cand({ code: 'C', applyDate: D(2026, 12, 22) }),
  cand({ code: 'E', status: 'Đã trình', interviewDate: D(2026, 12, 20), minutesDate: D(2026, 12, 22), submitDate: D(2026, 12, 23) }),
];

test('chỉ đếm hồ sơ đang trễ; các giai đoạn cộng lại bằng tổng', () => {
  const r = lateReport(LIST, TODAY, S, lateQuery({}));
  assert.deepEqual([r.total, r.late, r.matched], [4, 2, 2]);
  assert.deepEqual(r.byType.map((t) => t.count), [1, 1, 0]);
  assert.deepEqual(r.byType.map((t) => t.depts), [[['Phòng B', 1]], [['Phòng A', 1]], []]);
  assert.deepEqual(r.rows.map((x) => x.candidate.code), ['B', 'A']); // trễ lâu nhất lên đầu

  for (const t of r.byType) {
    const x = lateReport(LIST, TODAY, S, lateQuery({ ltype: t.type }));
    assert.equal(x.matched, t.count); // số trên thẻ bằng số dòng khi bấm vào
    assert.equal(x.late, r.late);     // tổng không đổi khi lọc giai đoạn
  }
});

test('phân trang: trang vượt quá được kéo về trang cuối', () => {
  const many = Array.from({ length: 51 }, (_, i) => cand({ code: `UV${i}` }));
  const r = lateReport(many, TODAY, S, lateQuery({ lpage: '9' }));
  assert.deepEqual([r.matched, r.page, r.pages, r.rows.length], [51, 2, 2, 1]);
  assert.equal(lateQuery({ lpage: '-3' }).page, 1);
});

test('API: từ chối khi chưa đăng nhập hoặc tham số sai', () => {
  assert.equal(lateApi(null, LIST, S, { object: 'dich-vu' }, TODAY).status, 401);
  assert.equal(lateApi(HR, LIST, S, {}, TODAY).status, 400);
  assert.equal(lateApi(HR, LIST, S, { object: 'dich-vu', ltype: 'x' }, TODAY).status, 400);
});

test('API: phân quyền bộ phận, kết hợp bộ lọc, không trả cột thừa', () => {
  const codes = (user: CurrentUser, p: Record<string, string>) => {
    const res = lateApi(user, LIST, S, { object: 'dich-vu', ...p }, TODAY);
    return (res.body as { rows: { code: string }[] }).rows.map((x) => x.code);
  };
  const dept: CurrentUser = { email: 'd', role: 'dept', departments: ['Phòng A'] };
  assert.deepEqual(codes(dept, {}), ['A']);
  assert.deepEqual(codes(dept, { department: 'Phòng B' }), []); // không vượt quyền bằng tham số
  assert.deepEqual(codes(HR, { source: 'Form online', ltype: 'interview' }), ['B']);
  assert.deepEqual(codes(HR, { from: '2026-12-02' }), []);

  const res = lateApi(HR, LIST, S, { object: 'dich-vu' }, TODAY);
  const row = (res.body as { rows: object[] }).rows[0];
  assert.deepEqual(Object.keys(row), ['code', 'name', 'department', 'position', 'status', 'delay']);
});

test('số liệu dữ liệu mẫu (ngày tính 26/12/2026)', () => {
  const list = sampleCandidates();
  const today = D(2026, 12, 26);
  const got = (['co_huu', 'dich_vu', 'dich_vu_tet'] as const).map((o) => {
    const sub = list.filter((c) => c.object === o);
    const r = lateReport(sub, today, S, lateQuery({}));
    assert.equal(r.late, sub.filter((c) => computeAlert(c, today, S)).length); // khớp cột Cảnh báo
    return [r.total, r.late, ...r.byType.map((t) => t.count)];
  });
  assert.deepEqual(got, EXPECTED);
});
// [tổng, đang trễ, phỏng vấn, biên bản, trình] cho Cơ hữu, Dịch vụ, Dịch vụ Tết
// Đã đối chiếu bằng một bản tính độc lập.
const EXPECTED = [[34, 1, 0, 0, 1],[130, 49, 18, 17, 14],[36, 8, 8, 0, 0]];
