"use client";

import { useFormState } from "react-dom";
import Link from "next/link";
import { signInWithPassword, type AuthResult } from "@/app/actions/auth";
import { Field, FormError, PasswordField, SubmitButton } from "./fields";

const initialState: AuthResult = { error: null };

export default function LoginForm({ redirectTo }: { redirectTo: string }) {
    const [state, formAction] = useFormState(signInWithPassword, initialState);

    return (
        <div className="w-full">
            <form action={formAction} className="flex flex-col gap-5">
                <input type="hidden" name="redirectTo" value={redirectTo} />
                <Field
                    label="Email"
                    type="email"
                    name="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    autoFocus
                    required
                />
                <PasswordField name="password" autoComplete="current-password" required />
                <FormError message={state.error} />
                <SubmitButton label="Log in" pendingLabel="Logging in…" />
            </form>

            <p className="mt-8 text-sm text-ink-muted">
                New to Trade Journal?{" "}
                <Link
                    href="/signup"
                    className="rounded font-medium text-accent outline-none hover:text-accent-hover hover:underline focus-visible:ring-2 focus-visible:ring-accent/40"
                >
                    Create an account
                </Link>
            </p>
        </div>
    );
}
