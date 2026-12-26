import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { authConfig } from './auth.config';
import { pool } from './lib/db';
import type { Role } from './lib/rbac';
import { LOCKED_SQL } from './lib/users';

const MAX_FAILED_ATTEMPTS = 5;

interface AppUserRow {
  email: string;
  role: Role;
  departments: string[];
  active: boolean;
  password_hash: string | null;
  locked?: boolean;
}

// So sánh với hash giả khi không có tài khoản, để thời gian phản hồi không lộ ID có tồn tại hay không.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 10);

// Quyền được tra lại từ DB ở mỗi lần truy cập, nên đổi hoặc khóa có hiệu lực ngay ở lần tải trang kế tiếp.
async function findAppUser(id: string): Promise<AppUserRow | null> {
  const { rows } = await pool.query<AppUserRow>(
    'SELECT email, role, departments, active, password_hash FROM app_users WHERE email = $1',
    [id.toLowerCase()],
  );
  const row = rows[0];
  // Không xét khóa tạm ở đây: khóa chỉ áp cho đăng nhập bằng mật khẩu, không chặn Google hay phiên đang mở.
  return row?.active ? row : null;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    ...authConfig.providers,
    // Tài khoản do Admin cấp: ID đăng nhập + mật khẩu. Sai quá nhiều lần sẽ bị khóa tạm, Admin mở khóa.
    Credentials({
      id: 'password',
      name: 'ID và mật khẩu',
      credentials: { id: { type: 'text' }, password: { type: 'password' } },
      async authorize(credentials) {
        const id = String(credentials?.id ?? '').trim().toLowerCase();
        const password = String(credentials?.password ?? '');
        if (!id || !password) return null;

        const { rows } = await pool.query<AppUserRow>(
          `SELECT email, role, departments, active, password_hash, ${LOCKED_SQL} AS locked FROM app_users WHERE email = $1`,
          [id],
        );
        const row = rows[0];
        if (row?.locked) return null; // đang khóa tạm: không so mật khẩu nữa

        const ok = await bcrypt.compare(password, row?.password_hash ?? DUMMY_HASH);
        if (!row) return null;
        if (!ok) {
          // Đếm sai trong một câu lệnh, tránh hai lần thử song song làm lệch bộ đếm.
          // Khóa cũ đã hết hạn thì đếm lại từ 1. Điều kiện WHERE giữ nguyên khóa còn hiệu lực.
          await pool.query(
            `UPDATE app_users
                SET failed_attempts = CASE WHEN locked_at IS NULL THEN failed_attempts + 1 ELSE 1 END,
                    locked_at = CASE WHEN locked_at IS NULL AND failed_attempts + 1 >= $2 THEN now() ELSE NULL END
              WHERE email = $1 AND NOT ${LOCKED_SQL}`,
            [id, MAX_FAILED_ATTEMPTS],
          );
          return null;
        }
        if (!row.active || !row.password_hash) return null;

        await pool.query('UPDATE app_users SET failed_attempts = 0, locked_at = NULL WHERE email = $1', [id]);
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
