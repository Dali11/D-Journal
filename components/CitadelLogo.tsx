// CITADEL logo, redrawn as SVG from the citadelgroupafrica.com header:
// a bracket-style "C" mark (vertical bar + top/bottom bars) and a serif wordmark.
// Colour follows `currentColor`, so set it with a text-* class.
// To use the official logo file instead, swap the body of this component for
// <Image src="/citadel-logo.svg" ... /> and keep the same props.
export default function CitadelLogo({
    variant = "full",
    className = "",
}: {
    variant?: "full" | "mark";
    className?: string;
}) {
    if (variant === "mark") {
        return (
            <svg
                viewBox="0 0 70 74"
                role="img"
                aria-label="CITADEL"
                className={className}
                fill="currentColor"
            >
                <rect x="0" y="0" width="14" height="74" />
                <rect x="22" y="0" width="48" height="16" />
                <rect x="22" y="58" width="48" height="16" />
            </svg>
        );
    }

    return (
        <svg
            viewBox="0 0 196 74"
            role="img"
            aria-label="CITADEL"
            className={className}
            fill="currentColor"
        >
            <rect x="0" y="0" width="14" height="74" />
            <rect x="22" y="0" width="48" height="16" />
            <rect x="22" y="58" width="48" height="16" />
            <text
                x="72"
                y="47"
                fontSize="30"
                fontFamily="Georgia, 'Times New Roman', serif"
                textLength="120"
                lengthAdjust="spacingAndGlyphs"
            >
                CITADEL
            </text>
        </svg>
    );
}
