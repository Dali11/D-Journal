"use client";

import { useFormState, useFormStatus } from "react-dom";
import Link from "next/link";
import { signInWithPassword, type AuthResult } from "@/app/actions/auth";

const initialState: AuthResult = { error: null };

function SubmitButton({ label }: { label: string }) {
    const { pending } = useFormStatus();
    return (
        <button
            type="submit"
            disabled={pending}
            className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-60"
        >
            {pending ? "Please wait…" : label}
        </button>
    );
}

const inputClass =
    "w-full rounded-lg border border-border bg-canvas px-3 py-2.5 text-sm text-ink-primary outline-none focus:border-accent";

export default function LoginForm({ redirectTo }: { redirectTo: string }) {
    const [passwordState, passwordAction] = useFormState(signInWithPassword, initialState);

    return (
        <div className="w-full max-w-sm">
                <form action={passwordAction} className="flex flex-col gap-4">
                    <input type="hidden" name="redirectTo" value={redirectTo} />
                    <label className="flex flex-col gap-1.5 text-sm">
                        <span className="text-ink-secondary">Email</span>
                        <input className={inputClass} type="email" name="email" placeholder="name@company.com" required />
                    </label>
                    <label className="flex flex-col gap-1.5 text-sm">
                        <span className="text-ink-secondary">Password</span>
                        <input className={inputClass} type="password" name="password" required />
                    </label>
                    {passwordState.error && (
                        <p className="text-sm text-loss">{passwordState.error}</p>
                    )}
                    <SubmitButton label="Log in" />
                </form>

            <p className="mt-6 text-center text-sm text-ink-muted">
                Don&apos;t have an account?{" "}
                <Link href="/signup" className="text-accent hover:underline">
                    Sign up
                </Link>
            </p>
        </div>
    );
}