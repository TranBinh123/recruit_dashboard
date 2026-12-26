import { AuthError } from 'next-auth';
import { redirect } from 'next/navigation';
import { signIn } from '../../auth';
import { PasswordInput } from '../../components/PasswordInput';

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;

  async function loginWithPassword(formData: FormData) {
    'use server';
    try {
      await signIn('password', {
        id: String(formData.get('id') ?? ''),
        password: String(formData.get('password') ?? ''),
        redirectTo: '/',
      });
    } catch (err) {
      if (err instanceof AuthError) redirect('/login?err=1');
      throw err; // redirect thành công cũng đi qua đây, phải ném lại
    }
  }

  return (
    <section className="login-hero">
      <div className="login-card">
        <div className="login-head">
          <span className="login-badge" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="#0b2545">
              <circle cx="12" cy="7" r="3" />
              <path d="M6 19c0-3.3 2.7-6 6-6s6 2.7 6 6z" />
              <circle cx="5" cy="10" r="2" />
              <circle cx="19" cy="10" r="2" />
            </svg>
          </span>
          <div>
            <h2>Đăng nhập HIRING HUB</h2>
            <p>Tài khoản do Admin cấp cho từng bộ phận.</p>
          </div>
        </div>

        {sp.err && <div className="notice err">ID hoặc mật khẩu không đúng, hoặc tài khoản đã bị khóa. Nếu vừa nhập sai nhiều lần, hãy thử lại sau 15 phút.</div>}

        <form action={loginWithPassword}>
          <label className="login-label" htmlFor="login-id">ID đăng nhập</label>
          <input id="login-id" className="login-input" name="id" required autoComplete="username" placeholder="Nhập ID đăng nhập" />
          <label className="login-label" htmlFor="login-pw">Mật khẩu</label>
          <PasswordInput />
          <button className="login-submit" type="submit">
            Đăng nhập <span aria-hidden="true">›</span>
          </button>
        </form>

        <div className="login-or"><span>Hoặc</span></div>

        <form
          action={async () => {
            'use server';
            await signIn('google', { redirectTo: '/' });
          }}
        >
          <button className="login-google" type="submit">Đăng nhập tài khoản admin</button>
        </form>
      </div>
    </section>
  );
}
