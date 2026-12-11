"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import type { Account } from "@/lib/types";
import AccountSwitcher from "@/components/AccountSwitcher";
import DateRangeControl, { type DashboardRange } from "@/components/DateRangeControl";

export default function PageHeader({
  accounts,
  activeAccountId,
  allowAll = false,
  range,
}: {
  accounts: Account[];
  activeAccountId: string | null;
  allowAll?: boolean;
  range?: DashboardRange;
}) {
  // Today's date in the viewer's own timezone (set after mount to avoid a
  // server/client mismatch).
  const [today, setToday] = useState("");
  useEffect(() => {
    setToday(
      new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    );
  }, []);

  // Keep the selected range when switching accounts.
  const rangeQuery = range
    ? range.preset === "custom"
      ? `preset=custom&from=${range.from}&to=${range.to}`
      : `preset=${range.preset}`
    : "";

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 px-6 pt-6 pb-2 lg:px-8">
      <div>
        <h1 className="text-xl font-medium tracking-tight">Dashboard</h1>
        <p className="mt-1 min-h-5 text-sm text-ink-muted">{today}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <AccountSwitcher
          accounts={accounts}
          activeAccountId={activeAccountId}
          allowAll={allowAll}
          extraQuery={rangeQuery}
        />
        {range && <DateRangeControl accountId={activeAccountId} range={range} />}
        <Link
          href="/trades/new"
          className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
        >
          <Plus size={15} />
          New trade
        </Link>
      </div>
    </header>
  );
}
