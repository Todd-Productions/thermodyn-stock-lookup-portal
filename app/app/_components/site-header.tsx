"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

interface SiteHeaderProps {
  tagline: string;
  adminEmail?: string | null;
  unreadCount?: number;
  notificationsHref?: string;
  onSignOut?: () => void | Promise<void>;
  switchPageHref?: string;
  switchPageLabel?: string;
}

export function SiteHeader({
  tagline,
  adminEmail,
  unreadCount = 0,
  notificationsHref = "/admin",
  onSignOut,
  switchPageHref,
  switchPageLabel,
}: SiteHeaderProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  return (
    <header className="border-b border-line bg-primary">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-4 sm:px-6">
        <div>
          <Link href="/" aria-label="Thermodyn Corporation home" className="inline-block">
            <Image
              src="/Thermodyn_logo_White_main.png"
              alt="Thermodyn Corporation"
              width={269}
              height={68}
              className="h-auto max-h-[48px] w-auto"
              preload
            />
          </Link>
          {/* <p className="mt-2.5 text-sm text-primary-foreground/90">{tagline}</p> */}
        </div>

        {adminEmail ? (
          <div className="flex items-center gap-4">
            <Link
              href={notificationsHref}
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-full text-primary-foreground/90 transition-colors hover:bg-primary-foreground/10"
            >
              <BellIcon className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-none text-primary-foreground">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Link>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                className="flex cursor-pointer items-center gap-1.5 text-sm text-primary-foreground/90 transition-colors hover:text-primary-foreground"
              >
                <span className="max-w-[16ch] truncate sm:max-w-none">{adminEmail}</span>
                <ChevronIcon className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
              </button>

              {open && (
                <div className="absolute right-0 top-full z-10 mt-2 w-44 overflow-hidden rounded-lg border border-line bg-background py-1 text-foreground shadow-lg">
                  {switchPageHref && (
                    <Link
                      href={switchPageHref}
                      onClick={() => setOpen(false)}
                      className="block px-4 py-2.5 text-sm hover:bg-soft"
                    >
                      {switchPageLabel}
                    </Link>
                  )}
                  {onSignOut && (
                    <form action={onSignOut}>
                      <button
                        type="submit"
                        className="block w-full cursor-pointer px-4 py-2.5 text-left text-sm text-danger hover:bg-soft"
                      >
                        Sign out
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          onSignOut && (
            <form action={onSignOut}>
              <button
                type="submit"
                className="cursor-pointer text-sm text-primary-foreground/80 transition-colors hover:text-primary-foreground hover:underline"
              >
                Sign out
              </button>
            </form>
          )
        )}
      </div>
    </header>
  );
}

function BellIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className}>
      <path
        d="M18 16v-5a6 6 0 1 0-12 0v5l-1.5 2.5h15L18 16Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M10 21a2 2 0 0 0 4 0" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className}>
      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
