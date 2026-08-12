import Link from "next/link";
import { siteConfig } from "@/config/site";

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center px-5 py-5 sm:px-8 sm:py-7">
      <Link href="/apply" className="inline-flex items-center gap-2.5 font-extrabold tracking-tight text-ink">
        <span className="grid size-9 place-items-center rounded-xl bg-brand text-white" aria-hidden="true">
          Р
        </span>
        {siteConfig.brandName}
      </Link>
    </header>
  );
}
