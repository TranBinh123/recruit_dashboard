// Nguồn dữ liệu cho giao diện: snapshot trong Postgres (đã đồng bộ thủ công).
// Không có POSTGRES_URL (chạy thử trên máy) thì dùng dữ liệu mẫu.
import { Candidate } from './candidate';
import { sampleCandidates } from './sample';
import { loadSnapshot } from './persist';

export interface Snapshot {
  candidates: Candidate[];
  syncedAt: Date | null;
  syncedBy: string | null;
  issues: string[];
  isSample: boolean;
}

export async function getSnapshot(): Promise<Snapshot> {
  if (!process.env.POSTGRES_URL) {
    return { candidates: sampleCandidates(), syncedAt: new Date(), syncedBy: null, issues: [], isSample: true };
  }
  const s = await loadSnapshot();
  return { ...s, isSample: false };
}
