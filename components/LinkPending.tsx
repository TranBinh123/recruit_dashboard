'use client';
import { useLinkStatus } from 'next/link';

// Đặt trong <Link>: báo ngay rằng cú bấm đã nhận trong lúc chờ máy chủ.
export function LinkPending() {
  return useLinkStatus().pending ? <span className="spinner" role="status" aria-label="Đang tải" /> : null;
}
