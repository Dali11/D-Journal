"use client";

import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { createTrade, type TradeFormResult } from "@/lib/actions/trades";
import type { Account, Setup } from "@/lib/types";
import { quantityName } from "@/lib/format";

const initialState: TradeFormResult = { error: null };

function Field({
    label,
    children,
    required = false,
}: {
    label: string;
    children: React.ReactNode;
    required?: boolean;
}) {
    return (
        <label className="flex flex-col gap-1.5">
            <span className="text-xs text-ink-muted">
                {label}
                {required && <span className="text-loss"> *</span>}
            </span>
            {children}
        </label>
    );
}

const inputClass =
    "num w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent";

const selectClass =
    "w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent";

function SectionCard({
    index,
    title,
    children,
}: {
    index: number;
    title: string;
    children: React.ReactNode;
}) {
    return (
        <div className="flex-1 min-w-[220px]">
            <p className="mb-4 text-xs font-medium uppercase tracking-wide text-ink-muted">
                {index}. {title}
            </p>
            <div className="flex flex-col gap-4">{children}</div>
        </div>
    );
}

function SubmitButton() {
    const { pending } = useFormStatus();
    return (
        <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-60"
        >
            {pending ? "Saving..." : "Save trade"}
        </button>
    );
}

export default function NewTradeForm({ accounts, setups = [] }: { accounts: Account[]; setups?: Setup[] }) {
    const [state, formAction] = useFormState(createTrade, initialState);
    const [extraSlots, setExtraSlots] = useState<{ id: number; defaultLabel: string }[]>([]);

    function addSlot() {
        setExtraSlots((prev) => [...prev, { id: (prev.at(-1)?.id ?? 0) + 1, defaultLabel: "Additional" }]);
    }

    function removeSlot(id: number) {
        setExtraSlots((prev) => prev.filter((s) => s.id !== id));
    }
    const router = useRouter();
    // Labels and input steps follow the selected account's market (futures vs CFD).
    const [accountId, setAccountId] = useState(accounts.length === 1 ? accounts[0]!.id : "");
    const market = accounts.find((a) => a.id === accountId)?.market ?? "futures";
    const selectedAccount = accounts.find((a) => a.id === accountId);
    // Intraday low only matters for prop accounts with an intraday drawdown rule.
    const showIntradayLow = !!selectedAccount && selectedAccount.stage !== "live" && selectedAccount.drawdownType === "intraday";
    const isCfd = market === "cfd";
    const priceStep = isCfd ? "any" : "0.01";
    const today = new Date().toISOString().slice(0, 10);

    return (
        <form action={formAction} className="rounded-xl border border-border bg-surface p-6">
            {state.error && (
                <div className="mb-6 rounded-lg border border-loss/40 bg-loss/10 px-4 py-3 text-sm text-loss">
                    {state.error}
                </div>
            )}

            <div className="flex flex-wrap gap-8">
                <SectionCard index={1} title="Trade information">
                    <Field label="Date" required>
                        <input type="date" name="date" defaultValue={today} className={inputClass} required />
                    </Field>
                    <Field label="Account" required>
                        <select
                            name="accountId"
                            className={selectClass}
                            required
                            value={accountId}
                            onChange={(e) => setAccountId(e.target.value)}
                        >
                            <option value="" disabled>
                                Select account
                            </option>
                            {accounts.map((a) => (
                                <option key={a.id} value={a.id}>
                                    {a.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Instrument" required>
                        <input
                            key={`instrument-${market}`}
                            name="instrument"
                            placeholder={isCfd ? "e.g. XAUUSD" : "e.g. MNQ"}
                            className={inputClass}
                            required
                        />
                    </Field>
                    <Field label="Session">
                        <input name="session" placeholder="e.g. NY AM" className={inputClass} />
                    </Field>
                </SectionCard>

                <SectionCard index={2} title="Execution">
                    <Field label="Direction" required>
                        <select name="direction" className={selectClass} required defaultValue="">
                            <option value="" disabled>
                                Select direction
                            </option>
                            <option value="Long">Long</option>
                            <option value="Short">Short</option>
                        </select>
                    </Field>
                    <Field label={quantityName(market)} required>
                        <input
                            key={`qty-${market}`}
                            type="number"
                            name="contracts"
                            step={isCfd ? "0.01" : "1"}
                            min={isCfd ? "0.01" : "1"}
                            defaultValue={isCfd ? 0.1 : 1}
                            className={inputClass}
                            required
                        />
                    </Field>
                    <Field label="Entry price" required>
                        <input type="number" name="entryPrice" step={priceStep} className={inputClass} required />
                    </Field>
                    <Field label="Exit price" required>
                        <input type="number" name="exitPrice" step={priceStep} className={inputClass} required />
                    </Field>
                    <Field label="P&L (USD)" required>
                        <input type="number" name="pnl" step="0.01" className={inputClass} required />
                    </Field>
                    {showIntradayLow && (
                        <Field label="Intraday low (USD)">
                            <input
                                type="number"
                                name="intradayLow"
                                step="0.01"
                                placeholder="Only if worse than close"
                                className={inputClass}
                            />
                        </Field>
                    )}
                </SectionCard>

                <SectionCard index={3} title="Review">
                    <Field label="Setup name">
                        <input
                            name="setup"
                            list="setup-options"
                            placeholder="e.g. Trend continuation"
                            className={inputClass}
                        />
                        <datalist id="setup-options">
                            {setups.map((s) => (
                                <option key={s.id} value={s.name} />
                            ))}
                        </datalist>
                    </Field>
                    <Field label="Grade">
                        <select name="grade" className={selectClass} defaultValue="">
                            <option value="">—</option>
                            {["A", "B", "C", "D", "F"].map((g) => (
                                <option key={g} value={g}>
                                    {g}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Notes">
                        <textarea name="notes" rows={3} className={`${inputClass} font-sans`} />
                    </Field>
                </SectionCard>

                <SectionCard index={4} title="Screenshots">
                    <Field label="Entry screenshot">
                        <input
                            type="file"
                            name="entryScreenshot"
                            accept="image/*"
                            className="w-full text-sm text-ink-secondary file:mr-3 file:rounded-lg file:border file:border-border file:bg-canvas file:px-3 file:py-2 file:text-sm file:text-ink-primary hover:file:border-border-strong"
                        />
                    </Field>
                    <Field label="Exit screenshot">
                        <input
                            type="file"
                            name="exitScreenshot"
                            accept="image/*"
                            className="w-full text-sm text-ink-secondary file:mr-3 file:rounded-lg file:border file:border-border file:bg-canvas file:px-3 file:py-2 file:text-sm file:text-ink-primary hover:file:border-border-strong"
                        />
                    </Field>

                    <input type="hidden" name="extraScreenshotCount" value={extraSlots.length} />

                    {extraSlots.map((slot, i) => (
                        <div key={slot.id} className="flex items-end gap-2">
                            <div className="flex flex-1 flex-col gap-1.5">
                                <span className="text-xs text-ink-muted">Label</span>
                                <input
                                    name={`extraScreenshotLabel_${i}`}
                                    defaultValue={slot.defaultLabel}
                                    className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
                                />
                            </div>
                            <div className="flex flex-[2] flex-col gap-1.5">
                                <span className="text-xs text-ink-muted">Image</span>
                                <input
                                    type="file"
                                    name={`extraScreenshotFile_${i}`}
                                    accept="image/*"
                                    className="w-full text-sm text-ink-secondary file:mr-3 file:rounded-lg file:border file:border-border file:bg-canvas file:px-3 file:py-2 file:text-sm file:text-ink-primary hover:file:border-border-strong"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={() => removeSlot(slot.id)}
                                className="mb-0.5 shrink-0 rounded-lg border border-border px-3 py-2 text-xs text-ink-muted hover:border-loss/40 hover:text-loss"
                            >
                                Remove
                            </button>
                        </div>
                    ))}

                    <div>
                        <button
                            type="button"
                            onClick={addSlot}
                            className="rounded-lg border border-dashed border-border px-4 py-2 text-sm text-ink-secondary hover:border-accent hover:text-accent"
                        >
                            + Add another screenshot
                        </button>
                    </div>
                </SectionCard>
            </div>

            <details className="group mt-6 rounded-lg border border-border">
                <summary className="cursor-pointer select-none px-4 py-3 text-sm font-medium text-ink-secondary hover:text-ink-primary">
                    More details <span className="font-normal text-ink-muted">(optional: risk, discipline, emotions)</span>
                </summary>
                <div className="grid grid-cols-1 gap-4 border-t border-border p-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Field label="Risk (USD)">
                        <input type="number" name="riskUsd" step="0.01" className={inputClass} />
                    </Field>
                    <Field label="Reward (USD)">
                        <input type="number" name="rewardUsd" step="0.01" className={inputClass} />
                    </Field>
                    <Field label="R:R achieved">
                        <input type="number" name="rrAchieved" step="0.01" className={inputClass} />
                    </Field>
                    <Field label="A+ setup?">
                        <select name="aPlusSetup" className={selectClass} defaultValue="">
                            <option value="">—</option>
                            <option value="Yes">Yes</option>
                            <option value="No">No</option>
                        </select>
                    </Field>
                    <Field label="HTF bias">
                        <select name="htfBias" className={selectClass} defaultValue="">
                            <option value="">—</option>
                            <option value="Bullish">Bullish</option>
                            <option value="Bearish">Bearish</option>
                            <option value="Neutral">Neutral</option>
                        </select>
                    </Field>
                    <Field label="Followed plan?">
                        <select name="followedPlan" className={selectClass} defaultValue="">
                            <option value="">—</option>
                            <option value="Yes">Yes</option>
                            <option value="No">No</option>
                        </select>
                    </Field>
                    <Field label="Revenge trade?">
                        <select name="revengeTrade" className={selectClass} defaultValue="">
                            <option value="">—</option>
                            <option value="Yes">Yes</option>
                            <option value="No">No</option>
                        </select>
                    </Field>
                    <Field label="FOMO?">
                        <select name="fomo" className={selectClass} defaultValue="">
                            <option value="">—</option>
                            <option value="Yes">Yes</option>
                            <option value="No">No</option>
                        </select>
                    </Field>
                    <Field label="Emotions before">
                        <input name="emotionsBefore" placeholder="e.g. Calm, Focused" className={inputClass} />
                    </Field>
                    <Field label="Emotions after">
                        <input name="emotionsAfter" placeholder="e.g. Satisfied" className={inputClass} />
                    </Field>
                </div>
            </details>

            <div className="mt-6 flex items-center gap-3 border-t border-border pt-6">
                <SubmitButton />
                <button
                    type="button"
                    onClick={() => router.push("/")}
                    className="rounded-lg border border-border px-5 py-2.5 text-sm text-ink-secondary hover:border-border-strong"
                >
                    Cancel
                </button>
            </div>
        </form>
    );
}