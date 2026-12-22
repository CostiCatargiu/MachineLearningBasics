"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string };

/** The section the current page belongs to: "/lessons/convolutions" belongs to "/lessons". */
function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

/** Header links with the current section highlighted. `variant` picks the desktop bar or the mobile drawer. */
export function NavLinks({ items, variant }: { items: NavItem[]; variant: "bar" | "drawer" }) {
  const pathname = usePathname() ?? "";
  return items.map((n) => {
    const active = isActive(pathname, n.href);
    const cls =
      variant === "bar"
        ? `relative rounded-md px-3 py-1.5 transition ${
            active
              ? "bg-accent/12 font-semibold text-foreground after:absolute after:inset-x-3 after:-bottom-[11px] after:h-0.5 after:rounded-full after:bg-accent"
              : "text-foreground/75 hover:bg-soft hover:text-foreground"
          }`
        : `block rounded-lg px-3 py-2 font-medium ${active ? "bg-accent/12 text-accent" : "hover:bg-soft-strong"}`;
    return (
      <Link key={n.href} href={n.href} className={cls} aria-current={active ? "page" : undefined}>
        {n.label}
      </Link>
    );
  });
}
