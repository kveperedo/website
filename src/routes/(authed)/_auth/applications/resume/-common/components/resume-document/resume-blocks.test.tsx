import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { RESUME_FIXTURE } from "@/app/resume/resume.fixtures";

import { buildResumeBlocks } from "./resume-blocks";

describe("resume contact links", () => {
    it("omits incomplete and unsafe URLs while preserving valid links and labels", () => {
        const content = {
            ...RESUME_FIXTURE,
            profile: {
                ...RESUME_FIXTURE.profile,
                links: [
                    { url: "" },
                    { url: "https://" },
                    { url: "javascript:alert(1)", label: "Unsafe" },
                    { url: "https://example.com/", label: "Portfolio" },
                    { url: "https://github.com/test" },
                ],
            },
        };

        const html = renderToStaticMarkup(buildResumeBlocks(content)[0].node);

        expect(html).toContain(">Portfolio</a>");
        expect(html).toContain(">https://github.com/test</a>");
        expect(html).not.toContain("javascript:");
        expect(html).not.toContain(">Unsafe</a>");
    });
});
