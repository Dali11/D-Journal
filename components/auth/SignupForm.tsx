"use client";

import { useFormState } from "react-dom";
import Link from "next/link";
import { signUp, type AuthResult } from "@/app/actions/auth";
import { Field, FormError, PasswordField, SubmitButton } from "./fields";

const initialState: AuthResult = { error: null };

export default function SignupForm() {
    const [state, formAction] = useFormState(signUp, initialState);

    return (
        <div className="w-full">
            <form action={formAction} className="flex flex-col gap-5">
                <Field
                    label="Name"
                    type="text"
                    name="displayName"
                    placeholder="Your name"
                    autoComplete="name"
                    autoFocus
                    required
                />
                <Field
                    label="Email"
                    type="email"
                    name="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                />
                <PasswordField
                    name="password"
                    autoComplete="new-password"
                    minLength={8}
                    hint="At least 8 characters."
                    required
                />
                <FormError message={state.error} />
                <SubmitButton label="Create account" pendingLabel="Creating account…" />
            </form>

            <p className="mt-8 text-sm text-ink-muted">
                Already have an account?{" "}
                <Link
                    href="/login"
                    className="rounded font-medium text-accent outline-none hover:text-accent-hover hover:underline focus-visible:ring-2 focus-visible:ring-accent/40"
                >
                    Log in
                </Link>
            </p>
        </div>
    );
}
