import { afterEach, describe, expect, it, vi } from "vitest";

import type { TransactionCategory } from "@/generated/prisma/enums";

import { getCurrentMonthRange } from "../shared/local-date";
import { createTransaction } from "../transactions/transactions.repository.server";
import {
    acknowledgeScheduledTransactionNotices,
    createScheduledTransaction,
    createScheduledTransactionTemplate,
    createStandaloneScheduledTransactionTemplate,
    generateScheduledTransactions,
    getFinanceDashboardScheduledProjections,
    getScheduledExpensesForCurrentMonth,
    getScheduledTransactionNotices,
    getUpcomingScheduledTransactionTemplates,
    toggleScheduledTransactionTemplate,
    updateScheduledTransactionTemplate,
} from "./scheduled.service.server";

const { getDbMock } = vi.hoisted(() => ({ getDbMock: vi.fn() }));

vi.mock("@/app/infra/database/client.server", () => ({
    getDb: getDbMock,
    withTransaction: (fn: (tx: unknown) => Promise<unknown>) => getDbMock().$transaction(fn),
}));

vi.mock("../transactions/transactions.repository.server", async (importOriginal) => ({
    ...(await importOriginal<typeof import("../transactions/transactions.repository.server")>()),
    createTransaction: vi.fn(),
}));

const getDb = getDbMock;

const date = (value: string) => new Date(`${value}T12:00:00`);

const template = (
    id: string,
    dayOfMonth: number,
    transactions: Array<{ transactedAt: Date }> = [],
    endDate: Date | null = null,
) => ({
    id,
    description: id,
    amount: { toNumber: () => 100 },
    type: "expense" as "expense" | "income",
    category: null as TransactionCategory | null,
    dayOfMonth,
    startDate: date("2026-01-01"),
    endDate,
    maxOccurrences: null as number | null,
    status: "active" as const,
    archivedAt: null,
    createdAt: date("2026-01-01"),
    updatedAt: date("2026-01-01"),
    _count: { transactions: transactions.length },
    transactions,
});

const mockTemplates = (templates: Array<ReturnType<typeof template>>) => {
    const findMany = vi.fn().mockResolvedValue(templates);
    vi.mocked(getDb).mockReturnValue({
        scheduledTransactionTemplate: {
            findMany,
        },
    } as never);
    return findMany;
};

const templateWithAmount = (id: string, dayOfMonth: number, amount: number) => ({
    ...template(id, dayOfMonth),
    amount: { toNumber: () => amount },
});

const mockGeneration = (
    templates: Array<ReturnType<typeof template>>,
    findFirst = vi.fn().mockResolvedValue(null),
) => {
    const tx = {
        scheduledTransactionTemplate: {
            findUnique: vi.fn(({ where: { id } }) =>
                Promise.resolve(templates.find((template) => template.id === id) ?? null),
            ),
            update: vi.fn().mockResolvedValue({}),
        },
        transaction: {
            count: vi.fn().mockResolvedValue(0),
            findFirst,
        },
        scheduledTransactionNotice: {
            create: vi.fn().mockResolvedValue({}),
        },
    };
    vi.mocked(getDb).mockReturnValue({
        scheduledTransactionTemplate: {
            findMany: vi.fn().mockResolvedValue(templates),
        },
        $transaction: vi.fn((callback) => callback(tx)),
    } as never);

    return tx;
};

