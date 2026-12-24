import { getCurrentUser, } from '../../lib/auth';
import { canManageSettings } from '../../lib/rbac';
import { getSnapshot } from '../../lib/store';
import { ALERT_DEFAULTS } from '../../lib/domain';
import { listAudit } from '../../lib/audit';
import { fmtDateTime, fmtInt } from '../../lib/format';
import { SyncButton } from '../../components/SyncButton';

export const dynamic = 'force-dynamic';

export default async function Admin() {
  const user = await getCurrentUser();
  if (!user || !canManageSettings(user)) return <div className="card"><h3>Không có quyền truy cập</h3></div>;
  const snap = await getSnapshot();
  const audit = listAudit().slice(0, 100);
  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Quản trị</h2>
      <div className="grid-2">
        <section className="card">
          <h3>Đồng bộ Google Sheet</h3>
          <p className="hint">Nút đồng bộ sẽ kích hoạt khi nối Google Sheets API (cần service account và quyền đọc tab Data).</p>
          <p>Lần đồng bộ gần nhất: <strong>{fmtDateTime(snap.syncedAt)}</strong>{snap.syncedBy ? ` (bởi ${snap.syncedBy})` : ''}</p>
          <p>Số dòng ứng viên: <strong>{fmtInt(snap.candidates.length)}</strong></p>
          <p>Lỗi chất lượng dữ liệu: <strong>{fmtInt(snap.issues.length)}</strong></p>
          <SyncButton />
          {snap.issues.length > 0 && (
            <details style={{ marginTop: 10 }}>
              <summary>Xem lỗi dữ liệu ({fmtInt(snap.issues.length)})</summary>
              <ul style={{ fontSize: 13 }}>{snap.issues.slice(0, 50).map((x, i) => <li key={i}>{x}</li>)}</ul>
            </details>
          )}
        </section>
        <section className="card">
          <h3>Ngưỡng cảnh báo trễ</h3>
          <p className="hint">Admin chỉnh được trong bản đầy đủ. Hiện đang dùng giá trị mặc định.</p>
          <ul>
            <li>Phỏng vấn: {ALERT_DEFAULTS.interviewDays} ngày kể từ ngày nhận HS</li>
            <li>Trả biên bản: {ALERT_DEFAULTS.minutesDays} ngày kể từ ngày PV</li>
            <li>Trình: {ALERT_DEFAULTS.submitWorkdays} ngày làm việc kể từ ngày nhận BB</li>
          </ul>
        </section>
      </div>
      <section className="card" style={{ marginTop: 12 }}>
        <h3>Nhật ký truy cập (giữ 1 tháng)</h3>
        {audit.length ? (
          <div className="table-wrap" style={{ maxHeight: 360 }}>
            <table>
              <thead><tr><th>Thời điểm</th><th>Người dùng</th><th>Hành động</th><th>Chi tiết</th></tr></thead>
              <tbody>
                {audit.map((a, i) => (
                  <tr key={i}><td>{fmtDateTime(a.at)}</td><td>{a.email}</td><td>{a.action}</td><td>{a.detail}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="empty">Chưa có nhật ký</div>}
      </section>
    </div>
  );
}
