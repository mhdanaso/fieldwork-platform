import { test, expect } from "@playwright/test";

test("the folio scenes explain the example and remain keyboard accessible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const preview = page.getByRole("region", { name: "Interactive project preview", exact: true });
  await expect(preview.getByRole("heading", { name: "Something good is brewing.", exact: true })).toBeVisible();
  const agreement = preview.getByRole("button", { name: "The agreement", exact: true });
  await agreement.focus();
  await page.keyboard.press("Enter");
  await expect(agreement).toHaveAttribute("aria-pressed", "true");
  await expect(preview.getByRole("heading", { name: "On the same page, from day one.", exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "The delivery", exact: true }).click();
  await expect(preview.getByRole("heading", { name: "Good work. A clear handover.", exact: true })).toBeVisible();
  await expect(preview).toContainText("Illustrative project · test tokens only");
  await expect(preview.getByRole("link", { name: "Open example", exact: false })).toHaveAttribute("href", "/workspace/morrow");
  expect(await page.locator(".folio-cover-content").evaluate(element => getComputedStyle(element).animationName)).toBe("none");
});

test("the header and all folio scenes fit phone through wide desktop in both themes", async ({ page }) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const theme of ["light", "dark"]) {
    await page.addInitScript(theme => localStorage.setItem("fieldwork:theme", theme), theme);
    for (const width of [320, 375, 768, 901, 1024, 1440, 1728]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);
      for (const name of ["The brief", "The agreement", "The delivery"]) {
        await page.getByRole("button", { name, exact: true }).click();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${theme} ${width} ${name}`).toBe(true);
      }
      const lines = await page.locator(".hero-showcase h1").evaluate(element => element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight));
      expect(lines, `${theme} ${width} headline lines`).toBeLessThan(2.1);
      const actions = page.locator(".header-actions");
      expect(await actions.evaluate(element => element.getBoundingClientRect().right <= innerWidth), `${width} header`).toBe(true);
      if (width <= 600) for (const selector of [".header-actions .theme-toggle", ".header-actions .account-link", ".header-actions .mobile-menu"]) {
        const size = await page.locator(selector).boundingBox();
        expect(size?.width).toBeGreaterThanOrEqual(44);
        expect(size?.height).toBeGreaterThanOrEqual(44);
      }
    }
  }
});
