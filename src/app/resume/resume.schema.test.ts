import { describe, expect, it } from "vitest";

import { RESUME_FIXTURE } from "./resume.fixtures";
import { ResumeContentSchema } from "./resume.schema";

const withContent = (overrides: Record<string, unknown>) => ({ ...RESUME_FIXTURE, ...overrides });

describe("ResumeContentSchema", () => {
    it("validates the renamed skills field and checks its ids", () => {
        expect(ResumeContentSchema.safeParse(RESUME_FIXTURE).success).toBe(true);
        const content = withContent({
            skills: [{ ...RESUME_FIXTURE.skills[0], id: RESUME_FIXTURE.experience[0].id }],
        });

        expect(ResumeContentSchema.safeParse(content).success).toBe(false);
    });

    it("rejects duplicate item ids across sections", () => {
        const content = withContent({
            projects: [{ ...RESUME_FIXTURE.projects[0], id: RESUME_FIXTURE.experience[0].id }],
        });

        expect(ResumeContentSchema.safeParse(content).success).toBe(false);
    });

    it("rejects an experience that ends before it starts", () => {
        const content = withContent({
            experience: [
                {
                    ...RESUME_FIXTURE.experience[0],
                    startDate: { year: 2024, month: 6 },
                    endDate: { year: 2023, month: 6 },
                },
            ],
        });

        expect(ResumeContentSchema.safeParse(content).success).toBe(false);
    });

    it("rejects a profile link that is not HTTP(S)", () => {
        const content = withContent({
            profile: {
                ...RESUME_FIXTURE.profile,
                links: [{ url: "javascript:alert(1)" }],
            },
        });

        expect(ResumeContentSchema.safeParse(content).success).toBe(false);
    });

    it("allows an optional profile link label", () => {
        const content = withContent({
            profile: {
                ...RESUME_FIXTURE.profile,
                links: [{ url: "https://example.com/", label: "Portfolio" }],
            },
        });

        expect(ResumeContentSchema.safeParse(content).success).toBe(true);
    });
});
