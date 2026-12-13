import Link from "next/link";

import { logoutAction } from "@/app/actions/auth";
import { BrandMark } from "@/components/brand-mark";
import { BottomNav, SidebarNav } from "@/components/shell";
import { PwaRegister } from "@/components/pwa-register";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/db";

/**
 * Authenticated shell. `requireProfile` redirects signed-out visitors to
 * /login and unfinished profiles to /onboarding, so no child page has to
 * repeat the check.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await requireProfile();
  const unread = await prisma.notification.count({ where: { userId: user.id, readAt: null } });

  return (
    <div className="min-h-screen bg-ink-50">
      <PwaRegister />

      {/* Desktop / tablet sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-ink-200 bg-white lg:block">
        <SidebarNav />
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-ink-200 bg-white/85 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5 lg:hidden">
              <BrandMark className="h-8 w-8 rounded-lg" />
              <span className="text-sm font-bold tracking-tight text-ink-900">ACADEMIA</span>
            </div>

            <div className="hidden min-w-0 lg:block">
              <p className="truncate text-sm font-semibold text-ink-900">
                {profile.dreamJob ? `Goal: ${profile.dreamJob}` : "Set your goal in Profile"}
              </p>
              <p className="truncate text-xs text-ink-500">
                {[profile.department, profile.degree, profile.yearOfStudy ? `Year ${profile.yearOfStudy}` : ""]
                  .filter(Boolean)
                  .join(" · ") || "Complete your profile"}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/notifications"
                className="relative rounded-xl p-2 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ""}`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className="h-5 w-5" aria-hidden>
                  <path d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5 1.5 5h-15S6 13 6 9zM10 20a2 2 0 0 0 4 0" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {unread > 0 ? (
                  <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-brand-600" />
                ) : null}
              </Link>

              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm hover:bg-ink-100"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden max-w-[9rem] truncate text-sm font-medium text-ink-800 sm:block">
                  {user.name}
                </span>
              </Link>

              <form action={logoutAction}>
                <button type="submit" className="btn-ghost btn-sm">
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 sm:px-6 lg:pb-12">{children}</main>
      </div>

      <BottomNav />
    </div>
  );
}
