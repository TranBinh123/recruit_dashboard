// DỮ LIỆU MẪU GIẢ LẬP. Không lấy từ hồ sơ thật. Dùng để chạy thử giao diện đến khi nối Google Sheet.
import { Candidate } from './candidate';
import { ObjectType } from './domain';

const SURNAMES = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Đặng', 'Bùi'];
const MIDDLE = ['Văn', 'Thị', 'Minh', 'Ngọc', 'Quốc', 'Thu'];
const GIVEN = ['An', 'Bình', 'Cường', 'Dung', 'Hà', 'Khánh', 'Linh', 'Mai', 'Nam', 'Phúc', 'Quang', 'Trang'];

const DEPARTMENTS = [
  'Phòng Nhà hàng', 'Phòng Kỹ thuật Cáp', 'Phòng Bảo trì xây dựng', 'Bộ phận Vận hành trò chơi',
  'Phòng Bếp', 'Bộ phận Hướng dẫn', 'Phòng An ninh', 'Phòng Hành chính / Bếp căng tin',
];
const POSITIONS = [
  'Nhân viên Kỹ thuật điện', 'Nhân viên Phục vụ', 'Nhân viên Vận hành trò chơi', 'Nhân viên Phụ bếp',
  'Nhân viên An ninh', 'Nhân viên Hướng dẫn',
];
const SOURCES = ['PNS', 'Form online', 'Khối giới thiệu', 'BP giới thiệu', 'CV qua email'];
const SCHOOLS = ['Đại học Huế', 'THPT Thái Phiên', 'Cao đẳng Thương Mại', 'Đại học Đà Nẵng'];
const EDUCATION = ['Cử nhân', 'Cao đẳng', 'Trung học phổ thông', 'Trung cấp'];

// Trạng thái kết thúc theo từng đối tượng, để mẫu có đủ mọi nhánh
const OUTCOMES: Record<ObjectType, string[]> = {
  co_huu: ['Gửi offer', 'Nhận việc', 'Nhận việc', 'Đã duyệt', 'Đã trình', 'Chuẩn bị trình', 'Không đạt PV', 'Rút hồ sơ'],
  dich_vu: ['Tiếp nhận hồ sơ', 'Chờ phỏng vấn', 'Chờ biên bản PV', 'Chuẩn bị trình', 'Đã trình', 'Nhận việc', 'Nhận việc', 'Không đạt PV', 'Không đạt', 'Đạt nhưng Không nhận việc', 'BP không lựa chọn', 'Rút hồ sơ'],
  dich_vu_tet: ['Tiếp nhận hồ sơ', 'Đã trình', 'Nhận việc', 'Không đạt PV', 'Rút hồ sơ'],
};

// Phần RNG đơn giản, có seed để mỗi lần chạy ra cùng dữ liệu
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function day(base: Date, offset: number) {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
}

export function sampleCandidates(count = 200, seed = 42): Candidate[] {
  const r = rng(seed);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const today = new Date(2026, 11, 23);
  const out: Candidate[] = [];
  const objects: ObjectType[] = ['dich_vu', 'dich_vu', 'dich_vu', 'dich_vu', 'co_huu', 'dich_vu_tet'];

  for (let i = 0; i < count; i++) {
    const object = pick(objects);
    const status = pick(OUTCOMES[object]);
    const applyOffset = -Math.floor(r() * 85);
    const apply = day(today, applyOffset);
    const hasPV = !['Tiếp nhận hồ sơ', 'Bổ sung hồ sơ'].includes(status) && status !== 'Chờ phỏng vấn';
    const pv = hasPV ? day(apply, 3 + Math.floor(r() * 10)) : null;
    const hasBB = ['Chờ biên bản PV', 'Chuẩn bị trình', 'Đã trình', 'Đã duyệt', 'Nhận việc', 'Đạt nhưng Không nhận việc', 'Gửi offer'].includes(status);
    const bb = hasBB && pv ? day(pv, 1) : null;
    const trinh = ['Đã trình', 'Đã duyệt', 'Nhận việc', 'Gửi offer', 'Đạt nhưng Không nhận việc'].includes(status) && bb ? day(bb, 1) : null;
    const hire = status === 'Nhận việc' && trinh ? day(trinh, 2 + Math.floor(r() * 6)) : null;

    out.push({
      code: `UV${String(i + 1).padStart(5, '0')}`,
      name: `${pick(SURNAMES)} ${pick(MIDDLE)} ${pick(GIVEN)}`,
      position: pick(POSITIONS),
      department: pick(DEPARTMENTS),
      object,
      source: pick(SOURCES),
      status,
      applyDate: apply,
      interviewDate: pv,
      minutesDate: bb,
      submitDate: trinh,
      hireDate: hire,
      education: pick(EDUCATION),
      school: pick(SCHOOLS),
      major: pick(['Quản trị Khách sạn', 'Kế toán', 'Điện công nghiệp', 'Công nghệ thông tin']),
    });
  }
  return out;
}
