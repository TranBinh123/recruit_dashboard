import { signIn } from '../../auth';
import EmailLinkForm from '../../components/EmailLinkForm';

export default function Login() {
  return (
    <div className="card" style={{ maxWidth: 420, margin: '40px auto' }}>
      <h3>Đăng nhập TalentFlow</h3>
      <p className="hint">Chỉ tài khoản đã được Admin duyệt mới vào được.</p>
      <EmailLinkForm />
      <form
        style={{ marginTop: 20, borderTop: '1px solid #e5e7eb', paddingTop: 16 }}
        action={async () => {
          'use server';
          await signIn('google', { redirectTo: '/' });
        }}
      >
        <button className="btn" type="submit">Đăng nhập tài khoản admin</button>
      </form>
    </div>
  );
}
