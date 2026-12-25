'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '../../lib/auth';
import { canManageSettings, Role } from '../../lib/rbac';
import bcrypt from 'bcryptjs';
import { upsertUser, deleteUser, userExists, unlockUser } from '../../lib/users';
import { saveAlertSettings, ALERT_LIMITS } from '../../lib/settings';
import { recordAudit } from '../../lib/audit';
import { getSnapshot } from '../../lib/store';

const ROLES: Role[] = ['admin', 'hr', 'dept'];
// ID đăng nhập: tên tài khoản (chữ thường, số, . _ -) hoặc email.
const ID_RE = /^[a-z0-9][a-z0-9._-]{2,63}$|^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

// Quyền được kiểm tra lại ở đây, không tin form từ trình duyệt.
async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || !canManageSettings(user)) throw new Error('Không có quyền');
  return user;
}

function back(msg: string, ok: boolean): never {
  revalidatePath('/admin');
  redirect(`/admin?${new URLSearchParams({ msg, ok: ok ? '1' : '0' }).toString()}`);
}

export async function saveUserAction(formData: FormData) {
  const admin = await requireAdmin();
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  if (!ID_RE.test(email)) back('ID không hợp lệ (chữ thường, số, . _ -, tối thiểu 3 ký tự, hoặc email)', false);

  const role = String(formData.get('role') ?? '') as Role;
  if (!ROLES.includes(role)) back('Vai trò không hợp lệ', false);

  const active = formData.get('active') === 'on';
  if (email === admin.email.toLowerCase() && (role !== 'admin' || !active)) {
    back('Không thể tự hạ quyền hoặc khóa chính tài khoản của bạn', false);
  }

  // Chỉ nhận bộ phận có trong dữ liệu hiện tại, tránh gõ sai tên
  const known = new Set((await getSnapshot()).candidates.map((c) => c.department).filter(Boolean));
  const departments = role === 'dept'
    ? formData.getAll('departments').map(String).filter((d) => known.has(d))
    : [];
  if (role === 'dept' && departments.length === 0) {
    back('Tài khoản bộ phận cần ít nhất một bộ phận', false);
  }

  // Mật khẩu: bắt buộc khi tạo mới, tùy chọn khi sửa (để trống = giữ nguyên).
  const password = String(formData.get('password') ?? '');
  if (password && password.length < MIN_PASSWORD) back(`Mật khẩu cần ít nhất ${MIN_PASSWORD} ký tự`, false);
  if (!password && !(await userExists(email))) back('Tài khoản mới cần đặt mật khẩu', false);
  const passwordHash = password ? await bcrypt.hash(password, 10) : undefined;

  await upsertUser({ email, role, departments, active }, passwordHash);
  await recordAudit(admin.email, 'admin_change',
    `${email}: vai trò ${role}, ${active ? 'đang hoạt động' : 'đã khóa'}, bộ phận: ${departments.join('; ') || '(không)'}${passwordHash ? ', đặt mật khẩu' : ''}`);
  back(`Đã lưu ${email}`, true);
}

export async function deleteUserAction(formData: FormData) {
  const admin = await requireAdmin();
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  if (!ID_RE.test(email)) back('ID không hợp lệ', false);
  if (formData.get('confirm') !== 'on') back('Cần tick xác nhận trước khi xóa', false);
  if (email === admin.email.toLowerCase()) back('Không thể xóa chính tài khoản của bạn', false);

  await deleteUser(email);
  await recordAudit(admin.email, 'admin_change', `Xóa tài khoản ${email}`);
  back(`Đã xóa ${email}`, true);
}

export async function unlockUserAction(formData: FormData) {
  const admin = await requireAdmin();
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  if (!ID_RE.test(email)) back('ID không hợp lệ', false);

  await unlockUser(email);
  await recordAudit(admin.email, 'admin_change', `Mở khóa đăng nhập ${email}`);
  back(`Đã mở khóa ${email}`, true);
}

export async function saveAlertsAction(formData: FormData) {
  const admin = await requireAdmin();
  const read = (key: string, [min, max]: readonly number[]) => {
    const n = Number(formData.get(key));
    if (!Number.isInteger(n) || n < min || n > max) return null;
    return n;
  };
  const interviewDays = read('interviewDays', ALERT_LIMITS.interviewDays);
  const minutesDays = read('minutesDays', ALERT_LIMITS.minutesDays);
  const submitWorkdays = read('submitWorkdays', ALERT_LIMITS.submitWorkdays);
  if (interviewDays === null || minutesDays === null || submitWorkdays === null) {
    back('Số ngày không hợp lệ (phỏng vấn 1–60, biên bản 0–30, trình 0–30)', false);
  }

  const settings = { interviewDays, minutesDays, submitWorkdays } as const;
  await saveAlertSettings(settings, admin.email);
  await recordAudit(admin.email, 'admin_change',
    `Ngưỡng cảnh báo: phỏng vấn ${interviewDays}, biên bản ${minutesDays}, trình ${submitWorkdays} ngày làm việc`);
  back('Đã lưu ngưỡng cảnh báo', true);
}
