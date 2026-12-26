import { ObjectType, OBJECT_FROM_SHEET, STAGES, Stage, STATUS_STAGE, REJECTED_STATUSES, WITHDRAWN_STATUS, NO_ALERT_STATUSES, AlertSettings, ALERT_DEFAULTS } from './domain';

export interface Candidate {
  code: string;            // Mã UV
  name: string;            // Họ và tên
  position: string;        // Vị trí ứng tuyển
  department: string;      // Bộ phận
  object: ObjectType | null;
  source: string;          // Nguồn
  status: string;          // Tiến độ
  applyDate: Date | null;  // Ngày nhận HS
  interviewDate: Date | null; // Ngày PV
  minutesDate: Date | null;   // Ngày nhận BB PV
  submitDate: Date | null;    // Ngày trình
  hireDate: Date | null;      // Ngày nhận việc
  education: string;       // Học vấn
  school: string;          // Trường
  major: string;           // Chuyên ngành
}

const DAY = 24 * 60 * 60 * 1000;

// Chấp nhận Date hoặc chuỗi dd/mm/yyyy (Sheet có thể trả về một trong hai)
export function parseDate(v: unknown): Date | null {
  if (v instanceof Date) return isNaN(v.getTime()) ? null : startOfDay(v);
  if (typeof v === 'number') {
    // serial number của Google Sheets/Excel (gốc 30/12/1899)
    return startOfDay(new Date(Date.UTC(1899, 11, 30) + v * DAY));
  }
  if (typeof v === 'string') {
    const m = v.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) return startOfDay(new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])));
  }
  return null;
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

// Mốc cao nhất đã đạt. Trạng thái trước; nếu trạng thái không có trong bảng thì suy ra từ ngày.
export function reachedStage(c: Candidate): Stage {
  const fromStatus = STATUS_STAGE[c.status];
  if (fromStatus) return fromStatus;
  if (c.hireDate) return 'Nhận việc';
  if (c.submitDate) return 'Đã trình';
  if (c.minutesDate) return 'Đạt PV';
  if (c.interviewDate) return 'Đã phỏng vấn';
  return 'Tiếp nhận';
}

export function stageIndex(s: Stage): number {
  return STAGES.indexOf(s);
}

export type LateType = 'interview' | 'minutes' | 'submit';
export interface Delay {
  type: LateType;
  days: number; // trình: ngày làm việc; hai loại còn lại: ngày lịch
}

// Bước đang quá hạn: cùng logic cột "Cảnh báo" trong Sheet, hạn lấy từ settings.
export function currentDelay(c: Candidate, today: Date, s: AlertSettings = ALERT_DEFAULTS): Delay | null {
  if (!c.code || NO_ALERT_STATUSES.has(c.status) || c.submitDate) return null;
  const t = startOfDay(today);
  if (c.minutesDate) {
    const due = addWorkdays(c.minutesDate, s.submitWorkdays);
    return t > due ? { type: 'submit', days: workdaysBetween(due, t) } : null;
  }
  if (c.interviewDate) {
    const due = addDays(c.interviewDate, s.minutesDays);
    return t > due ? { type: 'minutes', days: daysBetween(due, t) } : null;
  }
  if (c.applyDate) {
    const due = addDays(c.applyDate, s.interviewDays);
    if (t > due) return { type: 'interview', days: daysBetween(due, t) };
  }
  return null;
}

export function computeAlert(c: Candidate, today: Date, s: AlertSettings = ALERT_DEFAULTS): string {
  const d = currentDelay(c, today, s);
  if (!d) return '';
  if (d.type === 'submit') return `PNS trễ trình ${d.days} ngày làm việc`;
  if (d.type === 'minutes') return `BP trễ biên bản ${d.days} ngày`;
  return `Trễ phỏng vấn ${d.days} ngày`;
}

// "Hôm nay" theo giờ Việt Nam, không phụ thuộc múi giờ máy chủ (Vercel chạy UTC).
export function todayVN(now: Date = new Date()): Date {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(now).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

// Bỏ qua T7/CN. Chưa tính ngày lễ (Sheet có danh sách ngày lễ riêng, sẽ bổ sung sau).
export function addWorkdays(d: Date, n: number): Date {
  let cur = startOfDay(d);
  let left = n;
  while (left > 0) {
    cur = addDays(cur, 1);
    if (cur.getDay() !== 0 && cur.getDay() !== 6) left--;
  }
  return cur;
}

export function daysBetween(a: Date, b: Date): number {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY);
}

export function workdaysBetween(a: Date, b: Date): number {
  let n = 0;
  let cur = startOfDay(a);
  const end = startOfDay(b);
  while (cur < end) {
    cur = addDays(cur, 1);
    if (cur.getDay() !== 0 && cur.getDay() !== 6) n++;
  }
  return n;
}

export function isRejected(c: Candidate): boolean {
  return REJECTED_STATUSES.has(c.status);
}
export function isWithdrawn(c: Candidate): boolean {
  return c.status === WITHDRAWN_STATUS;
}
export function objectFromSheet(v: string): ObjectType | null {
  return OBJECT_FROM_SHEET[v.trim()] ?? null;
}
