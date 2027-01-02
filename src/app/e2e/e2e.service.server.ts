import { env } from "cloudflare:workers";
import { addDays, addHours, format, getDaysInMonth, subMonths } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";

import type {
    ScheduledTransactionStatus,
    TransactionCategory,
    TransactionType,
} from "@/generated/prisma/enums";

import { getCurrentUser } from "@/app/auth/auth.service.server";
import { getDb, type DbTransactionClient } from "@/app/infra/database/client.server";
import { dateOnlyToDatabaseDate, formatLocal, TIME_ZONE, todayDateOnly } from "@/lib/date-only";

import { getCurrentYearMonth, startOfLocalMonth } from "../finance/shared/local-date";
import { normalizeTransactionCategory } from "../finance/shared/transaction-category";

export type NetCardScenario = "below-pace" | "no-history" | "on-pace" | "over-income";

// Preview cold starts can exceed Prisma's 2s default to acquire a connection.
const E2E_TRANSACTION_OPTIONS = { maxWait: 10_000 };

type E2ETransactionTimeoutPhase = "acquisition" | "execution";

const getErrorCode = (error: unknown) => {
    if (typeof error !== "object" || error === null || !("code" in error)) {
        return undefined;
    }

    return typeof error.code === "string" ? error.code : undefined;
};

/** Only Prisma's P2028 timeout messages are distinguishable from other transaction errors. */
export function getE2ETransactionTimeoutPhase(error: unknown): E2ETransactionTimeoutPhase | null {
    if (getErrorCode(error) !== "P2028" || !(error instanceof Error)) {
        return null;
    }

    if (error.message.includes("Unable to start a transaction in the given time.")) {
        return "acquisition";
    }
    if (error.message.includes("cannot be executed on an expired transaction")) {
        return "execution";
    }

    return null;
}

export function isE2EAvailable() {
    return !!env.E2E_PASSWORD;
}

export function requireE2EAvailable() {
    if (!isE2EAvailable()) {
        throw new Error("Operation not permitted");
    }
}

/** Guard for the E2E server routes: hidden unless E2E is enabled, and session-only. */
export async function rejectUnlessE2E() {
    if (!isE2EAvailable()) {
        return new Response(null, { status: 404 });
    }
    if (!(await getCurrentUser())) {
        return new Response(null, { status: 401 });
    }
    return null;
}

async function clearTestData(db: DbTransactionClient) {
    await db.transaction.deleteMany();
    await db.scheduledTransactionTemplate.deleteMany();
    await db.financePreferences.deleteMany({ where: { id: "default" } });
}

export async function resetTestData() {
    await getDb().$transaction(clearTestData, E2E_TRANSACTION_OPTIONS);
}

export async function resetFinancePreferences() {
    await getDb().financePreferences.deleteMany();
}

export type E2EFixtureInput = {
    description: string;
    amount: number;
    type: TransactionType;
    category: TransactionCategory | null;
    /** Omit to create a plain transaction. */
    schedule?: {
        dayOfMonth: number;
        maxOccurrences: number | null;
        /** `yyyy-MM-dd` */
        endDate: string | null;
        status: ScheduledTransactionStatus;
    };
    /** When false, only the template is created, as `/finances/scheduled/new` does. */
    withTransaction: boolean;
    /** Mirrors what the cron writes: a transaction plus its acknowledgment notice. */
    generatedBySchedule?: boolean;
};

/**
 * Creates the same rows the UI flows write for a transaction dated today, without the
 * classification or page navigations, so unrelated tests can set up quickly.
 */
export async function createE2EFixture(input: E2EFixtureInput, now = new Date()) {
    const today = dateOnlyToDatabaseDate(todayDateOnly(now));
    const category = normalizeTransactionCategory(input);

    return getDb().$transaction(async (db) => {
        const template = input.schedule
            ? await db.scheduledTransactionTemplate.create({
                  data: {
                      description: input.description,
                      amount: input.amount,
                      type: input.type,
                      category,
                      dayOfMonth: input.schedule.dayOfMonth,
                      startDate: today,
                      endDate: input.schedule.endDate
                          ? dateOnlyToDatabaseDate(input.schedule.endDate)
                          : null,
                      maxOccurrences: input.schedule.maxOccurrences,
                      status: input.schedule.status,
                  },
              })
            : null;

        const transaction = input.withTransaction
            ? await db.transaction.create({
                  data: {
                      description: input.description,
                      amount: input.amount,
                      type: input.type,
                      category,
                      transactedAt: today,
                      templateId: template?.id,
                  },
              })
            : null;

        const notice =
            input.generatedBySchedule && transaction
                ? await db.scheduledTransactionNotice.create({
                      data: { transactionId: transaction.id },
                  })
                : null;

        return {
            transactionId: transaction?.id ?? null,
            templateId: template?.id ?? null,
            noticeId: notice?.id ?? null,
        };
    }, E2E_TRANSACTION_OPTIONS);
}

