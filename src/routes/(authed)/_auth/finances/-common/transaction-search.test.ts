import { describe, expect, it } from "vitest";

import { normalizeTransactionFilters, normalizeTransactionSearch } from "./transaction-search";

describe("normalizeTransactionFilters", () => {
    it("drops categories for income while keeping the type", () => {
        expect(
            normalizeTransactionFilters({
                q: "salary",
                type: "income",
                categories: ["food_drinks"],
            }),
        ).toEqual({ q: "salary", type: "income" });
    });

    it("keeps expense categories and omits empty filters", () => {
        expect(
            normalizeTransactionFilters({
                type: "expense",
                categories: ["food_drinks"],
            }),
        ).toEqual({ type: "expense", categories: ["food_drinks"] });
        expect(normalizeTransactionFilters({ categories: [] })).toEqual({});
    });
});

describe("normalizeTransactionSearch", () => {
    it("canonicalizes an income search without categories", () => {
        expect(
            normalizeTransactionSearch({
                year: 2026,
                month: 7,
                type: "income",
                categories: ["food_drinks"],
            }),
        ).toEqual({ year: 2026, month: 7, type: "income" });
    });

    it("preserves expense categories and unrelated search fields", () => {
        expect(
            normalizeTransactionSearch({
                month: 7,
                q: "coffee",
                type: "expense",
                categories: ["food_drinks"],
            }),
        ).toEqual({
            month: 7,
            q: "coffee",
            type: "expense",
            categories: ["food_drinks"],
        });
    });
});
