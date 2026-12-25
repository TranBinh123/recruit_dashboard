import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { authConfig } from './auth.config';
import { pool } from './lib/db';
import type { Role } from './lib/rbac';

interface AppUserRow {
  email: string;
  role: Role;
  departments: string[];
  active: boolean;
  password_hash: string | null;
}

// So sánh với hash giả khi không có tài khoản, để thời gian phản hồi không lộ ID có tồn tại hay không.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 10);

// Chỉ tài khoản có trong app_users, đang active, mới được cấp phiên.
async function findAppUser(id: string): Promise<AppUserRow | null> {
  const { rows } = await pool.query<AppUserRow>(
    'SELECT email, role, departments, active, password_hash FROM app_users WHERE email = $1',
    [id.toLowerCase()],
  );
  const row = rows[0];
  return row && row.active ? row : null;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    ...authConfig.providers,
    // Tài khoản do Admin cấp: ID đăng nhập + mật khẩu.
    Credentials({
      id: 'password',
      name: 'ID và mật khẩu',
      credentials: { id: { type: 'text' }, password: { type: 'password' } },
      async authorize(credentials) {
        const id = String(credentials?.id ?? '').trim().toLowerCase();
        const password = String(credentials?.password ?? '');
        if (!id || !password) return null;
        const { rows } = await pool.query<AppUserRow>(
          'SELECT email, role, departments, active, password_hash FROM app_users WHERE email = $1',
          [id],
        );
        const row = rows[0];
        const ok = await bcrypt.compare(password, row?.password_hash ?? DUMMY_HASH);
        if (!row || !row.active || !row.password_hash || !ok) return null;
        return { id: row.email, email: row.email, name: row.email };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account, profile }) {
      const id = user.email?.toLowerCase();
      if (!id) return false;
      if (account?.provider === 'google' && profile?.email_verified !== true) return false;
      return (await findAppUser(id)) !== null;
    },
    async jwt({ token, user }) {
      // Lấy role mỗi lần đăng nhập. Đổi vai trò trong DB có hiệu lực ở lần đăng nhập sau.
      const id = (user?.email ?? token.email ?? '') as string;
      if (id) {
        const row = await findAppUser(id);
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
