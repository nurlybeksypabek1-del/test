"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string };

export function NavLinks({ items, variant }: { items: NavItem[]; variant: "side" | "top" }) {
  const path = usePathname();
  return (
    <>
      {items.map((it) => {
        const on = path === it.href || path.startsWith(it.href + "/");
        return (
          <Link key={it.href} href={it.href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>
            {variant === "side" && <i />}
            {it.label}
          </Link>
        );
      })}
    </>
  );
}
