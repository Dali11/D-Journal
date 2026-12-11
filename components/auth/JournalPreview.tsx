// Decorative sample session shown beside the auth forms. Static, illustrative data.
const POINTS = [
    { x: 48, y: 155 },
    { x: 170, y: 93.2 },
    { x: 300, y: 127.1 },
    { x: 424, y: 55.4 },
    { x: 536, y: 25 },
];
const LINE = POINTS.map((p) => `${p.x},${p.y}`).join(" ");
const AREA = `${LINE} 536,155 48,155`;

const TRADES = [
    { time: "09:42", side: "MNQ long", setup: "Opening drive", r: "+1.8R", pnl: "+$412", win: true },
    { time: "10:15", side: "MNQ short", setup: "VWAP rejection", r: "\u22121.0R", pnl: "\u2212$226", win: false },
    { time: "11:03", side: "MNQ long", setup: "Pullback", r: "+2.1R", pnl: "+$478", win: true },
    { time: "13:30", side: "MNQ short", setup: "Range fade", r: "+0.9R", pnl: "+$203", win: true },
];

export default function JournalPreview() {
    return (
        <div className="w-full max-w-[600px] px-10">
            <p className="text-[32px] font-semibold leading-tight tracking-tight text-ink-primary">
                Perform. Review. Improve.
            </p>

            <div className="mt-10 rounded-xl border border-border bg-canvas/70 p-5">
                <div className="flex items-baseline justify-between">
                    <p className="text-sm text-ink-secondary">Sample session</p>
                    <p className="num text-sm font-medium text-profit">+$867</p>
                </div>

                <svg
                    viewBox="0 0 560 190"
                    className="mt-4 h-auto w-full"
                    role="img"
                    aria-label="Equity curve rising across four trades"
                >
                    <g className="stroke-border" strokeWidth="1">
                        <line x1="40" y1="80" x2="552" y2="80" />
                        <line x1="40" y1="155" x2="552" y2="155" strokeDasharray="3 4" className="stroke-border-strong" />
                    </g>
                    <g className="num fill-ink-muted" fontSize="12">
                        <text x="0" y="84">$500</text>
                        <text x="0" y="159">$0</text>
                    </g>

                    <polygon points={AREA} className="fade-in-area fill-accent" fillOpacity="0.12" />
                    <polyline
                        points={LINE}
                        pathLength={1}
                        className="draw-line fill-none stroke-accent"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                    />
                    <g className="fade-in-late" stroke="rgb(var(--c-surface))" strokeWidth="2">
                        <circle cx={POINTS[1]!.x} cy={POINTS[1]!.y} r="5" className="fill-profit" />
                        <circle cx={POINTS[2]!.x} cy={POINTS[2]!.y} r="5" className="fill-loss" />
                        <circle cx={POINTS[3]!.x} cy={POINTS[3]!.y} r="5" className="fill-profit" />
                        <circle cx={POINTS[4]!.x} cy={POINTS[4]!.y} r="5" className="fill-profit" />
                    </g>
                </svg>

                <ul className="mt-2">
                    {TRADES.map((t) => (
                        <li
                            key={t.time}
                            className="grid grid-cols-[3.25rem_1fr_3.5rem_4rem] items-center gap-x-3 border-t border-border py-2.5 text-sm"
                        >
                            <span className="num text-ink-muted">{t.time}</span>
                            <span className="flex gap-2 truncate">
                                <span className="text-ink-primary">{t.side}</span>
                                <span className="truncate text-ink-muted">{t.setup}</span>
                            </span>
                            <span className={`num text-right ${t.win ? "text-profit" : "text-loss"}`}>{t.r}</span>
                            <span className={`num text-right ${t.win ? "text-profit" : "text-loss"}`}>{t.pnl}</span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
