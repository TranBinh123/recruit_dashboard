import NextAuth from 'next-auth';
import { authConfig } from './auth.config';

// Chặn mọi trang chưa đăng nhập. Trang vẫn kiểm tra lại ở server (lib/auth.ts).
const { auth } = NextAuth(authConfig);
export default auth;

export const config = {
  matcher: ['/((?!login|api/auth|_next/static|_next/image|favicon.ico).*)'],
};
