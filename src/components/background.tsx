import { useMatches } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

export const Background = () => {
    const isPublic = useMatches({
        select: (matches) => matches.some((match) => match.routeId.startsWith("/(public)/")),
    });

    return (
        <div
            aria-hidden="true"
            className={cn(
                "print-hide bg-ambient pointer-events-none absolute inset-x-0 top-0 -z-10 h-[min(38rem,100%)] overflow-hidden",
                !isPublic && "opacity-40",
            )}
        />
    );
};
