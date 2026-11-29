import { describe, expect, it } from "vitest";

import { isEmptyResumeEntry } from "./is-empty-resume-entry";

describe("isEmptyResumeEntry", () => {
    const year = 2026;

    it("treats untouched entries with default dates as empty", () => {
        expect(
            isEmptyResumeEntry(
                {
                    id: "experience",
                    position: "",
                    company: "",
                    startDate: { year, month: null },
                    endDate: null,
                    highlights: [],
                },
                year,
            ),
        ).toBe(true);
        expect(
            isEmptyResumeEntry(
                { id: "education", degree: "", institution: "", startYear: year, endYear: year },
                year,
            ),
        ).toBe(true);
        expect(isEmptyResumeEntry({ id: "skills", label: " ", items: [""] }, year)).toBe(true);
        expect(isEmptyResumeEntry({ id: "cert", name: "", issuer: "", year }, year)).toBe(true);
        expect(isEmptyResumeEntry({ id: "project", name: "", year }, year)).toBe(true);
    });

    it("preserves entries with text, changed dates, or other details", () => {
        expect(
            isEmptyResumeEntry(
                {
                    id: "experience",
                    position: "",
                    company: "",
                    startDate: { year, month: 1 },
                    endDate: null,
                    highlights: [],
                },
                year,
            ),
        ).toBe(false);
        expect(isEmptyResumeEntry({ id: "skills", label: "", items: ["React"] }, year)).toBe(false);
        expect(
            isEmptyResumeEntry({ id: "project", name: "", year, url: "https://example.com" }, year),
        ).toBe(false);
        expect(isEmptyResumeEntry(undefined, year)).toBe(false);
    });
});
