import Link from "next/link";
import { siteConfig } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-5 pb-8 pt-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
      <span>© {new Date().getFullYear()} {siteConfig.brandName}</span>
      <nav className="flex gap-4">
        <Link href="/privacy" className="underline underline-offset-4 hover:text-ink">Политика конфиденциальности</Link>
        <Link href="/consent" className="underline underline-offset-4 hover:text-ink">Согласие</Link>
      </nav>
    </footer>
  );
}
