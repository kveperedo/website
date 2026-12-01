import { expect, test } from "@playwright/test";
import { addMonths, getDaysInMonth } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

import { formatCurrency } from "../../src/lib/currency";
import { gotoAndWaitForHydration, waitForHydration } from "../helpers/auth";
import { seedDatabase, seedNetCardScenario } from "../helpers/database";
import {
    createScheduledNoticeFixture,
    createScheduledTransactionFixture,
    createTransactionFixture,
    deleteFixtures,
} from "../helpers/fixtures";
import {
    archiveScheduledTransactionTemplate,
    openScheduledTemplateForEdit,
} from "../helpers/transactions";

const TIME_ZONE = "Asia/Manila";

// Each test seeds its own scenario (seeding clears first), so they share the database serially
// and only restore the default seed once for the projects that run after this one.
test.describe.configure({ mode: "serial", timeout: 60000 });

test.beforeEach(async ({ page }) => {
    const month = formatInTimeZone(new Date(), TIME_ZONE, "yyyy-MM");
    const instant = fromZonedTime(`${month}-15T12:00:00`, TIME_ZONE);
    const response = await page.request.post("/api/e2e/seed", {
        data: { action: "set-clock", instant: instant.toISOString() },
    });
    expect(response.status()).toBe(204);
    await page.clock.setFixedTime(instant);
});

test.afterEach(async ({ page }) => {
    const response = await page.request.post("/api/e2e/seed", {
        data: { action: "set-clock", instant: null },
    });
    expect(response.status()).toBe(204);
});

test.afterAll(async ({ browser }) => {
    const context = await browser.newContext();
    try {
        await seedDatabase(await context.newPage());
    } finally {
        await context.close();
    }
});

async function getManilaToday(page: import("@playwright/test").Page) {
    return await page.evaluate(() => {
        const now = new Date();
        const formatter = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Manila",
            year: "numeric",
            month: "numeric",
            day: "numeric",
        });
        const parts = formatter.formatToParts(now);
        const year = Number(parts.find((p) => p.type === "year")!.value);
        const month = Number(parts.find((p) => p.type === "month")!.value);
        const day = Number(parts.find((p) => p.type === "day")!.value);
        return { year, month, day };
    });
}

async function getFutureDayOfMonth(page: import("@playwright/test").Page) {
    const { day } = await getManilaToday(page);
    return day + 1;
}

/**
 * A 75 expense recorded today whose template next fires tomorrow, so it counts as a future
 * scheduled expense for the rest of the month.
 */
async function createFutureScheduled(page: import("@playwright/test").Page, description: string) {
    return createScheduledTransactionFixture(page, description, {
        schedule: { dayOfMonth: await getFutureDayOfMonth(page) },
    });
}

