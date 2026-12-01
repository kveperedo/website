import { afterEach, describe, expect, it, vi } from "vitest";

import { transactionQueue } from "./transaction-queue";

const STORAGE_KEY = "finance.transaction-drafts.v2";

const createStorage = (): Storage => {
    const values = new Map<string, string>();
    return {
        get length() {
            return values.size;
        },
        clear: () => values.clear(),
        getItem: (key) => values.get(key) ?? null,
        key: (index) => [...values.keys()][index] ?? null,
        removeItem: (key) => {
            values.delete(key);
        },
        setItem: (key, value) => {
            values.set(key, value);
        },
    };
};

const draft = {
    description: "Coffee",
    amount: 0,
    transactedAt: "2026-12-01T00:00:00.000Z",
    type: "expense" as const,
    category: null,
    scheduleEnabled: true,
    schedule: { dayOfMonth: 1, endType: "count" as const },
};

describe("transaction queue storage", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("round-trips incomplete drafts and multiple transactions", () => {
        vi.stubGlobal("window", { localStorage: createStorage() });
        transactionQueue.write([draft, { ...draft, description: "" }]);
        expect(transactionQueue.read()).toEqual([draft, { ...draft, description: "" }]);
    });

    it("retains manual classification overrides across reloads", () => {
        vi.stubGlobal("window", { localStorage: createStorage() });
        const manuallyClassifiedDraft = {
            ...draft,
            classificationOverrides: { type: true, category: true },
        };

        transactionQueue.write([manuallyClassifiedDraft]);

        expect(transactionQueue.read()).toEqual([manuallyClassifiedDraft]);
    });

    it("clears the queue", () => {
        const storage = createStorage();
        vi.stubGlobal("window", { localStorage: storage });
        transactionQueue.write([draft]);
        transactionQueue.clear();
        expect(storage.getItem(STORAGE_KEY)).toBeNull();
        expect(transactionQueue.read()).toEqual([]);
    });

    it("leaves malformed and older queues untouched", () => {
        const storage = createStorage();
        vi.stubGlobal("window", { localStorage: storage });
        storage.setItem(STORAGE_KEY, "{invalid");
        storage.setItem("finance.transaction-queue", JSON.stringify(["coffee 150"]));
        expect(transactionQueue.read()).toEqual([]);
        expect(storage.getItem(STORAGE_KEY)).toBe("{invalid");
        expect(storage.getItem("finance.transaction-queue")).not.toBeNull();
    });

    it("does not overwrite a valid queue with invalid data", () => {
        vi.stubGlobal("window", { localStorage: createStorage() });
        transactionQueue.write([draft]);
        transactionQueue.write([{ ...draft, amount: "invalid" }]);
        expect(transactionQueue.read()).toEqual([draft]);
    });

    it("handles unavailable storage", () => {
        vi.stubGlobal("window", {
            get localStorage(): Storage {
                throw new Error("blocked");
            },
        });
        expect(transactionQueue.read()).toEqual([]);
        expect(() => transactionQueue.write([draft])).not.toThrow();
        expect(() => transactionQueue.clear()).not.toThrow();
    });
});
