import { getCurrentUser } from '../../lib/auth';
import { Bell, RefreshCw, ScrollText, Users } from 'lucide-react';
import { SectionTitle } from '../../components/SectionTitle';
import { canManageSettings } from '../../lib/rbac';
import { getSnapshot } from '../../lib/store';
import { listAudit } from '../../lib/audit';
import { listUsers } from '../../lib/users';
import { getAlertSettings } from '../../lib/settings';
import { fmtDateTime, fmtInt } from '../../lib/format';
import { SyncButton } from '../../components/SyncButton';
import { ActionForm, PendingButton } from '../../components/ActionForm';
import { saveUserAction, saveAlertsAction, deleteUserAction, unlockUserAction } from './actions';
import { OBJECT_LABELS } from '../../lib/domain';

export const dynamic = 'force-dynamic';

const ROLE_LABEL: Record<string, string> = {
  admin: 'Admin',
  hr: 'HR',
  dept: 'Người dùng bộ phận',
};

function UserForm({ email, role, departments, active, known, isNew }: {
  email?: string; role: string; departments: string[]; active: boolean; known: string[]; isNew?: boolean;
}) {
  return (
    <ActionForm action={saveUserAction} className="user-form">
      <label>ID đăng nhập
        <input name="email" type="text" defaultValue={email ?? ''} readOnly={!isNew} required placeholder="ví dụ: bep-cafe hoặc email" />
      </label>
      <label>{isNew ? 'Mật khẩu ban đầu (tối thiểu 8 ký tự)' : 'Đặt lại mật khẩu (để trống nếu không đổi)'}
        <input name="password" type="password" minLength={8} required={isNew} autoComplete="new-password" />
      </label>
      <label>Vai trò
        <select name="role" defaultValue={role}>
          <option value="admin">Admin</option>
          <option value="hr">HR</option>
          <option value="dept">Người dùng bộ phận</option>
        </select>
      </label>
      <fieldset className="depts">
        <legend>Bộ phận được xem (chỉ với người dùng bộ phận)</legend>
        <div className="checks">
          {known.map((d) => (
            <label key={d} className="check">
              <input type="checkbox" name="departments" value={d} defaultChecked={departments.includes(d)} />
              <span>{d}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="check">
        <input type="checkbox" name="active" defaultChecked={active} />
        <span>Đang hoạt động (cho phép đăng nhập)</span>
      </label>
      <PendingButton label={isNew ? 'Thêm người dùng' : 'Lưu thay đổi'} pendingLabel="Đang lưu..." />
    </ActionForm>
  );
}

export default async function Admin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await getCurrentUser();
  if (!user || !canManageSettings(user)) return <div className="card"><h3>Không có quyền truy cập</h3></div>;

  const sp = await searchParams;
  const msg = Array.isArray(sp.msg) ? sp.msg[0] : sp.msg;
  const msgOk = (Array.isArray(sp.ok) ? sp.ok[0] : sp.ok) === '1';

  // Tải song song để giảm thời gian chờ (mỗi truy vấn là một lượt gọi tới database).
  const [snap, users, alerts, audit] = await Promise.all([getSnapshot(), listUsers(), getAlertSettings(), listAudit()]);
  const known = [...new Set(snap.candidates.map((c) => c.department).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Quản trị</h2>
      {msg && <div className={`notice ${msgOk ? 'ok' : 'err'}`}>{msg}</div>}

      <div className="grid-2">
        <section className="card">
          <SectionTitle icon={RefreshCw}>Đồng bộ Google Sheet</SectionTitle>
          <p className="hint">Lấy dữ liệu từ tab Data, làm sạch, lưu vào hệ thống.</p>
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
          <SectionTitle icon={Bell}>Ngưỡng cảnh báo trễ</SectionTitle>
          <p className="hint">Dùng để đánh dấu hồ sơ trễ trên dashboard và trang HR Data.</p>
          <ActionForm action={saveAlertsAction} className="alert-form">
            <label>Phỏng vấn (ngày kể từ ngày nhận HS)
              <input name="interviewDays" type="number" min={1} max={60} defaultValue={alerts.interviewDays} required />
            </label>
            <label>Trả biên bản (ngày kể từ ngày PV)
              <input name="minutesDays" type="number" min={0} max={30} defaultValue={alerts.minutesDays} required />
            </label>
            <label>Trình (ngày làm việc kể từ ngày nhận BB)
              <input name="submitWorkdays" type="number" min={0} max={30} defaultValue={alerts.submitWorkdays} required />
            </label>
            <PendingButton label="Lưu ngưỡng" pendingLabel="Đang lưu..." />
          </ActionForm>
        </section>
      </div>

      <section className="card" style={{ marginBottom: 16 }}>
        <SectionTitle icon={Users}>Người dùng</SectionTitle>
        <p className="hint">Chỉ email trong danh sách này mới đăng nhập được. Thay đổi có hiệu lực ở lần truy cập tiếp theo.</p>
        <div className="table-wrap" style={{ marginBottom: 16 }}>
          <table>
            <thead>
              <tr><th>Email</th><th>Vai trò</th><th>Bộ phận</th><th>Trạng thái</th><th>Sửa</th></tr>
            </thead>
            <tbody>
              {users.length ? users.map((u) => (
                <tr key={u.email}>
                  <td>{u.email}</td>
                  <td><span className="pill">{ROLE_LABEL[u.role]}</span></td>
                  <td style={{ whiteSpace: 'normal', maxWidth: 360 }}>{u.role === 'dept' ? u.departments.join(', ') || '—' : 'Tất cả'}</td>
                  <td>
                    {u.locked ? <span className="pill warn">Tạm khóa (sai mật khẩu)</span>
                      : u.active ? <span className="pill ok">Hoạt động</span>
                      : <span className="pill bad">Đã khóa</span>}
                  </td>
                  <td>
                    <details>
                      <summary className="link">Sửa</summary>
                      <UserForm email={u.email} role={u.role} departments={u.departments} active={u.active} known={known} />
                      {u.locked && (
                        <ActionForm action={unlockUserAction} className="user-form" style={{ marginTop: 8 }}>
                          <input type="hidden" name="email" value={u.email} />
                          <PendingButton label="Mở khóa đăng nhập" pendingLabel="Đang mở khóa..." />
                        </ActionForm>
                      )}
                      <ActionForm action={deleteUserAction} className="user-form" style={{ marginTop: 8 }}>
                        <input type="hidden" name="email" value={u.email} />
                        <label className="check">
                          <input type="checkbox" name="confirm" required />
                          <span>Xác nhận xóa tài khoản này</span>
                        </label>
                        <PendingButton label="Xóa tài khoản" pendingLabel="Đang xóa..." style={{ background: '#b42318' }} />
                      </ActionForm>
                    </details>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={5} className="empty">Chưa có người dùng</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <details>
          <summary className="link">+ Thêm người dùng</summary>
          <div style={{ marginTop: 12 }}>
            <UserForm role="dept" departments={[]} active isNew known={known} />
          </div>
        </details>
      </section>

      <section className="card" style={{ marginTop: 16 }}>
        <SectionTitle icon={ScrollText}>Nhật ký truy cập (giữ 31 ngày)</SectionTitle>
        {audit.length ? (
          <div className="table-wrap" style={{ maxHeight: 360 }}>
            <table>
              <thead><tr><th>Thời điểm</th><th>Người dùng</th><th>Hành động</th><th>Chi tiết</th></tr></thead>
              <tbody>
                {audit.map((a, i) => (
                  <tr key={i}>
                    <td>{fmtDateTime(new Date(a.at))}</td>
                    <td>{a.email}</td>
                    <td>{a.action}</td>
                    <td style={{ whiteSpace: 'normal' }}>{a.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="empty">Chưa có nhật ký</div>}
      </section>
    </div>
  );
}
