import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

// Tiêu đề mục: icon nhỏ phía trước, chữ đậm. Icon lấy màu chủ đạo của đối tượng (--obj) nếu có.
export function SectionTitle({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <h3 className="section-title">
      <span className="section-icon" aria-hidden="true">
        <Icon size={16} strokeWidth={2.25} />
      </span>
      <span>{children}</span>
    </h3>
  );
}
