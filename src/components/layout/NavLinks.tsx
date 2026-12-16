"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Needs the current path for the active pill, so this bit is client-side.
const LINKS = [
  { href: "/", label: "Overview" },
  { href: "/tours", label: "Tours" },
  { href: "/bookings", label: "Bookings" },
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks() {
  const pathname = usePathname() ?? "/";
  return (
    <nav aria-label="Main" className="order-3 w-full sm:order-none sm:w-auto">
      <ul className="flex items-center gap-1 sm:gap-2">
        {LINKS.map((link) => {
          const active = isActive(pathname, link.href);
          return (
            <li key={link.href} className="flex-1 sm:flex-none">
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-full px-4 py-2 text-center text-sm font-semibold whitespace-nowrap transition-colors sm:px-5 ${
                  active
                    ? "bg-lime-accent text-pine-950"
                    : "text-white/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
