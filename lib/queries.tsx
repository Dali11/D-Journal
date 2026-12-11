import { query, queryOne } from "@/lib/db";
import { requireUserId } from "@/lib/session";
import type {
    Account,
    AccountBreakdownRow,
    AccountResult,
    AccountSummary,
    DailyAnalysis,
    DailyAnalysisScreenshot,
    DailyPnl,
    DayOfWeekPnl,
    DisciplineRow,
    DrawdownType,
    EquityPoint,
    BrokerSummary,
    Goal,
    GroupStat,
    Note,
    PerformanceStats,
    SessionPnl,
    Setup,
    SetupStats,
    SetupWinRate,
    Trade,
    TradeScreenshot,
} from "./types";

// ------------------------------------------------------------
// Row -> app type mapping (snake_case DB columns -> camelCase Trade)
// ------------------------------------------------------------
function mapTradeRow(row: any): Trade {
    return {
        id: row.id,
        date: row.date,
        accountId: row.account_id,
        instrument: row.instrument,
        instrumentLabel: row.instrument_label ?? "",
        session: row.session ?? "",
        sessionTime: row.session_time ?? "",
        entryTime: row.entry_time ?? "",
        exitTime: row.exit_time ?? "",
        direction: row.direction,
        contracts: row.contracts,
        entryPrice: Number(row.entry_price),
        exitPrice: Number(row.exit_price),
        riskUsd: Number(row.risk_usd ?? 0),
        riskPts: Number(row.risk_pts ?? 0),
        rewardUsd: Number(row.reward_usd ?? 0),
        rewardPts: Number(row.reward_pts ?? 0),
        rrAchieved: Number(row.rr_achieved ?? 0),
        pnl: Number(row.pnl),
        intradayLow: row.intraday_low === null || row.intraday_low === undefined ? null : Number(row.intraday_low),
        setup: row.setup ?? null,
        aPlusSetup: row.a_plus_setup ?? "No",
        trendDirection: row.trend_direction ?? "Range",
        htfBias: row.htf_bias ?? "Neutral",
        entryConfirmation: row.entry_confirmation ?? "Valid",
        newsNearby: row.news_nearby ?? "No",
        grade: row.grade ?? "C",
        confidenceBefore: row.confidence_before ?? 0,
        emotionsBefore: row.emotions_before ?? "",
        emotionsAfter: row.emotions_after ?? "",
        followedPlan: row.followed_plan ?? "Yes",
        revengeTrade: row.revenge_trade ?? "No",
        fomo: row.fomo ?? "No",
        notes: row.notes ?? "",
        entryScreenshotUrl: row.entry_screenshot_url ?? null,
        exitScreenshotUrl: row.exit_screenshot_url ?? null,
    };
}

function mapAccountRow(row: any): Account {
    return {
        id: row.id,
        name: row.name,
        balance: Number(row.balance),
        color: row.color,
        stage: row.stage ?? "eval",
        market: row.market === "cfd" ? "cfd" : "futures",
        drawdownType: row.drawdown_type === "intraday" ? "intraday" : "eod",
        status: row.status ?? "active",
        locked: row.locked ?? false,
        lockedAt: row.locked_at ?? null,
        resultNote: row.result_note ?? null,
    };
}

function mapSetupRow(row: any): Setup {
    return {
        id: row.id,
        name: row.name,
        description: row.description ?? "",
        criteria: (row.criteria ?? "")
            .split("\n")
            .map((line: string) => line.trim())
            .filter(Boolean),
        color: row.color ?? "#0B1A8C",
    };
}

// ------------------------------------------------------------
// Fetchers
// ------------------------------------------------------------
export async function getSetups(): Promise<Setup[]> {
    const userId = await requireUserId();
    const rows = await query("select * from setups where user_id = $1 order by created_at asc", [userId]);
    return rows.map(mapSetupRow);
}

export async function getAccounts(): Promise<Account[]> {
    const userId = await requireUserId();
    const rows = await query("select * from accounts where user_id = $1 order by created_at asc", [userId]);
    return rows.map(mapAccountRow);
}

