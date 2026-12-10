import Link from "next/link";
import type { ReactNode } from "react";
import JournalPreview from "./JournalPreview";

export default function AuthShell({
    title,
    subtitle,
    children,
}: {
    title: string;
    subtitle: string;
    children: ReactNode;
}) {
    return (
        <div className="grid min-h-screen bg-canvas lg:grid-cols-[minmax(440px,540px)_1fr]">
            <main className="flex min-h-screen flex-col px-6 py-8 sm:px-12 lg:px-16">
                <Link
                    href="/"
                    className="flex w-fit items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-dim">
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
                            <polyline
                                points="3,17 9,11 13,15 21,6"
                                stroke="#8E80F5"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </span>
                    <span className="text-[15px] font-semibold text-ink-primary">Trade Journal</span>
                </Link>

                <div className="flex flex-1 items-center">
                    <div className="w-full max-w-sm py-12">
                        <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-ink-primary">
                            {title}
                        </h1>
                        <p className="mt-2 text-[15px] text-ink-secondary">{subtitle}</p>
                        <div className="mt-8">{children}</div>
                    </div>
                </div>
            </main>

            <aside
                aria-hidden="true"
                className="relative hidden items-center justify-center overflow-hidden border-l border-border bg-surface lg:flex"
                style={{
                    backgroundImage: "radial-gradient(#1E2532 1px, transparent 1px)",
                    backgroundSize: "24px 24px",
                }}
            >
                <JournalPreview />
            </aside>
        </div>
    );
}
