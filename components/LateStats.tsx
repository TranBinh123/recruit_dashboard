import Link from 'next/link';
import { BarChart3 } from 'lucide-react';
import { SectionTitle } from './SectionTitle';
import { LinkPending } from './LinkPending';
import { LATE_TYPE_LABELS, LateQuery, LateReport } from '../lib/late';
import { fmtInt, fmtPct, withParams } from '../lib/format';
import type { Raw } from '../lib/params';

// Thẻ tổng quan đồng thời là bộ lọc (bấm lại để bỏ chọn), bên dưới là danh sách chi tiết.
export function LateStats({ report, query, path, params, slug }: {
  report: LateReport;
  query: LateQuery;
  path: string;
  params: Raw;
  slug: string;
}) {
  const href = (over: Record<string, string | undefined>) => withParams(path, params, { lpage: undefined, ...over });
  const card = (key: string, label: string, value: number, sub: string, active: boolean, to: string) => (
    <Link key={key} href={to} scroll={false} className={active ? 'kpi stat active' : 'kpi stat'} aria-current={active ? 'true' : undefined}>
      <div className="label">{label}<LinkPending /></div>
      <div className="value">{fmtInt(value)}</div>
      <div className="sub">{sub}</div>
    </Link>
  );

  return (
    <section className="card late-stats" aria-labelledby="late-title">
      <div id="late-title"><SectionTitle icon={BarChart3}>Thống kê hồ sơ trễ hạn</SectionTitle></div>
      <p className="hint">
        Chỉ tính hồ sơ đang quá hạn; bước đã hoàn thành không tính. Bấm vào một giai đoạn để lọc danh sách.
      </p>

      <div className="grid-stat total">
        {card('all', 'Tổng hồ sơ đang trễ', report.late,
          report.total ? `${fmtPct(report.late / report.total, 1)} trên ${fmtInt(report.total)} hồ sơ` : 'Không có hồ sơ',
          !query.type, href({ ltype: undefined }))}
      </div>
      <p className="stage-title">Đang trễ ở giai đoạn nào</p>
      <div className="grid-stat">
        {report.byType.map((t) =>
          card(t.type, LATE_TYPE_LABELS[t.type].label, t.count,
            t.avgDays === null ? 'Không có hồ sơ'
              : `${fmtPct(t.count / report.late, 1)} tổng trễ · TB ${t.avgDays.toFixed(1).replace('.', ',')} ${LATE_TYPE_LABELS[t.type].unit}`,
            query.type === t.type, href({ ltype: query.type === t.type ? undefined : t.type })))}
      </div>

      {report.rows.length ? (
        <>
          <div className="table-wrap" role="region" aria-label="Danh sách hồ sơ trễ hạn" tabIndex={0}>
            <table>
              <thead>
                <tr><th>Mã UV</th><th>Họ và tên</th><th>Giai đoạn trễ</th><th>Số ngày trễ</th><th>Tiến độ</th><th>Bộ phận</th><th>Vị trí</th></tr>
              </thead>
              <tbody>
                {report.rows.map(({ candidate: c, delay }) => (
                  <tr key={c.code}>
                    <td><Link className="link" href={`/du-lieu?object=${slug}&q=${encodeURIComponent(c.code)}`}>{c.code}</Link></td>
                    <td><strong>{c.name}</strong></td>
                    <td><span className="pill warn">{LATE_TYPE_LABELS[delay.type].label}</span></td>
                    <td>{delay.days} {LATE_TYPE_LABELS[delay.type].unit}</td>
                    <td>{c.status}</td>
                    <td>{c.department}</td>
                    <td>{c.position}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pager">
            <span>{fmtInt(report.matched)} hồ sơ</span>
            {report.page > 1 && <Link className="btn ghost" scroll={false} href={href({ lpage: String(report.page - 1) })}>← Trước<LinkPending /></Link>}
            <span>Trang {report.page}/{report.pages}</span>
            {report.page < report.pages && <Link className="btn ghost" scroll={false} href={href({ lpage: String(report.page + 1) })}>Sau →<LinkPending /></Link>}
          </div>
        </>
      ) : (
        <div className="empty">
          Không có hồ sơ trễ hạn theo bộ lọc này.
          {query.type && <> <Link className="link" scroll={false} href={href({ ltype: undefined })}>Xem tất cả giai đoạn</Link></>}
        </div>
      )}
    </section>
  );
}
