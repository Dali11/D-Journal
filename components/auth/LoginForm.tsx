"use client";

import { useFormState } from "react-dom";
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
                    label="Username"
                    type="text"
                    name="username"
                    placeholder="your username"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    autoFocus
                    required
                />
                <PasswordField name="password" autoComplete="current-password" required />
                <FormError message={state.error} />
                <SubmitButton label="Log in" pendingLabel="Logging in…" />
            </form>
        </div>
    );
}
