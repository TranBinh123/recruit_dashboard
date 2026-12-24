import { Candidate } from './candidate';

export type Role = 'admin' | 'hr' | 'dept';

export interface CurrentUser {
  email: string;
  role: Role;
  departments: string[]; // chỉ dùng với role = dept; admin có thể gán nhiều bộ phận
}

// Quyền xem toàn bộ: Admin, HR. Người dùng bộ phận: chỉ các bộ phận được gán.
export function canSeeAll(user: CurrentUser): boolean {
  return user.role === 'admin' || user.role === 'hr';
}

export function scopeCandidates(user: CurrentUser, list: Candidate[]): Candidate[] {
  if (canSeeAll(user)) return list;
  const allowed = new Set(user.departments);
  return list.filter((c) => allowed.has(c.department));
}

// Hàm dùng chung cho cả API và trang: không tin dữ liệu từ trình duyệt.
export function canViewDepartment(user: CurrentUser, department: string): boolean {
  return canSeeAll(user) || user.departments.includes(department);
}

export function canManageSettings(user: CurrentUser): boolean {
  return user.role === 'admin';
}

export function canSync(user: CurrentUser): boolean {
  return user.role === 'admin' || user.role === 'hr';
}
