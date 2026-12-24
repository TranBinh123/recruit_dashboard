'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function SyncButton() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();

  async function run() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/sync', { method: 'POST' });
      const body = await res.json();
      setMsg(res.ok ? `Đã đồng bộ ${body.rows} dòng, ${body.issues} lỗi dữ liệu.` : body.error);
      if (res.ok) router.refresh();
    } catch {
      setMsg('Không kết nối được máy chủ.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button className="btn" onClick={run} disabled={busy}>
        {busy ? 'Đang đồng bộ…' : 'Đồng bộ ngay'}
      </button>
      {msg && <p className="hint" style={{ marginTop: 8 }}>{msg}</p>}
    </div>
  );
}
