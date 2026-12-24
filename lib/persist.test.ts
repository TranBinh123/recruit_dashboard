import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toStored, fromStored } from './persist';
import { Candidate } from './candidate';

test('ngày được lưu thành yyyy-mm-dd và đọc lại đúng ngày', () => {
  const c: Candidate = {
    code: 'UV1', name: 'A', position: '', department: '', object: 'co_huu', source: '', status: 'Nhận việc',
    applyDate: new Date(2026, 9, 1), interviewDate: null, minutesDate: null, submitDate: null,
    hireDate: new Date(2026, 10, 15), education: '', school: '', major: '',
  };
  const s = toStored(c);
  assert.equal(s.applyDate, '2026-10-01');
  assert.equal(s.hireDate, '2026-11-15');
  assert.equal(s.interviewDate, null);
  const back = fromStored(s);
  assert.deepEqual(back.applyDate, new Date(2026, 9, 1));
  assert.deepEqual(back.hireDate, new Date(2026, 10, 15));
  assert.equal(back.object, 'co_huu');
});
