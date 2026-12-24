import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { authConfig } from './auth.config';
import { pool } from './lib/db';
import { verifyFirebaseIdToken } from './lib/firebaseAdmin';
import { isAllowedEmail } from './lib/emailDomain';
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

// Email thuộc domain công ty nhưng chưa có trong hệ thống: ghi nhận yêu cầu, chờ Admin duyệt.
// Không ghi đè nếu đã tồn tại (kể cả đã khóa), nên không ai tự mở lại quyền.
async function requestAccess(email: string): Promise<void> {
  await pool.query(
    `INSERT INTO app_users (email, role, departments, active, requested_at)
     VALUES ($1, 'dept', '{}', false, now())
     ON CONFLICT (email) DO NOTHING`,
    [email],
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    ...authConfig.providers,
    // Đăng nhập bằng link email: client gửi ID token Firebase, server xác minh rồi cấp phiên Auth.js.
    Credentials({
      id: 'firebase',
      name: 'Link email',
      credentials: { idToken: { type: 'text' } },
      async authorize(credentials) {
        const idToken = String(credentials?.idToken ?? '');
        if (!idToken) return null;
        try {
          const decoded = await verifyFirebaseIdToken(idToken);
          const email = decoded.email?.toLowerCase();
          if (!email || decoded.email_verified !== true) return null;
          if (!isAllowedEmail(email)) return null;

          const row = await findAppUser(email);
          if (row) return { id: decoded.uid, email, name: decoded.name ?? email };

          await requestAccess(email);
          return null;
        } catch {
          return null;
        }
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account, profile }) {
      const email = user.email?.toLowerCase();
      if (!email) return false;
      if (account?.provider === 'google') {
        if (profile?.email_verified !== true) return false;
      } else if (account?.provider !== 'firebase') {
        return false;
      }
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
