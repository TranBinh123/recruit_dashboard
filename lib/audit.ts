// Audit log chỉ ghi hành động xem. Giữ 1 tháng. Bản này lưu trong bộ nhớ; Postgres ở bước sau.
export interface AuditEntry {
  at: Date;
  email: string;
  action: 'view_dashboard' | 'view_list' | 'view_candidate' | 'sync';
  detail: string;
}

const RETENTION_MS = 31 * 24 * 60 * 60 * 1000;
const entries: AuditEntry[] = [];

export function recordAudit(email: string, action: AuditEntry['action'], detail: string) {
  const now = new Date();
  entries.push({ at: now, email, action, detail });
  const cutoff = now.getTime() - RETENTION_MS;
  while (entries.length && entries[0].at.getTime() < cutoff) entries.shift();
}

export function listAudit(): AuditEntry[] {
  return [...entries].reverse();
}