describe("getUpcomingScheduledTransactionTemplates", () => {
    afterEach(() => {
        vi.useRealTimers();
        vi.clearAllMocks();
        vi.restoreAllMocks();
    });

    it("returns the first three occurrences across the current and next month", async () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-07-29T10:00:00"));
        mockTemplates([
            template("jul-31", 31),
            template("aug-01", 1),
            template("aug-03", 3),
            template("aug-10", 10),
        ]);

        const upcoming = await getUpcomingScheduledTransactionTemplates();

        expect(upcoming).toMatchObject([
            { label: "July", transactions: [{ id: "jul-31" }] },
            { label: "August", transactions: [{ id: "aug-01" }, { id: "aug-03" }] },
        ]);
    });

    it("uses a next-month occurrence when the current-month occurrence is recorded", async () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-07-29T10:00:00"));
        mockTemplates([
            template("monthly-31", 31, [{ transactedAt: new Date("2026-07-31T00:00:00") }]),
            template("aug-01", 1),
            template("aug-03", 3),
        ]);

        const upcoming = await getUpcomingScheduledTransactionTemplates();

        expect(upcoming.flatMap((group) => group.transactions.map((item) => item.id))).toEqual([
            "aug-01",
            "aug-03",
            "monthly-31",
        ]);
    });

    it("excludes due-today occurrences and returns fewer than three when necessary", async () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-07-29T10:00:00"));
        mockTemplates([template("due-today", 29, [], date("2026-07-29")), template("aug-01", 1)]);

        const upcoming = await getUpcomingScheduledTransactionTemplates();

        expect(upcoming.flatMap((group) => group.transactions.map((item) => item.id))).toEqual([
            "aug-01",
        ]);
    });
});

describe("finance dashboard scheduled projections", () => {
    afterEach(() => {
        vi.clearAllMocks();
        vi.restoreAllMocks();
    });

    it("reads templates once and applies shared eligibility to both projections", async () => {
        const now = new Date("2026-07-10T10:00:00");
        const findMany = mockTemplates([
            templateWithAmount("jul-15", 15, 100),
            templateWithAmount("jul-16", 16, 200),
            templateWithAmount("jul-17", 17, 300),
            templateWithAmount("jul-18", 18, 400),
            { ...templateWithAmount("jul-19-income", 19, 500), type: "income" as const },
            { ...templateWithAmount("due-today", 10, 50), startDate: date("2026-07-01") },
            {
                ...templateWithAmount("recorded", 20, 60),
                transactions: [{ transactedAt: new Date("2026-07-20T04:00:00.000Z") }],
            },
            {
                ...templateWithAmount("exhausted", 21, 70),
                maxOccurrences: 2,
                _count: { transactions: 2 },
            },
            {
                ...templateWithAmount("ended", 15, 80),
                endDate: date("2026-07-12"),
            },
        ]);

        const { upcomingTransactions, scheduledProjection } =
            await getFinanceDashboardScheduledProjections(now);

        expect(findMany).toHaveBeenCalledTimes(1);
        expect(upcomingTransactions).toMatchObject([
            {
                label: "July",
                transactions: [{ id: "jul-15" }, { id: "jul-16" }, { id: "jul-17" }],
            },
        ]);
        expect(scheduledProjection).toEqual({
            scheduledExpenses: 100 + 200 + 300 + 400,
            scheduledCount: 4,
        });
    });

    it("clamps occurrences to the last day of short months", async () => {
        const now = new Date("2026-02-10T10:00:00");
        mockTemplates([templateWithAmount("feb-31", 31, 90)]);

        const { upcomingTransactions, scheduledProjection } =
            await getFinanceDashboardScheduledProjections(now);

        expect(upcomingTransactions).toMatchObject([
            { label: "February", transactions: [{ id: "feb-31" }] },
        ]);
        expect(scheduledProjection).toEqual({ scheduledExpenses: 90, scheduledCount: 1 });
    });

    it("keeps standalone summary reads narrowed to current-month expenses", async () => {
        const now = new Date("2026-07-10T10:00:00");
        const findMany = mockTemplates([]);
        const { monthStart, monthEnd } = getCurrentMonthRange(now);

        await getScheduledExpensesForCurrentMonth(now);

        expect(findMany).toHaveBeenCalledTimes(1);
        expect(findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: {
                    status: "active",
                    type: "expense",
                    startDate: { lt: monthEnd },
                    OR: [{ endDate: null }, { endDate: { gte: monthStart } }],
                },
                include: {
                    _count: { select: { transactions: true } },
                    transactions: {
                        where: { transactedAt: { gte: monthStart, lt: monthEnd } },
                        select: { transactedAt: true },
                    },
                },
            }),
        );
    });

    it("keeps standalone upcoming reads to one query across two months", async () => {
        const now = new Date("2026-07-10T10:00:00");
        const findMany = mockTemplates([]);

        await getUpcomingScheduledTransactionTemplates(now);

        expect(findMany).toHaveBeenCalledTimes(1);
        expect(findMany.mock.calls[0]?.[0].where).not.toHaveProperty("type");
    });
});

