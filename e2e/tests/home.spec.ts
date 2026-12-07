import { expect, test } from "@playwright/test";

import { gotoAndWaitForHydration } from "../helpers/auth";

test.use({ storageState: { cookies: [], origins: [] } });

test("homepage has the expected title", async ({ page }) => {
    await gotoAndWaitForHydration(page, "/");

    await expect(page).toHaveTitle(/Kevin Von Erich Peredo/);
});

test("homepage introduces Kevin and his work", async ({ page }) => {
    await gotoAndWaitForHydration(page, "/");

    await expect(
        page.getByRole("heading", { name: "Hey, I'm Kevin Von Erich Peredo." }),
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
