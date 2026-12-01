import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import type { ResumeContent } from "@/app/resume/resume.schema";

import type { PlacedBlock } from "../../resume-paginate";
import type { ResumeSectionKey } from "../../resume-selection";

import { INITIAL_RESUME_PREVIEW_ZOOM } from "../../constants";
import { paginateBlocks } from "../../resume-paginate";
import { buildResumeBlocks } from "./resume-blocks";
import "../../resume-paper.css";
// Measuring before paint avoids a flash of the placeholder page, but the server has no layout.

const useMeasureEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const SECTION_RULE_CLASSES =
    "data-[kind=section]:border-t-[1pt] data-[kind=section]:border-muted-foreground data-[kind=section]:pt-[20pt]";

type ResumeSectionHighlightProps = {
    page: Array<PlacedBlock>;
    section?: ResumeSectionKey;
};

const ResumeSectionHighlight = ({ page, section }: ResumeSectionHighlightProps) => {
    const highlighted = section ? page.filter(({ block }) => block.section === section) : [];

    if (highlighted.length === 0) {
        return null;
    }

    const firstTop = Math.min(...highlighted.map(({ top }) => top));
    const lastBottom = Math.max(...highlighted.map(({ top, height }) => top + height));

    return (
        <div
            className="resume-section-flash pointer-events-none absolute -inset-x-[8pt] z-0 bg-primary/10 print:hidden"
            style={{ top: firstTop - 6, height: lastBottom - firstTop + 12 }}
        />
    );
};

type ResumeDocumentProps = {
    content: ResumeContent;
    zoom?: number;
    highlightSection?: ResumeSectionKey;
    onPageCountChange?: (count: number | null) => void;
};

export const ResumeDocument = ({
    content,
    zoom = INITIAL_RESUME_PREVIEW_ZOOM,
    highlightSection,
    onPageCountChange,
}: ResumeDocumentProps) => {
    const blocks = useMemo(() => buildResumeBlocks(content), [content]);
    const measureRef = useRef<HTMLDivElement>(null);
    const [pages, setPages] = useState<Array<Array<PlacedBlock>> | null>(null);

    useMeasureEffect(() => {
        let cancelled = false;

        onPageCountChange?.(null);

        const measure = () => {
            const container = measureRef.current;

            if (!container || cancelled || container.offsetWidth === 0) {
                return;
            }

            const metrics = Array.from(container.children).map((child) => {
                const element = child as HTMLElement;

                return { top: element.offsetTop, height: element.offsetHeight };
            });

            const nextPages = paginateBlocks(blocks, metrics);
            setPages(nextPages);
            onPageCountChange?.(nextPages.length);
        };

        // Wait for font-driven layout before measuring page breaks.
        void document.fonts
            .load('11pt "Inter Variable"')
            .catch(() => [])
            .then(() => document.fonts.ready)
            .then(measure);

        return () => {
            cancelled = true;
        };
    }, [blocks, onPageCountChange]);

    return (
        <>
            <div
                ref={measureRef}
                className="light resume-measure resume-body pointer-events-none invisible fixed top-0 -left-[10000px] -z-10 w-[552pt] text-foreground print:hidden"
                aria-hidden="true"
            >
                {blocks.map((block) => (
                    <div key={block.key} className={SECTION_RULE_CLASSES} data-kind={block.kind}>
                        {block.node}
                    </div>
                ))}
            </div>

            <div className="resume-pages light flex w-[8.5in] flex-col gap-6" style={{ zoom }}>
                {pages?.map((page, pageIndex) => (
                    <div
                        key={pageIndex}
                        className="resume-page relative h-[11in] w-[8.5in] overflow-hidden bg-background shadow-xl print:shadow-none"
                    >
                        <div className="resume-body absolute inset-x-[30pt] top-[30pt] bottom-[18pt] text-foreground">
                            <ResumeSectionHighlight page={page} section={highlightSection} />

                            {page.map(({ block, top }) => (
                                <div
                                    key={block.key}
                                    className={`resume-page-block absolute inset-x-0 z-10 ${SECTION_RULE_CLASSES}`}
                                    data-kind={block.kind}
                                    data-section={block.section}
                                    style={{ top }}
                                >
                                    {block.node}
                                </div>
                            ))}
                        </div>
                        <span
                            className="absolute right-[30pt] bottom-[7pt] text-[8pt] text-muted-foreground print:hidden"
                            aria-hidden="true"
                        >
                            {pageIndex + 1}
                        </span>
                    </div>
                ))}
            </div>
        </>
    );
};
