'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const items = [
  {
    label: 'Dashboard',
    href: '/admin',
    exact: true,
  },
  {
    label: 'Quality',
    href: '/admin/quality',
    exact: false,
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-2 p-4">
      {items.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={
              active
                ? 'rounded bg-blue-100 px-3 py-2 text-blue-700 font-medium'
                : 'rounded px-3 py-2 hover:bg-gray-100'
            }
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