export async function getAccountRules(accountId: string) {
    const userId = await requireUserId();
    const data = await queryOne(
        "select * from accounts where id = $1 and user_id = $2",
        [accountId, userId]
    );
    if (!data) throw new Error("Account not found");
    return {
        name: data.name,
        balance: Number(data.balance),
        consistencyRule: Number(data.consistency_rule),
        profitTarget: Number(data.profit_target),
        maxDailyLoss: Number(data.max_daily_loss),
        maxDrawdown: Number(data.max_drawdown ?? 0),
        drawdownType: (data.drawdown_type ?? "eod") as "eod" | "intraday",
        stage: (data.stage ?? "eval") as Account["stage"],
        status: (data.status ?? "active") as "active" | "passed" | "failed",
        locked: data.locked ?? false,
        lockedAt: data.locked_at ?? null,
        resultNote: data.result_note ?? null,
    };
}

export async function getTradeById(id: string): Promise<Trade | null> {
    const userId = await requireUserId();
    const data = await queryOne("select * from trades where id = $1 and user_id = $2", [id, userId]);
    return data ? mapTradeRow(data) : null;
}

export async function getTrades(params?: {
    accountId?: string;
    from?: string; // ISO date
    to?: string; // ISO date
}): Promise<Trade[]> {
    const userId = await requireUserId();
    const where = ["user_id = $1"];
    const args: unknown[] = [userId];
    if (params?.accountId) { args.push(params.accountId); where.push(`account_id = $${args.length}`); }
    if (params?.from) { args.push(params.from); where.push(`date >= $${args.length}`); }
    if (params?.to) { args.push(params.to); where.push(`date <= $${args.length}`); }
    const rows = await query(
        `select * from trades where ${where.join(" and ")} order by date asc, created_at asc`,
        args
    );
    return rows.map(mapTradeRow);
}

// ------------------------------------------------------------
// Derived stats (computed in JS from fetched trades)
// ------------------------------------------------------------
export function computePerformanceStats(trades: Trade[]): PerformanceStats {
    const winners = trades.filter((t) => t.pnl > 0);
    const losers = trades.filter((t) => t.pnl < 0);
    const totalTrades = trades.length;
    const winRate = totalTrades ? (winners.length / totalTrades) * 100 : 0;

    const avgWinner = winners.length
        ? winners.reduce((s, t) => s + t.pnl, 0) / winners.length
        : 0;
    const avgLoser = losers.length
        ? losers.reduce((s, t) => s + t.pnl, 0) / losers.length
        : 0;

    const grossWin = winners.reduce((s, t) => s + t.pnl, 0);
    const grossLoss = Math.abs(losers.reduce((s, t) => s + t.pnl, 0));
    const profitFactor = grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? Infinity : 0;

    const expectancy = totalTrades
        ? trades.reduce((s, t) => s + t.pnl, 0) / totalTrades
        : 0;

    // Max consecutive wins/losses (in date order)
    let maxWinStreak = 0;
    let maxLossStreak = 0;
    let curWinStreak = 0;
    let curLossStreak = 0;
    for (const t of trades) {
        if (t.pnl > 0) {
            curWinStreak += 1;
            curLossStreak = 0;
        } else if (t.pnl < 0) {
            curLossStreak += 1;
            curWinStreak = 0;
        } else {
            curWinStreak = 0;
            curLossStreak = 0;
        }
        maxWinStreak = Math.max(maxWinStreak, curWinStreak);
        maxLossStreak = Math.max(maxLossStreak, curLossStreak);
    }

    return {
        totalTrades,
        winningTrades: winners.length,
        losingTrades: losers.length,
        winRate: Number(winRate.toFixed(1)),
        avgWinner: Number(avgWinner.toFixed(2)),
        avgLoser: Number(avgLoser.toFixed(2)),
        expectancy: Number(expectancy.toFixed(2)),
        profitFactor: Number(profitFactor.toFixed(2)),
        maxConsecutiveWins: maxWinStreak,
        maxConsecutiveLosses: maxLossStreak,
    };
}

