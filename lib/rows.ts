import { computeAlert, Candidate } from './candidate';
import { AlertSettings } from './domain';
import { fmtDate } from './format';

export interface ListRow {
  code: string; name: string; position: string; source: string; status: string; alert: string;
  applyDate: string; interviewDate: string; minutesDate: string; submitDate: string; hireDate: string;
  education: string; school: string; major: string; department: string; object: string;
}

// 14 cột đã thống nhất. Không có SĐT, email, CCCD, địa chỉ, ngày sinh.
export function toRow(c: Candidate, today: Date, settings: AlertSettings): ListRow {
  return {
    code: c.code,
    name: c.name,
    position: c.position,
    source: c.source,
    status: c.status,
    alert: computeAlert(c, today, settings),
    applyDate: fmtDate(c.applyDate),
    interviewDate: fmtDate(c.interviewDate),
    minutesDate: fmtDate(c.minutesDate),
    submitDate: fmtDate(c.submitDate),
    hireDate: fmtDate(c.hireDate),
    education: c.education,
    school: c.school,
    major: c.major,
    department: c.department,
    object: c.object ?? '',
  };
}
