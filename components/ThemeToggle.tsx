"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "light" | "navy";

// Switches between the CITADEL light (white) and navy themes.
// The choice is saved in localStorage and applied before paint by the
// script in app/layout.tsx.
export default function ThemeToggle({
    showLabel = false,
    className = "",
}: {
    showLabel?: boolean;
    className?: string;
}) {
    const [theme, setTheme] = useState<Theme>("light");

    useEffect(() => {
        const current = document.documentElement.getAttribute("data-theme");
        setTheme(current === "navy" ? "navy" : "light");
    }, []);

    function toggle() {
        const next: Theme = theme === "navy" ? "light" : "navy";
        setTheme(next);
        document.documentElement.setAttribute("data-theme", next);
        try {
            localStorage.setItem("citadel-theme", next);
        } catch {
            /* storage unavailable — theme just won't persist */
        }
    }

    const toNavy = theme === "light";
    const label = toNavy ? "Switch to navy theme" : "Switch to light theme";

    return (
        <button
            type="button"
            onClick={toggle}
            aria-label={label}
            title={label}
            className={`flex items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-2 text-sm text-ink-secondary transition-colors hover:border-border-strong hover:text-ink-primary print:hidden ${className}`}
        >
            {toNavy ? <Moon size={16} /> : <Sun size={16} />}
            {showLabel && <span>{toNavy ? "Navy theme" : "Light theme"}</span>}
        </button>
    );
}
