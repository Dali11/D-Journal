"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, ChevronDown } from "lucide-react";

export interface DashboardRange {
    preset: string;
    from: string;
    to: string;
    label: string;
}

const presets = [
    { value: "week", label: "This week" },
    { value: "last_week", label: "Last week" },
    { value: "month", label: "This month" },
    { value: "last_month", label: "Last month" },
    { value: "last30", label: "Last 30 days" },
    { value: "quarter", label: "This quarter" },
    { value: "all", label: "All time" },
];

function fmt(iso: string): string {
    const [y, m, d] = iso.split("-").map(Number);
    if (!y || !m || !d) return iso;
    return new Date(y, m - 1, d).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

// Dashboard date-range filter. Navigates with ?preset=… (or from/to for a
// custom range), keeping the selected account.
export default function DateRangeControl({
    accountId,
    range,
}: {
    accountId: string | null;
    range: DashboardRange;
}) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [customFrom, setCustomFrom] = useState(range.preset === "all" ? "" : range.from);
    const [customTo, setCustomTo] = useState(range.preset === "all" ? "" : range.to);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function onClickOutside(e: MouseEvent) {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        }
        document.addEventListener("mousedown", onClickOutside);
        return () => document.removeEventListener("mousedown", onClickOutside);
    }, []);

    function go(preset: string, from?: string, to?: string) {
        const q = new URLSearchParams();
        if (accountId) q.set("account", accountId);
        q.set("preset", preset);
        if (preset === "custom" && from && to) {
            q.set("from", from);
            q.set("to", to);
        }
        setOpen(false);
        router.push(`/?${q.toString()}`);
    }

    const buttonLabel =
        range.preset === "all" ? "All time" : `${fmt(range.from)} – ${fmt(range.to)}`;
    const customValid = customFrom && customTo && customFrom <= customTo;

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink-secondary hover:border-border-strong"
            >
                <Calendar size={14} />
                <span className="text-ink-muted">{range.preset === "custom" ? "Custom" : range.label}</span>
                {range.preset !== "all" && <span className="hidden sm:inline">· {buttonLabel}</span>}
                <ChevronDown size={14} />
            </button>

            {open && (
                <div className="absolute left-0 top-full z-20 mt-2 w-72 max-w-[calc(100vw-2rem)] sm:left-auto sm:right-0 rounded-lg border border-border bg-surface p-1.5 shadow-lg">
                    {presets.map((p) => (
                        <button
                            key={p.value}
                            type="button"
                            onClick={() => go(p.value)}
                            className={`flex w-full items-center rounded-md px-3 py-2 text-left text-sm hover:bg-surface-hover ${range.preset === p.value ? "text-accent" : "text-ink-secondary"
                                }`}
                        >
                            {p.label}
                        </button>
                    ))}
                    <div className="mt-1 border-t border-border p-2">
                        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">
                            Custom range
                        </p>
                        <div className="flex items-center gap-2">
                            <input
                                type="date"
                                value={customFrom}
                                onChange={(e) => setCustomFrom(e.target.value)}
                                className="min-w-0 flex-1 rounded border border-border bg-transparent px-2 py-1 text-sm text-ink-secondary outline-none"
                            />
                            <span className="text-ink-muted">–</span>
                            <input
                                type="date"
                                value={customTo}
                                onChange={(e) => setCustomTo(e.target.value)}
                                className="min-w-0 flex-1 rounded border border-border bg-transparent px-2 py-1 text-sm text-ink-secondary outline-none"
                            />
                        </div>
                        <button
                            type="button"
                            disabled={!customValid}
                            onClick={() => go("custom", customFrom, customTo)}
                            className="mt-2 w-full rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-40"
                        >
                            Apply
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
