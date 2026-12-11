"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Calendar,
  ClipboardList,
  BarChart3,
  Settings,
  Camera,
  FileText,
  Target,
  StickyNote,
  Flame,
  Plus,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import type { Account } from "@/lib/types";
import { formatUsd } from "@/lib/format";
import CitadelLogo from "@/components/CitadelLogo";
import ThemeToggle from "@/components/ThemeToggle";
import { signOut } from "@/app/actions/auth";

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/" },
  { label: "Trades", icon: ArrowLeftRight, href: "/trades" },
  { label: "Calendar", icon: Calendar, href: "/calendar" },
  { label: "Daily Analysis", icon: ClipboardList, href: "/daily" },
  { label: "Analytics", icon: BarChart3, href: "/analytics" },
  { label: "Setups", icon: Settings, href: "/setups" },
  { label: "Screenshots", icon: Camera, href: "/screenshots" },
  { label: "Reports", icon: FileText, href: "/reports" },
  { label: "Goals", icon: Target, href: "/goals" },
  { label: "Notes", icon: StickyNote, href: "/notes" },
];

function SidebarContent({
  accounts,
  winningStreak,
  userName,
}: {
  accounts: Account[];
  winningStreak: number;
  userName: string | null;
}) {
  const pathname = usePathname();

  return (
    <>
      <div className="px-6 py-6">
        <CitadelLogo className="h-9 w-auto text-logo" />
        <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.18em] text-ink-muted">
          Trading Journal
        </p>
      </div>

      <nav className="flex flex-col gap-1 px-3">
        {navItems.map(({ label, icon: Icon, href }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={label}
              href={href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${active
                ? "bg-accent/15 text-accent"
                : "text-ink-secondary hover:bg-surface-hover hover:text-ink-primary"
                }`}
            >
              <Icon size={17} strokeWidth={1.8} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 px-6">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-ink-muted">
          Accounts
        </p>
        <div className="flex flex-col gap-3">
          {accounts.map((a) => (
            <Link
              key={a.id}
              href={`/?account=${a.id}`}
              className="flex items-center justify-between rounded-md text-sm hover:bg-surface-hover"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: a.color }}
                />
                <span className={`truncate ${a.locked ? "text-ink-muted" : "text-ink-secondary"}`}>{a.name}</span>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] uppercase tracking-wide ${a.stage === "funded" ? "bg-profit/10 text-profit" : a.stage === "live" ? "bg-warn/15 text-warn" : "bg-accent/10 text-accent"
                    }`}
                >
                  {a.stage === "funded" ? "Funded" : a.stage === "live" ? "Live" : "Eval"}
                </span>
                {a.market === "cfd" && (
                  <span className="shrink-0 rounded bg-surface-hover px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-ink-secondary">
                    CFD
                  </span>
                )}
                {a.status !== "active" && (
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] uppercase tracking-wide ${a.status === "passed" ? "bg-profit/15 text-profit" : "bg-loss/15 text-loss"
                      }`}
                  >
                    {a.status}
                  </span>
                )}
              </div>
              <span className="num shrink-0 text-xs text-ink-muted">
                {formatUsd(a.balance)}
              </span>
            </Link>
          ))}
          {accounts.length === 0 && (
            <p className="text-xs text-ink-muted">No accounts yet</p>
          )}
          <Link
            href="/accounts/new"
            className="mt-1 flex items-center gap-1.5 text-xs text-accent hover:underline"
          >
            <Plus size={12} />
            Add account
          </Link>
        </div>
      </div>

      <div className="mt-auto flex flex-col gap-3 p-4">
        <ThemeToggle showLabel className="w-full justify-center" />
        <form action={signOut}>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-2 text-sm text-ink-secondary transition-colors hover:border-loss/40 hover:text-loss"
          >
            <LogOut size={16} />
            <span>Log out</span>
          </button>
          {userName && (
            <p className="mt-2 truncate text-center text-xs text-ink-muted">{userName}</p>
          )}
        </form>
        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-warn/15 text-warn">
            <Flame size={18} />
          </div>
          <div>
            <p className="num text-lg font-medium leading-none">{winningStreak}</p>
            <p className={`mt-1 text-xs ${winningStreak > 0 ? "text-profit" : "text-ink-muted"}`}>
              Winning-day streak
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

export default function SidebarClient({
  accounts,
  winningStreak,
  userName,
}: {
  accounts: Account[];
  winningStreak: number;
  userName: string | null;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the drawer after navigating.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Lock page scroll and allow Esc to close while the drawer is open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      {/* Mobile / tablet header */}
      <header className="mobile-header fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-surface px-4 lg:hidden print:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-primary hover:bg-surface-hover"
          >
            <Menu size={22} />
          </button>
          <Link href="/" aria-label="CITADEL home">
            <CitadelLogo className="h-7 w-auto text-logo" />
          </Link>
        </div>
        <ThemeToggle />
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden print:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/50"
          />
          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-border bg-surface shadow-xl">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-hover"
            >
              <X size={20} />
            </button>
            <SidebarContent accounts={accounts} winningStreak={winningStreak} userName={userName} />
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto border-r border-border bg-surface lg:flex print:hidden">
        <SidebarContent accounts={accounts} winningStreak={winningStreak} userName={userName} />
      </aside>
    </>
  );
}