/** Hard-deletes every transaction and template matching the descriptions, archived or not. */
export async function deleteE2EFixtures(descriptions: Array<string>) {
    await getDb().$transaction(async (db) => {
        await db.transaction.deleteMany({ where: { description: { in: descriptions } } });
        await db.scheduledTransactionTemplate.deleteMany({
            where: { description: { in: descriptions } },
        });
    }, E2E_TRANSACTION_OPTIONS);
}

/** Hard-deletes job applications by company. Used to clean up rows created by E2E tests. */
export async function deleteE2EApplications(companies: Array<string>) {
    await getDb().jobApplication.deleteMany({
        where: { company: { in: companies } },
    });
}

export async function seedTestData(scenario?: NetCardScenario, now = new Date()) {
    await getDb().$transaction(async (db) => {
        await clearTestData(db);
        if (scenario) {
            await seedNetCardTestData(db, scenario, now);
            return;
        }

        await seedDefaultTestData(db, now);
    }, E2E_TRANSACTION_OPTIONS);
}

async function seedDefaultTestData(db: DbTransactionClient, now: Date) {
    const manilaNow = toZonedTime(now, TIME_ZONE);
    const { year, month } = getCurrentYearMonth(now);
    const today = dateOnlyToDatabaseDate(todayDateOnly(now));
    const monthStartDateOnly = formatLocal(startOfLocalMonth(year, month), "yyyy-MM-dd");
    const nextMonthStartDateOnly = formatLocal(startOfLocalMonth(year, month + 1), "yyyy-MM-dd");
    const monthStart = dateOnlyToDatabaseDate(monthStartDateOnly);
    const nextMonthStart = dateOnlyToDatabaseDate(nextMonthStartDateOnly);
    const at = (day: number, hour = 9) =>
        fromZonedTime(new Date(year, month - 1, day, hour), TIME_ZONE);
    const todayDay = manilaNow.getDate();
    const hasUpcomingCurrentMonth = todayDay < getDaysInMonth(manilaNow);
    const upcomingDay = hasUpcomingCurrentMonth ? todayDay + 1 : todayDay;

    await db.transaction.createMany({
        data: [
            {
                description: "Salary",
                amount: 45000.0,
                type: "income",
                transactedAt: at(1),
            },
            {
                description: "Groceries run",
                amount: 1500.0,
                type: "expense",
                category: "groceries_household",
                transactedAt: at(2),
            },
            {
                description: "Client dinner",
                amount: 850.0,
                type: "expense",
                category: "food_drinks",
                transactedAt: at(5),
            },
        ],
    });

    const priorMonthDateOnly = format(subMonths(manilaNow, 1), "yyyy-MM-dd");
    const dueScheduleDate = dateOnlyToDatabaseDate(priorMonthDateOnly);
    const template = await db.scheduledTransactionTemplate.create({
        data: {
            description: "Disney+ subscription",
            amount: 750.0,
            type: "expense",
            category: "bills_utilities",
            dayOfMonth: todayDay,
            startDate: dueScheduleDate,
            maxOccurrences: 2,
            status: "paused",
        },
    });
    await db.transaction.createMany({
        data: [
            {
                description: template.description,
                amount: 750.0,
                type: "expense",
                category: "bills_utilities",
                transactedAt: dueScheduleDate,
                templateId: template.id,
            },
            {
                description: template.description,
                amount: 750.0,
                type: "expense",
                category: "bills_utilities",
                transactedAt: today,
                templateId: template.id,
            },
        ],
    });
    await db.scheduledTransactionTemplate.update({
        where: { id: template.id },
        data: { status: "active" },
    });

    await db.scheduledTransactionTemplate.create({
        data: {
            description: "Spotify subscription",
            amount: 320.0,
            type: "expense",
            category: "bills_utilities",
            dayOfMonth: 1,
            startDate: nextMonthStart,
        },
    });
    const recordedTemplate = await db.scheduledTransactionTemplate.create({
        data: {
            description: "Google One storage",
            amount: 180.0,
            type: "expense",
            category: "bills_utilities",
            dayOfMonth: upcomingDay,
            startDate: monthStart,
        },
    });

    await db.transaction.create({
        data: {
            description: recordedTemplate.description,
            amount: 180.0,
            type: "expense",
            category: "bills_utilities",
            transactedAt: at(upcomingDay),
            templateId: recordedTemplate.id,
        },
    });

    if (hasUpcomingCurrentMonth) {
        await db.scheduledTransactionTemplate.create({
            data: {
                description: "Internet bill",
                amount: 240.0,
                type: "expense",
                category: "bills_utilities",
                dayOfMonth: upcomingDay,
                startDate: monthStart,
            },
        });
    }
}

