import type { ReactNode } from "react";

import { useEffect, useRef, useState } from "react";

import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

import { INITIAL_RESUME_PREVIEW_ZOOM } from "../../constants";

export type ResumePreviewProps = {
    children: (zoom: number) => ReactNode;
    className?: string;
    scrollRef?: React.RefObject<HTMLDivElement | null>;
};

const PAPER_WIDTH_PX = 8.5 * 96;

export const ResumePreview = ({ children, className, scrollRef }: ResumePreviewProps) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [fitZoom, setFitZoom] = useState(INITIAL_RESUME_PREVIEW_ZOOM);
    useEffect(() => {
        const container = containerRef.current;

        if (!container) {
            return;
        }

        const fitToPane = () => {
            const { paddingInlineStart, paddingInlineEnd } = getComputedStyle(container);
            const available =
                container.clientWidth -
                parseFloat(paddingInlineStart) -
                parseFloat(paddingInlineEnd);

            if (available > 0) {
                setFitZoom(Math.min(1, available / PAPER_WIDTH_PX));
            }
        };

        fitToPane();

        const observer = new ResizeObserver(fitToPane);

        observer.observe(container);

        return () => observer.disconnect();
    }, []);

    return (
        <ScrollArea
            ref={(node) => {
                containerRef.current = node;

                if (scrollRef) {
                    scrollRef.current = node;
                }
            }}
            className={cn("resume-preview min-h-0 overscroll-contain", className)}
        >
            <div className="mx-auto w-fit">{children(fitZoom)}</div>
        </ScrollArea>
    );
};
