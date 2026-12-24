// Domain email công ty được phép đăng ký. Dùng chung cho client và server, không import gì khác.
const DEFAULT_DOMAINS = 'banahills.com.vn,sungroup.com.vn';

export const ALLOWED_EMAIL_DOMAINS = (process.env.NEXT_PUBLIC_ALLOWED_EMAIL_DOMAINS ?? DEFAULT_DOMAINS)
  .split(',')
  .map((d) => d.trim().toLowerCase())
  .filter(Boolean);

// So khớp đúng phần sau dấu @, tránh trường hợp "x@fakebanahills.com.vn" lọt qua.
export function isAllowedEmail(email: string): boolean {
  const at = email.lastIndexOf('@');
  if (at < 0) return false;
  return ALLOWED_EMAIL_DOMAINS.includes(email.slice(at + 1).toLowerCase());
}
