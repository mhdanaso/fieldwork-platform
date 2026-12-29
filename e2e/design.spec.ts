import { test, expect } from "@playwright/test";

test("mobile navigation traps focus, closes with Escape, and returns focus to its trigger", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Open navigation", exact: true });
  await trigger.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Find your place." })).toBeVisible();
  for (let index = 0; index < 9; index++) {
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate(element => element.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Meet the people", exact: true }).click();
  await expect(page).toHaveURL(/\/people$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("reduced motion keeps the hero static while example controls still work", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", contrast: "more" });
  await page.goto("/");
  expect(await page.locator(".hero-copy").evaluate(element => getComputedStyle(element).animationName)).toBe("none");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe("auto");
  expect(await page.locator(".header-inner").evaluate(element => getComputedStyle(element).backdropFilter)).toBe("none");
  await page.getByRole("button", { name: "The delivery", exact: false }).click();
  await expect(page.getByRole("heading", { name: "Good work. A clear handover." })).toBeVisible();
  await expect(page.getByRole("button", { name: "The delivery", exact: false })).toHaveAttribute("aria-pressed", "true");
});

test("content and shared navigation fit narrow phones through desktop widths", async ({ page }) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/projects", "/people", "/workspace/morrow", "/live", "/projects/new", "/deploy", "/live/receipt/1"]) {
      await page.goto(path);
      await page.getByRole("heading", { level: 1 }).waitFor();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${path} overflows at ${width}px`).toBe(true);
    }
  }
});
