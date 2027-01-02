import { afterEach, describe, expect, it, vi } from "vitest";

import { getDb } from "@/app/infra/database/client.server";

import {
    createManyTransactions,
    createTransaction,
    updateTransaction,
} from "./transactions.repository.server";

vi.mock("@/app/infra/database/client.server", () => ({
    getDb: vi.fn(),
}));

const transactedAt = new Date("2026-07-01T04:00:00.000Z");

const baseTransaction = {
    description: "Test transaction",
    amount: 100,
    transactedAt,
};

const transactionRecord = {
    id: "transaction-id",
    amount: { toNumber: () => 100 },
};

const mockDb = () => {
    const transaction = {
        create: vi.fn().mockResolvedValue(transactionRecord),
        createMany: vi.fn().mockResolvedValue({ count: 2 }),
        update: vi.fn().mockResolvedValue(transactionRecord),
    };
    const db = { transaction };
    vi.mocked(getDb).mockReturnValue(db as never);
    return db;
};

describe("transaction category normalization", () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it.each<[string, "food_drinks" | null | undefined]>([
        ["supplied", "food_drinks"],
        ["absent", undefined],
        ["null", null],
    ])("clears %s income categories on create", async (_label, category) => {
        const db = mockDb();

        await createTransaction(db as never, {
            ...baseTransaction,
            type: "income",
            ...(category === undefined ? {} : { category }),
        });

        expect(db.transaction.create).toHaveBeenCalledWith({
            data: expect.objectContaining({ category: null }),
        });
    });

    it.each<[string, "food_drinks" | null | undefined, "food_drinks" | null]>([
        ["supplied", "food_drinks", "food_drinks"],
        ["absent", undefined, null],
        ["null", null, null],
    ])("preserves %s expense categories on create", async (_label, category, expected) => {
        const db = mockDb();

        await createTransaction(db as never, {
            ...baseTransaction,
            type: "expense",
            ...(category === undefined ? {} : { category }),
        });

        expect(db.transaction.create).toHaveBeenCalledWith({
            data: expect.objectContaining({ category: expected }),
        });
    });

    it("normalizes mixed categories in bulk writes", async () => {
        const db = mockDb();

        await createManyTransactions(db as never, [
            {
                ...baseTransaction,
                description: "Income supplied",
                type: "income",
                category: "food_drinks",
            },
            { ...baseTransaction, description: "Income absent", type: "income" },
            {
                ...baseTransaction,
                description: "Expense supplied",
                type: "expense",
                category: "food_drinks",
            },
            { ...baseTransaction, description: "Expense absent", type: "expense" },
        ]);

        expect(db.transaction.createMany).toHaveBeenCalledWith({
            data: [
                expect.objectContaining({ description: "Income supplied", category: null }),
                expect.objectContaining({ description: "Income absent", category: null }),
                expect.objectContaining({
                    description: "Expense supplied",
                    category: "food_drinks",
                }),
                expect.objectContaining({ description: "Expense absent", category: null }),
            ],
        });
    });

    it.each<[string, "income" | "expense", "food_drinks" | null | undefined, "food_drinks" | null]>(
        [
            ["income supplied", "income", "food_drinks", null],
            ["income absent", "income", undefined, null],
            ["expense supplied", "expense", "food_drinks", "food_drinks"],
            ["expense absent", "expense", undefined, null],
        ],
    )("normalizes %s categories on update", async (_label, type, category, expected) => {
        const db = mockDb();

        await updateTransaction("transaction-id", {
            ...baseTransaction,
            type,
            ...(category === undefined ? {} : { category }),
        });

        expect(db.transaction.update).toHaveBeenCalledWith({
            where: { id: "transaction-id" },
            data: expect.objectContaining({ category: expected }),
        });
    });
});
