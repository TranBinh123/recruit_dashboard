import './globals.css';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { OBJECTS, OBJECT_COLORS, OBJECT_LABELS } from '../lib/domain';
import { SLUG } from '../lib/params';
import { getCurrentUser } from '../lib/auth';
import { canSeeAll } from '../lib/rbac';
import { getSnapshot } from '../lib/store';
import { logoutAction } from './logout-action';
import { Dancing_Script } from 'next/font/google';

// Font viết tay cho dòng tagline trên thanh trên (chỉ áp dụng cho tagline).
const hand = Dancing_Script({ subsets: ['latin'], weight: ['500', '700'] });

export const metadata = { title: 'HIRING HUB · Tình hình tuyển dụng' };
export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  const snap = await getSnapshot();
  return (
    <html lang="vi">
      <body>
        <header className="topbar">
          <div className="brand">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="#f5b82e" aria-hidden="true">
              <circle cx="12" cy="7" r="3" />
              <path d="M6 19c0-3.3 2.7-6 6-6s6 2.7 6 6z" />
              <circle cx="5" cy="10" r="2" />
              <circle cx="19" cy="10" r="2" />
            </svg>
            <div>HIRING<span>HUB</span><small>Tình hình tuyển dụng</small></div>
          </div>
          {!user && (
            <div className={`tagline ${hand.className}`}>
              Grow Together • <span className="gold">Shine Together</span>
            </div>
          )}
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
