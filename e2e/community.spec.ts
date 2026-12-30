import { test, expect } from "@playwright/test";
test("visitors filter and save relevant projects, with persistence", async ({ page }) => {
  await page.goto("/projects");
  await page.getByRole("button", { name: "Writing", exact: true }).click();
  await expect(page.getByRole("link", { name: "Find the words for everyday objects.", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Give a neighborhood café its own identity.", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Save Ordinary Goods", exact: true }).click();
  await page.goto("/workspace");
  await page.getByRole("button", { name: "Saved projects", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Find the words for everyday objects." })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Saved projects", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Find the words for everyday objects." })).toBeVisible();
});
test("an example agreement finishes the entire delivery and receipt journey", async ({ page }) => {
  await page.goto("/workspace/morrow");
  await page.getByRole("button", { name: "Accept example agreement", exact: true }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Accept example terms", exact: true }).click();
  const close = page.getByRole("button", { name: "Close dialog", exact: true });
  if (await close.isVisible()) await close.click();
  await expect(page.getByText("Agreement accepted", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Record example deposit", exact: true }).click();
  await page.getByRole("button", { name: "Continue the example", exact: true }).click();
  if (await close.isVisible()) await close.click();
  await page.getByRole("button", { name: "Submit your delivery", exact: true }).click();
  await page.getByLabel("Delivery URL").fill("https://example.com/finished-identity");
  await page.getByRole("button", { name: "Submit example delivery", exact: true }).click();
  if (await close.isVisible()) await close.click();
  await expect(page.getByRole("link", { name: "https://example.com/finished-identity" })).toBeVisible();
  await page.getByRole("button", { name: "Approve example payment", exact: true }).click();
  await page.getByRole("button", { name: "Continue the example", exact: true }).click();
  if (await close.isVisible()) await close.click();
  await page.getByRole("link", { name: "Open work receipt", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Good work, on the record." })).toBeVisible();
  await expect(page.getByText("Local example · No transaction", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("850", { exact: false }).first()).toBeVisible();
});
test("a new example brief preserves its contents across routes and reloads", async ({ page }) => {
  await page.goto("/projects/new");
  await page.getByLabel("What are we making?").fill("An accessible website for our pottery studio");
  await page.getByLabel("Your business or project name").fill("Clay Study");
  await page.getByLabel("A little context").fill("We need a clear, accessible website to present a small collection of handmade pottery.");
  await page.getByLabel("What should the final handover include?").fill("Three responsive pages\nAn accessible contact form");
  await page.getByLabel("Example budget · test tokens").fill("500");
  await page.getByLabel("The skills you’re looking for").fill("React, accessibility");
  await page.getByRole("button", { name: "Create example brief", exact: false }).click();
  await expect(page.getByRole("heading", { name: "An accessible website for our pottery studio" })).toBeVisible();
  await page.reload();
  await expect(page.getByText("An accessible contact form", { exact: true })).toBeVisible();
});
test("mobile navigation works and key screens fit the viewport", async ({ page }) => {
  for (const width of [768, 900]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    await page.locator("h1").waitFor();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `homepage overflow at ${width}px`).toBe(true);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of ["/", "/projects", "/people", "/workspace/morrow", "/live"]) {
    await page.goto(path); await page.locator("h1").waitFor();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `overflow on ${path}`).toBe(true);
  }
  await page.getByRole("button", { name: "Open navigation", exact: true }).click();
  await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Meet the people" }).click();
  await expect(page).toHaveURL(/\/people$/);
});
test("unconfigured live services cannot pretend to accept payments", async ({ page }) => {
  await page.goto("/live");
  await expect(page.getByRole("heading", { name: "Testnet workspace", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Create agreement", exact: true }).click();
  await expect(page.getByRole("button", { name: "Create testnet agreement", exact: false })).toBeDisabled();
});
