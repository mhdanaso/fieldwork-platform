import { test, expect, type Page } from "@playwright/test";
import { existsSync, readFileSync, mkdirSync } from "node:fs";

// Isolated browser fixtures: every Supabase request is intercepted. These tests
// never sign in to the actual service or create/modify a real community record.
const localEnv = existsSync(".env.local") ? readFileSync(".env.local", "utf8") : "";
const configuredUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || localEnv.match(/^NEXT_PUBLIC_SUPABASE_URL\s*=\s*["']?([^\s"']+)/m)?.[1];
const supabaseOrigin = configuredUrl ? new URL(configuredUrl).origin : "";
const userId = "00000000-0000-4000-8000-000000000001";
const user = { id: userId, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {}, identities: [], created_at: "2026-01-01T00:00:00Z" };
const fixtureProfile = { id: userId, display_name: "Fieldwork QA", bio: "A fictional profile for isolated interface checks.", skills: ["Design", "Typography"], portfolio_url: "https://example.com/portfolio", availability: "Open to a good project" };

async function mockCommunity(page: Page, options: { existing?: boolean; fail?: boolean; delayed?: boolean } = {}) {
  let profile = options.existing ? { ...fixtureProfile } : null;
  let writes = 0;
  let release = () => {};
  const gate = new Promise<void>(resolve => { release = resolve; });
  const session = {
    access_token: `${Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url")}.${Buffer.from(JSON.stringify({ sub: userId, aud: "authenticated", exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url")}.test-fixture`,
    refresh_token: "isolated-ui-fixture-not-a-real-credential",
    token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user
  };
  const storageKey = `sb-${new URL(supabaseOrigin).hostname.split(".")[0]}-auth-token`;
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)), { key: storageKey, value: session });
  await page.route(`${supabaseOrigin}/**`, async route => {
    const path = new URL(route.request().url()).pathname;
    const method = route.request().method();
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST,OPTIONS" };
    if (method === "OPTIONS") return route.fulfill({ status: 204, headers });
    if (path === "/auth/v1/user") return route.fulfill({ json: user, headers });
    if (path === "/rest/v1/profiles") {
      if (method === "POST") {
        writes++;
        if (options.delayed) await gate;
        if (options.fail) return route.fulfill({ status: 500, json: { message: "Database temporarily unavailable", code: "XX000", details: null, hint: null }, headers });
        const payload = route.request().postDataJSON();
        profile = Array.isArray(payload) ? payload[0] : payload;
        return route.fulfill({ status: 201, json: profile, headers });
      }
      return route.fulfill({ json: profile ? [profile] : [], headers });
    }
    if (path === "/rest/v1/briefs" || path === "/rest/v1/work_requests") return route.fulfill({ json: [], headers });
    // Fail closed: no unexpected fixture request is sent to a real service.
    return route.fulfill({ status: 500, json: { message: "Unexpected request in isolated profile test" }, headers });
  });
  await page.goto("/live");
  await expect(page.getByRole("button", { name: "Sign out of community", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Live community", exact: true }).click();
  await page.getByRole("button", { name: "Your profile", exact: true }).click();
  return { writes: () => writes, release };
}

test.describe("Profile save feedback", () => {
  test.beforeEach(({ baseURL }) => {
    test.skip(!supabaseOrigin, "Local Supabase configuration is required to exercise the real component with intercepted requests.");
    test.skip(!baseURL?.startsWith("http://127.0.0.1:") && !baseURL?.startsWith("http://localhost:"), "Synthetic authentication is only used against the local app.");
  });

  test("first save shows pending feedback, confirms the returned row, and opens the public profile", async ({ page }) => {
    const fixture = await mockCommunity(page, { delayed: true });
    const form = page.locator(".profile-editor");
    await page.getByLabel("Display name", { exact: true }).fill(fixtureProfile.display_name);
    await page.getByLabel("What do you do?", { exact: true }).fill(fixtureProfile.bio);
    await page.getByLabel("Skills · separated by commas", { exact: true }).fill("Design, Typography");
    await page.getByRole("button", { name: "Save public profile", exact: true }).click();
    await expect(page.getByRole("button", { name: "Saving profile…", exact: true })).toBeDisabled();
    await expect.poll(fixture.writes).toBe(1);
    fixture.release();
    await expect(form.getByRole("status")).toContainText("Your profile is saved.");
    await expect(form.getByRole("status")).toBeFocused();
    await expect(page.locator(".skip-link")).not.toBeInViewport();
    await expect(page.getByRole("button", { name: "Profile saved", exact: true })).toBeVisible();
    mkdirSync("docs/screenshots", { recursive: true });
    await form.getByRole("status").screenshot({ path: "docs/screenshots/profile-save-feedback.png" });
    await page.getByRole("button", { name: "View profile in community", exact: true }).click();
    await expect(page.getByRole("heading", { name: fixtureProfile.display_name, exact: true })).toBeVisible();
    await expect(page.locator(`#member-${userId}`)).toBeFocused();
    await page.getByRole("button", { name: "Your profile", exact: true }).click();
    await expect(page.getByLabel("What do you do?", { exact: true })).toHaveValue(fixtureProfile.bio);
  });

  test("a rejected save keeps entered values and shows an error beside the submit button", async ({ page }) => {
    const fixture = await mockCommunity(page, { existing: true, fail: true });
    const editedBio = "An updated introduction that should survive a failed save.";
    await expect(page.getByLabel("Display name", { exact: true })).toHaveValue(fixtureProfile.display_name);
    await page.getByLabel("What do you do?", { exact: true }).fill(editedBio);
    await page.getByRole("button", { name: "Save public profile", exact: true }).click();
    const form = page.locator(".profile-editor");
    await expect(form.getByRole("alert")).toContainText("Your profile wasn’t saved.");
    await expect(form.getByRole("alert")).toContainText("Database temporarily unavailable");
    await expect(form.getByRole("alert")).toBeFocused();
    await expect(page.getByLabel("What do you do?", { exact: true })).toHaveValue(editedBio);
    await expect(page.getByRole("button", { name: "Save public profile", exact: true })).toBeEnabled();
    await expect(form.getByRole("status")).toHaveCount(0);
    expect(fixture.writes()).toBe(1);
  });
});
