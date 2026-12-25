'use server';

import { signOut } from '../auth';

// Xóa phiên đăng nhập rồi về trang đăng nhập.
export async function logoutAction() {
  await signOut({ redirectTo: '/login' });
}
