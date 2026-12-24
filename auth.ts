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

// Mỗi nhà cung cấp có cách xác minh riêng: Google gửi email_verified, Microsoft thì kiểm tra tenant (tid).
function providerTrusted(provider: string | undefined, profile: Record<string, unknown> | undefined): boolean {
  if (provider === 'google') return profile?.email_verified === true;
  if (provider === 'microsoft-entra-id') {
    const tenant = process.env.MICROSOFT_TENANT_ID;
    return !!tenant && profile?.tid === tenant;
  }
  return false;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account, profile }) {
      const email = user.email?.toLowerCase();
      if (!email || !providerTrusted(account?.provider, profile)) return false;
      return (await findAppUser(email)) !== null;
    },
    async jwt({ token, user }) {
      // Lấy role mỗi lần đăng nhập. Đổi vai trò trong DB có hiệu lực ở lần đăng nhập sau.
      const email = (user?.email ?? token.email ?? '') as string;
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
