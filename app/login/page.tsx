import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "@/components/auth/LoginForm";

export default async function LoginPage({
    searchParams,
}: {
    searchParams: Promise<{ redirectTo?: string }>;
}) {
    const params = await searchParams;

    return (
        <AuthShell title="Welcome back" subtitle="Log in to your CITADEL trading journal.">
            <LoginForm redirectTo={params.redirectTo ?? "/"} />
        </AuthShell>
    );
}
