import { expect, test, type Page } from "@playwright/test";
import { addMonths, format } from "date-fns";

import { gotoAndWaitForHydration, waitForHydration } from "../helpers/auth";
import {
    createScheduledTransactionFixture,
    createTransactionFixture,
    deleteFixtures,
} from "../helpers/fixtures";
import {
    archiveScheduledTransactionTemplate,
    createScheduledTransaction,
    createTransaction,
    deleteTransaction,
    getArchivedTemplateId,
    getTransactionId,
    openScheduledTemplateForEdit,
    openNewTransaction,
    openTransactionForEdit,
    scheduledTemplateRow,
} from "../helpers/transactions";

const descriptionField = (page: Page) => page.getByTestId("description-input");

test.describe.configure({ timeout: 60000 });

test.describe("transaction mutations", () => {
    test("saving creates a transaction", async ({ page }) => {
        const description = "Milk 75 saved";

        try {
            await gotoAndWaitForHydration(page, "/finances/transactions");

            const id = await createTransaction(page, description);
            await expect(page.locator(`[data-transaction-id="${id}"]`)).toBeVisible();
        } finally {
            await deleteFixtures(page, description);
        }
    });

    test("new transaction form reflects type and category", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        await openNewTransaction(page);

        const categoryField = page.getByText("Category", { exact: true });
        const foodToggle = page.getByRole("radio", { name: "Food & Drinks" });

        await expect(categoryField).toBeVisible();

        // Classification may already have selected Food & Drinks — only click when unselected
        // to avoid toggling an already-selected value off (ToggleGroup allows deselect).
        if ((await foodToggle.getAttribute("aria-checked")) !== "true") {
            await foodToggle.click();
        }
        await expect(foodToggle).toHaveAttribute("aria-checked", "true");

        await page.getByTestId("income-radio-item").click();
        await expect(categoryField).toHaveCount(0);

        await page.getByTestId("expense-radio-item").click();
        await expect(categoryField).toBeVisible();
    });

    test("deleting a card from the new transaction form drops that transaction", async ({
        page,
    }) => {
        const keptDescription = "Form card kept";
        const removedDescription = "Form card removed";

        try {
            await gotoAndWaitForHydration(page, "/finances/transactions");
            await openNewTransaction(page);
            await page.getByLabel("Amount", { exact: true }).fill("40");
            await page.getByRole("button", { name: "Add transaction" }).click();
            await page.getByLabel("Amount", { exact: true }).fill("75");
            await page.getByRole("button", { name: "Previous transaction" }).click();

            await expect(page.getByText("Transaction 1 of 2")).toBeVisible();
            await descriptionField(page).fill(removedDescription);
            await page.getByRole("button", { name: "Next transaction" }).click();
            await expect(page.getByText("Transaction 2 of 2")).toBeVisible();
            await descriptionField(page).fill(keptDescription);

            await page.getByRole("button", { name: "Previous transaction" }).click();
            await page.getByRole("button", { name: "Delete transaction 1" }).click();
            await expect(page.getByText("Transaction 1 of 1")).toBeVisible();
            await expect(descriptionField(page)).toHaveValue(keptDescription);

            await page.getByRole("button", { name: "Save Transaction" }).click();
            await page.waitForURL(/\/finances\/transactions$/, { timeout: 30000 });

            await expect(
                page.locator("[data-transaction-id]", { hasText: keptDescription }),
            ).toHaveCount(1);
            await expect(
                page.locator("[data-transaction-id]", { hasText: removedDescription }),
            ).toHaveCount(0);
        } finally {
            await deleteFixtures(page, keptDescription, removedDescription);
        }
    });

    test("adding a card to the new transaction form saves an extra transaction", async ({
        page,
    }) => {
        const firstDescription = "Form card first added";
        const secondDescription = "Form card second added";

        try {
            await gotoAndWaitForHydration(page, "/finances/transactions");
            await openNewTransaction(page);
            await page.getByLabel("Amount", { exact: true }).fill("75");

            await expect(page.getByText("Transaction 1 of 1")).toBeVisible();
            await descriptionField(page).fill(firstDescription);

            await page.getByRole("button", { name: "Add transaction" }).click();
            await expect(page.getByText("Transaction 2 of 2")).toBeVisible();
            await expect(descriptionField(page)).toBeFocused();
            await descriptionField(page).fill(secondDescription);
            await page.getByLabel("Amount", { exact: true }).fill("40");

            await page.getByRole("button", { name: "Save Transactions" }).click();
            await page.waitForURL(/\/finances\/transactions$/, { timeout: 30000 });

            await expect(
                page.locator("[data-transaction-id]", { hasText: firstDescription }),
            ).toHaveCount(1);
            await expect(
                page.locator("[data-transaction-id]", { hasText: secondDescription }),
            ).toHaveCount(1);
        } finally {
            await deleteFixtures(page, firstDescription, secondDescription);
        }
    });

    test("deleting every card shows the empty state and disables save", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        await openNewTransaction(page);

        await page.getByRole("button", { name: "Delete transaction 1" }).click();
        await expect(page.getByText("No transactions left.")).toBeVisible();

        const saveButton = page.getByRole("button", { name: "Save Transaction" });
        await expect(saveButton).toBeDisabled();

        await page.getByRole("button", { name: "Add transaction" }).click();
        await expect(page.getByTestId("description-input")).toHaveCount(1);
        await expect(saveButton).toBeEnabled();
    });

    test("updating a transaction persists and returns to the previous list", async ({ page }) => {
        const description = "Bread loaf";
        const updated = "Bread loaf edited";

        try {
            const id = await createTransactionFixture(page, description);
            await gotoAndWaitForHydration(page, "/finances/transactions");
            await page.locator(`[data-transaction-id="${id}"]`).click();
            await expect(page).toHaveURL(new RegExp(`/finances/transactions/${id}`));

            await descriptionField(page).fill(updated);

            await page.getByRole("button", { name: "Save Changes" }).click();
            await page.waitForURL(/\/finances\/transactions(\?|$)/, { timeout: 15000 });

            await expect(page.locator(`[data-transaction-id="${id}"]`)).toContainText(updated);

            await gotoAndWaitForHydration(page, `/finances/transactions/${id}`);
            await expect(descriptionField(page)).toHaveValue(updated);
        } finally {
            await deleteFixtures(page, description, updated);
        }
    });

    test("saving an edited transaction preserves the previous search and filters", async ({
        page,
    }) => {
        const description = `E2E filtered ${Date.now()}`;
        const updated = `${description} edited`;

        try {
            const id = await createTransactionFixture(page, description);
            await gotoAndWaitForHydration(page, "/finances/transactions");
            await page.getByRole("tab", { name: "Expenses", exact: true }).click();
            await expect(page).toHaveURL(/type=expense/);

            const search = page.getByLabel(/Search .* transactions/);
            await search.fill(description);
            await expect(page).toHaveURL(/q=/);

            const row = page.locator(`[data-transaction-id="${id}"]`);
            await expect(row).toBeVisible();
            const listUrl = page.url();

            await row.click();
            await expect(page).toHaveURL(new RegExp(`/finances/transactions/${id}`));
            await descriptionField(page).fill(updated);

            await page.getByRole("button", { name: "Save Changes" }).click();
            await page.waitForURL(/\/finances\/transactions(\?|$)/, { timeout: 15000 });

            await expect(page).toHaveURL(listUrl);
            await expect(page).toHaveURL(/q=/);
            await expect(page).toHaveURL(/type=expense/);
            await expect(page.locator(`[data-transaction-id="${id}"]`)).toContainText(updated);
        } finally {
            await deleteFixtures(page, description, updated);
        }
    });

    test("deleting a transaction removes it from the list", async ({ page }) => {
        const description = "Soda 30";

        try {
            const id = await createTransactionFixture(page, description);
            await deleteTransaction(page, id);
            await expect(page.locator(`[data-transaction-id="${id}"]`)).toHaveCount(0);
        } finally {
            await deleteFixtures(page, description);
        }
    });

    test("deleting from a direct income edit link returns to a canonical list URL", async ({
        page,
    }) => {
        const description = `Delete income ${Date.now()}`;
        const id = await createTransactionFixture(page, description, { type: "income" });

        try {
            await gotoAndWaitForHydration(
                page,
                `/finances/transactions/${id}?type=income&categories=%5B%22food_drinks%22%5D`,
            );
            await expect(page).toHaveURL(new RegExp(`/finances/transactions/${id}`));

            await page.getByRole("button", { name: "Delete Transaction" }).click();
            await page.getByRole("button", { name: "Delete", exact: true }).click();

            await expect(page).toHaveURL(/\/finances\/transactions(\?|$)/);
            await expect(page).toHaveURL(/type=income/);
            await expect(page).not.toHaveURL(/categories=/);
            await expect(page.locator(`[data-transaction-id="${id}"]`)).toHaveCount(0);
        } finally {
            await deleteFixtures(page, description);
        }
    });

    test("delete confirmation dialog opens and Cancel dismisses it", async ({ page }) => {
        const description = "Tea 20";

        try {
            const id = await createTransactionFixture(page, description);
            await openTransactionForEdit(page, id);

            await page.getByRole("button", { name: "Delete Transaction" }).click();
            await expect(page.getByText("Delete this transaction?")).toBeVisible();

            await page
                .getByLabel("Delete this transaction?")
                .getByRole("button", { name: "Cancel" })
                .click();
            await expect(page.getByText("Delete this transaction?")).toHaveCount(0);

            await expect(page).toHaveURL(new RegExp(`/finances/transactions/${id}`));
            await expect(page.getByRole("button", { name: "Delete Transaction" })).toBeVisible();
        } finally {
            await deleteFixtures(page, description);
        }
    });

    test("creating from the dashboard returns to the dashboard", async ({ page }) => {
        const description = "Coffee beans";

        try {
            await gotoAndWaitForHydration(page, "/finances");
            await openNewTransaction(page);
            await descriptionField(page).fill(description);
            await page.getByLabel("Amount", { exact: true }).fill("55");

            await page.getByRole("button", { name: "Save Transaction" }).click();
            await page.waitForURL(/\/finances(\/?$|\?)/, { timeout: 30000 });

            await gotoAndWaitForHydration(page, "/finances/transactions");
            const id = await getTransactionId(page, description);
            await expect(page.locator(`[data-transaction-id="${id}"]`)).toBeVisible();
        } finally {
            await deleteFixtures(page, description);
        }
    });

    test("scheduling a new transaction creates a visible template", async ({ page }) => {
        const description = "Monthly gym membership";
        await gotoAndWaitForHydration(page, "/finances");

        try {
            await createScheduledTransaction(page, description);
            await page.getByRole("link", { name: "Manage scheduled transactions" }).click();
            await expect(page).toHaveURL(/\/finances\/scheduled$/);

            const template = scheduledTemplateRow(page, description);
            await expect(template).toBeVisible();
            await expect(template.getByText("1/3 occurrences")).toBeVisible();
        } finally {
            await deleteFixtures(page, description);
        }
    });

    test("scheduling a new transaction with no end condition shows No end", async ({ page }) => {
        const description = "Cloud storage subscription";
        await gotoAndWaitForHydration(page, "/finances");

        try {
            await createScheduledTransaction(page, description, { endType: "none" });
            await gotoAndWaitForHydration(page, "/finances/scheduled");

            const template = scheduledTemplateRow(page, description);
            await expect(template).toBeVisible();
            await expect(template.getByText("No end", { exact: true })).toBeVisible();
        } finally {
            await deleteFixtures(page, description);
        }
    });

    test.describe("date-based scheduling", () => {
        test("scheduling a new transaction until a date shows the end date", async ({ page }) => {
            await gotoAndWaitForHydration(page, "/finances");
            const browserToday = await page.evaluate(() => {
                const now = new Date();
                return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
            });
            const endDate = addMonths(
                new Date(browserToday.year, browserToday.month, browserToday.day),
                1,
            );
            const description = `Vacation savings through ${format(endDate, "MMMM yyyy")}`;

            try {
                await createScheduledTransaction(page, description, { endType: "date", endDate });
                await gotoAndWaitForHydration(page, "/finances/scheduled");

                const template = scheduledTemplateRow(page, description);
                await expect(template).toBeVisible();
                await expect(
                    template.getByText(`Until ${format(endDate, "MMM d, yyyy")}`, { exact: true }),
                ).toBeVisible();
            } finally {
                await deleteFixtures(page, description);
            }
        });
    });

    test("an existing transaction can be made recurring and paused", async ({ page }) => {
        const description = "Netflix subscription";

        try {
            const id = await createTransactionFixture(page, description);
            await openTransactionForEdit(page, id);

            await page.getByRole("button", { name: "Make recurring" }).click();
            await expect(page.getByRole("heading", { name: "Make recurring" })).toBeVisible();
            await page.getByRole("button", { name: "Create schedule" }).click();
            await expect(page.getByText(/^Every \d+.*\| No end$/)).toBeVisible();

            await gotoAndWaitForHydration(page, "/finances/scheduled");
            const template = scheduledTemplateRow(page, description);
            await expect(template).toBeVisible();
            await template.getByRole("button", { name: "Pause" }).click();
            await expect(template.getByRole("button", { name: "Resume" })).toBeVisible();

            await openTransactionForEdit(page, id);
            await expect(page.getByText("Paused", { exact: true })).toBeVisible();
        } finally {
            await deleteFixtures(page, description);
        }
    });

    test("archiving a scheduled template preserves its linked transaction and moves to archived", async ({
        page,
    }) => {
        const description = "Magazine subscription";

        try {
            const { transactionId } = await createScheduledTransactionFixture(page, description, {
                schedule: { maxOccurrences: 3 },
            });
            await archiveScheduledTransactionTemplate(page, description);
            // Removed from main list
            await gotoAndWaitForHydration(page, "/finances/scheduled");
            await expect(scheduledTemplateRow(page, description)).toHaveCount(0);
            // Visible on archived page
            await gotoAndWaitForHydration(page, "/finances/scheduled?view=archived");
            await expect(scheduledTemplateRow(page, description)).toBeVisible();
            // Verify via helper
            const archivedId = await getArchivedTemplateId(page, description);
            expect(archivedId).toBeTruthy();
            // Linked transaction still exists — ensure transaction still loads
            await openTransactionForEdit(page, transactionId);
            await expect(page.getByTestId("description-input")).toHaveValue(description);
        } finally {
            await deleteFixtures(page, description);
        }
    });
});

