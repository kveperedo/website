import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

const FADE_DURATION_MS = 200;
const FONT_LOAD_TIMEOUT_MS = 1500;
const PRIMARY_FONT = '400 1em "Onest Variable"';

export const FadeIn = () => {
    const [loadingState, setLoadingState] = useState<"visible" | "fading" | "hidden">("visible");

    useEffect(() => {
        if (loadingState !== "fading") {
            return;
        }

        const fallbackTimer = window.setTimeout(() => {
            setLoadingState("hidden");
        }, FADE_DURATION_MS);

        return () => {
            window.clearTimeout(fallbackTimer);
        };
    }, [loadingState]);

    useEffect(() => {
        let cancelled = false;

        const startFadeOut = () => {
            if (cancelled) {
                return;
            }

            setLoadingState((state) => (state === "visible" ? "fading" : state));
        };

        const fallbackTimer = window.setTimeout(startFadeOut, FONT_LOAD_TIMEOUT_MS);
        const fontLoad = document.fonts?.load(PRIMARY_FONT);

        if (fontLoad) {
            fontLoad.then(startFadeOut).catch(startFadeOut);
        } else {
            startFadeOut();
        }

        return () => {
            cancelled = true;
            window.clearTimeout(fallbackTimer);
        };
    }, []);

    if (loadingState === "hidden") {
        return null;
    }

    return (
        <div
            id="loading"
            aria-hidden="true"
            className={cn(
                "fixed inset-0 z-50 flex h-screen w-screen items-start justify-center bg-background transition-opacity duration-500",
                loadingState === "visible" ? "opacity-100" : "pointer-events-none opacity-0",
            )}
            onTransitionEnd={(event) => {
                if (loadingState === "fading" && event.propertyName === "opacity") {
                    setLoadingState("hidden");
                }
            }}
        />
    );
};
