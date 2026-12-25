'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { CSSProperties } from 'react';

export interface NavItem {
  href: string;
  label: string;
  color?: string; // có màu: tab đối tượng, được tô đúng màu khi đang mở
}

// Tab điều hướng: tự nhận biết tab đang mở theo đường dẫn hiện tại.
export function NavTabs({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <>
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + '/');
        const className = [
          'tab',
          item.color ? 'obj' : 'plain',
          active ? 'active' : '',
        ].filter(Boolean).join(' ');
        const style = item.color ? ({ ['--obj' as string]: item.color } as CSSProperties) : undefined;
        return (
          <Link key={item.href} className={className} href={item.href} style={style} aria-current={active ? 'page' : undefined}>
            {item.label}
          </Link>
        );
      })}
    </>
  );
}
