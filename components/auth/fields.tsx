"use client";

import { useState, type InputHTMLAttributes } from "react";
import { useFormStatus } from "react-dom";

const inputClass =
    "h-11 w-full rounded-lg border border-border bg-surface px-3.5 text-[15px] text-ink-primary " +
    "placeholder:text-ink-muted outline-none transition-colors " +
    "hover:border-border-strong focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/20";

export function Field({
    label,
    ...props
}: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
    return (
        <label className="flex flex-col gap-2 text-sm">
            <span className="font-medium text-ink-secondary">{label}</span>
            <input className={inputClass} {...props} />
        </label>
    );
}

export function PasswordField({
    label = "Password",
    hint,
    ...props
}: { label?: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
    const [visible, setVisible] = useState(false);
    return (
        <label className="flex flex-col gap-2 text-sm">
            <span className="font-medium text-ink-secondary">{label}</span>
            <span className="relative block">
                <input
                    className={`${inputClass} pr-16`}
                    type={visible ? "text" : "password"}
                    {...props}
                />
                <button
                    type="button"
                    onClick={() => setVisible((v) => !v)}
                    aria-pressed={visible}
                    aria-label={visible ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 rounded-r-lg px-3.5 text-sm text-ink-muted outline-none transition-colors hover:text-ink-primary focus-visible:text-ink-primary focus-visible:ring-2 focus-visible:ring-accent/40"
                >
                    {visible ? "Hide" : "Show"}
                </button>
            </span>
            {hint && <span className="text-[13px] text-ink-muted">{hint}</span>}
        </label>
    );
}

export function FormError({ message }: { message: string | null }) {
    if (!message) return null;
    return (
        <p
            role="alert"
            className="rounded-lg border border-loss/30 bg-loss/10 px-3.5 py-2.5 text-sm text-loss"
        >
            {message}
        </p>
    );
}

export function SubmitButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
    const { pending } = useFormStatus();
    return (
        <button
            type="submit"
            disabled={pending}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent text-[15px] font-semibold text-white outline-none transition-colors hover:bg-accent-hover focus-visible:ring-4 focus-visible:ring-accent/30 disabled:cursor-not-allowed disabled:opacity-70"
        >
            {pending && (
                <svg
                    className="h-4 w-4 animate-spin motion-reduce:animate-none"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                >
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" />
                    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
            )}
            {pending ? pendingLabel : label}
        </button>
    );
}
