// Lưu và đọc snapshot ứng viên trong Postgres.
import { pool } from './db';
import { Candidate, parseDate } from './candidate';
import { ObjectType } from './domain';

type Stored = Omit<Candidate, 'applyDate' | 'interviewDate' | 'minutesDate' | 'submitDate' | 'hireDate'> & {
  applyDate: string | null; interviewDate: string | null; minutesDate: string | null; submitDate: string | null; hireDate: string | null;
};

function iso(d: Date | null): string | null {
  if (!d) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function fromIso(s: string | null): Date | null {
  if (!s) return null;
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toStored(c: Candidate): Stored {
  return {
    ...c,
    applyDate: iso(c.applyDate),
    interviewDate: iso(c.interviewDate),
    minutesDate: iso(c.minutesDate),
    submitDate: iso(c.submitDate),
    hireDate: iso(c.hireDate),
  };
}

export function fromStored(s: Stored): Candidate {
  return {
    ...s,
    object: (s.object as ObjectType | null) ?? null,
    applyDate: fromIso(s.applyDate),
    interviewDate: fromIso(s.interviewDate),
    minutesDate: fromIso(s.minutesDate),
    submitDate: fromIso(s.submitDate),
    hireDate: fromIso(s.hireDate),
  };
}

// Đảm bảo mã UV là khóa duy nhất. Nếu trùng hoặc trống, thêm hậu tố.
function uniqueKeys(list: Candidate[]): Candidate[] {
  const seen = new Map<string, number>();
  return list.map((c, i) => {
    let base = c.code || `NOCODE-${i + 2}`;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return n === 1 ? { ...c, code: base } : { ...c, code: `${base}-${n}` };
  });
}

export async function saveSnapshot(list: Candidate[], issues: string[], by: string): Promise<number> {
  const rows = uniqueKeys(list).map((c) => ({ code: c.code, data: toStored(c) }));
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM candidates');
    await client.query(
      `INSERT INTO candidates (code, data)
       SELECT r->>'code', r->'data' FROM jsonb_array_elements($1::jsonb) AS r`,
      [JSON.stringify(rows)],
    );
    await client.query(
      `INSERT INTO sync_state (id, synced_at, synced_by, row_count, issues)
       VALUES (1, now(), $1, $2, $3::jsonb)
       ON CONFLICT (id) DO UPDATE SET synced_at = now(), synced_by = $1, row_count = $2, issues = $3::jsonb`,
      [by, rows.length, JSON.stringify(issues.slice(0, 200))],
    );
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
  return rows.length;
}

export interface LoadedSnapshot {
  candidates: Candidate[];
  syncedAt: Date | null;
  syncedBy: string | null;
  issues: string[];
}

export async function loadSnapshot(): Promise<LoadedSnapshot> {
  const meta = await pool.query<{ synced_at: Date; synced_by: string; issues: string[] }>(
    'SELECT synced_at, synced_by, issues FROM sync_state WHERE id = 1',
  );
  const rows = await pool.query<{ data: Stored }>('SELECT data FROM candidates');
  return {
    candidates: rows.rows.map((r) => fromStored(r.data)),
    syncedAt: meta.rows[0]?.synced_at ?? null,
    syncedBy: meta.rows[0]?.synced_by ?? null,
    issues: meta.rows[0]?.issues ?? [],
  };
}