export function computeDailyPnlCalendar(
    trades: Trade[],
    from: string,
    to: string
): DailyPnl[] {
    const byDate = new Map<string, number>();
    for (const t of trades) {
        byDate.set(t.date, (byDate.get(t.date) ?? 0) + t.pnl);
    }

    const days: DailyPnl[] = [];
    const cursor = new Date(from);
    const end = new Date(to);
    while (cursor <= end) {
        const iso = cursor.toISOString().slice(0, 10);
        days.push({ date: iso, pnl: byDate.has(iso) ? byDate.get(iso)! : null });
        cursor.setDate(cursor.getDate() + 1);
    }
    return days;
}

export function computeEquityCurve(
    trades: Trade[],
    startingBalance: number
): EquityPoint[] {
    const byDate = new Map<string, number>();
    for (const t of trades) {
        byDate.set(t.date, (byDate.get(t.date) ?? 0) + t.pnl);
    }

    const sortedDates = Array.from(byDate.keys()).sort();
    let equity = startingBalance;
    return sortedDates.map((date) => {
        equity += byDate.get(date)!;
        const label = new Date(date).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
        });
        return { date: label, equity: Number(equity.toFixed(2)) };
    });
}

export function computeBrokerSummary(
    account: { name: string; balance: number },
    trades: Trade[]
): BrokerSummary {
    const byDate = new Map<string, number>();
    for (const t of trades) byDate.set(t.date, (byDate.get(t.date) ?? 0) + t.pnl);
    const days = Array.from(byDate.keys()).sort().map((d) => byDate.get(d)!);

    let equity = account.balance;
    let peak = equity;
    let maxDrawdown = 0;
    let maxDrawdownPct = 0;
    for (const pnl of days) {
        equity += pnl;
        if (equity > peak) peak = equity;
        const dd = peak - equity;
        if (dd > maxDrawdown) {
            maxDrawdown = dd;
            maxDrawdownPct = peak > 0 ? (dd / peak) * 100 : 0;
        }
    }

    const netPnl = days.reduce((s, p) => s + p, 0);
    return {
        accountName: account.name,
        startingBalance: account.balance,
        currentBalance: account.balance + netPnl,
        netPnl,
        returnPct: account.balance > 0 ? (netPnl / account.balance) * 100 : 0,
        bestDay: days.length ? Math.max(...days) : 0,
        worstDay: days.length ? Math.min(...days) : 0,
        maxDrawdown,
        maxDrawdownPct,
        tradingDays: days.length,
        winningDays: days.filter((p) => p > 0).length,
    };
}

export function computeSessionPnl(trades: Trade[]): SessionPnl[] {
    const byName = new Map<string, number>();
    for (const t of trades) {
        const key = t.session || "Unspecified";
        byName.set(key, (byName.get(key) ?? 0) + t.pnl);
    }
    return Array.from(byName.entries()).map(([session, pnl]) => ({
        session,
        pnl: Number(pnl.toFixed(2)),
    }));
}

export function computeDayOfWeekPnl(trades: Trade[]): DayOfWeekPnl[] {
    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const byDay = new Map<string, number>();
    for (const t of trades) {
        const dayName = dayNames[new Date(t.date).getDay()] ?? "Sunday";
        byDay.set(dayName, (byDay.get(dayName) ?? 0) + t.pnl);
    }
    // Only weekdays, in order, matching mock-data pattern
    return ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((day) => ({
        day,
        pnl: Number((byDay.get(day) ?? 0).toFixed(2)),
    }));
}

export function computeSetupStats(setups: Setup[], trades: Trade[]): SetupStats[] {
    return setups.map((setup) => {
        const matched = trades.filter((t) => (t.setup?.trim() || "") === setup.name);
        const wins = matched.filter((t) => t.pnl > 0).length;
        const totalPnl = matched.reduce((s, t) => s + t.pnl, 0);
        return {
            ...setup,
            trades: matched.length,
            winRate: matched.length ? Number(((wins / matched.length) * 100).toFixed(1)) : 0,
            totalPnl: Number(totalPnl.toFixed(2)),
            avgPnl: matched.length ? Number((totalPnl / matched.length).toFixed(2)) : 0,
        };
    });
}

