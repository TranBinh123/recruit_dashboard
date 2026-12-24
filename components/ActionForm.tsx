'use client';
import type { CSSProperties, ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation';

// Form gọi server action rồi làm mới dữ liệu trang, để thay đổi hiện ngay không cần F5.
export function ActionForm({
  action,
  className,
  style,
  children,
}: {
  action: (formData: FormData) => Promise<void>;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const router = useRouter();
  return (
    <form
      className={className}
      style={style}
      action={async (formData) => {
        await action(formData);
        router.refresh();
      }}
    >
      {children}
    </form>
  );
}

// Nút submit tự hiện trạng thái đang xử lý và khóa lại, để người dùng biết thao tác đang chạy.
export function PendingButton({
  label,
  pendingLabel = 'Đang xử lý...',
  style,
}: {
  label: string;
  pendingLabel?: string;
  style?: CSSProperties;
}) {
  const { pending } = useFormStatus();
  return (
    <button className="btn" type="submit" disabled={pending} style={{ ...style, opacity: pending ? 0.7 : 1 }}>
      {pending ? pendingLabel : label}
    </button>
  );
}
