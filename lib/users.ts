// Người dùng được phép đăng nhập. Chỉ Admin sửa (kiểm tra ở app/admin/actions.ts).
import { pool } from './db';
import { Role } from './rbac';

export interface AppUser {
  email: string;
  role: Role;
  departments: string[];
  active: boolean;
  pending?: boolean; // tự đăng ký, chưa được Admin duyệt
}

export async function listUsers(): Promise<AppUser[]> {
  if (!process.env.POSTGRES_URL) return [];
  const { rows } = await pool.query<AppUser>(
    `SELECT email, role, departments, active,
            (requested_at IS NOT NULL AND NOT active) AS pending
       FROM app_users ORDER BY pending DESC, role, email`,
  );
  return rows;
}

// Xóa bản ghi quyền truy cập. Nhật ký (audit_log) vẫn giữ nguyên.
export async function deleteUser(email: string): Promise<void> {
  await pool.query('DELETE FROM app_users WHERE email = $1', [email.toLowerCase()]);
}

export async function upsertUser(u: AppUser): Promise<void> {
  // Khi Admin lưu, bản ghi không còn ở trạng thái chờ duyệt.
  await pool.query(
    `INSERT INTO app_users (email, role, departments, active)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO UPDATE SET role = $2, departments = $3, active = $4, requested_at = NULL`,
    [u.email, u.role, u.departments, u.active],
  );
}
