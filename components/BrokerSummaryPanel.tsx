import type { BrokerSummary, DailyPnl } from "@/lib/types";
import { formatUsd, pnlColor } from "@/lib/format";
import { SummaryRow } from "./RightPanel";
import DailyPnlCalendarCard from "./DailyPnlCalendarCard";

// Summary for a broker live account: plain performance, no prop-firm rules
// (no consistency, profit target, loss limits or payout).
export default function BrokerSummaryPanel({
  summary,
  dailyPnlCalendar,
}: {
  summary: BrokerSummary;
  dailyPnlCalendar: DailyPnl[];
}) {
  const returnText = `${summary.returnPct >= 0 ? "+" : ""}${summary.returnPct.toFixed(2)}%`;

  return (
    <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="rounded-xl border border-border bg-surface p-6">
        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-ink-muted">
          Live account summary
        </p>
        <p className="mb-4 text-sm text-ink-secondary">{summary.accountName}</p>

        <div className="flex flex-col">
          <SummaryRow label="Starting balance" value={formatUsd(summary.startingBalance)} />
          <SummaryRow label="Current balance" value={formatUsd(summary.currentBalance)} />
          <SummaryRow
            label="Net P&L"
            value={formatUsd(summary.netPnl, { sign: true })}
            valueClass={pnlColor(summary.netPnl)}
          />
          <SummaryRow label="Return" value={returnText} valueClass={pnlColor(summary.returnPct)} />
        </div>

        <div className="mt-4 border-t border-border pt-2">
          <SummaryRow
            label="Best day"
            value={summary.tradingDays ? formatUsd(summary.bestDay, { sign: true }) : "—"}
            valueClass={summary.tradingDays ? pnlColor(summary.bestDay) : "text-ink-muted"}
          />
          <SummaryRow
            label="Worst day"
            value={summary.tradingDays ? formatUsd(summary.worstDay, { sign: true }) : "—"}
            valueClass={summary.tradingDays ? pnlColor(summary.worstDay) : "text-ink-muted"}
          />
          <SummaryRow
            label="Max drawdown"
            value={
              summary.maxDrawdown > 0
                ? `${formatUsd(summary.maxDrawdown)} (${summary.maxDrawdownPct.toFixed(1)}%)`
                : "—"
            }
            valueClass={summary.maxDrawdown > 0 ? "text-loss" : "text-ink-muted"}
          />
          <SummaryRow
            label="Winning days"
            value={`${summary.winningDays} of ${summary.tradingDays}`}
          />
        </div>
      </div>

      <DailyPnlCalendarCard dailyPnlCalendar={dailyPnlCalendar} />
    </div>
  );
}
