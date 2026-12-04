"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// The header links. The current page's link is lilac with aria-current="page"; the homepage and stock pages have none.

const ITEMS = [
  { href: "/finding", label: "Finding" },
  { href: "/method", label: "Method" },
  { href: "/about", label: "About" },
];

export function NavLinks() {
  const path = usePathname();
  return ITEMS.map(({ href, label }) => {
    const active = path === href;
    return (
      <Link key={href} href={href} aria-current={active ? "page" : undefined}
        className={`transition-colors hover:text-lilac ${active ? "text-lilac" : ""}`}>
        {label}
      </Link>
    );
  });
}