test.describe("scheduled template editing", () => {
    test("clicking a scheduled row navigates to the edit page", async ({ page }) => {
        const description = "Edit navigation test";

        try {
            const { templateId } = await createScheduledTransactionFixture(page, description);

            await openScheduledTemplateForEdit(page, templateId);
            await expect(page).toHaveURL(new RegExp(`/finances/scheduled/${templateId}`));
            await expect(page.getByRole("button", { name: "Save Changes" })).toBeVisible();
            await expect(page.getByRole("button", { name: "Cancel" })).toBeVisible();
        } finally {
            await deleteFixtures(page, description);
        }
    });

    test("edit form loads with correct default values", async ({ page }) => {
        const description = "Default values test";

        try {
            const { templateId } = await createScheduledTransactionFixture(page, description, {
                schedule: { maxOccurrences: 5 },
            });

            await openScheduledTemplateForEdit(page, templateId);
            await expect(page.getByTestId("description-input")).toHaveValue(description);
            await expect(page.getByTestId("expense-radio-item")).toHaveAttribute(
                "data-selected",
                "true",
            );
        } finally {
            await deleteFixtures(page, description);
        }
    });

    test("editing a scheduled transaction persists and returns to the list", async ({ page }) => {
        const description = "Persist edit test";
        const updated = "Persist edit updated";

        try {
            const { templateId } = await createScheduledTransactionFixture(page, description);
            await gotoAndWaitForHydration(page, "/finances/scheduled");
            await scheduledTemplateRow(page, description).click();
            await expect(page).toHaveURL(new RegExp(`/finances/scheduled/${templateId}`));
            await expect(page.getByTestId("description-input")).toHaveValue(description);

            await page.getByTestId("description-input").fill(updated);
            await page.getByRole("button", { name: "Save Changes" }).click();
            await page.waitForURL(/\/finances\/scheduled$/, { timeout: 15000 });
            await expect(scheduledTemplateRow(page, updated)).toBeVisible();

            await gotoAndWaitForHydration(page, `/finances/scheduled/${templateId}`);
            await expect(page.getByTestId("description-input")).toHaveValue(updated);
        } finally {
            await deleteFixtures(page, description, updated);
        }
    });

    test("cancel on edit page navigates back to scheduled list", async ({ page }) => {
        const description = "Cancel navigation test";

        try {
            const { templateId } = await createScheduledTransactionFixture(page, description);

            await openScheduledTemplateForEdit(page, templateId);
            await page.getByRole("button", { name: "Cancel" }).click();
            await expect(page).toHaveURL(/\/finances\/scheduled$/);
        } finally {
            await deleteFixtures(page, description);
        }
    });

    test("archive from edit page with confirmation", async ({ page }) => {
        const description = "Archive from edit test";

        try {
            const { templateId } = await createScheduledTransactionFixture(page, description);

            await openScheduledTemplateForEdit(page, templateId);
            await page.getByRole("button", { name: "Archive Schedule" }).click();
            await expect(page.getByText("Archive this scheduled transaction?")).toBeVisible();

            await page.getByRole("button", { name: "Archive", exact: true }).click();
            await page.waitForURL(/\/finances\/scheduled$/);

            await expect(scheduledTemplateRow(page, description)).toHaveCount(0);
            // Verify archived
            await gotoAndWaitForHydration(page, "/finances/scheduled?view=archived");
            await expect(scheduledTemplateRow(page, description)).toBeVisible();
        } finally {
            await deleteFixtures(page, description);
        }
    });

    test("archive confirmation Cancel dismisses dialog", async ({ page }) => {
        const description = "Archive cancel test";

        try {
            const { templateId } = await createScheduledTransactionFixture(page, description);

            await openScheduledTemplateForEdit(page, templateId);
            await page.getByRole("button", { name: "Archive Schedule" }).click();
            await page.getByText("Archive this scheduled transaction?").waitFor();
            await page
                .getByLabel("Archive this scheduled")
                .getByRole("button", { name: "Cancel" })
                .click();
            await expect(page.getByText("Archive this scheduled transaction?")).toHaveCount(0);
            await expect(page).toHaveURL(new RegExp(`/finances/scheduled/${templateId}`));
        } finally {
            await deleteFixtures(page, description);
        }
    });

    test("summary card shows scheduled badge and occurrence count", async ({ page }) => {
        const description = "Summary card test";

        try {
            const { templateId } = await createScheduledTransactionFixture(page, description, {
                schedule: { maxOccurrences: 3 },
            });

            await openScheduledTemplateForEdit(page, templateId);
            await expect(
                page.getByRole("main").getByText("Scheduled", { exact: true }),
            ).toBeVisible();
            await expect(page.getByText("1/3 occurrences")).toBeVisible();
        } finally {
            await deleteFixtures(page, description);
        }
    });

    test("summary card shows paused badge for inactive template", async ({ page }) => {
        const description = "Paused badge test";

        try {
            const { templateId } = await createScheduledTransactionFixture(page, description);

            await gotoAndWaitForHydration(page, "/finances/scheduled");
            const template = scheduledTemplateRow(page, description);
            await template.getByRole("button", { name: "Pause" }).click();
            await expect(template.getByRole("button", { name: "Resume" })).toBeVisible();

            await openScheduledTemplateForEdit(page, templateId);
            await expect(page.getByRole("main").getByText("Paused", { exact: true })).toBeVisible();
        } finally {
            await deleteFixtures(page, description);
        }
    });

    test("income type hides category field on edit form", async ({ page }) => {
        const description = "Income category test";

        try {
            const { templateId } = await createScheduledTransactionFixture(page, description);

            await openScheduledTemplateForEdit(page, templateId);
            await expect(page.getByText("Category", { exact: true })).toBeVisible();

            await page.getByTestId("income-radio-item").click();
            await expect(page.getByText("Category", { exact: true })).toHaveCount(0);

            await page.getByTestId("expense-radio-item").click();
            await expect(page.getByText("Category", { exact: true })).toBeVisible();
        } finally {
            await deleteFixtures(page, description);
        }
    });
});