test.describe("scheduled expense projection in summary net card", () => {
    test("restricts the clock to authenticated browser contexts", async ({ page, browser }) => {
        const baseURL = test.info().project.use.baseURL;
        const anonymous = await browser.newContext({
            baseURL,
            storageState: { cookies: [], origins: [] },
        });
        const storageState = await page.context().storageState();
        storageState.cookies = storageState.cookies.filter(
            (cookie) => cookie.name !== "e2e-clock-v1",
        );
        const otherContext = await browser.newContext({ baseURL, storageState });

        try {
            const unauthorized = await anonymous.request.post("/api/e2e/seed", {
                data: { action: "set-clock", instant: new Date().toISOString() },
            });
            expect(unauthorized.status()).toBe(401);

            const nextMonth = addMonths(new Date(), 1);
            const instant = fromZonedTime(
                `${formatInTimeZone(nextMonth, TIME_ZONE, "yyyy-MM")}-15T12:00:00`,
                TIME_ZONE,
            );
            const response = await page.request.post("/api/e2e/seed", {
                data: { action: "set-clock", instant: instant.toISOString() },
            });
            expect(response.status()).toBe(204);
            await gotoAndWaitForHydration(page, "/finances");
            await expect(
                page.getByRole("heading", {
                    name: formatInTimeZone(instant, TIME_ZONE, "MMMM yyyy"),
                }),
            ).toBeAttached();

            const otherPage = await otherContext.newPage();
            await gotoAndWaitForHydration(otherPage, "/finances");
            await expect(
                otherPage.getByRole("heading", {
                    name: formatInTimeZone(new Date(), TIME_ZONE, "MMMM yyyy"),
                }),
            ).toBeAttached();
        } finally {
            await anonymous.close();
            await otherContext.close();
        }
    });

    test("excludes next month's scheduled expense on the last day", async ({ page }) => {
        const month = formatInTimeZone(new Date(), TIME_ZONE, "yyyy-MM");
        const [year, monthNumber] = month.split("-").map(Number);
        const lastDay = getDaysInMonth(new Date(year!, monthNumber! - 1));
        const start = fromZonedTime(`${month}-01T12:00:00`, TIME_ZONE);
        const instant = fromZonedTime(`${month}-${lastDay}T12:00:00`, TIME_ZONE);
        const description = `Month-end E2E ${Date.now()}`;

        try {
            const startResponse = await page.request.post("/api/e2e/seed", {
                data: { action: "set-clock", instant: start.toISOString() },
            });
            expect(startResponse.status()).toBe(204);
            await page.clock.setFixedTime(start);
            await seedNetCardScenario(page, "on-pace");
            await createScheduledTransactionFixture(page, description, {
                schedule: { dayOfMonth: 2 },
            });
            await gotoAndWaitForHydration(page, "/finances");
            await expect(page.getByTestId("expense-progress-projected")).toBeVisible();

            const endResponse = await page.request.post("/api/e2e/seed", {
                data: { action: "set-clock", instant: instant.toISOString() },
            });
            expect(endResponse.status()).toBe(204);
            await page.clock.setFixedTime(instant);
            await gotoAndWaitForHydration(page, "/finances");
            await expect(page.getByTestId("expense-progress-single")).toBeVisible();
            await expect(page.getByTestId("expense-progress-projected")).toHaveCount(0);
            const nextMonth = formatInTimeZone(addMonths(instant, 1), TIME_ZONE, "MMMM");
            await expect(
                page.getByRole("grid", { name: nextMonth }).getByText(description),
            ).toBeVisible();
        } finally {
            await deleteFixtures(page, description);
        }
    });

    test("shows single-segment progress when no scheduled expenses exist", async ({ page }) => {
        await seedNetCardScenario(page, "on-pace");
        await gotoAndWaitForHydration(page, "/finances");

        const monthLabel = formatInTimeZone(new Date(), TIME_ZONE, "MMMM yyyy");
        await expect(page.getByText(`Your ${monthLabel} finances so far`)).toBeVisible();

        const singleProgress = page.getByTestId("expense-progress-single");
        await expect(singleProgress).toBeVisible();
        await expect(singleProgress).toHaveAttribute("role", "progressbar");
        await expect(singleProgress).toHaveAttribute(
            "aria-label",
            "Expenses as a percentage of income",
        );
        await expect(singleProgress).toHaveAttribute("aria-valuemin", "0");
        await expect(singleProgress).toHaveAttribute("aria-valuemax", "100");
        await expect(singleProgress).toHaveAttribute("aria-valuetext", "50% of income");
        // Hardcoded expectation: on-pace is 500/1000 = 50% — mirrors getExpenseProgress in expense-progress.ts
        await expect(singleProgress).toHaveAttribute("aria-valuenow", "50");

        // Lightweight div bar verification (replaces recharts): actual + remaining
        await expect(singleProgress.getByTestId("expense-progress-actual")).toBeVisible();
        await expect(singleProgress.getByTestId("expense-progress-actual")).toHaveAttribute(
            "style",
            /width:\s*50%/,
        );
        await expect(singleProgress.getByTestId("expense-progress-actual")).toHaveAttribute(
            "style",
            /var\(--color-emerald-400\)/,
        );
        await expect(singleProgress.getByTestId("expense-progress-remaining")).toBeVisible();
        await expect(singleProgress.getByTestId("expense-progress-remaining")).toHaveAttribute(
            "style",
            /width:\s*50%/,
        );
        // Scheduled segment not rendered when hasScheduled=false (0%)
        await expect(singleProgress.getByTestId("expense-progress-scheduled")).toHaveCount(0);

        // Projected variant should not be present
        await expect(page.getByTestId("expense-progress-projected")).toHaveCount(0);
        await expect(
            page.getByRole("progressbar", {
                name: "Expenses as a percentage of income including scheduled",
            }),
        ).toHaveCount(0);

        // Textual percentage still rendered
        await expect(page.getByText("Expenses are 50% of income")).toBeVisible();
    });

    test("shows projected dual-segment bar including future scheduled expense", async ({
        page,
    }) => {
        const description = `Projected E2E ${Date.now()}`;

        await seedNetCardScenario(page, "on-pace");
        await createFutureScheduled(page, description);

        await gotoAndWaitForHydration(page, "/finances");

        const projected = page.getByTestId("expense-progress-projected");
        await expect(projected).toBeVisible();
        await expect(projected).toHaveAttribute("role", "progressbar");
        await expect(projected).toHaveAttribute(
            "aria-label",
            "Expenses as a percentage of income including scheduled",
        );
        await expect(projected).toHaveAttribute("aria-valuemin", "0");
        await expect(projected).toHaveAttribute("aria-valuemax", "100");

        // After seeding "on-pace" (income 1000, expenses 500) and creating a 75-expense scheduled transaction,
        // current expenses become 575 and the future scheduled occurrence adds another 75.
        // 575/1000=58% actual, 650/1000=65% projected — hardcoded to avoid mirroring helper
        await expect(projected).toHaveAttribute("aria-valuenow", "65");
        await expect(projected).toHaveAttribute(
            "aria-valuetext",
            "58% of income, 65% with scheduled",
        );

        // Lightweight div bar: 3 segments (actual + scheduled + remaining)
        const actual = projected.getByTestId("expense-progress-actual");
        const scheduled = projected.getByTestId("expense-progress-scheduled");
        const remaining = projected.getByTestId("expense-progress-remaining");
        await expect(actual).toBeVisible();
        await expect(actual).toHaveAttribute("style", /width:\s*58%/);
        await expect(actual).toHaveAttribute("style", /var\(--color-emerald-400\)/);
        await expect(scheduled).toBeVisible();
        await expect(scheduled).toHaveAttribute("style", /width:\s*7%/);
        // Scheduled uses hatched pattern with translucent emerald
        await expect(scheduled).toHaveAttribute("data-fill", "var(--color-emerald-400)");
        await expect(scheduled).toHaveAttribute("data-opacity", "35%");
        await expect(scheduled).toHaveAttribute("style", /repeating-linear-gradient/);
        await expect(scheduled).toHaveAttribute("style", /var\(--foreground\)/);
        await expect(remaining).toBeVisible();
        await expect(remaining).toHaveAttribute("style", /width:\s*35%/);

        // Single-segment progress should not be visible when projected is shown
        await expect(page.getByTestId("expense-progress-single")).toHaveCount(0);
        await expect(
            page.getByRole("progressbar", {
                name: "Expenses as a percentage of income",
                exact: true,
            }),
        ).toHaveCount(0);

        // Verify textual breakdown still shows actual percentage
        await expect(page.getByText("Expenses are 58% of income")).toBeVisible();
    });

    test("projected bar handles over-income with destructive pattern", async ({ page }) => {
        const description = `OverIncome E2E ${Date.now()}`;

        await seedNetCardScenario(page, "on-pace");
        const { templateId } = await createFutureScheduled(page, description);

        // Edit amount to be large via template edit page to push projected over 100%
        await openScheduledTemplateForEdit(page, templateId);
        const amountInput = page.getByLabel("Amount");
        await expect(amountInput).toBeVisible();
        await amountInput.fill("600");
        const saveButton = page.getByRole("button", { name: "Save Changes" });
        await saveButton.click();
        await expect(saveButton).toBeDisabled();
        await expect(saveButton).toBeEnabled({ timeout: 15000 });

        await gotoAndWaitForHydration(page, "/finances");
        const projected = page.getByTestId("expense-progress-projected");
        await expect(projected).toBeVisible();

        // When projected >100, scheduled pattern should use destructive variant
        const scheduled = projected.getByTestId("expense-progress-scheduled");
        await expect(scheduled).toHaveAttribute("data-fill", "var(--destructive)");
        await expect(scheduled).toHaveAttribute("data-opacity", "40%");
        await expect(scheduled).toHaveAttribute("style", /var\(--destructive\)/);

        // Actual bar still emerald (since actual 58% <100), only scheduled pattern destructive
        const actual = projected.getByTestId("expense-progress-actual");
        await expect(actual).toHaveAttribute("style", /var\(--color-emerald-400\)/);
    });

    test("reverts to single-segment after archiving scheduled template", async ({ page }) => {
        const description = `Revert E2E ${Date.now()}`;

        await seedNetCardScenario(page, "on-pace");
        await createFutureScheduled(page, description);
        await gotoAndWaitForHydration(page, "/finances");
        await expect(page.getByTestId("expense-progress-projected")).toBeVisible();

        await archiveScheduledTransactionTemplate(page, description);
        await deleteFixtures(page, description);

        await gotoAndWaitForHydration(page, "/finances");
        await expect(page.getByTestId("expense-progress-projected")).toHaveCount(0);
        await expect(page.getByTestId("expense-progress-single")).toBeVisible();
        await expect(
            page.getByRole("progressbar", {
                name: "Expenses as a percentage of income",
                exact: true,
            }),
        ).toBeVisible();
        await expect(page.getByTestId("expense-progress-single")).toBeVisible();
    });

    test("hides expense progress when no income is recorded", async ({ page }) => {
        await seedNetCardScenario(page, "over-income");
        await gotoAndWaitForHydration(page, "/finances");

        await expect(page.getByText("No income recorded this month")).toBeVisible();
        await expect(
            page.getByRole("progressbar", { name: /Expenses as a percentage/ }),
        ).toHaveCount(0);
        await expect(page.getByTestId("expense-progress-projected")).toHaveCount(0);
        await expect(page.getByTestId("expense-progress-single")).toHaveCount(0);
    });

    test("single-segment over-income uses destructive fill", async ({ page }) => {
        const largeDescription = `Large expense ${Date.now()}`;
        await seedNetCardScenario(page, "on-pace");

        // Create a large expense to push actual over income (on-pace is 500/1000, add 700 => 1200/1000 = 120%)
        await createTransactionFixture(page, largeDescription, { amount: 700 });
        await gotoAndWaitForHydration(page, "/finances");

        const single = page.getByTestId("expense-progress-single");
        await expect(single).toBeVisible();
        // aria-valuenow is capped at 100
        await expect(single).toHaveAttribute("aria-valuenow", "100");
        await expect(single).toHaveAttribute("aria-valuetext", "120% of income");
        await expect(single.getByTestId("expense-progress-actual")).toHaveAttribute(
            "style",
            /var\(--destructive\)/,
        );
        await expect(single.getByTestId("expense-progress-actual")).toHaveAttribute(
            "style",
            /width:\s*100%/,
        );
    });
});

