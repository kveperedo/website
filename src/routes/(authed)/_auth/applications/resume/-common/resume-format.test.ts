import { describe, expect, it } from "vitest";

import { formatResumeDateRange, formatResumeYearRange } from "./resume-format";

describe("resume formatting", () => {
    it("renders the source resume's date style", () => {
        expect(formatResumeDateRange({ year: 2023, month: 11 }, null)).toBe(
            "November 2023 - Present",
        );
        expect(formatResumeDateRange({ year: 2021, month: 5 }, { year: 2023, month: 11 })).toBe(
            "May 2021 - November 2023",
        );
    });

    it("renders a year-only date without a month", () => {
        expect(formatResumeDateRange({ year: 2020, month: null }, null)).toBe("2020 - Present");
    });

    it("collapses matching years", () => {
        expect(formatResumeYearRange(2014, 2019)).toBe("2014 - 2019");
        expect(formatResumeYearRange(2020, 2020)).toBe("2020");
    });
});
