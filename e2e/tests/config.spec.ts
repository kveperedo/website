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

    await expect(cliTools.getByRole("button", { name: "Copy prompt" })).toHaveCount(6);

    const commandDisclosures = cliTools.getByRole("button", { name: "Exact commands" });
    await expect(commandDisclosures).toHaveCount(5);

    await commandDisclosures.nth(1).click();
    await expect(cliTools.getByText("chsh -s $(which zsh)")).toBeVisible();

    await commandDisclosures.nth(4).click();
    await expect(cliTools.getByText("wt fresh <branch>")).toBeVisible();
    await expect(
        cliTools.getByText('args.push("--create", "--base", "origin/main");'),
    ).toBeVisible();
});

test("CLI tools includes the OpenCode config setup", async ({ page }) => {
    await gotoAndWaitForHydration(page, "/config");

    const cliTools = page.locator("#cli-tools");

    await expect(cliTools.getByRole("checkbox", { name: /OpenCode config/ })).toBeVisible();
    const repoLink = cliTools.getByRole("link", {
        name: "https://github.com/kveperedo/opencode-config",
        exact: true,
    });
    await expect(repoLink).toHaveAttribute("href", "https://github.com/kveperedo/opencode-config");

    await cliTools.getByRole("button", { name: "Exact commands" }).first().click();

    const commands = cliTools.locator("code", {
        hasText:
            "git clone https://github.com/kveperedo/opencode-config.git ~/repositories/opencode-config",
    });
    await expect(commands).toBeVisible();
    await expect(commands).toContainText("./scripts/install.sh --dry-run");
    await expect(commands).toContainText("./scripts/install.sh --apply");
});