export function computeSetupWinRates(trades: Trade[]): SetupWinRate[] {
    const bySetup = new Map<string, { trades: number; wins: number }>();
    for (const t of trades) {
        const key = t.setup?.trim() || "Untagged";
        const entry = bySetup.get(key) ?? { trades: 0, wins: 0 };
        entry.trades += 1;
        if (t.pnl > 0) entry.wins += 1;
        bySetup.set(key, entry);
    }
    return Array.from(bySetup.entries())
        .map(([name, { trades: n, wins }]) => ({
            name,
            trades: n,
            winRate: n ? Number(((wins / n) * 100).toFixed(1)) : 0,
        }))
        .sort((a, b) => b.winRate - a.winRate);
}

export function computeHeadline(trades: Trade[], startingBalance: number) {
    const totalPnl = trades.reduce((s, t) => s + t.pnl, 0);
    const totalPnlPct = startingBalance ? Number(((totalPnl / startingBalance) * 100).toFixed(2)) : 0;

    const stats = computePerformanceStats(trades);

    const byDate = new Map<string, number>();
    for (const t of trades) {
        byDate.set(t.date, (byDate.get(t.date) ?? 0) + t.pnl);
    }

    let bestDay = 0;
    let bestDayDate = "";
    let worstDay = 0;
    let worstDayDate = "";
    for (const [date, pnl] of byDate.entries()) {
        if (pnl > bestDay) {
            bestDay = pnl;
            bestDayDate = date;
        }
        if (pnl < worstDay) {
            worstDay = pnl;
            worstDayDate = date;
        }
    }

    const fmtDate = (iso: string) =>
        iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";

    return {
        totalPnl: Number(totalPnl.toFixed(2)),
        totalPnlPct,
        winRate: stats.winRate,
        winsLosses: `${stats.winningTrades}W / ${stats.losingTrades}L`,
        expectancy: stats.expectancy,
        profitFactor: stats.profitFactor,
        bestDay: Number(bestDay.toFixed(2)),
        bestDayDate: fmtDate(bestDayDate),
        maxDrawdown: Number(worstDay.toFixed(2)),
        maxDrawdownDate: fmtDate(worstDayDate),
    };
}

export function computePnlByInstrument(trades: Trade[]): GroupStat[] {
    const byInstrument = new Map<string, { pnl: number; trades: number; wins: number }>();
    for (const t of trades) {
        const key = t.instrument || "Unknown";
        const entry = byInstrument.get(key) ?? { pnl: 0, trades: 0, wins: 0 };
        entry.pnl += t.pnl;
        entry.trades += 1;
        if (t.pnl > 0) entry.wins += 1;
        byInstrument.set(key, entry);
    }
    return Array.from(byInstrument.entries())
        .map(([name, e]) => ({
            name,
            pnl: Number(e.pnl.toFixed(2)),
            trades: e.trades,
            winRate: e.trades ? Number(((e.wins / e.trades) * 100).toFixed(1)) : 0,
        }))
        .sort((a, b) => b.pnl - a.pnl);
}

export function computePnlByDirection(trades: Trade[]): GroupStat[] {
    return (["Long", "Short"] as const).map((direction) => {
        const subset = trades.filter((t) => t.direction === direction);
        const pnl = subset.reduce((s, t) => s + t.pnl, 0);
        const wins = subset.filter((t) => t.pnl > 0).length;
        return {
            name: direction,
            pnl: Number(pnl.toFixed(2)),
            trades: subset.length,
            winRate: subset.length ? Number(((wins / subset.length) * 100).toFixed(1)) : 0,
        };
    });
}

