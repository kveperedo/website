import { useMatches } from "@tanstack/react-router";

export const Background = () => {
    const isPublic = useMatches({
        select: (matches) => matches.some((match) => match.routeId.startsWith("/(public)/")),
    });

    if (isPublic) {
        return (
            <div
                aria-hidden="true"
                className="print-hide bg-ambient pointer-events-none absolute inset-0 -z-10 overflow-hidden"
            />
        );
    }

    return (
        <div
            aria-hidden="true"
            className="print-hide pointer-events-none fixed inset-0 -z-10 bg-scanlines"
        >
            <div className="absolute inset-0 bg-blueprint-grid" />
        </div>
    );
};
