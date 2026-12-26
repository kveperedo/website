import { describe, expect, it } from "vitest";

import {
    databaseDateToDateOnly,
    dateOnlyToDatabaseDate,
    formatLocal,
    todayDateOnly,
} from "./date-only";

describe("date-only helpers", () => {
    it("uses the Manila date across the UTC year boundary", () => {
        expect(todayDateOnly(new Date("2026-12-31T15:59:59.999Z"))).toBe("2026-12-31");
        expect(todayDateOnly(new Date("2026-12-31T16:00:00.000Z"))).toBe("2027-01-01");
    });

    it("formats Manila wall-clock values at midnight on New Year", () => {
        expect(formatLocal(new Date("2026-12-31T16:00:00.000Z"), "yyyy-MM-dd HH:mm")).toBe(
            "2027-01-01 00:00",
        );
    });

    it("roundtrips date-only values through the database noon anchor", () => {
        for (const dateOnly of ["2026-12-31", "2027-01-01"]) {
            const databaseDate = dateOnlyToDatabaseDate(dateOnly);

            expect(databaseDate.toISOString()).toBe(`${dateOnly}T04:00:00.000Z`);
            expect(databaseDateToDateOnly(databaseDate)).toBe(dateOnly);
        }
    });

    it("reads PostgreSQL date-only values stored at UTC midnight as the same Manila date", () => {
        expect(databaseDateToDateOnly(new Date("2027-01-01T00:00:00.000Z"))).toBe("2027-01-01");
    });
});
