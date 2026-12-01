import type { ResumeBlock } from "./components/resume-document/resume-blocks";

export type BlockMetrics = {
    /** Offset from the top of the measured flow, margins included. */
    top: number;
    height: number;
};

export type PlacedBlock = {
    block: ResumeBlock;
    top: number;
    height: number;
};

/** Height of one page's content area: 11in minus 30pt top and 18pt bottom margins, in CSS px. */

export const PAGE_CONTENT_HEIGHT = 11 * 96 - (30 * 96) / 72 - (18 * 96) / 72;

export const paginateBlocks = (
    blocks: Array<ResumeBlock>,
    metrics: Array<BlockMetrics>,
    pageHeight = PAGE_CONTENT_HEIGHT,
): Array<Array<PlacedBlock>> => {
    const pages: Array<Array<PlacedBlock>> = [[]];

    let cursor = 0;
    let hasContent = false;

    for (let index = 0; index < blocks.length; index += 1) {
        const previous = metrics[index - 1];
        const current = metrics[index];
        const gap = previous ? Math.max(0, current.top - previous.top - previous.height) : 0;

        let lastRequired = index;
        while (blocks[lastRequired].keepWithNext && metrics[lastRequired + 1]) {
            lastRequired += 1;
        }
        const lastMetric = metrics[lastRequired];
        const required = lastMetric.top + lastMetric.height - current.top;

        let top = hasContent ? cursor + gap : 0;

        if (hasContent && top + required > pageHeight) {
            pages.push([]);
            hasContent = false;
            top = 0;
        }

        pages[pages.length - 1].push({ block: blocks[index], top, height: current.height });
        cursor = top + current.height;
        hasContent = true;
    }

    return pages;
};