describe("generateScheduledTransactions", () => {
    afterEach(() => {
        vi.clearAllMocks();
        vi.restoreAllMocks();
    });

    it("creates a due transaction with the UTC occurrence date", async () => {
        mockGeneration([template("due", 1)]);
        vi.mocked(createTransaction).mockResolvedValue({
            id: "transaction-id",
            templateId: "due",
            description: "due",
        } as never);

        await generateScheduledTransactions(new Date("2026-07-01T00:05:00.000Z"));
        expect(createTransaction).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({ transactedAt: new Date("2026-07-01T00:00:00.000Z") }),
        );
    });

    it("creates an acknowledgment notice for the generated transaction", async () => {
        const tx = mockGeneration([template("due", 1)]);
        vi.mocked(createTransaction).mockResolvedValue({
            id: "transaction-id",
            templateId: "due",
            description: "due",
        } as never);

        await generateScheduledTransactions(new Date("2026-07-01T00:05:00.000Z"));

        expect(tx.scheduledTransactionNotice.create).toHaveBeenCalledWith({
            data: { transactionId: "transaction-id" },
        });
    });

    it("does not create a notice when the occurrence already exists", async () => {
        const tx = mockGeneration(
            [template("due", 1)],
            vi.fn().mockResolvedValue({ id: "existing-transaction" }),
        );

        await generateScheduledTransactions(new Date("2026-07-01T00:05:00.000Z"));

        expect(tx.scheduledTransactionNotice.create).not.toHaveBeenCalled();
    });

    it("does not create a duplicate when the occurrence already exists", async () => {
        const findFirst = vi
            .fn()
            .mockResolvedValueOnce(null)
            .mockResolvedValueOnce({ id: "existing-transaction" });
        mockGeneration([template("due", 1)], findFirst);
        vi.mocked(createTransaction).mockResolvedValue({
            id: "transaction-id",
            templateId: "due",
            description: "due",
        } as never);

        const scheduledTime = new Date("2026-07-01T00:05:00.000Z");
        await generateScheduledTransactions(scheduledTime);
        await generateScheduledTransactions(scheduledTime);

        expect(createTransaction).toHaveBeenCalledTimes(1);
    });

    it("backfills missed current-month occurrences without creating prior-month occurrences", async () => {
        mockGeneration([
            template("current-month", 2),
            template("prior-month", 30, [], date("2026-06-30")),
        ]);
        vi.mocked(createTransaction).mockResolvedValue({
            id: "transaction-id",
            templateId: "current-month",
            description: "current-month",
        } as never);

        await generateScheduledTransactions(new Date("2026-07-05T00:05:00.000Z"));

        expect(createTransaction).toHaveBeenCalledTimes(1);
        expect(createTransaction).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({ templateId: "current-month" }),
        );
    });

    it("uses the final valid day for end-of-month schedules", async () => {
        mockGeneration([template("month-end", 31)]);
        vi.mocked(createTransaction).mockResolvedValue({
            id: "transaction-id",
            templateId: "month-end",
            description: "month-end",
        } as never);

        await generateScheduledTransactions(new Date("2026-02-28T00:05:00.000Z"));

        expect(createTransaction).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({ transactedAt: new Date("2026-02-28T00:00:00.000Z") }),
        );
    });

    it("continues after a template failure and reports the failed run", async () => {
        mockGeneration([template("failed", 1), template("created", 1)]);
        vi.mocked(createTransaction)
            .mockRejectedValueOnce(new Error("database error"))
            .mockResolvedValueOnce({
                id: "transaction-id",
                templateId: "created",
                description: "created",
            } as never);
        vi.spyOn(console, "error").mockImplementation(() => undefined);

        await expect(
            generateScheduledTransactions(new Date("2026-07-01T00:05:00.000Z")),
        ).rejects.toThrow("Failed to generate 1 scheduled transaction(s).");

        expect(createTransaction).toHaveBeenCalledTimes(2);
    });
});

