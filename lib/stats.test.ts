import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Candidate, computeAlert, parseDate } from './candidate';
import { funnel, kpis, keyMetrics, byPosition, timeSeries, applyFilters, monthCells, calendar } from './stats';
import { rowsToCandidates, missingColumns, COLUMN_MAP } from './sheetMapping';
import { scopeCandidates, CurrentUser } from './rbac';

const D = (y: number, m: number, d: number) => new Date(y, m - 1, d);

function cand(p: Partial<Candidate>): Candidate {
  return {
    code: 'UV1', name: 'Test', position: 'Nhân viên Phục vụ', department: 'Phòng A', object: 'dich_vu',
    source: 'PNS', status: 'Tiếp nhận hồ sơ', applyDate: D(2026, 10, 1), interviewDate: null,
    minutesDate: null, submitDate: null, hireDate: null, education: '', school: '', major: '', ...p,
  };
}

test('parseDate nhận cả Date và chuỗi dd/mm/yyyy', () => {
  assert.deepEqual(parseDate('22/09/2002'), D(2002, 9, 22));
  assert.equal(parseDate('không phải ngày'), null);
});

test('phễu Dịch vụ Tết bỏ qua bước sàng lọc', () => {
  const list = [cand({ status: 'Chờ phỏng vấn' }), cand({ status: 'Nhận việc', hireDate: D(2026, 11, 1) })];
  const f = funnel(list, 'dich_vu_tet');
  assert.deepEqual(f.map((x) => x.stage), ['Tiếp nhận', 'Đã phỏng vấn', 'Đạt PV', 'Đã trình', 'Nhận việc']);
  assert.equal(f[0].count, 2);   // cả hai đều đã tiếp nhận
  assert.equal(f[1].count, 1);   // chỉ người nhận việc đã qua PV
});

test('Cơ hữu có bước Gửi offer; người đã nhận việc đi qua bước này', () => {
  const list = [cand({ object: 'co_huu', status: 'Gửi offer' }), cand({ object: 'co_huu', status: 'Nhận việc' })];
  const f = funnel(list, 'co_huu');
  const offer = f.find((x) => x.stage === 'Gửi offer')!;
  assert.equal(offer.count, 2);
  assert.equal(f.find((x) => x.stage === 'Nhận việc')!.count, 1);
});

test('trạng thái không có trong bảng thì suy ra từ ngày', () => {
  const list = [cand({ status: 'Không đạt', interviewDate: D(2026, 10, 5) })];
  assert.equal(funnel(list, 'dich_vu')[2].count, 1); // đã phỏng vấn
});

test('KPI: đã phỏng vấn, nhận việc, từ chối, rút hồ sơ, đang xử lý', () => {
  const list = [
    cand({ status: 'Nhận việc', hireDate: D(2026, 11, 1) }),
    cand({ status: 'Không đạt PV' }),
    cand({ status: 'Rút hồ sơ' }),
    cand({ status: 'Chờ phỏng vấn' }),
  ];
  const k = kpis(list);
  assert.deepEqual(k, { total: 4, interviewed: 2, hired: 1, rejected: 1, withdrawn: 1, inProgress: 1 });
});

test('thời gian tuyển trung bình và tỷ lệ nhận việc', () => {
  const list = [
    cand({ status: 'Nhận việc', applyDate: D(2026, 10, 1), hireDate: D(2026, 10, 11) }),
    cand({ status: 'Nhận việc', applyDate: D(2026, 10, 1), hireDate: D(2026, 10, 21) }),
    cand({ status: 'Đạt nhưng Không nhận việc' }),
  ];
  const m = keyMetrics(list);
  assert.equal(m.avgTimeToHire, 15);
  assert.ok(Math.abs((m.acceptanceRate as number) - 2 / 3) < 1e-9);
});

test('cảnh báo trễ: đúng logic công thức trong Sheet', () => {
  const today = D(2026, 12, 23); // thứ Tư
  // Chưa PV, hồ sơ nhận 10 ngày trước, hạn 7 ngày -> trễ 3 ngày
  assert.equal(computeAlert(cand({ applyDate: D(2026, 12, 13) }), today), 'Trễ phỏng vấn 3 ngày');
  // PV 19/12, hạn biên bản 20/12, hôm nay 23/12 -> trễ 3 ngày
  assert.equal(computeAlert(cand({ interviewDate: D(2026, 12, 19) }), today), 'BP trễ biên bản 3 ngày');
  // Có biên bản, chưa trình: nhận biên bản thứ Năm 17/12 -> hạn trình 1 ngày làm việc
  // Nhận BB 17/12 (thứ Năm), hạn trình 18/12 (thứ Sáu), hôm nay 23/12 -> trễ 3 ngày làm việc (21, 22, 23)
  assert.equal(computeAlert(cand({ minutesDate: D(2026, 12, 17) }), today), 'PNS trễ trình 3 ngày làm việc');
  // Đã trình hoặc nhận việc: không cảnh báo
  assert.equal(computeAlert(cand({ minutesDate: D(2026, 12, 1), submitDate: D(2026, 12, 2) }), today), '');
  assert.equal(computeAlert(cand({ status: 'Nhận việc', applyDate: D(2026, 1, 1) }), today), '');
});