export function computeGradeBreakdown(trades: Trade[]): GroupStat[] {
    const grades = ["A", "B", "C", "D", "F"] as const;
    return grades
        .map((grade) => {
            const subset = trades.filter((t) => t.grade === grade);
            const pnl = subset.reduce((s, t) => s + t.pnl, 0);
            const wins = subset.filter((t) => t.pnl > 0).length;
            return {
                name: grade,
                pnl: Number(pnl.toFixed(2)),
                trades: subset.length,
                winRate: subset.length ? Number(((wins / subset.length) * 100).toFixed(1)) : 0,
            };
        })
        .filter((g) => g.trades > 0);
}

export function computeDisciplineStats(trades: Trade[]): DisciplineRow[] {
    const avgPnl = (subset: Trade[]) =>
        subset.length ? Number((subset.reduce((s, t) => s + t.pnl, 0) / subset.length).toFixed(2)) : 0;

    function breakdown(label: string, getter: (t: Trade) => string): DisciplineRow {
        const yes = trades.filter((t) => getter(t) === "Yes");
        const no = trades.filter((t) => getter(t) === "No");
        return {
            label,
            yesTrades: yes.length,
            yesAvgPnl: avgPnl(yes),
            noTrades: no.length,
            noAvgPnl: avgPnl(no),
        };
    }

    return [
        breakdown("Followed plan", (t) => t.followedPlan),
        breakdown("Revenge trade", (t) => t.revengeTrade),
        breakdown("FOMO entry", (t) => t.fomo),
    ];
}

export async function getDailyReview(date: string) {
    const userId = await requireUserId();
    const data = await queryOne(
        "select * from daily_reviews where user_id = $1 and date = $2",
        [userId, date]
    );
    if (!data) return null;

    return {
        bestTradeLabel: data.best_trade_label ?? "",
        bestTradePnl: Number(data.best_trade_pnl ?? 0),
        worstMistakeLabel: data.worst_mistake_label ?? "",
        worstMistakePnl: Number(data.worst_mistake_pnl ?? 0),
        whatToRepeat: data.what_to_repeat ?? "",
        oneThingToImprove: data.one_thing_to_improve ?? "",
        tomorrowsFocus: data.tomorrows_focus ?? "",
    };
}

function mapGoalRow(row: any): Goal {
    return {
        id: row.id,
        accountId: row.account_id,
        category: row.category,
        metric: row.metric,
        title: row.title,
        targetValue: Number(row.target_value),
        direction: row.direction,
        period: row.period,
        fromDate: row.from_date,
        toDate: row.to_date,
        createdAt: row.created_at,
    };
}

function mapTradeScreenshotRow(row: any): TradeScreenshot {
    return {
        id: row.id,
        tradeId: row.trade_id,
        url: row.url,
        label: row.label ?? "Screenshot",
        createdAt: row.created_at,
    };
}

export async function getTradeScreenshots(tradeId: string): Promise<TradeScreenshot[]> {
    const userId = await requireUserId();
    const rows = await query(
        "select * from trade_screenshots where trade_id = $1 and user_id = $2 order by position asc, created_at asc",
        [tradeId, userId]
    );
    return rows.map(mapTradeScreenshotRow);
}

// All extra screenshots across every trade, used by the Screenshots page
// alongside the entry/exit images already carried on each trade.
export async function getAllTradeScreenshots(): Promise<TradeScreenshot[]> {
    const userId = await requireUserId();
    const rows = await query(
        "select * from trade_screenshots where user_id = $1 order by created_at desc",
        [userId]
    );
    return rows.map(mapTradeScreenshotRow);
}

function mapDailyAnalysisRow(row: any): DailyAnalysis {
    return {
        accountId: row.account_id,
        date: row.date,
        htfBias: row.htf_bias ?? "",
        keyLevels: row.key_levels ?? "",
        newsEvents: row.news_events ?? "",
        plan: row.plan ?? "",
        marketUpdate: row.market_update ?? "",
        emotionalState: row.emotional_state ?? "",
        deviations: row.deviations ?? "",
        whatHappened: row.what_happened ?? "",
        lessons: row.lessons ?? "",
        whatToRepeat: row.what_to_repeat ?? "",
        whatToImprove: row.what_to_improve ?? "",
        updatedAt: row.updated_at ?? null,
    };
}

