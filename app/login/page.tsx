import { AuthError } from 'next-auth';
import { redirect } from 'next/navigation';
import { signIn } from '../../auth';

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
    <div className="card" style={{ maxWidth: 420, margin: '40px auto' }}>
      <h3>Đăng nhập TalentFlow</h3>
      <p className="hint">Tài khoản do Admin cấp cho từng bộ phận.</p>
      {sp.err && <div className="notice err">ID hoặc mật khẩu không đúng, hoặc tài khoản đã bị khóa.</div>}
      <form action={loginWithPassword} style={{ marginTop: 12 }}>
        <label style={{ display: 'block', marginBottom: 6 }}>ID đăng nhập</label>
        <input name="id" required autoComplete="username" style={{ width: '100%', padding: 8, marginBottom: 8 }} />
        <label style={{ display: 'block', marginBottom: 6 }}>Mật khẩu</label>
        <input name="password" type="password" required autoComplete="current-password" style={{ width: '100%', padding: 8, marginBottom: 12 }} />
        <button className="btn" type="submit">Đăng nhập</button>
      </form>
      <form
        style={{ marginTop: 20, borderTop: '1px solid #e5e7eb', paddingTop: 16 }}
        action={async () => {
          'use server';
          await signIn('google', { redirectTo: '/' });
        }}
      >
        <button className="btn" type="submit">Đăng nhập tài khoản admin (Google)</button>
      </form>
    </div>
  );
}
