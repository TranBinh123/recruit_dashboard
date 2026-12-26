import { Candidate, reachedStage, stageIndex, isRejected, isWithdrawn, daysBetween, startOfDay } from './candidate';
import { ObjectType, FUNNEL, Stage } from './domain';

export interface Filters {
  object?: ObjectType;
  from?: Date;
  to?: Date;
  department?: string;
  position?: string;
  source?: string;
}

export function applyFilters(list: Candidate[], f: Filters): Candidate[] {
  return list.filter((c) => {
    if (f.object && c.object !== f.object) return false;
    if (f.department && c.department !== f.department) return false;
    if (f.source && c.source !== f.source) return false;
    if (f.position && normPosition(c.position) !== normPosition(f.position)) return false;
    if (f.from || f.to) {
      if (!c.applyDate) return false;
      if (f.from && c.applyDate < startOfDay(f.from)) return false;
      if (f.to && c.applyDate > startOfDay(f.to)) return false;
    }
    return true;
  });
}

// Vị trí trong Sheet không thống nhất hoa/thường và khoảng trắng: so sánh theo khóa chuẩn hóa.
export function normPosition(v: string): string {
  return v.trim().replace(/\s+/g, ' ').toLowerCase();
}

// Nhãn hiển thị: chọn biến thể xuất hiện nhiều nhất trong dữ liệu.
export function positionLabels(list: Candidate[]): Map<string, string> {
  const counts = new Map<string, Map<string, number>>();
  for (const c of list) {
    if (!c.position) continue;
    const key = normPosition(c.position);
    const m = counts.get(key) ?? new Map<string, number>();
    m.set(c.position.trim(), (m.get(c.position.trim()) ?? 0) + 1);
    counts.set(key, m);
  }
  const out = new Map<string, string>();
  for (const [key, m] of counts) {
    out.set(key, [...m.entries()].sort((a, b) => b[1] - a[1])[0][0]);
  }
  return out;
}

export function funnel(list: Candidate[], object: ObjectType) {
  const stages: Stage[] = FUNNEL[object];
  const reached = list.map((c) => stageIndex(reachedStage(c)));
  const total = list.length;
  return stages.map((s) => {
    const si = stageIndex(s);
    const count = reached.filter((r) => r >= si).length;
    return { stage: s, count, pct: total ? count / total : 0 };
  });
}

export function kpis(list: Candidate[]) {
  const total = list.length;
  const interviewed = list.filter((c) => stageIndex(reachedStage(c)) >= stageIndex('Đã phỏng vấn')).length;
  const hired = list.filter((c) => reachedStage(c) === 'Nhận việc').length;
  const rejected = list.filter(isRejected).length;
  const withdrawn = list.filter(isWithdrawn).length;
  const inProgress = total - hired - rejected - withdrawn;
  return { total, interviewed, hired, rejected, withdrawn, inProgress };
}

// Chia theo tuần (thứ Hai) hoặc tháng để vẽ biểu đồ theo thời gian
export function timeSeries(list: Candidate[], grain: 'week' | 'month') {
  const buckets = new Map<string, number>();
  for (const c of list) {
    if (!c.applyDate) continue;
    const key = grain === 'month' ? monthKey(c.applyDate) : weekKey(c.applyDate);
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  return [...buckets.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([period, count]) => ({ period, count }));
}

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function weekKey(d: Date) {
  const day = (d.getDay() + 6) % 7; // 0 = thứ Hai
  const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day);
  return `${mon.getFullYear()}-${String(mon.getMonth() + 1).padStart(2, '0')}-${String(mon.getDate()).padStart(2, '0')}`;
}

export function countBy(list: Candidate[], key: (c: Candidate) => string) {
  const m = new Map<string, number>();
  for (const c of list) {
    const k = key(c) || 'Chưa rõ';
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  const total = list.length;
  return [...m.entries()]
    .map(([label, count]) => ({ label, count, pct: total ? count / total : 0 }))
    .sort((a, b) => b.count - a.count);
}

export function byPosition(list: Candidate[]) {
  const labels = positionLabels(list);
  return countBy(list, (c) => (c.position ? labels.get(normPosition(c.position)) ?? c.position : ''));
}

export function calendar(list: Candidate[]) {
  const m = new Map<string, { date: string; count: number; people: { code: string; name: string; department: string }[] }>();
  for (const c of list) {
    if (!c.interviewDate) continue;
    const date = toIso(c.interviewDate);
    const e = m.get(date) ?? { date, count: 0, people: [] };
    e.count++;
    e.people.push({ code: c.code, name: c.name, department: c.department });
    m.set(date, e);
  }
  return [...m.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function toIso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function keyMetrics(list: Candidate[]) {
  const hires = list.filter((c) => reachedStage(c) === 'Nhận việc' && c.applyDate && c.hireDate);
  const avgTimeToHire = hires.length
    ? hires.reduce((s, c) => s + daysBetween(c.applyDate!, c.hireDate!), 0) / hires.length
    : null;
  const declined = list.filter((c) => c.status === 'Đạt nhưng Không nhận việc').length;
  const hiredCount = list.filter((c) => reachedStage(c) === 'Nhận việc').length;
  const acceptanceRate = hiredCount + declined ? hiredCount / (hiredCount + declined) : null;
  return { avgTimeToHire, acceptanceRate, hiresWithDates: hires.length };
}

// Ô của lịch tháng, tuần bắt đầu từ thứ Hai; null là ô trống đầu tháng. month tính từ 0.
export function monthCells(year: number, month: number): (number | null)[] {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const length = new Date(year, month + 1, 0).getDate();
  return [...Array(lead).fill(null), ...Array.from({ length }, (_, i) => i + 1)];
}

// Ứng viên ở một mốc phễu (để bấm vào phễu xem tên)
export function candidatesAtStage(list: Candidate[], object: ObjectType, stage: Stage) {
  const si = stageIndex(stage);
  return list.filter((c) => c.object === object && stageIndex(reachedStage(c)) >= si);
}
