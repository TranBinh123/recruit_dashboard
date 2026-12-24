'use client';
import { useEffect, useRef, useState, FormEvent } from 'react';
import { isSignInWithEmailLink, signInWithEmailLink } from 'firebase/auth';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { getFirebaseAuth } from '../../../lib/firebaseClient';

export default function Finish() {
  const router = useRouter();
  const started = useRef(false);
  const [message, setMessage] = useState('Đang xác minh...');
  const [needEmail, setNeedEmail] = useState(false);
  const [email, setEmail] = useState('');

  async function complete(address: string) {
    try {
      const cred = await signInWithEmailLink(getFirebaseAuth(), address, window.location.href);
      window.localStorage.removeItem('emailForSignIn');
      const idToken = await cred.user.getIdToken();
      const res = await signIn('firebase', { idToken, redirect: false });
      if (!res || res.error) {
        setMessage(
          'Tài khoản chưa được Admin duyệt hoặc đang bị khóa. ' +
            'Nếu vừa đăng ký lần đầu, yêu cầu đã được ghi nhận, hãy chờ Admin phê duyệt rồi đăng nhập lại.',
        );
        return;
      }
      router.replace('/');
    } catch {
      setMessage('Link hết hạn, đã dùng, hoặc không mở trên đúng trình duyệt. Hãy gửi lại link.');
    }
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!isSignInWithEmailLink(getFirebaseAuth(), window.location.href)) {
      setMessage('Link không hợp lệ.');
      return;
    }
    const saved = window.localStorage.getItem('emailForSignIn');
    if (saved) {
      complete(saved);
    } else {
      setNeedEmail(true);
      setMessage('Nhập email đã nhận link để hoàn tất đăng nhập:');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submitEmail(e: FormEvent) {
    e.preventDefault();
    complete(email.trim().toLowerCase());
  }

  return (
    <div className="card" style={{ maxWidth: 420, margin: '40px auto' }}>
      <h3>Hoàn tất đăng nhập</h3>
      <p className="hint">{message}</p>
      {needEmail && (
        <form onSubmit={submitEmail} style={{ marginTop: 12 }}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ width: '100%', padding: 8, marginBottom: 8 }}
          />
          <button className="btn" type="submit">Xác nhận</button>
        </form>
      )}
    </div>
  );
}
