"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const links = [{ href: "/admin", label: "Лиды и аналитика" }, { href: "/admin/offers", label: "Офферы" }];

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login"); router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/admin" className="font-black tracking-tight">Работа рядом <span className="font-medium text-muted">/ admin</span></Link>
          <nav className="hidden items-center gap-1 md:flex">{links.map((link) => <Link key={link.href} href={link.href} className={`rounded-lg px-3 py-2 text-sm font-bold ${pathname === link.href ? "bg-brand-soft text-brand" : "text-muted hover:text-ink"}`}>{link.label}</Link>)}</nav>
          <button onClick={logout} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold text-muted hover:text-ink">Выйти</button>
        </div>
        <nav className="flex border-t border-slate-100 px-3 md:hidden">{links.map((link) => <Link key={link.href} href={link.href} className={`flex-1 px-2 py-3 text-center text-xs font-bold ${pathname === link.href ? "border-b-2 border-brand text-brand" : "text-muted"}`}>{link.label}</Link>)}</nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}
