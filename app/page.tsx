import EmptyAccountsState from "@/components/EmptyAccountsState";
import Sidebar from "@/components/Sidebar";
import PageHeader from "@/components/PageHeader";
import StatBar from "@/components/StatBar";
import RightPanel from "@/components/RightPanel";
import AllAccountsSummaryPanel from "@/components/AllAccountsSummaryPanel";
import DailyPnlCalendarCard from "@/components/DailyPnlCalendarCard";
import WeeklyAnalytics from "@/components/WeeklyAnalytics";
import DailyReviewBar from "@/components/DailyReviewBar";
import AccountResultBanner from "@/components/AccountResultBanner";
import BrokerSummaryPanel from "@/components/BrokerSummaryPanel";
import { resolveRange } from "@/lib/reportRange";
import {
  getAccounts,
  getAccountRules,
  getTrades,
  getDailyReview,
  computePerformanceStats,
  computeEquityCurve,
  computeSessionPnl,
  computeDayOfWeekPnl,
  computeSetupWinRates,
  computeDailyPnlCalendar,
  computeAccountSummary,
  computeBrokerSummary,
  computeAccountBreakdown,
  computeHeadline,
  detectAccountResult,
} from "@/lib/queries";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ account?: string; preset?: string; from?: string; to?: string }>;
}) {
  const { account: accountIdParam, preset, from, to } = await searchParams;
  const accounts = await getAccounts();

  if (accounts.length === 0) {
    return <EmptyAccountsState />;
  }

  // Date-range filter for the stats and charts (defaults to all time).
  const range = resolveRange({ preset: preset ?? "all", from, to });
  const inRange = (t: { date: string }) => t.date >= range.from && t.date <= range.to;
  const isBeforeRange = (t: { date: string }) => t.date < range.from;
  const sumPnl = (ts: { pnl: number }[]) => ts.reduce((s, t) => s + t.pnl, 0);

  const isAll = accountIdParam === "all";
  const activeAccount = accounts.find((a) => a.id === accountIdParam) ?? (isAll ? null : accounts[0]);

  const today = new Date().toISOString().slice(0, 10);
  const threeWeeksAgo = new Date();
  threeWeeksAgo.setDate(threeWeeksAgo.getDate() - 20);
  const dailyReview = await getDailyReview(today);

  if (isAll) {
    const allTrades = await getTrades();
    const trades = allTrades.filter(inRange);
    const baseBalances = accounts.reduce((s, a) => s + a.balance, 0);
    // Equity at the start of the selected range.
    const balances = baseBalances + sumPnl(allTrades.filter(isBeforeRange));

    const performanceStats = computePerformanceStats(trades);
    const equityCurve = computeEquityCurve(trades, balances);
    const sessionPnl = computeSessionPnl(trades);
    const dayOfWeekPnl = computeDayOfWeekPnl(trades);
    const setupWinRates = computeSetupWinRates(trades);
    const accountBreakdown = computeAccountBreakdown(accounts, trades);
    const headline = computeHeadline(trades, balances);
    const dailyPnlCalendar = computeDailyPnlCalendar(
      allTrades,
      threeWeeksAgo.toISOString().slice(0, 10),
      today
    );

    return (
      <div className="flex min-h-screen bg-canvas text-ink-primary">
        <Sidebar accounts={accounts} />

        <main className="flex-1 pb-10">
          <PageHeader accounts={accounts} activeAccountId="all" allowAll range={range} />
          <StatBar headline={headline} performanceStats={performanceStats} />

          <div className="mx-6 mt-6 grid grid-cols-1 gap-6 lg:mx-8 lg:grid-cols-2">
            <AllAccountsSummaryPanel rows={accountBreakdown} />
            <DailyPnlCalendarCard dailyPnlCalendar={dailyPnlCalendar} />
          </div>

          <WeeklyAnalytics
            equityCurve={equityCurve}
            performanceStats={performanceStats}
            sessionPnl={sessionPnl}
            dayOfWeekPnl={dayOfWeekPnl}
            setupWinRates={setupWinRates}
          />
          <DailyReviewBar dailyReview={dailyReview} />
        </main>
      </div>
    );
  }

  const account = activeAccount!;
  const [allTrades, accountRules] = await Promise.all([
    getTrades({ accountId: account.id }),
    getAccountRules(account.id),
  ]);
  const trades = allTrades.filter(inRange);
  // Equity at the start of the selected range.
  const rangeStartBalance = accountRules.balance + sumPnl(allTrades.filter(isBeforeRange));

  const performanceStats = computePerformanceStats(trades);
  const equityCurve = computeEquityCurve(trades, rangeStartBalance);
  const sessionPnl = computeSessionPnl(trades);
  const dayOfWeekPnl = computeDayOfWeekPnl(trades);
  const setupWinRates = computeSetupWinRates(trades);
  const isBroker = account.stage === "live";
  const accountSummary = computeAccountSummary(accountRules, allTrades);
  const brokerSummary = computeBrokerSummary(
    { name: account.name, balance: accountRules.balance },
    allTrades
  );
  const headline = computeHeadline(trades, rangeStartBalance);
  // Pass/fail detection is for prop-firm challenges only.
  const detectedResult = isBroker || accountRules.locked ? null : detectAccountResult(accountRules, allTrades);
  const dailyPnlCalendar = computeDailyPnlCalendar(
    allTrades,
    threeWeeksAgo.toISOString().slice(0, 10),
    today
  );

  return (
    <div className="flex min-h-screen bg-canvas text-ink-primary">
      <Sidebar accounts={accounts} />

      <main className="flex-1 pb-10">
        <PageHeader accounts={accounts} activeAccountId={account.id} allowAll range={range} />
        <StatBar headline={headline} performanceStats={performanceStats} />

        {!isBroker && (
          <AccountResultBanner
            accountId={account.id}
            accountName={account.name}
            locked={accountRules.locked}
            status={accountRules.status}
            lockedAt={accountRules.lockedAt}
            detectedResult={detectedResult}
          />
        )}

        <div className="mx-6 mt-6 lg:mx-8">
          {isBroker ? (
            <BrokerSummaryPanel summary={brokerSummary} dailyPnlCalendar={dailyPnlCalendar} />
          ) : (
            <RightPanel accountSummary={accountSummary} dailyPnlCalendar={dailyPnlCalendar} />
          )}
        </div>

        <WeeklyAnalytics
          equityCurve={equityCurve}
          performanceStats={performanceStats}
          sessionPnl={sessionPnl}
          dayOfWeekPnl={dayOfWeekPnl}
          setupWinRates={setupWinRates}
        />
        <DailyReviewBar dailyReview={dailyReview} />
      </main>
    </div>
  );
}