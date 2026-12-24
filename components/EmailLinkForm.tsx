'use client';
import { useState, FormEvent } from 'react';
import { sendSignInLinkToEmail } from 'firebase/auth';
import { getFirebaseAuth } from '../lib/firebaseClient';
import { ALLOWED_EMAIL_DOMAINS, isAllowedEmail } from '../lib/emailDomain';

export default function EmailLinkForm() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    const address = email.trim().toLowerCase();
    if (!isAllowedEmail(address)) {
      setStatus('error');
      setMessage(`Chỉ nhận email thuộc: ${ALLOWED_EMAIL_DOMAINS.map((d) => '@' + d).join(', ')}`);
      return;
    }
    setStatus('sending');
    try {
      await sendSignInLinkToEmail(getFirebaseAuth(), address, {
        url: `${window.location.origin}/login/finish`,
        handleCodeInApp: true,
      });
      window.localStorage.setItem('emailForSignIn', address);
      setStatus('sent');
      setMessage(`Đã gửi link đăng nhập tới ${address}. Mở email và bấm link trên cùng trình duyệt này.`);
    } catch (err) {
      console.error('sendSignInLinkToEmail failed', err);
      const code = (err as { code?: string })?.code ?? 'unknown';
      setStatus('error');
      setMessage(`Không gửi được link (mã lỗi: ${code}). Kiểm tra lại cấu hình Firebase hoặc thử lại sau.`);
    }
  }

  return (
    <form onSubmit={submit} style={{ marginTop: 12 }}>
      <label style={{ display: 'block', marginBottom: 6 }}>Email công ty</label>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={`ten@${ALLOWED_EMAIL_DOMAINS[0]}`}
        required
        style={{ width: '100%', padding: 8, marginBottom: 8 }}
      />
      <button
        className="btn"
        type="submit"
        disabled={status === 'sending' || status === 'sent'}
        style={status === 'sent' ? { background: '#15803d' } : undefined}
      >
        {status === 'sending' ? 'Đang gửi...' : status === 'sent' ? 'Đã đăng ký, đợi xác thực' : 'Đăng ký'}
      </button>
      {status === 'sent' && (
        <button
          type="button"
          onClick={() => setStatus('idle')}
          style={{ marginLeft: 12, background: 'none', border: 'none', color: '#0369a1', cursor: 'pointer', textDecoration: 'underline' }}
        >
          Gửi lại link
        </button>
      )}
      {message && (
        <p className="hint" style={{ marginTop: 8, color: status === 'error' ? '#b42318' : undefined }}>
          {message}
        </p>
      )}
      <p className="hint" style={{ marginTop: 8 }}>
        Lần đầu đăng nhập sẽ gửi yêu cầu tới Admin để duyệt và phân bộ phận. Nếu không thấy thư, hãy kiểm tra mục Thư rác hoặc Junk.
      </p>
    </form>
  );
}
