import { expect, test } from "@playwright/test";

import { gotoAndWaitForHydration } from "../helpers/auth";

test.use({ storageState: { cookies: [], origins: [] } });

test("config page renders the setup tabs", async ({ page }) => {
    await gotoAndWaitForHydration(page, "/config");

    await expect(page).toHaveTitle(/Config \| Kevin Von Erich Peredo/);

    const header = page.getByRole("heading", { name: "Config", level: 1, exact: true });
    await expect(header).toBeVisible();
    const homeLink = page.getByRole("link", { name: "Home", exact: true });
    await expect(homeLink).toHaveAttribute("href", "/");
    await expect(homeLink).not.toHaveAttribute("aria-current", "page");

    const tabs = page.getByRole("tablist", { name: "Setup sections" });
    await expect(tabs.getByRole("tab")).toHaveText(["CLI tools", "Applications"]);
});

test("mobile back link returns to the homepage", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await gotoAndWaitForHydration(page, "/config");

    const parent = page.getByRole("link", { name: "Go back" });
    await expect(parent).toBeVisible();
    await expect(parent).toHaveAttribute("href", "/");
    await parent.click();
    await expect(page).toHaveURL("/");
});

test("config page switches between CLI tools and Applications", async ({ page }) => {
    await gotoAndWaitForHydration(page, "/config");

    await expect(page.locator("#cli-tools")).toBeVisible();

    await page.getByRole("tab", { name: "Applications" }).click();
    await expect(page.locator("#applications")).toBeVisible();
});

test("CLI tools pair copyable prompts with collapsible commands", async ({ page }) => {
    await gotoAndWaitForHydration(page, "/config");

    const cliTools = page.locator("#cli-tools");

    await expect(cliTools.getByRole("button", { name: "Copy prompt" })).toHaveCount(5);

    const commandDisclosures = cliTools.getByRole("button", { name: "Exact commands" });
    await expect(commandDisclosures).toHaveCount(4);

    await commandDisclosures.first().click();
    await expect(cliTools.getByText("chsh -s $(which zsh)")).toBeVisible();

    await commandDisclosures.nth(3).click();
    await expect(cliTools.getByText("wt fresh <branch>")).toBeVisible();
    await expect(
        cliTools.getByText("git fetch origin +refs/heads/main:refs/remotes/origin/main"),
    ).toBeVisible();
});
