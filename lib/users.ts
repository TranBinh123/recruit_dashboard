// Người dùng được phép đăng nhập. Chỉ Admin sửa (kiểm tra ở app/admin/actions.ts).
import { pool } from './db';
import { Role } from './rbac';

export interface AppUser {
  email: string;
  role: Role;
  departments: string[];
  active: boolean;
}

export async function listUsers(): Promise<AppUser[]> {
  if (!process.env.POSTGRES_URL) return [];
  const { rows } = await pool.query<AppUser>(
    'SELECT email, role, departments, active FROM app_users ORDER BY role, email',
  );
  return rows;
}

export async function upsertUser(u: AppUser): Promise<void> {
  await pool.query(
    `INSERT INTO app_users (email, role, departments, active)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO UPDATE SET role = $2, departments = $3, active = $4`,
    [u.email, u.role, u.departments, u.active],
  );
}
