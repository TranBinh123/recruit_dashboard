import Link from 'next/link';
import type { CSSProperties } from 'react';
import { getCurrentUser } from '../../lib/auth';
import { scopeCandidates, canSeeAll } from '../../lib/rbac';
import { getSnapshot } from '../../lib/store';
import { OBJECT_LABELS, OBJECTS, OBJECT_COLORS } from '../../lib/domain';
import { getAlertSettings } from '../../lib/settings';
import { objectFromSlug, SLUG, Raw } from '../../lib/params';
import { startOfDay } from '../../lib/candidate';
import { toRow } from '../../lib/rows';
import { recordAudit } from '../../lib/audit';
import { fmtDate, fmtInt, withParams } from '../../lib/format';

export const dynamic = 'force-dynamic';
const PAGE_SIZE = 50;



export default async function HrData({ searchParams }: { searchParams: Promise<Raw> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  if (!user) return <div className="card"><h3>Chưa đăng nhập</h3></div>;

  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
  const slug = one(sp.object);
  const object = slug ? objectFromSlug(slug) : null;
  const q = one(sp.q);
  const dept = one(sp.department);
  const page = Math.max(1, Number(one(sp.page) ?? 1) || 1);
  const today = startOfDay(new Date());

  const scoped = scopeCandidates(user, (await getSnapshot()).candidates);
  let list = scoped.filter((c) => (object ? c.object === object : true));
  if (dept) list = list.filter((c) => c.department === dept);
  if (q) {
    const needle = q.toLowerCase();
    list = list.filter((c) => c.code.toLowerCase().includes(needle) || c.name.toLowerCase().includes(needle));
  }
  list.sort((a, b) => a.name.localeCompare(b.name, 'vi'));

  await recordAudit(user.email, 'view_list', `HR Data ${JSON.stringify({ object: slug, q, dept, page })} -> ${list.length} dòng`);

  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const settings = await getAlertSettings();
  const rows = list.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map((c) => toRow(c, today, settings));
  const deptOptions = [...new Set(scoped.map((c) => c.department).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
  const base = '/du-lieu';
  const color = object ? OBJECT_COLORS[object] : '#0b2545';
  const style = { ['--obj' as string]: color } as CSSProperties;

  return (
    <div style={style}>
      <h2 style={{ margin: '0 0 4px' }}>HR Data</h2>
      <p className="hint" style={{ color: '#64748b', marginTop: 0 }}>Danh sách ứng viên trong phạm vi quyền của bạn. Tổng: {fmtInt(list.length)} dòng.</p>

      <form className="filters" method="get" action={base}>
        {slug && <input type="hidden" name="object" value={slug} />}
        <label>Tìm theo tên hoặc Mã UV<input name="q" defaultValue={q ?? ''} placeholder="Ví dụ: Nguyễn hoặc UV00012" /></label>
        {canSeeAll(user) || deptOptions.length > 1 ? (
          <label>Bộ phận
            <select name="department" defaultValue={dept ?? ''}>
              <option value="">Tất cả</option>
              {deptOptions.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
        ) : null}
        <button className="btn" type="submit">Tìm</button>
        <Link className="btn ghost" href={base}>Xóa lọc</Link>
      </form>

      <div className="meta">
        <span>Đối tượng:</span>
        <Link href={withParams(base, sp, { object: undefined, page: undefined })} className="pill">Tất cả</Link>
        {OBJECTS.map((o) => (
          <Link key={o} href={withParams(base, sp, { object: SLUG[o], page: undefined })} className="pill" style={{ color: OBJECT_COLORS[o] }}>
            {OBJECT_LABELS[o]}
          </Link>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Mã UV</th><th>Họ và tên</th><th>Vị trí ứng tuyển</th><th>Nguồn</th><th>Tiến độ</th><th>Cảnh báo</th>
              <th>Ngày nhận HS</th><th>Ngày PV</th><th>Ngày nhận BB PV</th><th>Ngày trình</th><th>Ngày nhận việc</th>
              <th>Học vấn</th><th>Trường</th><th>Chuyên ngành</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? rows.map((r) => (
              <tr key={r.code}>
                <td>{r.code}</td>
                <td><strong>{r.name}</strong></td>
                <td>{r.position}</td>
                <td>{r.source}</td>
                <td>{r.status}</td>
                <td>{r.alert ? <span className="pill warn">{r.alert}</span> : ''}</td>
                <td>{r.applyDate}</td><td>{r.interviewDate}</td><td>{r.minutesDate}</td><td>{r.submitDate}</td><td>{r.hireDate}</td>
                <td>{r.education}</td><td>{r.school}</td><td>{r.major}</td>
              </tr>
            )) : (
              <tr><td colSpan={14} className="empty">Không có ứng viên phù hợp</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="pager">
        {current > 1 && <Link className="btn ghost" href={withParams(base, sp, { page: String(current - 1) })}>← Trước</Link>}
        <span>Trang {current}/{pages}</span>
        {current < pages && <Link className="btn ghost" href={withParams(base, sp, { page: String(current + 1) })}>Sau →</Link>}
      </div>
    </div>
  );
}

