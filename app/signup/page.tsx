import AuthShell from "@/components/auth/AuthShell";
import SignupForm from "@/components/auth/SignupForm";

export default function SignupPage() {
    return (
        <AuthShell title="Create your account" subtitle="Log your trades and review your week.">
            <SignupForm />
        </AuthShell>
    );
}