describe("scheduled transaction notices", () => {
    afterEach(() => {
        vi.clearAllMocks();
        vi.restoreAllMocks();
    });

    it("maps pending notices to display rows", async () => {
        vi.mocked(getDb).mockReturnValue({
            scheduledTransactionNotice: {
                findMany: vi.fn().mockResolvedValue([
                    {
                        id: "notice-id",
                        transaction: {
                            id: "transaction-id",
                            description: "Rent",
                            amount: { toNumber: () => 1500 },
                            type: "expense",
                            category: "bills_utilities",
                            transactedAt: new Date("2026-07-01T00:00:00.000Z"),
                        },
                    },
                ]),
            },
        } as never);

        await expect(getScheduledTransactionNotices()).resolves.toEqual([
            {
                noticeId: "notice-id",
                transactionId: "transaction-id",
                description: "Rent",
                amount: 1500,
                type: "expense",
                category: "bills_utilities",
                transactedAt: new Date("2026-07-01T00:00:00.000Z"),
            },
        ]);
    });

    it("acknowledges the given unacknowledged notices", async () => {
        const updateMany = vi.fn().mockResolvedValue({ count: 2 });
        vi.mocked(getDb).mockReturnValue({
            scheduledTransactionNotice: { updateMany },
        } as never);

        await acknowledgeScheduledTransactionNotices(["notice-one", "notice-two"]);

        expect(updateMany).toHaveBeenCalledWith({
            where: { id: { in: ["notice-one", "notice-two"] }, isAcknowledged: false },
            data: { isAcknowledged: true },
        });
    });
});

describe("scheduled transaction mutations", () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it("conditionally links an existing transaction inside one transaction", async () => {
        const original = {
            ...template("transaction", 1),
            templateId: null,
            transactedAt: date("2026-07-01"),
        };
        const updated = { ...original, templateId: "template-id" };
        const tx = {
            transaction: {
                findUniqueOrThrow: vi
                    .fn()
                    .mockResolvedValueOnce(original)
                    .mockResolvedValueOnce(updated),
                updateMany: vi.fn().mockResolvedValue({ count: 1 }),
            },
            scheduledTransactionTemplate: {
                create: vi.fn().mockResolvedValue({ id: "template-id" }),
            },
        };
        vi.mocked(getDb).mockReturnValue({
            $transaction: vi.fn((callback) => callback(tx)),
        } as never);
        const schedule = { dayOfMonth: 1, endDate: null, maxOccurrences: null };

        await expect(
            createScheduledTransactionTemplate("transaction", schedule),
        ).resolves.toMatchObject({
            templateId: "template-id",
        });

        expect(tx.transaction.updateMany).toHaveBeenCalledWith({
            where: { id: "transaction", templateId: null },
            data: { templateId: "template-id" },
        });
    });

    it("preserves scheduling validation errors", async () => {
        const tx = {
            transaction: {
                findUniqueOrThrow: vi.fn().mockResolvedValue({ templateId: "template-id" }),
            },
        };
        vi.mocked(getDb).mockReturnValue({
            $transaction: vi.fn((callback) => callback(tx)),
        } as never);

        await expect(
            createScheduledTransactionTemplate("transaction", {
                dayOfMonth: 1,
                endDate: null,
                maxOccurrences: null,
            }),
        ).rejects.toThrow("This transaction is already scheduled.");
    });

    it("toggles a template through the transaction client", async () => {
        const tx = {
            scheduledTransactionTemplate: {
                findUniqueOrThrow: vi.fn().mockResolvedValue({ status: "active" }),
                update: vi.fn().mockResolvedValue({ ...template("template", 1), status: "paused" }),
            },
        };
        vi.mocked(getDb).mockReturnValue({
            $transaction: vi.fn((callback) => callback(tx)),
        } as never);

        await expect(toggleScheduledTransactionTemplate("template")).resolves.toMatchObject({
            status: "paused",
        });
        expect(tx.scheduledTransactionTemplate.update).toHaveBeenCalledWith({
            where: { id: "template" },
            data: { status: "paused" },
        });
    });
});

