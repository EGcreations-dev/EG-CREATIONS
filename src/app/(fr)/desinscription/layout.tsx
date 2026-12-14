import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function UnsubscribeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="border-b border-rule px-4 py-5 text-center">
        <Link href="/" className="inline-flex min-h-11 items-center font-serif text-2xl">
          {site.name}
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="flex w-full max-w-xl flex-col items-center gap-6 text-center">{children}</div>
      </main>
      <footer className="border-t border-rule px-4 py-6 text-center text-sm text-slate">
        {site.street}, {site.postalCode} {site.city}.{" "}
        <a href={site.phoneHref} className="link whitespace-nowrap">
          {site.phone}
        </a>
      </footer>
    </div>
  );
}
