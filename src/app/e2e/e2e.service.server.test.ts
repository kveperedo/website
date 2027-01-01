import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { dateOnlyToDatabaseDate } from "@/lib/date-only";

import {
    createE2EFixture,
    deleteE2EFixtures,
    getE2ETransactionTimeoutPhase,
    resetTestData,
    seedTestData,
    seedTrendsTestData,
} from "./e2e.service.server";

const { getDbMock, workerEnv } = vi.hoisted(() => ({
    getDbMock: vi.fn(),
    workerEnv: {} as Record<string, string | undefined>,
}));

vi.mock("cloudflare:workers", () => ({
    env: workerEnv,
}));

vi.mock("@/app/auth/auth.service.server", () => ({
    getCurrentUser: vi.fn(),
}));

vi.mock("@/app/infra/database/client.server", () => ({
    getDb: getDbMock,
}));

type SeedTransaction = Record<string, unknown> & { description: string; transactedAt: Date };
type SeedTemplate = Record<string, unknown> & {
    description: string;
    id: string;
    startDate: Date;
};

const mockSeedDb = () => {
    const transactions: Array<SeedTransaction> = [];
    const templates: Array<SeedTemplate> = [];

    const db = {
        transaction: {
            deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
            createMany: vi.fn(({ data }: { data: Array<SeedTransaction> }) => {
                transactions.push(...data);
                return Promise.resolve({ count: data.length });
            }),
            create: vi.fn(({ data }: { data: SeedTransaction }) => {
                transactions.push(data);
                return Promise.resolve({ id: `transaction-${transactions.length}` });
            }),
        },
        scheduledTransactionTemplate: {
            deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
            create: vi.fn(
                ({ data }: { data: Record<string, unknown> & { description: string } }) => {
                    const template = {
                        ...data,
                        id: `template-${templates.length + 1}`,
                    };
                    templates.push(template as SeedTemplate);
                    return Promise.resolve(template);
                },
            ),
            update: vi.fn().mockResolvedValue({}),
        },
        financePreferences: {
            deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
        },
    };

    const transaction = vi.fn(
        (callback: (tx: typeof db) => Promise<void>, _options?: { maxWait?: number }) =>
            callback(db),
    );
    getDbMock.mockReturnValue({ $transaction: transaction });

    return { templates, transaction, transactions };
};

const transactionDatesFor = (transactions: Array<SeedTransaction>, description: string) =>
    transactions
        .filter((transaction) => transaction.description === description)
        .map((transaction) => transaction.transactedAt.toISOString());

const templateFor = (templates: Array<SeedTemplate>, description: string) =>
    templates.find((template) => template.description === description);

