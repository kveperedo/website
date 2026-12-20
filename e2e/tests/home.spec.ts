import { expect, test } from "@playwright/test";

import { gotoAndWaitForHydration } from "../helpers/auth";

test.use({ storageState: { cookies: [], origins: [] } });

test("missing pages provide a route home", async ({ page }) => {
    const response = await page.goto("/missing-page");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await page.getByRole("link", { name: "Back home" }).click();
    await expect(page).toHaveURL("/");
});

test("homepage motion responds to reduced motion preferences", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoAndWaitForHydration(page, "/");
    const project = page.getByRole("row", { name: "website", exact: true });
    await project.hover();
    await expect(project.locator("svg").last()).toHaveCSS("translate", "none");
    const resume = page.getByRole("link", { name: "View resume" });
    const arrow = resume.locator("svg");
    await resume.hover();
    await expect(arrow).toHaveCSS("transition-duration", "0.18s");
    await expect(arrow).toHaveCSS("translate", "1px -1px");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(arrow).toHaveCSS("translate", "none");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("opacity", "1");
});

test("shared buttons scale during a press and reset on release", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoAndWaitForHydration(page, "/design-system#motion");
    const button = page.getByRole("button", { name: "Try a press" });
    await button.hover();
    await page.mouse.down();
    await expect(button).toHaveCSS("scale", "0.98");
    await page.mouse.up();
    await expect(button).toHaveCSS("scale", "1");
});

test("design system links to live typography and component samples", async ({ page }) => {
    await gotoAndWaitForHydration(page, "/");
    await page.getByRole("link", { name: "Design system" }).click();
    await expect(page).toHaveURL(/\/design-system$/);
    await page.getByRole("link", { name: /Typography/ }).click();
    await expect(page).toHaveURL(/#type$/);
    await page.getByRole("textbox", { name: "Typography sample" }).fill("Preview text");
    await expect(page.getByText("Preview text", { exact: true })).toHaveCount(3);
    await page.getByRole("button", { name: /^outline$/i }).click();
    await expect(page.getByText("Pressed: outline")).toBeVisible();
});

test("design system previews connected controls and themed overlays", async ({ page }) => {
    await gotoAndWaitForHydration(page, "/design-system");
    const group = page.locator('[data-slot="card-group"]');
    await expect(group).toHaveCSS("gap", "1px");
    const sections = group.locator('[data-slot="card"]');
    await expect(sections).toHaveCount(3);
    for (const section of await sections.all()) {
        await expect(section).toHaveCSS("border-radius", "6px");
        await expect(section).toHaveCSS("border-width", "0px");
    }
    const period = page.getByLabel("Preview period");
    await expect(period.getByText("Week")).toHaveCSS("border-radius", "0px");
    await expect(period.getByText("Day")).toHaveCSS("border-top-left-radius", "4px");
    await page.getByRole("button", { name: "Open dialog" }).click();
    await expect(page.getByRole("dialog", { name: "Dialog preview" })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Preview date" }).click();
    await expect(page.getByRole("grid")).toBeVisible();
});

test("homepage has the expected title", async ({ page }) => {
    await gotoAndWaitForHydration(page, "/");

    await expect(page).toHaveTitle(/Kevin Von Erich Peredo/);
});

test("homepage introduces Kevin and his work", async ({ page }) => {
    await gotoAndWaitForHydration(page, "/");

    await expect(
        page.getByRole("heading", { level: 1, name: "Kevin Von Erich Peredo." }),
    ).toBeVisible();
    const introduction = page.locator("#intro p");
    await expect(introduction).toContainText(
        "I'm a software engineer at Lexagle, based in the Philippines.",
    );
    await expect(page.getByRole("link", { name: "Lexagle" })).toHaveAttribute(
        "href",
        "https://www.lexagle.com/",
    );
});

test("homepage has functional navigation links", async ({ page }) => {
    await gotoAndWaitForHydration(page, "/");

    await expect(page.getByRole("link", { name: /Explore my setup/ })).toHaveAttribute(
        "href",
        "/config",
    );
    await expect(page.getByRole("link", { name: "Login" })).toHaveCount(0);
});

test("homepage contact links point to the right destinations", async ({ page }) => {
    await gotoAndWaitForHydration(page, "/");

    const footer = page.locator("footer");

    const email = footer.getByLabel("Email link");
    await expect(email).toHaveAttribute("href", "mailto:contact@kevinperedo.com");
    await expect(email).toHaveAttribute("target", "_blank");
    await expect(email).toHaveAttribute("rel", "noreferrer");

    const github = footer.getByLabel("Github link");
    await expect(github).toHaveAttribute("href", "https://github.com/kveperedo");
    await expect(github).toHaveAttribute("target", "_blank");
    await expect(github).toHaveAttribute("rel", "noreferrer");

    const linkedin = footer.getByLabel("LinkedIn link");
    await expect(linkedin).toHaveAttribute("href", "https://www.linkedin.com/in/kveperedo/");
    await expect(linkedin).toHaveAttribute("target", "_blank");
    await expect(linkedin).toHaveAttribute("rel", "noreferrer");
});

test("homepage resume button opens the resume in a new tab", async ({ page }) => {
    await gotoAndWaitForHydration(page, "/");

    const resume = page.getByRole("link", { name: "View resume" });
    await expect(resume).toHaveAttribute("href", "/resume.pdf");
    await expect(resume).toHaveAttribute("target", "_blank");
    await expect(resume).toHaveAttribute("rel", /noopener|noreferrer/);
});

test("homepage renders all main sections", async ({ page }) => {
    await gotoAndWaitForHydration(page, "/");

    await expect(page.locator("#intro")).toBeVisible();
    await expect(page.locator("#projects")).toBeVisible();
    await expect(page.getByRole("row", { name: "website", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "A little more me" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Explore my setup/ })).toHaveAttribute(
        "href",
        "/config",
    );
    await expect(page.getByRole("link", { name: /Listen on Spotify/ })).toHaveAttribute(
        "href",
        "https://open.spotify.com/playlist/1dMyVcy0SHoYBWkT1APhuL",
    );
});

test("website project opens its GitHub repository", async ({ page }) => {
    await gotoAndWaitForHydration(page, "/");

    const popupPromise = page.waitForEvent("popup");
    await page.getByRole("row", { name: "website", exact: true }).click();
    const popup = await popupPromise;
    await expect(popup).toHaveURL("https://github.com/kveperedo/website");
});
