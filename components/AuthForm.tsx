'use client';
import { useState, FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { getFirebaseAuth } from '../lib/firebaseClient';
import { ALLOWED_EMAIL_DOMAINS, isAllowedEmail } from '../lib/emailDomain';

type Mode = 'login' | 'register';
type Status = 'idle' | 'busy' | 'sent' | 'error';

const MIN_PASSWORD = 8;

function errorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Email này đã đăng ký. Hãy đăng nhập, hoặc dùng Quên mật khẩu.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email hoặc mật khẩu không đúng.';
    case 'auth/weak-password':
      return `Mật khẩu cần ít nhất ${MIN_PASSWORD} ký tự.`;
    case 'auth/invalid-email':
      return 'Email không hợp lệ.';
    case 'auth/too-many-requests':
      return 'Thử quá nhiều lần. Đợi vài phút rồi thử lại.';
    default:
      return `Có lỗi xảy ra (${code || 'không rõ'}). Thử lại sau.`;
  }
}

export default function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');

  function fail(text: string) {
    setStatus('error');
    setMessage(text);
  }

  function switchMode(next: Mode) {
    setMode(next);
    setStatus('idle');
    setMessage('');
  }

  async function register(address: string) {
    const auth = getFirebaseAuth();
    const cred = await createUserWithEmailAndPassword(auth, address, password);
    await sendEmailVerification(cred.user, { url: `${window.location.origin}/login` });
    // Chưa xác thực thì không được giữ phiên Firebase trên trình duyệt.
    await signOut(auth);
    setStatus('sent');
    setMessage(
      `Bước 1: bấm link xác thực trong thư gửi tới ${address} (kiểm tra cả mục Thư rác). ` +
        'Bước 2: sau khi xác thực, đăng nhập lại. Tài khoản sau đó chờ Admin phê duyệt.',
    );
  }

  async function login(address: string) {
    const auth = getFirebaseAuth();
    const cred = await signInWithEmailAndPassword(auth, address, password);
    if (!cred.user.emailVerified) {
      await sendEmailVerification(cred.user, { url: `${window.location.origin}/login` });
      await signOut(auth);
      fail('Email chưa được xác thực. Đã gửi lại thư xác thực, hãy bấm link trong thư rồi đăng nhập.');
      return;
    }
    const idToken = await cred.user.getIdToken();
    const res = await signIn('firebase', { idToken, redirect: false });
    await signOut(auth);
    if (!res || res.error) {
      fail(
        'Tài khoản đang chờ Admin phê duyệt. Nếu đã được duyệt mà vẫn không vào được, hãy liên hệ Admin.',
      );
      return;
    }
    router.replace('/');
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const address = email.trim().toLowerCase();
    if (!isAllowedEmail(address)) {
      return fail(`Chỉ nhận email thuộc: ${ALLOWED_EMAIL_DOMAINS.map((d) => '@' + d).join(', ')}`);
    }
    if (password.length < MIN_PASSWORD) return fail(`Mật khẩu cần ít nhất ${MIN_PASSWORD} ký tự.`);
    if (mode === 'register' && password !== confirm) return fail('Mật khẩu nhập lại không khớp.');

    setStatus('busy');
    setMessage('');
    try {
      if (mode === 'register') await register(address);
      else await login(address);
    } catch (err) {
      fail(errorMessage(err));
    }
  }

  async function forgotPassword() {
    const address = email.trim().toLowerCase();
    if (!isAllowedEmail(address)) {
      return fail(`Nhập email công ty trước (${ALLOWED_EMAIL_DOMAINS.map((d) => '@' + d).join(', ')}).`);
    }
    try {
      await sendPasswordResetEmail(getFirebaseAuth(), address, { url: `${window.location.origin}/login` });
      setStatus('sent');
      setMessage('Đã gửi thư đặt lại mật khẩu. Kiểm tra hộp thư (kể cả Thư rác).');
    } catch (err) {
      fail(errorMessage(err));
    }
  }

  const registeredDone = mode === 'register' && status === 'sent';

  return (
    <form onSubmit={submit} style={{ marginTop: 12 }}>
      <div style={{ display: 'flex', gap: 16, marginBottom: 12 }}>
        <button type="button" onClick={() => switchMode('login')}
          style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontWeight: mode === 'login' ? 700 : 400, textDecoration: mode === 'login' ? 'underline' : 'none' }}>
          Đăng nhập
        </button>
        <button type="button" onClick={() => switchMode('register')}
          style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontWeight: mode === 'register' ? 700 : 400, textDecoration: mode === 'register' ? 'underline' : 'none' }}>
          Đăng ký
        </button>
      </div>

      <label style={{ display: 'block', marginBottom: 6 }}>Email công ty</label>
      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
        placeholder={`ten@${ALLOWED_EMAIL_DOMAINS[0]}`} required style={{ width: '100%', padding: 8, marginBottom: 8 }} />

      <label style={{ display: 'block', marginBottom: 6 }}>Mật khẩu</label>
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
        minLength={MIN_PASSWORD} required autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
        style={{ width: '100%', padding: 8, marginBottom: 8 }} />

      {mode === 'register' && (
        <>
          <label style={{ display: 'block', marginBottom: 6 }}>Nhập lại mật khẩu</label>
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
            minLength={MIN_PASSWORD} required autoComplete="new-password" style={{ width: '100%', padding: 8, marginBottom: 8 }} />
        </>
      )}

      <button className="btn" type="submit" disabled={status === 'busy' || registeredDone}
        style={registeredDone ? { background: '#15803d' } : undefined}>
        {status === 'busy'
          ? (mode === 'register' ? 'Đang đăng ký...' : 'Đang đăng nhập...')
          : registeredDone ? 'Đã đăng ký, đợi xác thực'
          : mode === 'register' ? 'Đăng ký' : 'Đăng nhập'}
      </button>

      {mode === 'login' && (
        <button type="button" onClick={forgotPassword}
          style={{ marginLeft: 12, background: 'none', border: 'none', color: '#0369a1', cursor: 'pointer', textDecoration: 'underline' }}>
          Quên mật khẩu?
        </button>
      )}

      {message && (
        <p className="hint" style={{ marginTop: 8, color: status === 'error' ? '#b42318' : undefined }}>{message}</p>
      )}
      {mode === 'register' && (
        <p className="hint" style={{ marginTop: 8 }}>
          Sau khi xác thực email, tài khoản sẽ chờ Admin duyệt và phân bộ phận.
        </p>
      )}
    </form>
  );
}
