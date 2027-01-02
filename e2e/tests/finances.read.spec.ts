import { expect, test, type Page } from "@playwright/test";
import { getDaysInMonth } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import path from "node:path";

import { formatCurrency } from "../../src/lib/currency";
import { gotoAndWaitForHydration, waitForHydration } from "../helpers/auth";
import { seedDatabase } from "../helpers/database";
import { openNewTransaction } from "../helpers/transactions";

const INCOME_WITH_FOOD_CATEGORY_URL =
    "/finances/transactions?type=income&categories=%5B%22food_drinks%22%5D";

const TIME_ZONE = "Asia/Manila";

const TEST_NOW = (() => {
    const dateOnly = formatInTimeZone(new Date(), TIME_ZONE, "yyyy-MM-dd");
    return fromZonedTime(`${dateOnly}T12:00:00`, TIME_ZONE);
})();

function formatMonthAtOffset(offset: number, formatStr: string) {
    const [year, month] = formatInTimeZone(TEST_NOW, TIME_ZONE, "yyyy-MM").split("-").map(Number);
    const targetMonthIndex = year * 12 + (month - 1) + offset;
    const targetYear = Math.floor(targetMonthIndex / 12);
    const targetMonth = (((targetMonthIndex % 12) + 12) % 12) + 1;
    const monthStart = fromZonedTime(
        `${targetYear}-${String(targetMonth).padStart(2, "0")}-01T12:00:00`,
        TIME_ZONE,
    );
    return formatInTimeZone(monthStart, TIME_ZONE, formatStr);
}

function getManilaToday() {
    const [year, month, day] = formatInTimeZone(TEST_NOW, TIME_ZONE, "yyyy-MM-dd")
        .split("-")
        .map(Number);
    return { day, daysInMonth: getDaysInMonth(new Date(year, month - 1)) };
}

async function useTestClock(page: Page) {
    const response = await page.request.post("/api/e2e/seed", {
        data: { action: "set-clock", instant: TEST_NOW.toISOString() },
    });
    expect(response.status(), await response.text()).toBe(204);
}

function getTransactionSearch(page: Page) {
    return page.getByLabel(/Search .* transactions/);
}

function escapeRegExp(value: string) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function expenseBreakdownPattern(expenses: number, income: number) {
    const current = escapeRegExp(formatCurrency(expenses));
    const inc = escapeRegExp(formatCurrency(income));
    return new RegExp(`${current}( \\(\\+₱[\\d,]+\\.\\d{2}\\))? / ${inc}`);
}

test.describe.configure({ mode: "serial" });

test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext({
        storageState: path.join(import.meta.dirname, "..", ".auth", "user.json"),
    });

    try {
        const page = await context.newPage();
        await useTestClock(page);
        await seedDatabase(page);
    } finally {
        await context.close();
    }
});

test.beforeEach(async ({ page }) => {
    await useTestClock(page);
});

test.describe("dashboard", () => {
    test("finances dashboard loads after login", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances");

        await expect(page).toHaveTitle(/Finances/);
        await expect(page.getByRole("main")).toBeVisible();
    });

    test("dashboard shows the current month", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances");

        const monthLabel = formatMonthAtOffset(0, "MMMM yyyy");
        await expect(page.getByText(`Your ${monthLabel} finances so far`)).toBeVisible();
    });

    test("dashboard opens the new transaction form", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances");
        await openNewTransaction(page);
        await expect(page.getByTestId("description-input")).toBeVisible();
    });

    test("footer navigation changes sections", async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 700 });
        await gotoAndWaitForHydration(page, "/finances");
        const navigation = page.getByRole("navigation", { name: "Finance navigation" });
        await navigation.getByRole("link", { name: "Transactions", exact: true }).click();

        await expect(page).toHaveURL(/\/finances\/transactions$/);
        await expect(
            navigation.getByRole("link", { name: "Transactions", exact: true }),
        ).toHaveAttribute("aria-current", "page");

        await navigation.getByRole("link", { name: "Scheduled", exact: true }).click();
        await expect(page).toHaveURL(/\/finances\/scheduled$/);
        await expect(
            navigation.getByRole("link", { name: "Scheduled", exact: true }),
        ).toHaveAttribute("aria-current", "page");

        await navigation.getByRole("link", { name: "Dashboard", exact: true }).click();
        await expect(page).toHaveURL(/\/finances$/);
        await expect(
            navigation.getByRole("link", { name: "Dashboard", exact: true }),
        ).toHaveAttribute("aria-current", "page");
    });

    test("dashboard shows the recent transactions card", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances");

        await expect(
            page.getByText(/Recent transactions|No transactions this month/i),
        ).toBeVisible();
    });

    test("dashboard shows the category summary card", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances");

        await expect(page.getByTestId("category-summary-card")).toBeVisible();
        await expect(
            page
                .getByTestId("category-summary-card")
                .getByText(/Spending breakdown|No expenses recorded this month/i),
        ).toBeVisible();
    });
});

