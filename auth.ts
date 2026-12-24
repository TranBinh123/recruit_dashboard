import NextAuth from 'next-auth';
import { authConfig } from './auth.config';
import { pool } from './lib/db';
import type { Role } from './lib/rbac';

interface AppUserRow {
  email: string;
  role: Role;
  departments: string[];
  active: boolean;
}

// Chỉ email có trong bảng app_users (đang active) mới đăng nhập được.
async function findAppUser(email: string): Promise<AppUserRow | null> {
  const { rows } = await pool.query<AppUserRow>(
    'SELECT email, role, departments, active FROM app_users WHERE email = $1',
    [email.toLowerCase()],
  );
  const row = rows[0];
  return row && row.active ? row : null;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ profile }) {
      if (!profile?.email || profile.email_verified !== true) return false;
      return (await findAppUser(profile.email)) !== null;
    },
    async jwt({ token, user, profile }) {
      // Lấy role mỗi lần đăng nhập. Đổi vai trò trong DB có hiệu lực ở lần đăng nhập sau.
      const email = (profile?.email ?? user?.email ?? token.email ?? '') as string;
      if (email) {
        const row = await findAppUser(email);
        if (row) {
          token.role = row.role;
          token.departments = row.departments;
        } else {
          return { ...token, role: undefined, departments: [] };
        }
      }
      return token;
    },
    async session({ session, token }) {
      session.user.email = token.email ?? session.user.email;
      session.user.role = token.role as Role | undefined;
      session.user.departments = (token.departments as string[] | undefined) ?? [];
      return session;
    },
  },
});