test.describe("expense breakdown label in summary net card", () => {
    test("shows current expenses foreground without scheduled projection", async ({ page }) => {
        await seedNetCardScenario(page, "on-pace");
        await gotoAndWaitForHydration(page, "/finances");

        const monthLabel = formatInTimeZone(new Date(), TIME_ZONE, "MMMM yyyy");
        await expect(page.getByText(`Your ${monthLabel} finances so far`)).toBeVisible();

        const label = page.getByTestId("expense-breakdown-label");
        await expect(label).toBeVisible();
        await expect(label).toHaveText(`${formatCurrency(500)} / ${formatCurrency(1000)}`);

        const current = page.getByTestId("expense-breakdown-current");
        await expect(current).toBeVisible();
        await expect(current).toHaveText(formatCurrency(500));
        await expect(current).toHaveClass(/text-foreground/);

        await expect(page.getByTestId("expense-breakdown-scheduled")).toHaveCount(0);
        await expect(label).not.toContainText("scheduled");
        await expect(label).not.toContainText("(+");
        await expect(label).toHaveClass(/text-muted-foreground/);
        await expect(label).toHaveClass(/font-mono/);
    });

    test("shows projected amount beside current expenses and reverts after archive", async ({
        page,
    }) => {
        const description = `Breakdown E2E ${Date.now()}`;

        await seedNetCardScenario(page, "on-pace");
        await createFutureScheduled(page, description);
        await gotoAndWaitForHydration(page, "/finances");

        // on-pace 500/1000 + 75 scheduled creates 575 transaction, projection adds another 75
        const label = page.getByTestId("expense-breakdown-label");
        await expect(label).toBeVisible();
        await expect(label).toHaveText(
            `${formatCurrency(575)} (+${formatCurrency(75)}) / ${formatCurrency(1000)}`,
        );

        const current = page.getByTestId("expense-breakdown-current");
        await expect(current).toHaveText(formatCurrency(575));
        await expect(current).toHaveClass(/text-foreground/);

        const scheduled = page.getByTestId("expense-breakdown-scheduled");
        await expect(scheduled).toBeVisible();
        await expect(scheduled).toHaveText(` (+${formatCurrency(75)})`);
        await expect(scheduled).not.toHaveClass(/text-foreground/);
        await expect(scheduled).toHaveAttribute(
            "title",
            "Plus scheduled expenses remaining this month",
        );
        await expect(label).toHaveClass(/text-muted-foreground/);
        await expect(label).toHaveClass(/font-mono/);
        await expect(label).not.toContainText("scheduled");

        // revert: delete template and verify breakdown returns to baseline
        await archiveScheduledTransactionTemplate(page, description);
        await deleteFixtures(page, description);
        await gotoAndWaitForHydration(page, "/finances");
        await expect(label).toHaveText(`${formatCurrency(500)} / ${formatCurrency(1000)}`);
        await expect(page.getByTestId("expense-breakdown-scheduled")).toHaveCount(0);
    });

    test("hides breakdown label when no income is recorded", async ({ page }) => {
        await seedNetCardScenario(page, "over-income");
        await gotoAndWaitForHydration(page, "/finances");

        await expect(page.getByText("No income recorded this month")).toBeVisible();
        await expect(page.getByTestId("expense-breakdown-label")).toHaveCount(0);
        await expect(page.getByTestId("expense-breakdown-current")).toHaveCount(0);
        await expect(page.getByTestId("expense-breakdown-scheduled")).toHaveCount(0);
    });
});

