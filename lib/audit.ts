// Nhật ký truy cập, lưu trong bảng audit_log (Postgres). Giữ 31 ngày.
import { pool } from './db';

export type AuditAction = 'view_dashboard' | 'view_list' | 'view_candidate' | 'sync' | 'admin_change';

export interface AuditEntry {
  at: Date;
  email: string;
  action: string;
  detail: string;
}

const enabled = () => Boolean(process.env.POSTGRES_URL);

export async function recordAudit(email: string, action: AuditAction, detail: string): Promise<void> {
  if (!enabled()) return;
  try {
    await pool.query('INSERT INTO audit_log (email, action, detail) VALUES ($1, $2, $3)', [
      email,
      action,
      detail.slice(0, 500),
    ]);
    await pool.query("DELETE FROM audit_log WHERE at < now() - interval '31 days'");
  } catch (e) {
    // Không để lỗi ghi nhật ký làm hỏng trang. Lỗi được ghi ra log server.
    console.error('audit write failed', e);
  }
}

export async function listAudit(limit = 100): Promise<AuditEntry[]> {
  if (!enabled()) return [];
  const { rows } = await pool.query<AuditEntry>(
    'SELECT at, email, action, detail FROM audit_log ORDER BY at DESC LIMIT $1',
    [limit],
  );
  return rows;
}
