"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Dispatch, MouseEvent, SetStateAction } from "react";

import { BrandMark } from "@/components/brand-mark";

/**
 * Navigation for every screen size from one definition:
 *  - desktop / tablet: fixed sidebar
 *  - phone: bottom tab bar with the five most used destinations
 * The website and the installed app share this exact navigation.
 */

type NavItem = { href: string; label: string; icon: IconName };

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: "home" },
  { href: "/dashboard#growth-journey", label: "My Growth", icon: "route" },
  { href: "/mentor", label: "AI Mentor", icon: "spark" },
  { href: "/dashboard#opportunities", label: "Opportunities", icon: "trophy" },
  { href: "/profile", label: "Profile", icon: "user" },
];

type IconName = "home" | "spark" | "route" | "trophy" | "user";

const PATHS: Record<IconName, string> = {
  home: "M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18",
  route: "M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 17h6a4 4 0 0 0 0-8H8",
  trophy: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 3M16 6h3a3 3 0 0 1-3 3M12 13v4M9 21h6M10 17h4",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
};

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

function useCurrentHash() {
  const [hash, setHash] = useState("");

  useEffect(() => {
    const updateHash = () => setHash(window.location.hash);
    updateHash();
    window.addEventListener("hashchange", updateHash);
    window.addEventListener("popstate", updateHash);
    return () => {
      window.removeEventListener("hashchange", updateHash);
      window.removeEventListener("popstate", updateHash);
    };
  }, []);

  return [hash, setHash] as const;
}

function isActive(pathname: string, href: string, hash: string) {
  const [path, anchor] = href.split("#");
  if (anchor) return pathname === path && hash === `#${anchor}`;
  if (pathname === path) return pathname !== "/dashboard" || hash === "";
  return pathname.startsWith(`${path}/`);
}

function syncNavHash(
  event: MouseEvent<HTMLAnchorElement>,
  href: string,
  setHash: Dispatch<SetStateAction<string>>,
) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
  const anchor = href.split("#")[1];
  setHash(anchor ? `#${anchor}` : "");
}

export function SidebarNav() {
  const pathname = usePathname();
  const [hash, setHash] = useCurrentHash();

  return (
    <nav className="flex h-full flex-col gap-6 overflow-y-auto px-3 py-5" aria-label="Main">
      <Link href="/dashboard" className="flex items-center gap-2.5 px-2">
        <BrandMark className="h-9 w-9 rounded-xl" />
        <span>
          <span className="block text-sm font-bold tracking-tight text-ink-900">ACADEMIA</span>
          <span className="block text-[11px] text-ink-500">Your growth companion</span>
        </span>
      </Link>

      <ul className="mt-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href, hash);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={(event) => syncNavHash(event, item.href, setHash)}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition ${
                  active
                    ? "bg-brand-100 font-semibold text-brand-800"
                    : "text-ink-600 hover:bg-ink-50 hover:text-ink-900"
                }`}
              >
                <Icon name={item.icon} className="h-[18px] w-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const [hash, setHash] = useCurrentHash();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-200 bg-white/95 backdrop-blur lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Main"
    >
      <ul className="grid grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href, hash);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={(event) => syncNavHash(event, item.href, setHash)}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition ${
                  active ? "font-semibold text-brand-800" : "text-ink-500"
                }`}
              >
                <Icon name={item.icon} className="h-5 w-5" />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
