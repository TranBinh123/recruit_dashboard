// Nghiệp vụ tuyển dụng: đối tượng, phễu, trạng thái. Nguồn: thống nhất với người dùng.

export type ObjectType = 'co_huu' | 'dich_vu' | 'dich_vu_tet';

export const OBJECTS: ObjectType[] = ['co_huu', 'dich_vu', 'dich_vu_tet'];

export const OBJECT_LABELS: Record<ObjectType, string> = {
  co_huu: 'Cơ hữu',
  dich_vu: 'Dịch vụ',
  dich_vu_tet: 'Dịch vụ Tết',
};

// Màu chủ đạo: placeholder, sẽ chốt sau.
export const OBJECT_COLORS: Record<ObjectType, string> = {
  co_huu: '#16a34a',
  dich_vu: '#0284c7',
  dich_vu_tet: '#dc2626',
};

// Giá trị cột "Đối tượng" trong Sheet -> mã nội bộ
export const OBJECT_FROM_SHEET: Record<string, ObjectType> = {
  'Cơ hữu': 'co_huu',
  'Dịch vụ': 'dich_vu',
  'Dịch vụ Tết': 'dich_vu_tet',
};

// Thứ tự các mốc trong phễu (dùng để so sánh "đã đi qua mốc nào")
export const STAGES = [
  'Tiếp nhận',
  'Đạt sàng lọc',
  'Đã phỏng vấn',
  'Đạt PV',
  'Đã trình',
  'Gửi offer',
  'Nhận việc',
] as const;
export type Stage = (typeof STAGES)[number];

// Phễu theo đối tượng (đúng như đã thống nhất)
export const FUNNEL: Record<ObjectType, Stage[]> = {
  co_huu: ['Tiếp nhận', 'Đạt sàng lọc', 'Đã phỏng vấn', 'Đạt PV', 'Đã trình', 'Gửi offer', 'Nhận việc'],
  dich_vu: ['Tiếp nhận', 'Đạt sàng lọc', 'Đã phỏng vấn', 'Đạt PV', 'Đã trình', 'Nhận việc'],
  dich_vu_tet: ['Tiếp nhận', 'Đã phỏng vấn', 'Đạt PV', 'Đã trình', 'Nhận việc'],
};

// Trạng thái "Tiến độ" trong Sheet -> mốc cao nhất đã đạt
export const STATUS_STAGE: Record<string, Stage> = {
  'Tiếp nhận hồ sơ': 'Tiếp nhận',
  'Bổ sung hồ sơ': 'Tiếp nhận',
  'Chờ phỏng vấn': 'Đạt sàng lọc',
  'Chờ biên bản PV': 'Đã phỏng vấn',
  'Không đạt PV': 'Đã phỏng vấn',
  'Chuẩn bị trình': 'Đạt PV',
  'Đạt nhưng Không nhận việc': 'Đạt PV',
  'Đã trình': 'Đã trình',
  'Đã duyệt': 'Đã trình',
  'Gửi offer': 'Gửi offer',
  'Nhận việc': 'Nhận việc',
};

// Trạng thái bị từ chối / kết thúc không tuyển
export const REJECTED_STATUSES = new Set([
  'Không đạt',
  'Không đạt PV',
  'Đạt nhưng Không nhận việc',
  'BP không lựa chọn',
]);
export const WITHDRAWN_STATUS = 'Rút hồ sơ';

// Các trạng thái mà cảnh báo trễ không áp dụng nữa (theo công thức trong Sheet)
export const NO_ALERT_STATUSES = new Set([
  'Không đạt',
  'Không đạt PV',
  'Đạt nhưng Không nhận việc',
  'BP không lựa chọn',
  'Rút hồ sơ',
  'Đã trình',
  'Đã duyệt',
  'Nhận việc',
]);

export const ALERT_DEFAULTS = {
  interviewDays: 7,     // hạn phỏng vấn tính từ ngày nhận HS
  minutesDays: 1,       // hạn trả biên bản tính từ ngày PV
  submitWorkdays: 1,    // hạn trình (ngày làm việc) tính từ ngày nhận BB
};
export type AlertSettings = typeof ALERT_DEFAULTS;