test.describe("scheduled transaction notices", () => {
    test("shows all generated transactions and acknowledges them together", async ({ page }) => {
        const firstDescription = `Notice first ${Date.now()}`;
        const secondDescription = `Notice second ${Date.now()}`;

        try {
            await seedNetCardScenario(page, "on-pace");
            await createScheduledNoticeFixture(page, firstDescription, { amount: 100 });
            await createScheduledNoticeFixture(page, secondDescription, { amount: 200 });

            await gotoAndWaitForHydration(page, "/finances");

            const notice = page.getByTestId("scheduled-transaction-notice");
            await expect(notice).toBeVisible();
            await expect(notice).toContainText("Recently added transactions");
            await expect(notice.getByText(firstDescription)).toBeVisible();
            await expect(notice.getByText(secondDescription)).toBeVisible();

            const acknowledgeButton = page.getByTestId("acknowledge-scheduled-transaction");
            await expect(acknowledgeButton).toHaveAccessibleName(/Acknowledge/);

            const acknowledgment = page.waitForResponse(
                (response) => response.request().method() === "POST" && response.ok(),
            );
            await acknowledgeButton.click();
            await acknowledgment;

            await expect(page.getByTestId("scheduled-transaction-notice")).toHaveCount(0);

            await page.reload();
            await waitForHydration(page);
            await expect(page.getByTestId("scheduled-transaction-notice")).toHaveCount(0);
        } finally {
            await deleteFixtures(page, firstDescription, secondDescription);
        }
    });

    test("scrolls the transaction list when more than three are pending", async ({ page }) => {
        const descriptions = Array.from(
            { length: 5 },
            (_, index) => `Scroll notice ${index + 1} ${Date.now()}`,
        );

        try {
            await seedNetCardScenario(page, "on-pace");
            for (const description of descriptions) {
                await createScheduledNoticeFixture(page, description);
            }

            await gotoAndWaitForHydration(page, "/finances");

            const content = page
                .getByTestId("scheduled-transaction-notice")
                .locator('[data-slot="scroll-area"]');
            await expect(content).toBeVisible();

            const { scrollHeight, clientHeight } = await content.evaluate((element) => ({
                scrollHeight: element.scrollHeight,
                clientHeight: element.clientHeight,
            }));
            expect(clientHeight).toBeLessThanOrEqual(152);
            expect(scrollHeight).toBeGreaterThan(clientHeight);
        } finally {
            await deleteFixtures(page, ...descriptions);
        }
    });

    test("does not show a notice for a manually created transaction", async ({ page }) => {
        const description = `Manual notice ${Date.now()}`;

        try {
            await seedNetCardScenario(page, "on-pace");
            await createTransactionFixture(page, description);
            await gotoAndWaitForHydration(page, "/finances");

            await expect(page.getByTestId("scheduled-transaction-notice")).toHaveCount(0);
        } finally {
            await deleteFixtures(page, description);
        }
    });
});
