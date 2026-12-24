// Lấy người dùng hiện tại ở server. Trình duyệt không quyết định quyền.
import { auth } from '../auth';
import { CurrentUser, Role } from './rbac';

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth();
  if (session?.user?.email && session.user.role) {
    return {
      email: session.user.email,
      role: session.user.role as Role,
      departments: session.user.departments,
    };
  }
  // Chỉ dùng khi phát triển trên máy. Production luôn đi qua đăng nhập Google.
  if (process.env.NODE_ENV === 'production') return null;
  const email = process.env.DEV_USER_EMAIL;
  const role = process.env.DEV_USER_ROLE as Role | undefined;
  if (!email || !role) return null;
  const departments = (process.env.DEV_USER_DEPTS ?? '').split('|').map((s) => s.trim()).filter(Boolean);
  return { email, role, departments };
}