test.describe("transactions", () => {
    test("transactions page is accessible", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        await expect(page.getByRole("main")).toBeVisible();
    });

    test("transactions page has a title and search field for the current month", async ({
        page,
    }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");

        const monthLabel = formatMonthAtOffset(0, "MMMM yyyy");
        await expect(page).toHaveTitle(new RegExp(`${monthLabel} Transactions`));
        await expect(page.getByLabel(`Search ${monthLabel} transactions`)).toBeVisible();
    });

    test("previous month navigation updates the URL and month label", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");

        await page.getByRole("link", { name: "Previous month" }).click();
        await expect(page).toHaveURL(/\/finances\/transactions\?.*(year|month)=/);

        const prevLabel = formatMonthAtOffset(-1, "MMMM yyyy");
        await expect(page.getByText(prevLabel, { exact: true })).toBeVisible();
    });

    test("next month navigation updates the URL and month label", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");

        const nextMonth = page.getByRole("link", { name: "Next month" });
        await expect(nextMonth).toBeEnabled();
        await nextMonth.click();

        await expect(page).toHaveURL(/\/finances\/transactions\?.*(year|month)=/);

        const nextLabel = formatMonthAtOffset(1, "MMMM yyyy");
        await expect(page.getByText(nextLabel, { exact: true })).toBeVisible();
    });

    test("typing a search query updates the URL without Enter", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");

        const search = getTransactionSearch(page);
        await search.fill("coffee");

        await expect(page).toHaveURL(/q=coffee/);
    });

    test("Enter immediately commits a transaction search", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        await page.clock.install();

        const search = getTransactionSearch(page);
        await search.fill("Client");
        await expect(page).not.toHaveURL(/q=Client(?:$|&)/);
        await search.press("Enter");

        await expect(page).toHaveURL(/q=Client(?:$|&)/);
        await expect(page.getByRole("row", { name: /Client dinner/ })).toBeVisible();
    });

    test("Escape cancels pending search changes", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        await page.clock.install();

        const search = getTransactionSearch(page);
        await search.fill("coffee");
        await search.press("Escape");

        await expect(search).toHaveValue("");
        await page.clock.fastForward(500);
        await expect(page).not.toHaveURL(/q=coffee/);

        await gotoAndWaitForHydration(page, "/finances/transactions?q=Client");
        const editedSearch = page.getByLabel(/Search .* transactions/);
        await editedSearch.fill("Client dinner");
        await editedSearch.press("Escape");

        await expect(editedSearch).toHaveValue("Client");
        await expect(page).toHaveURL(/q=Client(?:$|&)/);
        await page.clock.fastForward(500);
        await expect(page).toHaveURL(/q=Client(?:$|&)/);
    });

    test("type and category filters update the results and URL", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");

        await page.getByRole("tab", { name: "Expenses", exact: true }).click();
        await expect(page).toHaveURL(/type=expense/);

        await page.getByRole("button", { name: "Food & Drinks" }).click();
        await expect(page).toHaveURL(/categories=/);
        await expect(page).toHaveURL(/food_drinks/);
        await expect(page).toHaveURL(/type=expense/);
        await expect(page.getByRole("button", { name: "Food & Drinks" })).toHaveAttribute(
            "aria-pressed",
            "true",
        );
        await expect(page.getByRole("row", { name: /Client dinner/ })).toBeVisible();
        await expect(page.getByRole("row", { name: /Groceries run/ })).toHaveCount(0);
        await expect(page.getByRole("row", { name: /Salary/ })).toHaveCount(0);
    });

    test("switching from filtered expenses to income clears and hides category filters", async ({
        page,
    }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");

        await page.getByRole("tab", { name: "Expenses", exact: true }).click();
        await expect(page).toHaveURL(/type=expense/);
        await page.getByRole("button", { name: "Food & Drinks" }).click();
        await expect(page).toHaveURL(/categories=/);
        await expect(page.getByRole("row", { name: /Client dinner/ })).toBeVisible();
        await expect(page.getByRole("row", { name: /Groceries run/ })).toHaveCount(0);

        await page.getByRole("tab", { name: "Income", exact: true }).click();
        await expect(page).toHaveURL(/type=income/);
        await expect(page).not.toHaveURL(/categories=/);
        await expect(page.getByRole("row", { name: /Salary/ })).toBeVisible();
        await expect(page.getByRole("row", { name: /Client dinner/ })).toHaveCount(0);
        await expect(page.getByRole("group", { name: "Categories" })).toHaveCount(0);
        const summary = page.getByTestId("transaction-summary");
        await expect(summary.getByTestId("transaction-summary-income")).toHaveText("₱45,000.00");
        await expect(summary.getByTestId("transaction-summary-expenses")).toHaveText("₱0.00");
    });

    test("direct income link drops and hides category filters across reloads", async ({ page }) => {
        await gotoAndWaitForHydration(page, INCOME_WITH_FOOD_CATEGORY_URL);
        await expect(page).toHaveURL(/type=income/);
        await expect(page).not.toHaveURL(/categories=/);
        await expect(page.getByRole("row", { name: /Salary/ })).toBeVisible();
        await expect(page.getByRole("row", { name: /Client dinner/ })).toHaveCount(0);
        await expect(page.getByRole("group", { name: "Categories" })).toHaveCount(0);

        await page.reload();
        await waitForHydration(page);
        await expect(page).not.toHaveURL(/categories=/);
        await expect(page.getByRole("row", { name: /Salary/ })).toBeVisible();
    });

    test("income edit return keeps canonical filters on desktop", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        await page.getByRole("tab", { name: "Income", exact: true }).click();
        await expect(page).toHaveURL(/type=income/);
        await expect(page).not.toHaveURL(/categories=/);
        const listUrl = page.url();

        await page.getByRole("row", { name: /Salary/ }).click();
        await expect(page).toHaveURL(/\/finances\/transactions\/.+/);
        await expect(page).not.toHaveURL(/categories=/);
        await page.getByRole("button", { name: "Cancel" }).click();
        await expect(page).toHaveURL(listUrl);
        await expect(page).not.toHaveURL(/categories=/);

        await page.getByRole("row", { name: /Salary/ }).click();
        await expect(page).toHaveURL(/\/finances\/transactions\/.+/);
        await page.getByRole("button", { name: "Save Changes" }).click();
        await expect(page).toHaveURL(listUrl);
        await expect(page).not.toHaveURL(/categories=/);
    });

    test("switching from Expenses to All clears the type filter and restores all results", async ({
        page,
    }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        await page.getByRole("tab", { name: "Expenses", exact: true }).click();
        await expect(page).toHaveURL(/type=expense/);
        await expect(page.getByRole("row", { name: /Salary/ })).toHaveCount(0);

        await page.getByRole("tab", { name: "All", exact: true }).click();
        await expect(page).not.toHaveURL(/type=/);
        await expect(page.getByRole("row", { name: /Salary/ })).toBeVisible();
        await expect(page.getByRole("row", { name: /Client dinner/ })).toBeVisible();
    });

    test("deselecting the last category clears the filter and restores expense results", async ({
        page,
    }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        await page.getByRole("tab", { name: "Expenses", exact: true }).click();
        await page.getByRole("button", { name: "Food & Drinks" }).click();
        await expect(page).toHaveURL(/categories=/);
        await expect(page.getByRole("row", { name: /Client dinner/ })).toBeVisible();
        await expect(page.getByRole("row", { name: /Groceries run/ })).toHaveCount(0);

        await page.getByRole("button", { name: "Food & Drinks" }).click();
        await expect(page).not.toHaveURL(/categories=/);
        await expect(page.getByRole("row", { name: /Client dinner/ })).toBeVisible();
        await expect(page.getByRole("row", { name: /Groceries run/ })).toBeVisible();
    });

    test("expense category filters update both the list and summary", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");

        await page.getByRole("tab", { name: "Expenses", exact: true }).click();
        await page.getByRole("button", { name: "Food & Drinks" }).click();
        await expect(page).toHaveURL(/categories=/);

        const summary = page.getByTestId("transaction-summary");
        await expect(page.getByRole("row", { name: /Client dinner/ })).toBeVisible();
        await expect(page.getByRole("row", { name: /Groceries run/ })).toHaveCount(0);
        await expect(summary.getByTestId("transaction-summary-expenses")).toHaveText("₱850.00");
        await expect(summary.getByTestId("transaction-summary-income")).toHaveText("₱0.00");

        await page.reload();
        await waitForHydration(page);
        await expect(page.getByRole("button", { name: "Food & Drinks" })).toHaveAttribute(
            "aria-pressed",
            "true",
        );
        await expect(
            page.getByTestId("transaction-summary").getByTestId("transaction-summary-expenses"),
        ).toHaveText("₱850.00");
    });

    test("Cancel returns to the filtered transaction list", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");

        await page.getByRole("tab", { name: "Expenses", exact: true }).click();
        await expect(page).toHaveURL(/type=expense/);
        const search = getTransactionSearch(page);
        await search.fill("Client");
        await expect(page).toHaveURL(/q=Client/);
        await expect(page.getByRole("row", { name: /Client dinner/ })).toBeVisible();
        await expect(page.getByRole("row", { name: /Groceries run/ })).toHaveCount(0);

        await page.getByRole("button", { name: "Food & Drinks" }).click();
        await expect(page).toHaveURL(/categories=/);
        await expect(page).toHaveURL(/food_drinks/);
        await expect(page.getByRole("button", { name: "Food & Drinks" })).toHaveAttribute(
            "aria-pressed",
            "true",
        );
        await expect(page.getByRole("row", { name: /Client dinner/ })).toBeVisible();
        await expect(page.getByRole("row", { name: /Groceries run/ })).toHaveCount(0);

        const listUrl = page.url();
        await page.getByRole("row", { name: /Client dinner/ }).click();
        await expect(page).toHaveURL(/\/finances\/transactions\/.+/);
        await expect(page).toHaveURL(/q=Client/);
        await expect(page).toHaveURL(/type=expense/);
        await expect(page).toHaveURL(/categories=/);

        await page.getByRole("button", { name: "Cancel" }).click();
        await expect(page).toHaveURL(listUrl);
        await expect(page.getByRole("row", { name: /Client dinner/ })).toBeVisible();
        await expect(page.getByRole("row", { name: /Groceries run/ })).toHaveCount(0);
        await expect(page.getByRole("row", { name: /Salary/ })).toHaveCount(0);
    });

    test("clicking a transaction row opens the edit page", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");

        await page.locator("[data-transaction-id]").first().click();
        await expect(page).toHaveURL(/\/finances\/transactions\/.+/);

        await expect(page).toHaveTitle(/Edit /);
        await expect(page.getByRole("button", { name: "Save Changes" })).toBeVisible();
        await expect(page.getByRole("button", { name: "Delete Transaction" })).toBeVisible();
    });

    test("Cancel discards edits and returns to the transactions list", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");

        await page.locator("[data-transaction-id]").first().click();
        await expect(page).toHaveURL(/\/finances\/transactions\/.+/);

        await expect(page.getByRole("button", { name: "Delete Transaction" })).toBeVisible();
        const originalDescription = await page.getByTestId("description-input").inputValue();
        const transactionUrl = page.url();
        await page.getByTestId("description-input").fill("Unsaved description");
        await page.getByRole("button", { name: "Cancel" }).click();
        await expect(page).toHaveURL(/\/finances\/transactions\?year=\d+&month=\d+$/);

        await gotoAndWaitForHydration(page, transactionUrl);
        await expect(page.getByTestId("description-input")).toHaveValue(originalDescription);
    });

    test("clear search button removes the query from the URL and input", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");

        const search = getTransactionSearch(page);
        await search.fill("coffee");
        await expect(page).toHaveURL(/q=coffee/);

        await page.getByRole("button", { name: "Clear search" }).click();
        await expect(search).toHaveValue("");
        await expect(page).not.toHaveURL(/q=coffee/);
    });

    test("search with no matches shows an empty state", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");

        const search = getTransactionSearch(page);
        await search.fill("zzqx_no_such_transaction_xyz");

        await expect(page.getByText(/No transactions match/i)).toBeVisible();
    });

    test("next month button is enabled on a previous month and returns to the current month", async ({
        page,
    }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");

        await page.getByRole("link", { name: "Previous month" }).click();
        await expect(page).toHaveURL(/\/finances\/transactions\?.*(year|month)=/);

        const nextMonth = page.getByRole("link", { name: "Next month" });
        await expect(nextMonth).toBeEnabled();
        await nextMonth.click();

        const currentLabel = formatMonthAtOffset(0, "MMMM yyyy");
        await expect(page.getByText(currentLabel, { exact: true })).toBeVisible();
    });
});

