import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Optimistic check only (cookie present). Real validation happens in getUser().
export async function middleware(request: NextRequest) {
    const hasSession = !!getSessionCookie(request);
    const path = request.nextUrl.pathname;
    const isAuthPage = path.startsWith("/login") || path.startsWith("/signup");

    if (!hasSession && !isAuthPage) {
        const url = request.nextUrl.clone();
        url.pathname = "/login";
        return NextResponse.redirect(url);
    }
    if (hasSession && isAuthPage) {
        const url = request.nextUrl.clone();
        url.pathname = "/";
        return NextResponse.redirect(url);
    }
    return NextResponse.next();
}

export const config = {
    matcher: [
        "/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
    ],
};
