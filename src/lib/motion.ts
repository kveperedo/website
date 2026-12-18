import type { PressEvent } from "react-aria-components";

import { animate } from "motion/mini";

const pressedScale = 0.98;

function animatePress(target: Element, pressed: boolean) {
    if (
        !(target instanceof HTMLElement) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
        return;
    }

    animate(
        target,
        { scale: pressed ? pressedScale : [pressedScale, 1] },
        {
            duration: pressed ? 0.09 : 0.18,
            ease: "easeOut",
        },
    );
}

type PressHandlers = {
    onPressStart?: (event: PressEvent) => void;
    onPressEnd?: (event: PressEvent) => void;
};

export function pressFeedback({ onPressStart, onPressEnd }: PressHandlers) {
    return {
        onPressStart(event: PressEvent) {
            animatePress(event.target, true);
            onPressStart?.(event);
        },
        onPressEnd(event: PressEvent) {
            animatePress(event.target, false);
            onPressEnd?.(event);
        },
    };
}
