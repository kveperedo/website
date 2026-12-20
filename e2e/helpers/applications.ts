import { expect, type Locator, type Page } from "@playwright/test";

import { gotoAndWaitForHydration, waitForHydration } from "./auth";

const APPLICATIONS_URL = "/applications";
const APPLICATIONS_FIXTURES_URL = "/api/e2e/applications";

export type ApplicationStatus = "saved" | "applied" | "offer" | "rejected" | "withdrawn";

export type ApplicationInput = {
    position: string;
    company: string;
    link?: string;
    notes?: string;
};

const STATUS_LABELS: Record<ApplicationStatus, string> = {
    saved: "Saved",
    applied: "Applied",
    offer: "Offer",
    rejected: "Rejected",
    withdrawn: "Withdrawn",
};

/** A board card or closed row, scoped by the company shown in its heading. */
export const applicationCard = (page: Page, company: string): Locator =>
    page.locator("[data-application-id]").filter({ hasText: company });

export async function gotoApplications(page: Page) {
    await gotoAndWaitForHydration(page, APPLICATIONS_URL);
}

/** Switches to the Closed view on the applications page. */
export async function gotoClosed(page: Page) {
    const closedTab = page.getByRole("tab", { name: "Closed", exact: true });

    // On a slow runner a click that lands right after the hydration marker can be dropped
    // without any navigation, so retry until the tab is actually selected.
    await expect(async () => {
        await closedTab.click();
        await expect(closedTab).toHaveAttribute("aria-selected", "true", { timeout: 2000 });
    }).toPass({ timeout: 20000 });

    await expect(page).toHaveURL(/\/applications\?view=closed$/);
    await waitForHydration(page);
}

/** Clicks a status filter tab on the closed page. */
export async function filterClosed(
    page: Page,
    status: Extract<ApplicationStatus, "offer" | "rejected" | "withdrawn">,
) {
    const label = STATUS_LABELS[status];
    await page.getByRole("tab", { name: label, exact: true }).click();
}

/** Picks a sort order on the closed page. */
export async function sortClosed(page: Page, label: string) {
    await page.getByRole("button", { name: /Sort closed applications/ }).click();
    await page.getByRole("option", { name: label }).click();
}

/** Opens the mobile page, tablet dialog, or desktop panel. */
export async function openApplicationForm(page: Page): Promise<Locator> {
    const isXl = await page.evaluate(() => window.matchMedia("(min-width: 1280px)").matches);

    if (await page.getByRole("link", { name: "New application" }).isVisible()) {
        await page.getByRole("link", { name: "New application" }).click();
        await expect(page).toHaveURL(/\/applications\/new/);
        await waitForHydration(page);
    } else if (!isXl) {
        await page.getByRole("button", { name: "New application" }).click();
    }

    const form = page.locator("form:visible");
    await expect(form).toBeVisible();

    return form;
}

/** Fills and submits the add form on the current applications page. */
export async function addApplication(page: Page, input: ApplicationInput) {
    const form = await openApplicationForm(page);

    await form.getByLabel("Position").fill(input.position);
    await form.getByLabel("Company").fill(input.company);
    await form.getByLabel("Job listing link").fill(input.link ?? "https://example.com/jobs/e2e");

    if (input.notes) {
        await form.getByLabel("Notes").fill(input.notes);
    }

    await page.getByRole("button", { name: "Add application" }).click();
    await expect(applicationCard(page, input.company)).toBeVisible();
}

export async function createApplication(page: Page, input: ApplicationInput) {
    await gotoApplications(page);
    await addApplication(page, input);
}

export async function openApplicationMenu(page: Page, company: string) {
    await applicationCard(page, company)
        .getByRole("button", { name: "Application actions" })
        .click();
}

export async function changeApplicationStatus(
    page: Page,
    company: string,
    status: ApplicationStatus,
) {
    await openApplicationMenu(page, company);

    await Promise.all([
        page.waitForResponse((response) => response.request().method() === "POST" && response.ok()),
        page.getByRole("menuitem", { name: STATUS_LABELS[status] }).click(),
    ]);
}

export async function openApplicationDetail(page: Page, company: string) {
    await applicationCard(page, company).click();
    await page.waitForURL(/\/applications\/[0-9a-f-]{36}\/?$/);
}

async function confirmDeleteDialog(page: Page) {
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();
}

export async function deleteApplicationFromBoard(page: Page, company: string) {
    await openApplicationMenu(page, company);
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await confirmDeleteDialog(page);
    await expect(applicationCard(page, company)).toHaveCount(0);
}

export async function deleteApplicationFromDetail(page: Page, company: string) {
    await openApplicationDetail(page, company);
    await page.getByRole("main").getByRole("button", { name: "Delete", exact: true }).click();
    await confirmDeleteDialog(page);
    await expect(page).toHaveURL(/\/applications\/?$/);
    await expect(applicationCard(page, company)).toHaveCount(0);
}

/** Hard-deletes job applications by company after a test. */
export async function deleteApplicationFixtures(page: Page, ...companies: Array<string>) {
    const response = await page.request.delete(APPLICATIONS_FIXTURES_URL, {
        data: { companies },
    });
    expect(response.status(), await response.text()).toBe(204);
}
