"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeCheck, Menu } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

const links = [
  { href: "/", label: "Verify Fard" },
  { href: "/citizen", label: "Citizen Portal" },
  { href: "/officer", label: "Officer Portal" },
];

export function SiteHeader() {
  const pathname = usePathname();

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--header-bg)] backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-5 sm:px-8">
        <Link href="/" className="group flex items-center gap-3" aria-label="ZameenVerify home">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--green-line)] bg-[var(--green-soft)] text-[var(--green-text)]">
            <BadgeCheck size={22} strokeWidth={1.8} />
          </span>
          <span>
            <span className="block text-[15px] font-semibold tracking-[-0.03em] text-[var(--text)]">
              ZameenVerify
            </span>
            <span className="mt-0.5 block text-[9px] font-medium uppercase tracking-[0.2em] text-[var(--muted)]">
              Punjab land records
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={`rounded-lg px-4 py-2.5 text-[13px] transition ${
                  isActive(link.href)
                    ? "bg-[var(--green-soft)] font-medium text-[var(--green-text)]"
                    : "text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <ThemeToggle />

          <details className="group relative md:hidden">
            <summary
              className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]"
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </summary>
            <nav
              className="absolute right-0 top-11 flex w-52 flex-col rounded-xl border border-[var(--line)] bg-[var(--surface)] p-2 shadow-[var(--shadow)]"
              aria-label="Mobile navigation"
            >
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-lg px-3 py-3 text-sm transition ${
                    isActive(link.href)
                      ? "bg-[var(--green-soft)] font-medium text-[var(--green-text)]"
                      : "text-[var(--text-soft)] hover:bg-[var(--surface-muted)]"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