async function seedNetCardTestData(db: DbTransactionClient, scenario: NetCardScenario, now: Date) {
    const { year, month } = getCurrentYearMonth(now);
    const currentMonthStart = startOfLocalMonth(year, month);
    const priorMonthStart = startOfLocalMonth(year, month - 1);
    const at = (monthStart: Date, day: number) => addHours(addDays(monthStart, day - 1), 9);

    const currentTransactions =
        scenario === "over-income"
            ? [{ description: "Expense only", amount: 1200, type: "expense" as const }]
            : [
                  { description: "Income", amount: 1000, type: "income" as const },
                  {
                      description: "Current expense",
                      amount: scenario === "below-pace" || scenario === "no-history" ? 100 : 500,
                      type: "expense" as const,
                  },
              ];

    await db.transaction.createMany({
        data: [
            ...currentTransactions.map((transaction) => ({
                ...transaction,
                transactedAt: at(currentMonthStart, 1),
            })),
            ...(scenario !== "over-income" && scenario !== "no-history"
                ? [
                      {
                          description: "Historical expense",
                          amount: 500,
                          type: "expense" as const,
                          transactedAt: at(priorMonthStart, 1),
                      },
                  ]
                : []),
        ],
    });
}

export async function seedTrendsTestData(now = new Date()) {
    const { year, month } = getCurrentYearMonth(now);
    const at = (monthOffset: number, day: number) =>
        addHours(addDays(startOfLocalMonth(year, month + monthOffset), day - 1), 12);

    const trendsData: Array<{
        description: string;
        amount: number;
        category: TransactionCategory;
        monthOffset: number;
        day: number;
    }> = [
        // 6 months ago — groceries low, food low, transport high
        {
            description: "Groceries run",
            amount: 1800,
            category: "groceries_household",
            monthOffset: -5,
            day: 3,
        },
        {
            description: "Market veggies",
            amount: 650,
            category: "groceries_household",
            monthOffset: -5,
            day: 18,
        },
        { description: "Lunch out", amount: 450, category: "food_drinks", monthOffset: -5, day: 7 },
        { description: "Coffee", amount: 180, category: "food_drinks", monthOffset: -5, day: 14 },
        {
            description: "Jeepney fare",
            amount: 320,
            category: "transportation",
            monthOffset: -5,
            day: 5,
        },
        {
            description: "Gas top-up",
            amount: 2800,
            category: "transportation",
            monthOffset: -5,
            day: 20,
        },
        {
            description: "Internet bill",
            amount: 1500,
            category: "bills_utilities",
            monthOffset: -5,
            day: 10,
        },

        // 5 months ago
        {
            description: "Groceries run",
            amount: 2000,
            category: "groceries_household",
            monthOffset: -4,
            day: 4,
        },
        {
            description: "Market run",
            amount: 700,
            category: "groceries_household",
            monthOffset: -4,
            day: 20,
        },
        {
            description: "Dinner out",
            amount: 650,
            category: "food_drinks",
            monthOffset: -4,
            day: 9,
        },
        { description: "Snacks", amount: 250, category: "food_drinks", monthOffset: -4, day: 22 },
        {
            description: "Jeepney fare",
            amount: 280,
            category: "transportation",
            monthOffset: -4,
            day: 6,
        },
        {
            description: "Gas top-up",
            amount: 2500,
            category: "transportation",
            monthOffset: -4,
            day: 18,
        },
        {
            description: "Internet bill",
            amount: 1500,
            category: "bills_utilities",
            monthOffset: -4,
            day: 10,
        },

        // 4 months ago
        {
            description: "Groceries run",
            amount: 2500,
            category: "groceries_household",
            monthOffset: -3,
            day: 2,
        },
        {
            description: "Market veggies",
            amount: 850,
            category: "groceries_household",
            monthOffset: -3,
            day: 16,
        },
        {
            description: "Restaurant dinner",
            amount: 900,
            category: "food_drinks",
            monthOffset: -3,
            day: 8,
        },
        {
            description: "Coffee runs",
            amount: 350,
            category: "food_drinks",
            monthOffset: -3,
            day: 15,
        },
        {
            description: "Jeepney fare",
            amount: 240,
            category: "transportation",
            monthOffset: -3,
            day: 7,
        },
        {
            description: "Gas top-up",
            amount: 2200,
            category: "transportation",
            monthOffset: -3,
            day: 19,
        },
        {
            description: "Internet bill",
            amount: 1500,
            category: "bills_utilities",
            monthOffset: -3,
            day: 10,
        },

        // 3 months ago — groceries climbing, food climbing, transport dropping
        {
            description: "Groceries run",
            amount: 3000,
            category: "groceries_household",
            monthOffset: -2,
            day: 3,
        },
        {
            description: "Market haul",
            amount: 1100,
            category: "groceries_household",
            monthOffset: -2,
            day: 17,
        },
        {
            description: "Takeout meals",
            amount: 1200,
            category: "food_drinks",
            monthOffset: -2,
            day: 6,
        },
        {
            description: "Coffee & snacks",
            amount: 500,
            category: "food_drinks",
            monthOffset: -2,
            day: 14,
        },
        {
            description: "Grab ride",
            amount: 180,
            category: "transportation",
            monthOffset: -2,
            day: 9,
        },
        {
            description: "Gas top-up",
            amount: 1800,
            category: "transportation",
            monthOffset: -2,
            day: 21,
        },
        {
            description: "Internet bill",
            amount: 1500,
            category: "bills_utilities",
            monthOffset: -2,
            day: 10,
        },

        // 2 months ago
        {
            description: "Groceries run",
            amount: 3400,
            category: "groceries_household",
            monthOffset: -1,
            day: 5,
        },
        {
            description: "Market haul",
            amount: 1300,
            category: "groceries_household",
            monthOffset: -1,
            day: 19,
        },
        {
            description: "Restaurant dinner",
            amount: 1500,
            category: "food_drinks",
            monthOffset: -1,
            day: 8,
        },
        {
            description: "Food delivery",
            amount: 650,
            category: "food_drinks",
            monthOffset: -1,
            day: 16,
        },
        {
            description: "Grab ride",
            amount: 150,
            category: "transportation",
            monthOffset: -1,
            day: 11,
        },
        {
            description: "Gas top-up",
            amount: 1500,
            category: "transportation",
            monthOffset: -1,
            day: 22,
        },
        {
            description: "Internet bill",
            amount: 1500,
            category: "bills_utilities",
            monthOffset: -1,
            day: 10,
        },

        // current month — groceries highest, food highest, transport lowest
        {
            description: "Groceries run",
            amount: 3800,
            category: "groceries_household",
            monthOffset: 0,
            day: 1,
        },
        {
            description: "Market haul",
            amount: 1500,
            category: "groceries_household",
            monthOffset: 0,
            day: 18,
        },
        { description: "Food trip", amount: 1800, category: "food_drinks", monthOffset: 0, day: 7 },
        {
            description: "Coffee & brunch",
            amount: 750,
            category: "food_drinks",
            monthOffset: 0,
            day: 15,
        },
        {
            description: "Jeepney fare",
            amount: 120,
            category: "transportation",
            monthOffset: 0,
            day: 10,
        },
        {
            description: "Gas top-up",
            amount: 1200,
            category: "transportation",
            monthOffset: 0,
            day: 20,
        },
        {
            description: "Internet bill",
            amount: 1500,
            category: "bills_utilities",
            monthOffset: 0,
            day: 10,
        },
    ];

    const netIncomeData = [
        { description: "March income", amount: 10_000.01, monthOffset: -5 },
        { description: "April income", amount: 7_880, monthOffset: -4 },
    ];

    await getDb().$transaction(async (db) => {
        await clearTestData(db);
        await db.transaction.createMany({
            data: [
                ...trendsData.map((item) => ({
                    description: item.description,
                    amount: item.amount,
                    type: "expense" as const,
                    category: item.category,
                    transactedAt: at(item.monthOffset, item.day),
                })),
                ...netIncomeData.map((item) => ({
                    description: item.description,
                    amount: item.amount,
                    type: "income" as const,
                    transactedAt: at(item.monthOffset, 1),
                })),
            ],
        });
    }, E2E_TRANSACTION_OPTIONS);
}
