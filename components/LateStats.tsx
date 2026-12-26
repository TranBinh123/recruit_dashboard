import Link from 'next/link';
import { AlarmClock } from 'lucide-react';
import { SectionTitle } from './SectionTitle';
import { LinkPending } from './LinkPending';
import { LATE_TYPE_LABELS, LateQuery, LateReport } from '../lib/late';
import { fmtInt, withParams } from '../lib/format';
import type { Raw } from '../lib/params';

// Danh sách chi tiết hồ sơ đang trễ; lọc theo giai đoạn từ chú thích của biểu đồ.
export function LateStats({ report, query, path, params, slug }: {
  report: LateReport;
  query: LateQuery;
  path: string;
  params: Raw;
  slug: string;
}) {
  const href = (over: Record<string, string | undefined>) => withParams(path, params, { lpage: undefined, ...over });

  return (
    <section className="card late-list" aria-labelledby="late-title">
      <div id="late-title"><SectionTitle icon={AlarmClock}>Danh sách hồ sơ trễ hạn ({fmtInt(report.matched)})</SectionTitle></div>
      <p className="hint">
        Chỉ tính hồ sơ đang quá hạn; bước đã hoàn thành không tính.
        {query.type && <> Đang lọc: <strong>{LATE_TYPE_LABELS[query.type].label}</strong>. <Link className="link" scroll={false} href={href({ ltype: undefined })}>Xem tất cả giai đoạn<LinkPending /></Link></>}
      </p>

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
            {report.page > 1 && <Link className="btn ghost" scroll={false} href={href({ lpage: String(report.page - 1) })}>← Trước<LinkPending /></Link>}
            <span>Trang {report.page}/{report.pages}</span>
            {report.page < report.pages && <Link className="btn ghost" scroll={false} href={href({ lpage: String(report.page + 1) })}>Sau →<LinkPending /></Link>}
          </div>
        </>
      ) : (
        <div className="empty">Không có hồ sơ trễ hạn theo bộ lọc này.</div>
      )}
    </section>
  );
}