test.describe("transaction drafts", () => {
    test("preserves manual type and category after switching cards and reloading", async ({
        page,
    }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        await openNewTransaction(page);

        await page.route("**/_serverFn/**", async (route) => {
            if (route.request().method() !== "POST") {
                await route.continue();
                return;
            }
            await route.fulfill({
                contentType: "application/json",
                headers: { "x-tss-serialized": "true" },
                body: JSON.stringify({
                    t: 10,
                    i: 0,
                    p: {
                        k: ["result"],
                        v: [
                            {
                                t: 9,
                                i: 1,
                                a: [
                                    {
                                        t: 10,
                                        i: 2,
                                        p: {
                                            k: ["type", "category"],
                                            v: [
                                                { t: 1, s: "expense" },
                                                { t: 1, s: "food_drinks" },
                                            ],
                                        },
                                        o: 0,
                                    },
                                ],
                                o: 0,
                            },
                        ],
                    },
                    o: 0,
                }),
            });
        });

        const classifyDescription = async (description: string) => {
            const response = page.waitForResponse(
                (result) =>
                    result.request().method() === "POST" && result.url().includes("/_serverFn/"),
            );
            await descriptionField(page).fill(description);
            await response;
        };

        await classifyDescription("Coffee");
        await expect(page.getByRole("radio", { name: "Food & Drinks" })).toBeChecked();
        await page.getByTestId("income-radio-item").click();
        await page.getByRole("button", { name: "Add transaction" }).click();
        await classifyDescription("Bread");
        await expect(page.getByRole("radio", { name: "Food & Drinks" })).toBeChecked();
        await page.getByRole("radio", { name: "Transport" }).click();

        await page.getByRole("button", { name: "Previous transaction" }).click();
        await classifyDescription("Coffee revised");
        await expect(page.getByRole("radio", { name: "Income" })).toBeChecked();

        await page.reload();
        await waitForHydration(page);
        await classifyDescription("Coffee updated");
        await expect(page.getByRole("radio", { name: "Income" })).toBeChecked();
        await page.getByRole("button", { name: "Next transaction" }).click();
        await classifyDescription("Bread updated");
        await expect(page.getByRole("radio", { name: "Transport" })).toBeChecked();
    });

    test("preserves schedule settings after switching cards and reloading", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        await openNewTransaction(page);
        await page.getByText("Schedule transaction", { exact: true }).click();
        await page.getByLabel("Day of month").fill("17");
        await page.getByText("After N occurrences", { exact: true }).click();
        await page.getByLabel("Number of occurrences").fill("4");
        await page.getByRole("button", { name: "Add transaction" }).click();
        await page.getByRole("button", { name: "Previous transaction" }).click();
        await page.reload();
        await waitForHydration(page);

        await page.getByText("Schedule transaction", { exact: true }).click();
        await page.getByText("Schedule transaction", { exact: true }).click();

        await expect(page.getByLabel("Day of month")).toHaveValue("17");
        await expect(page.getByRole("radio", { name: "After N occurrences" })).toBeChecked();
        await expect(page.getByLabel("Number of occurrences")).toHaveValue("4");
    });

    test("prevents editing while a save is pending", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        await openNewTransaction(page);

        const classificationResponse = page.waitForResponse(
            (response) =>
                response.request().method() === "POST" && response.url().includes("/_serverFn/"),
        );
        await descriptionField(page).fill("Pending save test");
        await classificationResponse;
        await page.getByLabel("Amount", { exact: true }).fill("75");

        let releaseSave = () => {};
        const saveReleased = new Promise<void>((resolve) => {
            releaseSave = resolve;
        });
        let markSaveStarted = () => {};
        const saveStarted = new Promise<void>((resolve) => {
            markSaveStarted = resolve;
        });

        await page.route("**/_serverFn/**", async (route) => {
            markSaveStarted();
            await saveReleased;
            await route.abort();
        });

        try {
            await page.getByRole("button", { name: "Save Transaction" }).click();
            await saveStarted;
            await expect(descriptionField(page)).toBeDisabled();
            await expect(page.getByLabel("Amount", { exact: true })).toBeDisabled();
            await expect(page.getByRole("button", { name: "Add transaction" })).toBeDisabled();
            await expect(page.getByRole("button", { name: "Cancel" })).toBeDisabled();
        } finally {
            releaseSave();
        }

        await expect(descriptionField(page)).toBeEnabled();
        await expect(descriptionField(page)).toHaveValue("Pending save test");
    });

    test("restores incomplete transactions and schedules after reload", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        await openNewTransaction(page);
        await descriptionField(page).fill("Draft coffee");
        await page.getByLabel("Amount", { exact: true }).fill("75");
        await page.getByText("Schedule transaction", { exact: true }).click();
        await page.getByRole("button", { name: "Add transaction" }).click();
        await descriptionField(page).fill("Draft bread");

        await page.reload();
        await waitForHydration(page);
        await expect(page.getByText("Transaction 1 of 2")).toBeVisible();
        await expect(descriptionField(page)).toHaveValue("Draft coffee");
        await expect(page.getByLabel("Amount", { exact: true })).toHaveValue("75");
        await expect(page.getByRole("checkbox", { name: "Schedule transaction" })).toBeChecked();
        await page.getByRole("button", { name: "Next transaction" }).click();
        await expect(descriptionField(page)).toHaveValue("Draft bread");
    });

    test("retains drafts after cancelling and returning", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        await openNewTransaction(page);
        await descriptionField(page).fill("Draft groceries");
        await page.getByRole("button", { name: "Cancel" }).click();
        await openNewTransaction(page);
        await expect(descriptionField(page)).toHaveValue("Draft groceries");
    });

    test("retains drafts when saving fails", async ({ page, context }) => {
        await gotoAndWaitForHydration(page, "/finances/transactions");
        await openNewTransaction(page);
        await descriptionField(page).fill("Draft with failed save");
        await page.getByLabel("Amount", { exact: true }).fill("75");

        await context.setOffline(true);
        try {
            const failedRequest = page.waitForEvent("requestfailed");
            await page.getByRole("button", { name: "Save Transaction" }).click();
            await failedRequest;
            await expect(page.getByRole("button", { name: "Save Transaction" })).toBeEnabled();
        } finally {
            await context.setOffline(false);
        }

        await page.reload();
        await waitForHydration(page);
        await expect(descriptionField(page)).toHaveValue("Draft with failed save");
        await expect(page.getByLabel("Amount", { exact: true })).toHaveValue("75");
    });

    test("clears drafts after a successful save", async ({ page }) => {
        const description = "Saved queue transaction";
        try {
            await gotoAndWaitForHydration(page, "/finances/transactions");
            await openNewTransaction(page);
            await descriptionField(page).fill(description);
            await page.getByLabel("Amount", { exact: true }).fill("75");
            await page.getByRole("button", { name: "Save Transaction" }).click();
            await page.waitForURL(/\/finances\/transactions$/);
            await expect
                .poll(() =>
                    page.evaluate(() => localStorage.getItem("finance.transaction-drafts.v2")),
                )
                .toBeNull();
            await openNewTransaction(page);
            await expect(descriptionField(page)).toHaveValue("");
        } finally {
            await deleteFixtures(page, description);
        }
    });
});