test('nhóm vị trí không phân biệt hoa thường', () => {
  const list = [cand({ position: 'Nhân viên Phục vụ' }), cand({ position: 'nhân viên phục vụ' }), cand({ position: 'Nhân viên Phục vụ ' })];
  const p = byPosition(list);
  assert.equal(p.length, 1);
  assert.equal(p[0].label, 'Nhân viên Phục vụ');
  assert.equal(p[0].count, 3);
});

test('lọc theo khoảng thời gian chỉ tính hồ sơ có ngày nhận', () => {
  const list = [cand({ applyDate: D(2026, 10, 5) }), cand({ applyDate: null }), cand({ applyDate: D(2026, 12, 1) })];
  assert.equal(applyFilters(list, { from: D(2026, 10, 1), to: D(2026, 10, 31) }).length, 1);
});

test('chuỗi thời gian theo tháng', () => {
  const list = [cand({ applyDate: D(2026, 10, 5) }), cand({ applyDate: D(2026, 10, 9) }), cand({ applyDate: D(2026, 11, 2) })];
  assert.deepEqual(timeSeries(list, 'month'), [{ period: '2026-10', count: 2 }, { period: '2026-11', count: 1 }]);
});

test('ánh xạ header: thiếu cột được báo, dòng không có họ tên bị bỏ qua', () => {
  const headers = Object.values(COLUMN_MAP);
  assert.deepEqual(missingColumns(headers), []);
  assert.deepEqual(missingColumns(headers.slice(1)), [headers[0]]);
  const row = headers.map(() => '');
  row[headers.indexOf('Họ và tên')] = 'Nguyễn Văn A';
  row[headers.indexOf('Mã UV')] = 'UV00001';
  row[headers.indexOf('ĐỐI TƯỢNG')] = 'Cơ hữu';
  row[headers.indexOf('Ngày nhận HS')] = '01/10/2026';
  const empty = headers.map(() => '');
  const r = rowsToCandidates(headers, [row, empty]);
  assert.equal(r.candidates.length, 1);
  assert.equal(r.candidates[0].object, 'co_huu');
  assert.deepEqual(r.candidates[0].applyDate, D(2026, 10, 1));
  assert.deepEqual(r.issues, []);
});

test('đối tượng lạ được báo lỗi chất lượng dữ liệu', () => {
  const headers = Object.values(COLUMN_MAP);
  const row = headers.map(() => '');
  row[headers.indexOf('Họ và tên')] = 'B';
  row[headers.indexOf('Mã UV')] = 'UV2';
  row[headers.indexOf('ĐỐI TƯỢNG')] = '';
  const r = rowsToCandidates(headers, [row]);
  assert.equal(r.candidates[0].object, null);
  assert.equal(r.issues.length, 1);
});

test('phân quyền: người dùng bộ phận chỉ thấy bộ phận được gán', () => {
  const list = [cand({ department: 'Phòng A' }), cand({ department: 'Phòng B' })];
  const dept: CurrentUser = { email: 'a@x', role: 'dept', departments: ['Phòng A'] };
  const hr: CurrentUser = { email: 'h@x', role: 'hr', departments: [] };
  assert.equal(scopeCandidates(dept, list).length, 1);
  assert.equal(scopeCandidates(hr, list).length, 2);
  const none: CurrentUser = { email: 'n@x', role: 'dept', departments: [] };
  assert.equal(scopeCandidates(none, list).length, 0);
});

test('lịch tháng bắt đầu từ thứ Hai, đúng số ngày', () => {
  const dec = monthCells(2026, 11); // 01/12/2026 là thứ Ba
  assert.deepEqual(dec.slice(0, 2), [null, 1]);
  assert.equal(dec.filter(Boolean).length, 31);
  assert.equal(monthCells(2027, 1).filter(Boolean).length, 28);
});

test('lịch gom tên và bộ phận theo ngày phỏng vấn', () => {
  const c = calendar([cand({ code: 'A', name: 'An', interviewDate: D(2026, 12, 3) }), cand({ code: 'B', name: 'Bình', department: 'Phòng B', interviewDate: D(2026, 12, 3) }), cand({})]);
  assert.equal(c.length, 1);
  assert.deepEqual(c[0].people.map((p) => `${p.name} - ${p.department}`), ['An - Phòng A', 'Bình - Phòng B']);
});