const emptyDailyAnalysis = (accountId: string, date: string): DailyAnalysis => ({
    accountId,
    date,
    htfBias: "",
    keyLevels: "",
    newsEvents: "",
    plan: "",
    marketUpdate: "",
    emotionalState: "",
    deviations: "",
    whatHappened: "",
    lessons: "",
    whatToRepeat: "",
    whatToImprove: "",
    updatedAt: null,
});

// Which dates (in range) already have any daily analysis content saved,
// used to put a small indicator on the Calendar.
export async function getDailyAnalysisDates(accountId: string, from: string, to: string): Promise<string[]> {
    const userId = await requireUserId();
    const rows = await query(
        "select date from daily_analyses where user_id = $1 and account_id = $2 and date >= $3 and date <= $4",
        [userId, accountId, from, to]
    );
    return rows.map((row) => row.date);
}

export async function getDailyAnalysis(accountId: string, date: string): Promise<DailyAnalysis> {
    const userId = await requireUserId();
    const data = await queryOne(
        "select * from daily_analyses where user_id = $1 and account_id = $2 and date = $3",
        [userId, accountId, date]
    );
    if (!data) return emptyDailyAnalysis(accountId, date);
    return mapDailyAnalysisRow(data);
}

function mapDailyAnalysisScreenshotRow(row: any): DailyAnalysisScreenshot {
    return {
        id: row.id,
        accountId: row.account_id,
        date: row.date,
        phase: row.phase,
        url: row.url,
        label: row.label ?? "Screenshot",
        createdAt: row.created_at,
    };
}

export async function getDailyAnalysisScreenshots(
    accountId: string,
    date: string
): Promise<DailyAnalysisScreenshot[]> {
    const userId = await requireUserId();
    const rows = await query(
        "select * from daily_analysis_screenshots where user_id = $1 and account_id = $2 and date = $3 order by position asc, created_at asc",
        [userId, accountId, date]
    );
    return rows.map(mapDailyAnalysisScreenshotRow);
}

export async function getGoals(accountId: string): Promise<Goal[]> {
    const userId = await requireUserId();
    const rows = await query(
        "select * from goals where user_id = $1 and account_id = $2 order by created_at desc",
        [userId, accountId]
    );
    return rows.map(mapGoalRow);
}

function mapNoteRow(row: any): Note {
    const trade = row.trade;
    return {
        id: row.id,
        accountId: row.account_id,
        tradeId: row.trade_id,
        title: row.title,
        body: row.body ?? "",
        resolution: row.resolution ?? "",
        tags: row.tags ?? [],
        pinned: row.pinned ?? false,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        linkedTrade: trade
            ? { date: trade.date, instrument: trade.instrument, pnl: Number(trade.pnl) }
            : null,
    };
}

export async function getNotes(accountId: string): Promise<Note[]> {
    const userId = await requireUserId();
    const rows = await query(
        `select n.*, case when t.id is null then null
            else json_build_object('date', t.date, 'instrument', t.instrument, 'pnl', t.pnl) end as trade
         from notes n left join trades t on t.id = n.trade_id and t.user_id = n.user_id where n.user_id = $1 and n.account_id = $2 order by n.pinned desc, n.created_at desc`,
        [userId, accountId]
    );
    return rows.map(mapNoteRow);
}

export async function getNotesForTrade(tradeId: string): Promise<Note[]> {
    const userId = await requireUserId();
    const rows = await query(
        `select n.*, case when t.id is null then null
            else json_build_object('date', t.date, 'instrument', t.instrument, 'pnl', t.pnl) end as trade
         from notes n left join trades t on t.id = n.trade_id and t.user_id = n.user_id where n.user_id = $1 and n.trade_id = $2 order by n.pinned desc, n.created_at desc`,
        [userId, tradeId]
    );
    return rows.map(mapNoteRow);
}

