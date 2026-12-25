import { expect, test } from "@playwright/test";

import {
    addApplication,
    applicationCard,
    changeApplicationStatus,
    createApplication,
    deleteApplicationFixtures,
    deleteApplicationFromBoard,
    deleteApplicationFromDetail,
    filterClosed,
    gotoApplications,
    gotoClosed,
    openApplicationDetail,
    openApplicationForm,
    openApplicationMenu,
    sortClosed,
} from "../helpers/applications";
import { waitForHydration } from "../helpers/auth";

const DATE_TEXT = /^\d{2}\/\d{2}\/\d{4}$/;

let sequence = 0;

/** Companies created by these tests are unique so parallel runs and cleanup never overlap. */
const uniqueCompany = (label: string) => `E2E ${label} ${Date.now()}-${sequence++}`;

test.describe.configure({ timeout: 60000 });

test.describe("applications", () => {
    test("desktop sidebar shows icon labels on hover and focus", async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await gotoApplications(page);

        const dashboard = page.getByRole("link", { name: "Dashboard" });
        await page.mouse.move(900, 600);
        await dashboard.hover();
        await expect(page.locator('[data-slot="tooltip-content"]')).toHaveText("Dashboard");

        const resume = page.getByRole("link", { name: "Resume", exact: true });
        await resume.focus();
        await expect(page.locator('[data-slot="tooltip-content"]')).toHaveText("Resume");

        await expect(page.locator('[data-slot="sidebar-trigger"]')).toHaveCount(0);
        const sidebar = page.getByRole("navigation", { name: "App navigation" });
        await expect(sidebar.getByRole("link", { name: "Applications" })).toHaveAttribute(
            "aria-current",
            "page",
        );
    });

    test("mobile navigation switches between applications and finance", async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 700 });
        await gotoApplications(page);

        const navigation = page.getByRole("navigation", { name: "Applications navigation" });
        await expect(navigation.getByRole("link", { name: "New application" })).toBeVisible();
        for (const control of await navigation.getByRole("button").all()) {
            const bounds = await control.boundingBox();
            expect(bounds).toMatchObject({ width: 48, height: 48 });
        }
        expect(await navigation.getByRole("link", { name: "Resume" }).boundingBox()).toMatchObject({
            width: 48,
            height: 48,
        });
        await navigation.getByRole("button", { name: "Open navigation" }).click();
        const sidebar = page.getByRole("dialog", { name: "Navigation" });
        await sidebar.getByRole("link", { name: "Dashboard" }).click();
        await expect(page).toHaveURL(/\/finances\/?$/);
        await expect(sidebar).not.toBeVisible();

        const financeNavigation = page.getByRole("navigation", { name: "Finance navigation" });
        await expect
            .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
            .toBe(320);
        for (const control of await financeNavigation.getByRole("link").all()) {
            expect(await control.boundingBox()).toMatchObject({ width: 48, height: 48 });
        }
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await financeNavigation.getByRole("button", { name: "Open navigation" }).click();
        const menu = page.getByRole("dialog", { name: "Navigation" });
        const bounds = await menu.boundingBox();
        expect(bounds).not.toBeNull();
        expect(bounds!.y).toBeGreaterThanOrEqual(0);
        expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(700);
        await expect(menu.getByRole("link", { name: "Scheduled" })).toBeInViewport();
        await page.keyboard.press("Escape");

        await financeNavigation.getByRole("link", { name: "Scheduled" }).click();
        await expect(page).toHaveURL(/\/finances\/scheduled\/?$/);
        await expect(financeNavigation.getByRole("link", { name: "Scheduled" })).toHaveAttribute(
            "aria-current",
            "page",
        );
        await expect(page.getByRole("link", { name: "New schedule" })).toBeVisible();
        await financeNavigation.getByRole("link", { name: "Add transaction" }).press("Enter");
        await expect(page).toHaveURL(/\/finances\/transactions\/new/);
    });

    test("validates the form before creating an application", async ({ page }) => {
        await gotoApplications(page);
        const form = await openApplicationForm(page);

        await page.getByRole("button", { name: "Add application" }).click();

        await expect(form.getByText("Enter a position.")).toBeVisible();
        await expect(form.getByText("Enter a company.")).toBeVisible();
        await expect(form.getByText("Enter a valid http or https link.")).toBeVisible();

        await form.getByLabel("Position").fill("Product Engineer");
        await form.getByLabel("Company").fill("Acme");
        await form.getByLabel("Job listing link").fill("not-a-url");
        await page.getByRole("button", { name: "Add application" }).click();

        await expect(form.getByText("Enter a valid http or https link.")).toBeVisible();
    });

    test("creates a saved application and shows it on the board", async ({ page }) => {
        const company = uniqueCompany("Create");
        const position = "Senior Frontend Engineer";
        const link = "https://example.com/jobs/e2e-create";
        const notes = "Created by the E2E suite.";

        try {
            await createApplication(page, { position, company, link, notes });

            const card = applicationCard(page, company);
            await expect(card).toHaveAttribute("data-status", "saved");
            await expect(card.getByText(position)).toBeVisible();
            await expect(card.getByText(notes)).toBeVisible();
            await expect(card.getByText(DATE_TEXT)).toHaveCount(0);
            await openApplicationMenu(page, company);
            await expect(page.getByRole("menuitem", { name: "View job listing" })).toHaveAttribute(
                "href",
                link,
            );
            await page.keyboard.press("Escape");

            const form = page.locator("form:visible");
            await expect(form.getByLabel("Position")).toHaveValue("");
            await expect(form.getByLabel("Company")).toHaveValue("");
            await expect(form.getByLabel("Job listing link")).toHaveValue("");
            await expect(form.getByLabel("Notes")).toHaveValue("");

            await page.reload();
            await waitForHydration(page);

            await expect(applicationCard(page, company)).toHaveAttribute("data-status", "saved");
        } finally {
            await deleteApplicationFixtures(page, company);
        }
    });

    test("filters each lane independently by company or position", async ({ page }) => {
        const savedCompany = uniqueCompany("Search Alpha");
        const otherSavedCompany = uniqueCompany("Search Beta");
        const appliedCompany = uniqueCompany("Search Applied");
        const sharedPosition = "Platform Reliability Engineer";

        try {
            await gotoApplications(page);
            await addApplication(page, { position: sharedPosition, company: savedCompany });
            await addApplication(page, {
                position: "Product Designer",
                company: otherSavedCompany,
            });
            await addApplication(page, { position: sharedPosition, company: appliedCompany });
            await changeApplicationStatus(page, appliedCompany, "applied");

            const savedSearch = page.getByLabel("Search Saved applications");

            await savedSearch.fill(savedCompany);
            await expect(applicationCard(page, savedCompany)).toBeVisible();
            await expect(applicationCard(page, otherSavedCompany)).toHaveCount(0);
            await expect(applicationCard(page, appliedCompany)).toBeVisible();

            await savedSearch.fill(sharedPosition);
            await expect(applicationCard(page, savedCompany)).toBeVisible();
            await expect(applicationCard(page, otherSavedCompany)).toHaveCount(0);

            await savedSearch.fill("no-such-application");
            await expect(page.getByText("No matches")).toBeVisible();
            await expect(applicationCard(page, appliedCompany)).toBeVisible();

            await page.getByRole("button", { name: "Clear search" }).click();
            await expect(applicationCard(page, otherSavedCompany)).toBeVisible();
        } finally {
            await deleteApplicationFixtures(page, savedCompany, otherSavedCompany, appliedCompany);
        }
    });

    test("moves an application between Saved and Applied with its applied date", async ({
        page,
    }) => {
        const company = uniqueCompany("Status");

        try {
            await createApplication(page, { position: "Backend Engineer", company });

            const savedCard = applicationCard(page, company);
            await expect(savedCard).toHaveAttribute("data-status", "saved");
            await expect(savedCard.getByText(DATE_TEXT)).toHaveCount(0);

            await changeApplicationStatus(page, company, "applied");

            const appliedCard = applicationCard(page, company);
            await expect(appliedCard).toHaveAttribute("data-status", "applied");
            await expect(appliedCard.getByText(DATE_TEXT)).toBeVisible();

            await page.reload();
            await waitForHydration(page);

            const persistedCard = applicationCard(page, company);
            await expect(persistedCard).toHaveAttribute("data-status", "applied");
            await expect(persistedCard.getByText(DATE_TEXT)).toBeVisible();

            await changeApplicationStatus(page, company, "saved");

            const revertedCard = applicationCard(page, company);
            await expect(revertedCard).toHaveAttribute("data-status", "saved");
            await expect(revertedCard.getByText(DATE_TEXT)).toHaveCount(0);

            await page.reload();
            await waitForHydration(page);

            await expect(applicationCard(page, company)).toHaveAttribute("data-status", "saved");
            await expect(applicationCard(page, company).getByText(DATE_TEXT)).toHaveCount(0);
        } finally {
            await deleteApplicationFixtures(page, company);
        }
    });

    test("hides an application moved to a terminal status", async ({ page }) => {
        const company = uniqueCompany("Terminal");

        try {
            await createApplication(page, { position: "Engineering Manager", company });

            await changeApplicationStatus(page, company, "offer");
            await expect(applicationCard(page, company)).toHaveCount(0);

            await page.reload();
            await waitForHydration(page);

            await expect(applicationCard(page, company)).toHaveCount(0);
        } finally {
            await deleteApplicationFixtures(page, company);
        }
    });

    test("shows terminal applications on the closed page", async ({ page }) => {
        const company = uniqueCompany("Closed");
        const position = "Platform Engineer";
        const link = "https://example.com/jobs/e2e-closed";

        try {
            await createApplication(page, { position, company, link, notes: "Recruiter contact." });

            await changeApplicationStatus(page, company, "offer");
            await expect(applicationCard(page, company)).toHaveCount(0);

            await gotoClosed(page);

            const row = applicationCard(page, company);
            await expect(row).toHaveAttribute("data-status", "offer");
            await expect(row.getByText(position)).toBeVisible();
            await expect(row.getByText("Applied", { exact: false })).toBeVisible();
            await expect(row.getByText(/^Closed \d{2}\//)).toBeVisible();
            await openApplicationMenu(page, company);
            await expect(page.getByRole("menuitem", { name: "View job listing" })).toHaveAttribute(
                "href",
                link,
            );
            await page.keyboard.press("Escape");

            await page.reload();
            await waitForHydration(page);

            await expect(applicationCard(page, company)).toHaveAttribute("data-status", "offer");
        } finally {
            await deleteApplicationFixtures(page, company);
        }
    });

    test("filters, searches, and sorts the closed list", async ({ page }) => {
        const offerCompany = uniqueCompany("Closed Gamma");
        const rejectedCompany = uniqueCompany("Closed Alpha");
        const withdrawnCompany = uniqueCompany("Closed Beta");
        const sharedPosition = "Product Engineer";
        const notesToken = uniqueCompany("Notes");

        try {
            await createApplication(page, { position: sharedPosition, company: offerCompany });
            await createApplication(page, {
                position: "Data Analyst",
                company: rejectedCompany,
                notes: notesToken,
            });
            await createApplication(page, { position: "UI Engineer", company: withdrawnCompany });
            await changeApplicationStatus(page, offerCompany, "offer");
            await changeApplicationStatus(page, rejectedCompany, "rejected");
            await changeApplicationStatus(page, withdrawnCompany, "withdrawn");

            await gotoClosed(page);

            await filterClosed(page, "offer");
            await expect(applicationCard(page, offerCompany)).toBeVisible();
            await expect(applicationCard(page, rejectedCompany)).toHaveCount(0);
            await expect(applicationCard(page, withdrawnCompany)).toHaveCount(0);

            await page.getByRole("tab", { name: "All", exact: true }).click();
            await expect(applicationCard(page, rejectedCompany)).toBeVisible();
            await expect(applicationCard(page, withdrawnCompany)).toBeVisible();

            const search = page.getByLabel("Search closed applications");
            await search.fill(sharedPosition);
            await expect(applicationCard(page, offerCompany)).toBeVisible();
            await expect(applicationCard(page, rejectedCompany)).toHaveCount(0);

            await search.fill(notesToken);
            await expect(applicationCard(page, rejectedCompany)).toBeVisible();
            await expect(applicationCard(page, offerCompany)).toHaveCount(0);

            await search.fill("no-such-application");
            await expect(page.getByText("No matches")).toBeVisible();

            await page.getByRole("button", { name: "Clear search" }).click();
            await expect(applicationCard(page, rejectedCompany)).toBeVisible();

            await sortClosed(page, "Company A-Z");

            const order = await page.locator("[data-application-id]").allInnerTexts();
            const alphaIndex = order.findIndex((text) => text.includes(rejectedCompany));
            const betaIndex = order.findIndex((text) => text.includes(withdrawnCompany));
            const gammaIndex = order.findIndex((text) => text.includes(offerCompany));
            expect(alphaIndex).toBeGreaterThanOrEqual(0);
            expect(betaIndex).toBeGreaterThan(alphaIndex);
            expect(gammaIndex).toBeGreaterThan(betaIndex);
        } finally {
            await deleteApplicationFixtures(page, offerCompany, rejectedCompany, withdrawnCompany);
        }
    });

    test("reopens a closed application back to Applied from the closed page", async ({ page }) => {
        const company = uniqueCompany("Closed Reopen");

        try {
            await createApplication(page, { position: "Operations Engineer", company });
            await changeApplicationStatus(page, company, "rejected");

            await gotoClosed(page);
            await expect(applicationCard(page, company)).toHaveAttribute("data-status", "rejected");

            await changeApplicationStatus(page, company, "applied");
            await expect(applicationCard(page, company)).toHaveCount(0);

            await gotoApplications(page);
            await expect(applicationCard(page, company)).toHaveAttribute("data-status", "applied");
        } finally {
            await deleteApplicationFixtures(page, company);
        }
    });

    test("lands on the active view after creating from the closed view", async ({ page }) => {
        const company = uniqueCompany("Closed Create");
        const position = "Front End Engineer";

        try {
            await gotoApplications(page);
            await gotoClosed(page);

            const form = await openApplicationForm(page);
            await form.getByLabel("Position").fill(position);
            await form.getByLabel("Company").fill(company);
            await form.getByLabel("Job listing link").fill("https://example.com/jobs/e2e-closed");

            await page.getByRole("button", { name: "Add application" }).click();

            await page.waitForURL(/\/applications\/?$/);
            const card = applicationCard(page, company);
            await expect(card).toHaveAttribute("data-status", "saved");
            await expect(card.getByText(position)).toBeVisible();
        } finally {
            await deleteApplicationFixtures(page, company);
        }
    });

    test("edits an application from the detail page", async ({ page }) => {
        const originalCompany = uniqueCompany("Detail");
        const updatedCompany = uniqueCompany("Detail Updated");
        const originalPosition = "Data Engineer";
        const updatedPosition = "Staff Data Engineer";
        const updatedNotes = "Updated from the detail page.";

        try {
            await createApplication(page, { position: originalPosition, company: originalCompany });
            await openApplicationDetail(page, originalCompany);

            await expect(
                page.getByRole("heading", { name: "Edit application", level: 1 }),
            ).toBeVisible();

            await page.getByLabel("Position").fill(updatedPosition);
            await page.getByLabel("Company").fill(updatedCompany);
            await page.getByLabel("Notes").fill(updatedNotes);

            const saveButton = page.getByRole("button", { name: "Save changes" });

            await Promise.all([
                page.waitForResponse(
                    (response) => response.request().method() === "POST" && response.ok(),
                ),
                saveButton.click(),
            ]);

            await expect(page).toHaveURL(/\/applications\/?$/, { timeout: 15000 });

            const card = applicationCard(page, updatedCompany);
            await expect(card).toBeVisible();
            await expect(card.getByText(updatedPosition)).toBeVisible();
            await expect(card.getByText(updatedNotes)).toBeVisible();

            await page.reload();
            await waitForHydration(page);

            await expect(
                applicationCard(page, updatedCompany).getByText(updatedNotes),
            ).toBeVisible();
        } finally {
            await deleteApplicationFixtures(page, originalCompany, updatedCompany);
        }
    });

    test("returns to the previous closed view after saving an application", async ({ page }) => {
        const company = uniqueCompany("Closed Edit");
        const updatedNotes = "Updated from the closed view.";

        try {
            await createApplication(page, { position: "Platform Engineer", company });
            await changeApplicationStatus(page, company, "rejected");

            await gotoClosed(page);
            await openApplicationDetail(page, company);
            await expect(
                page.getByRole("heading", { name: "Edit application", level: 1 }),
            ).toBeVisible();

            await page.getByLabel("Notes").fill(updatedNotes);
            await page.getByRole("button", { name: "Save changes" }).click();

            await expect(page).toHaveURL(/\/applications\?view=closed$/, { timeout: 15000 });

            const card = applicationCard(page, company);
            await expect(card).toBeVisible();
            await expect(card.getByText(updatedNotes)).toBeVisible();
        } finally {
            await deleteApplicationFixtures(page, company);
        }
    });

    test("deletes an application from the board menu", async ({ page }) => {
        const company = uniqueCompany("Board Delete");

        try {
            await createApplication(page, { position: "QA Engineer", company });
            await deleteApplicationFromBoard(page, company);

            await page.reload();
            await waitForHydration(page);

            await expect(applicationCard(page, company)).toHaveCount(0);
        } finally {
            await deleteApplicationFixtures(page, company);
        }
    });

    test("deletes an application from the detail page", async ({ page }) => {
        const company = uniqueCompany("Detail Delete");

        try {
            await createApplication(page, { position: "Site Reliability Engineer", company });
            await deleteApplicationFromDetail(page, company);

            await page.reload();
            await waitForHydration(page);

            await expect(applicationCard(page, company)).toHaveCount(0);
        } finally {
            await deleteApplicationFixtures(page, company);
        }
    });

    test("mobile creation returns to the board and opens the saved application", async ({
        page,
    }) => {
        const company = uniqueCompany("Mobile");
        await page.setViewportSize({ width: 390, height: 844 });
        try {
            await createApplication(page, { position: "Mobile Engineer", company });
            await openApplicationDetail(page, company);
            await expect(page.getByLabel("Company")).toHaveValue(company);
            await page.getByRole("button", { name: "Cancel" }).click();
            await expect(page).toHaveURL(/\/applications\/?$/);
        } finally {
            await deleteApplicationFixtures(page, company);
        }
    });

    test("creates an application through the tablet dialog", async ({ page }) => {
        const company = uniqueCompany("Dialog");
        const position = "Mobile Engineer";

        try {
            await page.setViewportSize({ width: 900, height: 900 });
            await gotoApplications(page);

            await page.getByRole("button", { name: "New application" }).click();

            const dialog = page.getByRole("dialog");
            await expect(dialog).toBeVisible();

            await dialog.getByLabel("Position").fill(position);
            await dialog.getByLabel("Company").fill(company);
            await dialog.getByLabel("Job listing link").fill("https://example.com/jobs/e2e-dialog");
            await dialog.getByRole("button", { name: "Add application" }).click();

            await expect(dialog).not.toBeVisible();
            await expect(applicationCard(page, company).getByText(position)).toBeVisible();
        } finally {
            await deleteApplicationFixtures(page, company);
        }
    });
});
