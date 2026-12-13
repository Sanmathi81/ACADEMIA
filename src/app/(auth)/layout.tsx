import Link from "next/link";
import type { ReactNode } from "react";

import { BrandMark } from "@/components/brand-mark";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-ink-50">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-2.5">
          <BrandMark className="h-9 w-9 rounded-xl" />
          <span className="text-sm font-bold tracking-tight text-ink-900">ACADEMIA</span>
        </Link>
        <Link href="/" className="text-sm text-ink-500 hover:text-ink-900">
          Back to home
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-5 py-8">
        {children}
      </main>
    </div>
  );
}
