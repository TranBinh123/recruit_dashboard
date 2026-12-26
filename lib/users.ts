// Người dùng được phép đăng nhập. Chỉ Admin sửa (kiểm tra ở app/admin/actions.ts).
import { pool } from './db';
import { Role } from './rbac';

// Sai mật khẩu nhiều lần chỉ khóa đăng nhập bằng mật khẩu, và tự hết sau ngần này phút.
export const LOCK_MINUTES = 15;
export const LOCKED_SQL = `COALESCE(locked_at > now() - interval '${LOCK_MINUTES} minutes', false)`;

export interface AppUser {
  email: string; // ID đăng nhập (tên tài khoản hoặc email)
  role: Role;
  departments: string[];
  active: boolean;
  locked?: boolean; // tạm khóa do đăng nhập sai quá nhiều lần
}

export async function listUsers(): Promise<AppUser[]> {
  if (!process.env.POSTGRES_URL) return [];
  const { rows } = await pool.query<AppUser>(
    `SELECT email, role, departments, active, ${LOCKED_SQL} AS locked
       FROM app_users ORDER BY role, email`,
  );
  return rows;
}

export async function userExists(email: string): Promise<boolean> {
  const { rowCount } = await pool.query('SELECT 1 FROM app_users WHERE email = $1', [email.toLowerCase()]);
  return (rowCount ?? 0) > 0;
}

// Xóa bản ghi quyền truy cập. Nhật ký (audit_log) vẫn giữ nguyên.
export async function deleteUser(email: string): Promise<void> {
  await pool.query('DELETE FROM app_users WHERE email = $1', [email.toLowerCase()]);
}

// Mở khóa tạm do đăng nhập sai và đặt lại bộ đếm.
export async function unlockUser(email: string): Promise<void> {
  await pool.query('UPDATE app_users SET failed_attempts = 0, locked_at = NULL WHERE email = $1', [email.toLowerCase()]);
}

// passwordHash = undefined thì giữ mật khẩu cũ; có giá trị thì đặt lại mật khẩu.
export async function upsertUser(u: AppUser, passwordHash?: string): Promise<void> {
  await pool.query(
    `INSERT INTO app_users (email, role, departments, active, password_hash)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (email) DO UPDATE SET role = $2, departments = $3, active = $4,
       password_hash = COALESCE($5, app_users.password_hash)`,
    [u.email, u.role, u.departments, u.active, passwordHash ?? null],
  );
}
