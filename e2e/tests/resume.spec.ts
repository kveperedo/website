import { expect, test } from "@playwright/test";

import { gotoAndWaitForHydration, waitForHydration } from "../helpers/auth";

test.describe.configure({ mode: "serial", timeout: 60_000 });

test.describe("resume editor", () => {
    test("previews changes, cancels them, and warns before navigation", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/applications/resume");
        const fullName = page.getByLabel("Full name");
        const original = await fullName.inputValue();
        const draft = `${original} E2E draft`;

        await fullName.fill(draft);
        await expect(page.locator(".resume-page").first().getByText(draft)).toBeVisible();
        await page.getByRole("button", { name: "Cancel", exact: true }).click();
        await expect(fullName).toHaveValue(original);

        await fullName.fill(draft);
        page.once("dialog", (dialog) => void dialog.dismiss());
        await page
            .getByRole("navigation", { name: "breadcrumb" })
            .getByRole("link", { name: "Applications", exact: true })
            .click();
        await expect(fullName).toHaveValue(draft);
        await page.getByRole("button", { name: "Cancel", exact: true }).click();
    });

    test("saves changes and restores the original resume", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/applications/resume");
        const fullName = page.getByLabel("Full name");
        const original = await fullName.inputValue();
        const savedName = `${original} E2E`;

        try {
            await fullName.fill(savedName);
            await page.getByRole("button", { name: "Save", exact: true }).click();
            await expect(page.getByRole("button", { name: "Save", exact: true })).toBeDisabled();
            await page.reload();
            await waitForHydration(page);
            await expect(fullName).toHaveValue(savedName);
        } finally {
            await gotoAndWaitForHydration(page, "/applications/resume");
            await fullName.fill(original);
            const save = page.getByRole("button", { name: "Save", exact: true });
            if (await save.isEnabled()) {
                await save.click();
                await expect(save).toBeDisabled();
            }
        }
    });

    test("adds, edits, reorders, and removes draft entries", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/applications/resume");
        await page.getByRole("button", { name: "Skills", exact: true }).click();
        await page.getByRole("button", { name: "Add skill group" }).click();
        await page.getByLabel("Label", { exact: true }).fill("E2E skill group");
        await page.getByRole("textbox", { name: "Skills", exact: true }).fill("E2E skill");
        await page.getByRole("button", { name: "Back to list" }).click();

        const list = page.getByRole("grid", { name: "Skills" });
        const added = list.getByRole("row", { name: /E2E skill group/ });
        await expect(added).toBeVisible();
        await added.dragTo(list.getByRole("row").first(), {
            targetPosition: { x: 30, y: 2 },
        });
        await expect(list.getByRole("row").first()).toContainText("E2E skill group");

        await list.getByRole("row", { name: /E2E skill group/ }).click();
        await page.getByRole("button", { name: "Delete entry" }).click();
        await page.getByRole("button", { name: "Delete", exact: true }).click();
        await expect(list.getByText("E2E skill group")).toHaveCount(0);
        const cancel = page.getByRole("button", { name: "Cancel", exact: true });
        if (await cancel.isEnabled()) {
            await cancel.click();
        }
    });

    test("opens the invalid entry and shows its date error on save", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/applications/resume");
        await page.getByRole("button", { name: "Experience", exact: true }).click();
        await page.getByRole("grid", { name: "Experience" }).getByRole("row").first().click();
        await page.getByLabel("Start date year").fill("1800");
        await page.getByRole("button", { name: "Summary", exact: true }).click();
        await page.getByRole("button", { name: "Save", exact: true }).click();
        await expect(page.getByText("Enter a year from 1900 onwards.")).toBeVisible();
        await page.getByRole("button", { name: "Cancel", exact: true }).click();
    });

    test("keeps the draft after a failed save", async ({ page }) => {
        await gotoAndWaitForHydration(page, "/applications/resume");
        const fullName = page.getByLabel("Full name");
        const original = await fullName.inputValue();
        const draft = `${original} failed save`;

        await fullName.fill(draft);
        await page.route("**/*", async (route) => {
            if (route.request().method() === "POST") {
                await route.abort("failed");
            } else {
                await route.continue();
            }
        });
        try {
            await page.getByRole("button", { name: "Save", exact: true }).click();
            await expect(page.getByRole("button", { name: "Save", exact: true })).toBeEnabled();
            await expect(fullName).toHaveValue(draft);
        } finally {
            await page.unrouteAll({ behavior: "wait" });
            await page.getByRole("button", { name: "Cancel", exact: true }).click();
        }
    });

    test("shows a scrollable mobile preview and prints the document", async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await gotoAndWaitForHydration(page, "/applications/resume");
        const printButton = page.getByRole("button", { name: "Download PDF" });
        await expect(printButton).toBeEnabled();
        await page.getByRole("tab", { name: "Preview" }).click();
        const preview = page.getByRole("tabpanel", { name: "Preview" }).locator(".resume-preview");
        await expect(preview).toBeVisible();
        await expect
            .poll(() => preview.evaluate((node) => node.scrollHeight > node.clientHeight))
            .toBe(true);

        await page.emulateMedia({ media: "print" });
        await expect(page.getByRole("link", { name: "Go back", includeHidden: true })).toBeHidden();
        const pdf = (await page.pdf({ preferCSSPageSize: true })).toString("latin1");
        expect((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length).toBeGreaterThan(0);
        expect(pdf).toMatch(/\/MediaBox\s*\[0 0 612 792\]/);
    });
});
