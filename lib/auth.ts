// Xác thực. Bản này chưa có Google OAuth (cần client ID/secret).
// Chỉ cho phép tài khoản giả lập ở môi trường phát triển, qua biến môi trường.
// Production: trả về null cho đến khi cấu hình OAuth + danh sách người dùng trong Postgres.
import { CurrentUser, Role } from './rbac';

export function getCurrentUser(): CurrentUser | null {
  if (process.env.NODE_ENV === 'production') return null;
  const email = process.env.DEV_USER_EMAIL;
  const role = process.env.DEV_USER_ROLE as Role | undefined;
  if (!email || !role) return null;
  const departments = (process.env.DEV_USER_DEPTS ?? '').split('|').map((s) => s.trim()).filter(Boolean);
  return { email, role, departments };
}
