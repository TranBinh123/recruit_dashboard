import { signIn } from '../../auth';

export default function Login() {
  return (
    <div className="card" style={{ maxWidth: 420, margin: '40px auto' }}>
      <h3>Đăng nhập TalentFlow</h3>
      <p className="hint">Chỉ tài khoản đã được Admin duyệt mới vào được.</p>
      <form
        action={async () => {
          'use server';
          await signIn('microsoft-entra-id', { redirectTo: '/' });
        }}
      >
        <button className="btn" type="submit">Đăng nhập bằng tài khoản công ty (Microsoft)</button>
      </form>
      <form
        style={{ marginTop: 12 }}
        action={async () => {
          'use server';
          await signIn('google', { redirectTo: '/' });
        }}
      >
        <button className="btn" type="submit">Đăng nhập bằng Google</button>
      </form>
    </div>
  );
}
