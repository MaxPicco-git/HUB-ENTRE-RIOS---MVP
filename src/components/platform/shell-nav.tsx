"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "./shell";

export function ShellNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  if (items.length <= 1) return <span className="flex-1" />;
  return (
    <nav aria-label="Secciones" className="platform__nav">
      <ul>
        {items.map((item) => {
          const active =
            (item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)) ||
            (item.match ?? []).some((prefix) => pathname.startsWith(prefix));
          return (
            <li key={item.href}>
              <Link href={item.href} aria-current={active ? "page" : undefined} className="platform__nav-link">
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