test.describe("mobile finance layout", () => {
    test.use({ viewport: { width: 390, height: 320 } });

    test("search button expands the input and closes after clearing", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        const searchButton = page.getByRole("button", { name: "Search transactions" });
        await expect(searchButton).toBeVisible();
        await expect(page.getByLabel(/Search .* transactions/)).toHaveCount(0);

        await searchButton.click();
        const search = page.getByLabel(/Search .* transactions/);
        await expect(search).toBeVisible();
        await search.fill("coffee");
        await expect(page).toHaveURL(/q=coffee/);

        await page.getByRole("button", { name: "Clear search" }).click();
        await expect(page.getByLabel(/Search .* transactions/)).toHaveCount(0);
        await expect(searchButton).toBeFocused();
    });

    test("footer keeps navigation reachable", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");

        const list = page.getByRole("grid", { name: /Transactions for/ });
        const scrollArea = list.locator("xpath=ancestor::div[@data-slot='scroll-area']");
        await scrollArea.hover();
        await page.mouse.wheel(0, 200);
        await expect
            .poll(() => scrollArea.evaluate((element) => element.scrollTop))
            .toBeGreaterThan(0);
        expect(await page.evaluate(() => window.scrollY)).toBe(0);

        const addTransaction = page.getByRole("link", { name: "Add transaction" });
        await expect(addTransaction).toBeInViewport();

        const navigation = page.getByRole("navigation", { name: "Finance navigation" });
        const scheduledLink = navigation.getByRole("link", { name: "Scheduled", exact: true });
        await expect(scheduledLink).toBeInViewport();
        await scheduledLink.click();
        await expect(page).toHaveURL(/\/finances\/scheduled$/);
    });

    test("compact income tab clears a category filter from expenses", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        await page.getByRole("tab", { name: "Expenses", exact: true }).click();
        await expect(page).toHaveURL(/type=expense/);

        await page.getByRole("button", { name: "Categories" }).click();
        await page.getByRole("menuitemcheckbox", { name: "Food & Drinks" }).click();
        await expect(page).toHaveURL(/categories=/);
        await page.keyboard.press("Escape");

        await page.getByRole("tab", { name: "Income", exact: true }).click();
        await expect(page).toHaveURL(/type=income/);
        await expect(page).not.toHaveURL(/categories=/);
        await expect(page.getByRole("row", { name: /Salary/ })).toBeVisible();
        await expect(page.getByRole("row", { name: /Client dinner/ })).toHaveCount(0);
        await expect(page.getByRole("button", { name: "Categories" })).toHaveCount(0);
    });

    test("compact Expenses to All clears the type filter and restores all results", async ({
        page,
    }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        await page.getByRole("tab", { name: "Expenses", exact: true }).click();
        await expect(page).toHaveURL(/type=expense/);
        await expect(page.getByRole("row", { name: /Salary/ })).toHaveCount(0);

        await page.getByRole("tab", { name: "All", exact: true }).click();
        await expect(page).not.toHaveURL(/type=/);
        await expect(page.getByRole("row", { name: /Salary/ })).toBeVisible();
        await expect(page.getByRole("row", { name: /Client dinner/ })).toBeVisible();
    });

    test("compact deselecting the last category clears the filter and restores results", async ({
        page,
    }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        await page.getByRole("tab", { name: "Expenses", exact: true }).click();
        await page.getByRole("button", { name: "Categories" }).click();
        await page.getByRole("menuitemcheckbox", { name: "Food & Drinks" }).click();
        await expect(page).toHaveURL(/categories=/);
        await page.keyboard.press("Escape");
        await expect(page.getByRole("row", { name: /Client dinner/ })).toBeVisible();
        await expect(page.getByRole("row", { name: /Groceries run/ })).toHaveCount(0);

        await page.getByRole("button", { name: "Categories" }).click();
        await page.getByRole("menuitemcheckbox", { name: "Food & Drinks" }).click();
        await expect(page).not.toHaveURL(/categories=/);
        await page.keyboard.press("Escape");
        await expect(page.getByRole("row", { name: /Client dinner/ })).toBeVisible();
        await expect(page.getByRole("row", { name: /Groceries run/ })).toBeVisible();
    });

    test("compact income direct link canonicalizes and keeps edit return clean", async ({
        page,
    }) => {
        await gotoAndWaitForHydration(page, INCOME_WITH_FOOD_CATEGORY_URL);
        await expect(page).toHaveURL(/type=income/);
        await expect(page).not.toHaveURL(/categories=/);
        await expect(page.getByRole("row", { name: /Salary/ })).toBeVisible();
        await expect(page.getByRole("row", { name: /Client dinner/ })).toHaveCount(0);
        await expect(page.getByRole("button", { name: "Categories" })).toHaveCount(0);

        await page.reload();
        await waitForHydration(page);
        await expect(page).not.toHaveURL(/categories=/);
        await expect(page.getByRole("row", { name: /Salary/ })).toBeVisible();

        await page.getByRole("row", { name: /Salary/ }).click();
        await expect(page).toHaveURL(/\/finances\/transactions\/.+/);
        await expect(page).not.toHaveURL(/categories=/);
        await page.getByRole("button", { name: "Cancel" }).click();
        await expect(page).toHaveURL(/type=income/);
        await expect(page).not.toHaveURL(/categories=/);
        await expect(page.getByRole("row", { name: /Salary/ })).toBeVisible();
    });

    test("editor footer actions remain reachable after scrolling", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        await page.locator("[data-transaction-id]").first().click();
        await expect(page).toHaveURL(/\/finances\/transactions\/.+/);

        const cancel = page.getByRole("button", { name: "Cancel" });
        const saveChanges = page.getByRole("button", { name: "Save Changes" });
        await expect(cancel).toBeVisible();
        await expect(saveChanges).toBeVisible();

        await page.mouse.wheel(0, 200);
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

        await cancel.scrollIntoViewIfNeeded();
        await expect(cancel).toBeInViewport();
        await expect(saveChanges).toBeInViewport();

        await cancel.press("Enter");
        await expect(page).toHaveURL(/\/finances\/transactions\?year=\d+&month=\d+$/);
    });
});