export async function getNoteById(noteId: string): Promise<Note | null> {
    const userId = await requireUserId();
    const data = await queryOne(
        `select n.*, case when t.id is null then null
            else json_build_object('date', t.date, 'instrument', t.instrument, 'pnl', t.pnl) end as trade
         from notes n left join trades t on t.id = n.trade_id and t.user_id = n.user_id where n.user_id = $1 and n.id = $2`,
        [userId, noteId]
    );
    return data ? mapNoteRow(data) : null;
}

export async function getReport(accountId: string, from: string, to: string) {
    const userId = await requireUserId();
    const data = await queryOne(
        "select * from reports where user_id = $1 and account_id = $2 and from_date = $3 and to_date = $4",
        [userId, accountId, from, to]
    );
    if (!data) return null;

    return {
        title: data.title ?? "",
        whatWentWell: data.what_went_well ?? "",
        whatToImprove: data.what_to_improve ?? "",
        focusNext: data.focus_next ?? "",
        updatedAt: data.updated_at,
    };
}

export function computeAccountBreakdown(accounts: Account[], trades: Trade[]): AccountBreakdownRow[] {
    return accounts.map((a) => {
        const accountTrades = trades.filter((t) => t.accountId === a.id);
        const pnl = accountTrades.reduce((s, t) => s + t.pnl, 0);
        const wins = accountTrades.filter((t) => t.pnl > 0).length;
        return {
            accountId: a.id,
            name: a.name,
            color: a.color,
            balance: a.balance,
            pnl,
            tradeCount: accountTrades.length,
            winRate: accountTrades.length ? Math.round((wins / accountTrades.length) * 100) : 0,
        };
    });
}

export function splitTradesByStage(
    accounts: Account[],
    trades: Trade[]
): { evalTrades: Trade[]; fundedTrades: Trade[] } {
    const evalIds = new Set(accounts.filter((a) => a.stage === "eval").map((a) => a.id));
    const fundedIds = new Set(accounts.filter((a) => a.stage === "funded").map((a) => a.id));
    return {
        evalTrades: trades.filter((t) => evalIds.has(t.accountId)),
        fundedTrades: trades.filter((t) => fundedIds.has(t.accountId)),
    };
}

export interface StageOutcomes {
    total: number;
    active: number;
    passed: number;
    failed: number;
}

export function computeStageOutcomes(accounts: Account[], stage: "eval" | "funded"): StageOutcomes {
    const inStage = accounts.filter((a) => a.stage === stage);
    return {
        total: inStage.length,
        active: inStage.filter((a) => a.status === "active").length,
        passed: inStage.filter((a) => a.status === "passed").length,
        failed: inStage.filter((a) => a.status === "failed").length,
    };
}

