// Ánh xạ cột của tab "Data" trong Google Sheet sang trường nội bộ.
// Chỉ đọc các cột cần thiết; cột nhạy cảm (SĐT, email, CCCD, địa chỉ...) không được đưa vào.
import { Candidate, parseDate, objectFromSheet } from './candidate';

export const DATA_TAB = 'Data';

export const COLUMN_MAP = {
  code: 'Mã UV',
  name: 'Họ và tên',
  position: 'Vị trí ứng tuyển',
  department: 'Bộ phận',
  object: 'ĐỐI TƯỢNG',
  source: 'Nguồn',
  status: 'Tiến độ',
  applyDate: 'Ngày nhận HS',
  interviewDate: 'Ngày PV',
  minutesDate: 'Ngày nhận BB PV',
  submitDate: 'Ngày trình',
  hireDate: 'Ngày nhận việc',
  education: 'Học vấn',
  school: 'Trường',
  major: 'Chuyên ngành',
} as const;

export type MappedField = keyof typeof COLUMN_MAP;

export interface MappingResult {
  candidates: Candidate[];
  issues: string[];   // lỗi chất lượng dữ liệu để hiện ở panel admin
}

// Kiểm tra header có đủ cột cần thiết không. Trả về danh sách cột thiếu.
export function missingColumns(headers: string[]): string[] {
  const set = new Set(headers.map((h) => h.trim()));
  return Object.values(COLUMN_MAP).filter((h) => !set.has(h));
}

export function rowsToCandidates(headers: string[], rows: unknown[][]): MappingResult {
  const idx = {} as Record<MappedField, number>;
  for (const key of Object.keys(COLUMN_MAP) as MappedField[]) {
    idx[key] = headers.findIndex((h) => h.trim() === COLUMN_MAP[key]);
  }
  const issues: string[] = [];
  const candidates: Candidate[] = [];

  rows.forEach((row, i) => {
    const get = (k: MappedField) => (idx[k] >= 0 ? row[idx[k]] : undefined);
    const str = (k: MappedField) => String(get(k) ?? '').trim();
    const code = str('code');
    const name = str('name');
    if (!name) return; // dòng trống hoặc chưa có họ tên
    const objRaw = str('object');
    const object = objectFromSheet(objRaw);
    const line = i + 2; // số dòng trong Sheet (có header)
    if (!code) issues.push(`Dòng ${line}: thiếu Mã UV`);
    if (!object) issues.push(`Dòng ${line}: Đối tượng không hợp lệ "${objRaw || '(trống)'}"`);
    candidates.push({
      code,
      name,
      position: str('position'),
      department: str('department'),
      object,
      source: str('source'),
      status: str('status'),
      applyDate: parseDate(get('applyDate')),
      interviewDate: parseDate(get('interviewDate')),
      minutesDate: parseDate(get('minutesDate')),
      submitDate: parseDate(get('submitDate')),
      hireDate: parseDate(get('hireDate')),
      education: str('education'),
      school: str('school'),
      major: str('major'),
    });
  });
  return { candidates, issues };
}