test("mobile transactions scroll independently of the page", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 320 });
    await gotoAndWaitForHydration(page, "/finances/transactions");

    const list = page.getByRole("grid", { name: /Transactions for/ });
    const scrollArea = list.locator("xpath=ancestor::div[@data-slot='scroll-area']");
    await expect
        .poll(() => scrollArea.evaluate((element) => element.scrollHeight - element.clientHeight))
        .toBeGreaterThan(0);

    await scrollArea.hover();
    await page.mouse.wheel(0, 400);
    await expect.poll(() => scrollArea.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.getByRole("navigation", { name: "Finance navigation" })).toBeInViewport();
});

test("desktop transactions scroll independently of the page", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 400 });
    await gotoAndWaitForHydration(page, "/finances/transactions");

    const list = page.getByRole("grid", { name: /Transactions for/ });
    const scrollArea = list.locator("xpath=ancestor::div[@data-slot='scroll-area']");
    await expect
        .poll(() => scrollArea.evaluate((element) => element.scrollHeight - element.clientHeight))
        .toBeGreaterThan(0);

    await scrollArea.hover();
    await page.mouse.wheel(0, 400);
    await expect.poll(() => scrollArea.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.getByRole("heading", { name: "Transactions", level: 1 })).toBeInViewport();
});