export function computeAccountSummary(
    account: {
        name: string;
        balance: number;
        consistencyRule: number;
        profitTarget: number;
        maxDailyLoss: number;
        maxDrawdown: number;
        drawdownType: DrawdownType;
    },
    trades: Trade[]
): AccountSummary {
    const totalProfit = trades.reduce((s, t) => s + t.pnl, 0);
    const progressPct = account.profitTarget
        ? Math.min(100, (totalProfit / account.profitTarget) * 100)
        : 0;

    // Consistency: largest single day's profit as % of total profit (a common prop-firm rule)
    const byDate = new Map<string, number>();
    for (const t of trades) {
        byDate.set(t.date, (byDate.get(t.date) ?? 0) + t.pnl);
    }
    const bestDayProfit = Math.max(0, ...Array.from(byDate.values()));
    const consistencyPct = totalProfit > 0 ? (bestDayProfit / totalProfit) * 100 : 0;

    // Max daily loss: worst single day's closed P&L (this is always an EOD-style
    // check by definition — the limit resets each day regardless of drawdown type).
    const worstDayPnl = Math.min(0, ...Array.from(byDate.values()));
    const remainingDailyLoss = Math.max(0, account.maxDailyLoss - Math.abs(worstDayPnl));

    // Max drawdown: walk trades chronologically, tracking peak-to-trough equity.
    // Between a trade's open and close, use its logged intraday_low if present
    // (a deeper floating loss than the eventual close) — otherwise fall back to
    // the closed P&L, which is the best an EOD-only view can do.
    const sortedTrades = [...trades].sort((a, b) => {
        if (a.date !== b.date) return a.date < b.date ? -1 : 1;
        return (a.entryTime || "").localeCompare(b.entryTime || "");
    });

    let anyIntradayLowLogged = false;
    let equity = account.balance;
    let peak = account.balance;
    let maxDrawdown = 0;
    for (const t of sortedTrades) {
        if (t.intradayLow !== null) anyIntradayLowLogged = true;
        const dip = t.intradayLow !== null ? Math.min(t.intradayLow, t.pnl) : t.pnl;

        peak = Math.max(peak, equity);
        maxDrawdown = Math.max(maxDrawdown, peak - (equity + dip));

        equity += t.pnl;
        peak = Math.max(peak, equity);
        maxDrawdown = Math.max(maxDrawdown, peak - equity);
    }
    const remainingDrawdown = Math.max(0, account.maxDrawdown - maxDrawdown);
    const drawdownIsEstimate = account.drawdownType === "intraday" && !anyIntradayLowLogged;

    const payoutEligible = progressPct >= 100 && consistencyPct <= account.consistencyRule;

    return {
        accountName: account.name,
        consistencyPct: Number(consistencyPct.toFixed(1)),
        consistencyRule: account.consistencyRule,
        totalProfit: Number(totalProfit.toFixed(2)),
        profitTarget: account.profitTarget,
        progressPct: Number(progressPct.toFixed(1)),
        remainingDailyLoss: Number(remainingDailyLoss.toFixed(2)),
        maxDailyLoss: account.maxDailyLoss,
        remainingDrawdown: Number(remainingDrawdown.toFixed(2)),
        maxDrawdown: account.maxDrawdown,
        drawdownType: account.drawdownType,
        drawdownIsEstimate,
        payoutEligible,
        estPayout: payoutEligible ? Number((totalProfit * 0.9).toFixed(2)) : 0,
    };
}

// Looks at an account's current stats against its own configured rules and
// says whether it looks like a pass or a fail — purely a detection signal,
// not a persisted state. The person confirms it via lockAccount before it's
// treated as final.
export function detectAccountResult(
    rules: {
        balance: number;
        consistencyRule: number;
        profitTarget: number;
        maxDailyLoss: number;
        maxDrawdown: number;
        drawdownType: DrawdownType;
    },
    trades: Trade[]
): AccountResult {
    if (trades.length === 0) return null;

    const summary = computeAccountSummary(
        {
            name: "",
            balance: rules.balance,
            consistencyRule: rules.consistencyRule,
            profitTarget: rules.profitTarget,
            maxDailyLoss: rules.maxDailyLoss,
            maxDrawdown: rules.maxDrawdown,
            drawdownType: rules.drawdownType,
        },
        trades
    );

    const breachedDailyLoss = rules.maxDailyLoss > 0 && summary.remainingDailyLoss <= 0;
    const breachedDrawdown = rules.maxDrawdown > 0 && summary.remainingDrawdown <= 0;

    if (breachedDailyLoss || breachedDrawdown) return "failed";
    if (summary.payoutEligible) return "passed";
    return null;
}
// Current run of consecutive trading days that closed green (net P&L > 0
// across all accounts), counting back from the most recent trading day.
// A flat or losing day ends the run. Days without trades are skipped.
export async function getWinningDayStreak(): Promise<number> {
    const userId = await requireUserId();
    const rows = await query(
        "select date, sum(pnl) as pnl from trades where user_id = $1 group by date order by date desc",
        [userId]
    );
    let streak = 0;
    for (const row of rows) {
        if (Number(row.pnl) > 0) streak += 1;
        else break;
    }
    return streak;
}
