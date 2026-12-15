import Link from "next/link";
import { ArrowUpRight, BadgeCheck, Menu } from "lucide-react";

const links = [
  { href: "/", label: "Verify Fard" },
  { href: "/apply", label: "Apply & track" },
  { href: "/officer", label: "Officer portal" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#090c0b]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="group flex items-center gap-3" aria-label="ZameenVerify home">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-300/20 bg-emerald-300/[0.09] text-emerald-300">
            <BadgeCheck size={22} strokeWidth={1.8} />
          </span>
          <span>
            <span className="block text-[15px] font-semibold tracking-[-0.03em] text-white">ZameenVerify</span>
            <span className="mt-0.5 block text-[9px] font-medium uppercase tracking-[0.2em] text-[#78847c]">Punjab land records</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-4 py-2.5 text-[13px] text-[#9ca69f] transition hover:bg-white/[0.045] hover:text-white"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/apply"
            className="ml-3 inline-flex items-center gap-2 rounded-lg bg-[#63d69b] px-4 py-2.5 text-[13px] font-semibold text-[#07120b] transition hover:bg-[#7ce4ad]"
          >
            Start an application <ArrowUpRight size={15} />
          </Link>
        </nav>
        <details className="group relative md:hidden">
          <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-lg border border-white/10 text-[#aeb7b1]">
            <Menu size={19} />
          </summary>
          <nav className="absolute right-0 top-12 flex w-52 flex-col rounded-xl border border-white/10 bg-[#111714] p-2 shadow-2xl">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="rounded-lg px-3 py-3 text-sm text-[#c3cbc5] hover:bg-white/[0.06]">
                {link.label}
              </Link>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}
