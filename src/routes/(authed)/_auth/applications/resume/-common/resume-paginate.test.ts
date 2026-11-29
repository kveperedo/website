import { describe, expect, it } from "vitest";

import type { ResumeBlock } from "./components/resume-document/resume-blocks";

import { paginateBlocks } from "./resume-paginate";

const block = (key: string, keepWithNext = false): ResumeBlock => ({
    key,
    kind: "row",
    node: null,
    keepWithNext,
});

describe("paginateBlocks", () => {
    it("keeps everything on one page when it fits", () => {
        const pages = paginateBlocks(
            [block("a"), block("b")],
            [
                { top: 0, height: 200 },
                { top: 210, height: 200 },
            ],
            1_000,
        );

        expect(pages).toEqual([
            [
                { block: block("a"), top: 0, height: 200 },
                { block: block("b"), top: 210, height: 200 },
            ],
        ]);
    });

    it("moves a block to a new page when it would overflow", () => {
        const pages = paginateBlocks(
            [block("a"), block("b"), block("c")],
            [
                { top: 0, height: 400 },
                { top: 400, height: 400 },
                { top: 800, height: 400 },
            ],
            1_000,
        );

        expect(pages.map((page) => page.map((placed) => placed.block.key))).toEqual([
            ["a", "b"],
            ["c"],
        ]);
        expect(pages[1][0].top).toBe(0);
    });

    it("preserves the measured gap between blocks on the same page", () => {
        const pages = paginateBlocks(
            [block("a"), block("b")],
            [
                { top: 0, height: 100 },
                { top: 130, height: 100 },
            ],
            1_000,
        );

        expect(pages[0].map((placed) => placed.top)).toEqual([0, 130]);
    });

    it("drops the leading gap when a block starts a new page", () => {
        const pages = paginateBlocks(
            [block("a"), block("b")],
            [
                { top: 0, height: 900 },
                { top: 930, height: 200 },
            ],
            1_000,
        );

        expect(pages[1][0].top).toBe(0);
    });

    it("reserves room for the next block when keepWithNext is set", () => {
        const pages = paginateBlocks(
            [block("a"), block("heading", true), block("body")],
            [
                { top: 0, height: 800 },
                { top: 800, height: 100 },
                { top: 900, height: 300 },
            ],
            1_000,
        );

        expect(pages.map((page) => page.map((placed) => placed.block.key))).toEqual([
            ["a"],
            ["heading", "body"],
        ]);
        expect(pages[1].map((placed) => placed.top)).toEqual([0, 100]);
    });

    it("does not strand a heading when the following block fits", () => {
        const pages = paginateBlocks(
            [block("a"), block("heading", true), block("body")],
            [
                { top: 0, height: 400 },
                { top: 400, height: 400 },
                { top: 800, height: 200 },
            ],
            1_000,
        );

        expect(pages.map((page) => page.map((placed) => placed.block.key))).toEqual([
            ["a", "heading", "body"],
        ]);
    });

    it("keeps a heading, job, and first bullet together", () => {
        const pages = paginateBlocks(
            [block("previous"), block("heading", true), block("job", true), block("bullet")],
            [
                { top: 0, height: 700 },
                { top: 700, height: 100 },
                { top: 800, height: 100 },
                { top: 900, height: 200 },
            ],
            1_000,
        );

        expect(pages.map((page) => page.map(({ block }) => block.key))).toEqual([
            ["previous"],
            ["heading", "job", "bullet"],
        ]);
    });
});
