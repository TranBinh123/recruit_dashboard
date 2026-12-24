// Nguồn dữ liệu cho giao diện. Hiện dùng dữ liệu mẫu.
// Khi nối Google Sheet: thay bằng đọc snapshot từ Postgres (đã đồng bộ thủ công).
import { Candidate } from './candidate';
import { sampleCandidates } from './sample';

export interface Snapshot {
  candidates: Candidate[];
  syncedAt: Date | null;
  issues: string[];
  isSample: boolean;
}

let cache: Snapshot | null = null;

export function getSnapshot(): Snapshot {
  if (!cache) {
    cache = {
      candidates: sampleCandidates(),
      syncedAt: new Date(),
      issues: [],
      isSample: true,
    };
  }
  return cache;
}
