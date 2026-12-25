import './globals.css';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { OBJECTS, OBJECT_COLORS, OBJECT_LABELS } from '../lib/domain';
import { SLUG } from '../lib/params';
import { getCurrentUser } from '../lib/auth';
import { canSeeAll } from '../lib/rbac';
import { getSnapshot } from '../lib/store';
import { logoutAction } from './logout-action';

export const metadata = { title: 'TalentFlow · Tình hình tuyển dụng' };
export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  const snap = await getSnapshot();
  return (
    <html lang="vi">
      <body>
        <header className="topbar">
          <div className="brand">TalentFlow<small>Tình hình tuyển dụng</small></div>
          {user && (
            <nav className="tabs">
              {OBJECTS.map((o) => (
                <Link key={o} className="tab" href={`/o/${SLUG[o]}`} style={{ ['--obj' as string]: OBJECT_COLORS[o] }}>
                  {OBJECT_LABELS[o]}
                </Link>
              ))}
              <Link className="tab plain" href="/du-lieu">HR Data</Link>
              {user.role === 'admin' && <Link className="tab plain" href="/admin">Quản trị</Link>}
              <form action={logoutAction}>
                <button className="tab logout" type="submit">Đăng xuất</button>
              </form>
            </nav>
          )}
        </header>
        <main className="wrap">
          {snap.isSample && <div className="banner">Đang dùng dữ liệu mẫu giả lập, chưa kết nối Google Sheet.</div>}
          {user && !canSeeAll(user) && user.departments.length === 0 && (
            <div className="banner">Tài khoản chưa được gán bộ phận nào. Liên hệ Admin.</div>
          )}
          {children}
        </main>
      </body>
    </html>
  );
}