describe("scheduled transaction category normalization", () => {
    afterEach(() => {
        vi.clearAllMocks();
        vi.restoreAllMocks();
    });

    const schedule = { dayOfMonth: 1, endDate: null, maxOccurrences: null };
    const baseTransaction = {
        description: "Scheduled",
        amount: 100,
        transactedAt: date("2026-07-01"),
    };

    it.each([
        ["supplied income category", "income", "food_drinks", null],
        ["absent income category", "income", undefined, null],
        ["supplied expense category", "expense", "bills_utilities", "bills_utilities"],
        ["absent expense category", "expense", undefined, null],
    ])("normalizes %s on scheduled creation", async (_label, type, category, expected) => {
        const create = vi.fn().mockResolvedValue({ id: "template-id" });
        const tx = { scheduledTransactionTemplate: { create } };
        vi.mocked(createTransaction).mockResolvedValue({ id: "transaction-id" } as never);

        await createScheduledTransaction(
            tx as never,
            {
                ...baseTransaction,
                type: type as "income" | "expense",
                ...(category === undefined ? {} : { category }),
            } as never,
            schedule,
        );

        expect(create).toHaveBeenCalledWith({
            data: expect.objectContaining({ category: expected, type }),
        });
        expect(createTransaction).toHaveBeenCalledWith(
            tx,
            expect.objectContaining({ category: expected, type }),
        );
    });

    it("clears a legacy income category on a template without rewriting the transaction", async () => {
        const original = {
            ...template("transaction", 1),
            templateId: null,
            type: "income" as const,
            category: "food_drinks" as const,
            transactedAt: date("2026-07-01"),
        };
        const updated = { ...original, templateId: "template-id" };
        const create = vi.fn().mockResolvedValue({ id: "template-id" });
        const updateMany = vi.fn().mockResolvedValue({ count: 1 });
        const tx = {
            transaction: {
                findUniqueOrThrow: vi
                    .fn()
                    .mockResolvedValueOnce(original)
                    .mockResolvedValueOnce(updated),
                updateMany,
            },
            scheduledTransactionTemplate: { create },
        };
        vi.mocked(getDb).mockReturnValue({
            $transaction: vi.fn((callback) => callback(tx)),
        } as never);

        await createScheduledTransactionTemplate("transaction", schedule);

        expect(create).toHaveBeenCalledWith({
            data: expect.objectContaining({ type: "income", category: null }),
        });
        expect(updateMany).toHaveBeenCalledWith({
            where: { id: "transaction", templateId: null },
            data: { templateId: "template-id" },
        });
    });

    it("preserves an expense category when scheduling an existing transaction", async () => {
        const original = {
            ...template("transaction", 1),
            templateId: null,
            type: "expense" as const,
            category: "bills_utilities" as const,
            transactedAt: date("2026-07-01"),
        };
        const updated = { ...original, templateId: "template-id" };
        const create = vi.fn().mockResolvedValue({ id: "template-id" });
        const tx = {
            transaction: {
                findUniqueOrThrow: vi
                    .fn()
                    .mockResolvedValueOnce(original)
                    .mockResolvedValueOnce(updated),
                updateMany: vi.fn().mockResolvedValue({ count: 1 }),
            },
            scheduledTransactionTemplate: { create },
        };
        vi.mocked(getDb).mockReturnValue({
            $transaction: vi.fn((callback) => callback(tx)),
        } as never);

        await createScheduledTransactionTemplate("transaction", schedule);

        expect(create).toHaveBeenCalledWith({
            data: expect.objectContaining({ type: "expense", category: "bills_utilities" }),
        });
    });

    it.each([
        ["supplied income category", "income", "food_drinks", null],
        ["absent income category", "income", undefined, null],
        ["supplied expense category", "expense", "food_drinks", "food_drinks"],
        ["absent expense category", "expense", undefined, null],
    ])(
        "normalizes %s on standalone template creation",
        async (_label, type, category, expected) => {
            const create = vi.fn().mockResolvedValue({
                ...template("template", 1),
                startDate: date("2026-07-01"),
            });
            vi.mocked(getDb).mockReturnValue({
                $transaction: vi.fn((callback) =>
                    callback({ scheduledTransactionTemplate: { create } }),
                ),
            } as never);

            await createStandaloneScheduledTransactionTemplate({
                description: "Schedule",
                amount: 100,
                type: type as "income" | "expense",
                startDate: "2026-07-01",
                dayOfMonth: 1,
                endDate: null,
                maxOccurrences: null,
                status: "active",
                ...(category === undefined ? {} : { category }),
            } as never);

            expect(create).toHaveBeenCalledWith({
                data: expect.objectContaining({ category: expected, type }),
            });
        },
    );

    it.each([
        ["supplied income category", "income", "food_drinks", null],
        ["absent income category", "income", undefined, null],
        ["supplied expense category", "expense", "food_drinks", "food_drinks"],
        ["absent expense category", "expense", undefined, null],
    ])("normalizes %s on template edits", async (_label, type, category, expected) => {
        const update = vi.fn().mockResolvedValue({
            ...template("template", 1),
            startDate: date("2026-07-01"),
        });
        const tx = {
            scheduledTransactionTemplate: {
                findUniqueOrThrow: vi.fn().mockResolvedValue({ status: "active" }),
                update,
            },
        };
        vi.mocked(getDb).mockReturnValue({
            $transaction: vi.fn((callback) => callback(tx)),
        } as never);

        await updateScheduledTransactionTemplate("template", {
            description: "Schedule",
            amount: 100,
            type: type as "income" | "expense",
            startDate: "2026-07-01",
            dayOfMonth: 1,
            endDate: null,
            maxOccurrences: null,
            status: "active",
            ...(category === undefined ? {} : { category }),
        } as never);

        expect(update).toHaveBeenCalledWith({
            where: { id: "template" },
            data: expect.objectContaining({ category: expected, type }),
        });
    });

    it("clears a legacy income category when generating from an older template", async () => {
        mockGeneration([
            {
                ...template("legacy-income", 1),
                type: "income" as const,
                category: "food_drinks" as const,
            },
        ]);
        vi.mocked(createTransaction).mockResolvedValue({
            id: "transaction-id",
            templateId: "legacy-income",
            description: "legacy-income",
        } as never);

        await generateScheduledTransactions(new Date("2026-07-01T00:05:00.000Z"));

        expect(createTransaction).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({ type: "income", category: null }),
        );
    });

    it("preserves an expense category when generating from an older template", async () => {
        mockGeneration([
            {
                ...template("legacy-expense", 1),
                category: "bills_utilities" as const,
            },
        ]);
        vi.mocked(createTransaction).mockResolvedValue({
            id: "transaction-id",
            templateId: "legacy-expense",
            description: "legacy-expense",
        } as never);

        await generateScheduledTransactions(new Date("2026-07-01T00:05:00.000Z"));

        expect(createTransaction).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({ type: "expense", category: "bills_utilities" }),
        );
    });
});