test.describe("dashboard with data", () => {
    test("dashboard groups upcoming scheduled transactions by month", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances");

        const today = getManilaToday();
        const currentMonthLabel = formatMonthAtOffset(0, "MMMM");
        const nextMonthLabel = formatMonthAtOffset(1, "MMMM");
        const nextMonth = page.getByRole("grid", { name: nextMonthLabel });

        await expect(nextMonth).toContainText("Spotify subscription");
        await expect(nextMonth).toContainText("Google One storage");

        if (today.day < today.daysInMonth) {
            const currentMonth = page.getByRole("grid", { name: currentMonthLabel });
            await expect(currentMonth).toContainText("Internet bill");
            await expect(currentMonth).not.toContainText("Google One storage");
        }
    });

    test("net card shows the current month label with data", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances");

        const monthLabel = formatMonthAtOffset(0, "MMMM yyyy");
        await expect(page.getByText(`Your ${monthLabel} finances so far`)).toBeVisible();
    });

    test("net card shows the seeded net amount, percentage, and pace", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances");

        const today = getManilaToday();
        const expenses =
            750 +
            (today.day >= 2 ? 1500 : 0) +
            (today.day >= 5 ? 850 : 0) +
            (today.day === today.daysInMonth ? 180 : 0);
        await expect(
            page.getByText(
                `₱${(45000 - expenses).toLocaleString("en-PH", { minimumFractionDigits: 2 })} left`,
                { exact: true },
            ),
        ).toBeVisible();
        await expect(
            page.getByText(`Expenses are ${Math.round((expenses / 45000) * 100)}% of income`, {
                exact: true,
            }),
        ).toBeVisible();
        const breakdownLabel = page.getByTestId("expense-breakdown-label");
        await expect(page.getByTestId("expense-breakdown-current")).toHaveText(
            formatCurrency(expenses),
        );
        // When a future scheduled expense exists (e.g. Internet bill 240), label shows ` (+₱240.00)` suffix — accept either form
        await expect(breakdownLabel).toHaveText(expenseBreakdownPattern(expenses, 45_000));
        // The seed schedules the ₱240 Internet bill for tomorrow when today isn't the last day of the
        // month; the progressbar then reports the projected (expenses + scheduled) percentage under the
        // "including scheduled" accessible name (summary-net-card.tsx).
        const scheduledExpenses = today.day < today.daysInMonth ? 240 : 0;
        const progressName =
            scheduledExpenses > 0
                ? "Expenses as a percentage of income including scheduled"
                : "Expenses as a percentage of income";
        await expect(
            page.getByRole("progressbar", { name: progressName, exact: true }),
        ).toHaveAttribute(
            "aria-valuenow",
            String(Math.round(((expenses + scheduledExpenses) * 100) / 45000)),
        );
        const paceDiff = expenses - 750;
        if (paceDiff === 0) {
            await expect(
                page.getByText("On pace with your 1-month average", { exact: true }),
            ).toBeVisible();
        } else if (paceDiff > 0) {
            await expect(
                page.getByText(
                    `₱${paceDiff.toLocaleString("en-PH", { minimumFractionDigits: 2 })} above your 1-month pace`,
                    { exact: true },
                ),
            ).toBeVisible();
        } else {
            await expect(
                page.getByText(
                    `₱${Math.abs(paceDiff).toLocaleString("en-PH", { minimumFractionDigits: 2 })} below your 1-month pace`,
                    { exact: true },
                ),
            ).toBeVisible();
        }
        // Scope to the pace history: on the 1st of the month the breakdown also renders ₱750.00.
        await expect(
            page.getByTestId("pace-history").getByText("₱750.00", { exact: true }),
        ).toBeVisible();
        await expect(page.getByText(/spent$/)).toHaveCount(0);
    });

    test("recent transactions 'View all' button navigates to the transactions list", async ({
        page,
    }) => {
        await gotoAndWaitForHydration(page, "/finances");
        await page.getByRole("link", { name: "View all transactions" }).click();
        await expect(page).toHaveURL(/\/finances\/transactions$/);
    });
});
