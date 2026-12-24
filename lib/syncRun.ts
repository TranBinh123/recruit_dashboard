// Một lần đồng bộ: đọc Sheet -> làm sạch -> ghi Postgres -> ghi audit log.
import { fetchDataSheet } from './sheetsSync';
import { rowsToCandidates, missingColumns } from './sheetMapping';
import { saveSnapshot } from './persist';
import { pool } from './db';

export interface SyncResult {
  rows: number;
  issues: number;
  syncedAt: string;
}

export async function runSync(actorEmail: string): Promise<SyncResult> {
  const values = await fetchDataSheet();
  if (values.length < 2) throw new Error('Tab Data không có dữ liệu');
  const headers = (values[0] as unknown[]).map((h) => String(h ?? ''));
  const missing = missingColumns(headers);
  if (missing.length) throw new Error(`Thiếu cột trong tab Data: ${missing.join(', ')}`);

  const { candidates, issues } = rowsToCandidates(headers, values.slice(1));
  const rows = await saveSnapshot(candidates, issues, actorEmail);
  await pool.query('INSERT INTO audit_log (email, action, detail) VALUES ($1, $2, $3)', [
    actorEmail,
    'sync',
    `${rows} dòng, ${issues.length} lỗi dữ liệu`,
  ]);
  return { rows, issues: issues.length, syncedAt: new Date().toISOString() };
}