describe("seedTestData default data", () => {
    const originalTimeZone = process.env.TZ;

    beforeEach(() => {
        process.env.TZ = "America/Los_Angeles";
        getDbMock.mockReset();
    });

    afterEach(() => {
        if (originalTimeZone === undefined) {
            delete process.env.TZ;
        } else {
            process.env.TZ = originalTimeZone;
        }
        vi.clearAllMocks();
    });

    it("clamps the prior Disney+ occurrence on the last day of the year", async () => {
        const { templates, transactions } = mockSeedDb();

        await seedTestData(undefined, new Date("2026-12-31T15:30:00.000Z"));

        expect(templateFor(templates, "Disney+ subscription")).toMatchObject({
            dayOfMonth: 31,
            startDate: dateOnlyToDatabaseDate("2026-11-30"),
        });
        expect(transactionDatesFor(transactions, "Disney+ subscription")).toEqual([
            "2026-11-30T04:00:00.000Z",
            "2026-12-31T04:00:00.000Z",
        ]);
        expect(transactionDatesFor(transactions, "Salary")).toEqual(["2026-12-01T01:00:00.000Z"]);

        expect(templateFor(templates, "Spotify subscription")?.startDate).toEqual(
            dateOnlyToDatabaseDate("2027-01-01"),
        );
        expect(templateFor(templates, "Google One storage")).toMatchObject({
            dayOfMonth: 31,
            startDate: dateOnlyToDatabaseDate("2026-12-01"),
        });
        expect(transactionDatesFor(transactions, "Google One storage")).toEqual([
            "2026-12-31T01:00:00.000Z",
        ]);
        expect(templateFor(templates, "Internet bill")).toBeUndefined();
    });

    it("uses the Manila date when the server is still on the previous year", async () => {
        const { templates, transactions } = mockSeedDb();

        await seedTestData(undefined, new Date("2026-12-31T16:30:00.000Z"));

        expect(transactionDatesFor(transactions, "Salary")).toEqual(["2027-01-01T01:00:00.000Z"]);
        expect(templateFor(templates, "Disney+ subscription")).toMatchObject({
            dayOfMonth: 1,
            startDate: dateOnlyToDatabaseDate("2026-12-01"),
        });
        expect(transactionDatesFor(transactions, "Disney+ subscription")).toEqual([
            "2026-12-01T04:00:00.000Z",
            "2027-01-01T04:00:00.000Z",
        ]);
        expect(templateFor(templates, "Spotify subscription")?.startDate).toEqual(
            dateOnlyToDatabaseDate("2027-02-01"),
        );
        expect(templateFor(templates, "Google One storage")).toMatchObject({
            dayOfMonth: 2,
            startDate: dateOnlyToDatabaseDate("2027-01-01"),
        });
        expect(templateFor(templates, "Internet bill")).toMatchObject({
            dayOfMonth: 2,
            startDate: dateOnlyToDatabaseDate("2027-01-01"),
        });
        expect(transactionDatesFor(transactions, "Google One storage")).toEqual([
            "2027-01-02T01:00:00.000Z",
        ]);
    });

    it("clamps a 31st to the shorter prior month", async () => {
        const { templates, transactions } = mockSeedDb();

        await seedTestData(undefined, new Date("2027-03-31T15:30:00.000Z"));

        expect(templateFor(templates, "Disney+ subscription")).toMatchObject({
            dayOfMonth: 31,
            startDate: dateOnlyToDatabaseDate("2027-02-28"),
        });
        expect(transactionDatesFor(transactions, "Disney+ subscription")).toEqual([
            "2027-02-28T04:00:00.000Z",
            "2027-03-31T04:00:00.000Z",
        ]);
    });
});

describe("E2E transaction options", () => {
    beforeEach(() => {
        getDbMock.mockReset();
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    it.each([
        ["resetTestData", () => resetTestData()],
        [
            "createE2EFixture",
            () =>
                createE2EFixture({
                    description: "Fixture",
                    amount: 75,
                    type: "expense",
                    category: null,
                    withTransaction: true,
                }),
        ],
        ["deleteE2EFixtures", () => deleteE2EFixtures(["Fixture"])],
        ["seedTestData", () => seedTestData(undefined, new Date("2026-12-29T06:59:38.000Z"))],
        ["seedTrendsTestData", () => seedTrendsTestData(new Date("2026-12-29T06:59:38.000Z"))],
    ])("uses a 10s maxWait for %s", async (_name, run) => {
        const { transaction } = mockSeedDb();

        await run();

        expect(transaction).toHaveBeenCalledTimes(1);
        expect(transaction).toHaveBeenCalledWith(expect.any(Function), { maxWait: 10_000 });
    });
});

describe("getE2ETransactionTimeoutPhase", () => {
    const p2028Error = (message: string) =>
        Object.assign(new Error(`Transaction API error: ${message}`), { code: "P2028" });

    it("identifies acquisition timeouts", () => {
        expect(
            getE2ETransactionTimeoutPhase(
                p2028Error("Unable to start a transaction in the given time."),
            ),
        ).toBe("acquisition");
    });

    it("identifies execution timeouts", () => {
        expect(
            getE2ETransactionTimeoutPhase(
                p2028Error(
                    "A query cannot be executed on an expired transaction. The timeout for this transaction was 5000 ms, however 5001 ms passed since the start of the transaction.",
                ),
            ),
        ).toBe("execution");
    });

    it("ignores other transaction or non-Prisma errors", () => {
        expect(
            getE2ETransactionTimeoutPhase(
                p2028Error(
                    "Transaction already closed: A query cannot be executed on a committed transaction.",
                ),
            ),
        ).toBeNull();
        expect(getE2ETransactionTimeoutPhase(p2028Error("Transaction not found."))).toBeNull();
        expect(
            getE2ETransactionTimeoutPhase(
                Object.assign(new Error("Unique constraint failed"), { code: "P2002" }),
            ),
        ).toBeNull();
        expect(getE2ETransactionTimeoutPhase(new Error("boom"))).toBeNull();
    });
});
