import { test, expect, type Page } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";

const env = existsSync(".env.local") ? readFileSync(".env.local", "utf8") : "";
const value = (name: string) => process.env[name] || env.match(new RegExp(`^${name}\\s*=\\s*["']?([^\\s"']+)`, "m"))?.[1];
const origin = value("NEXT_PUBLIC_SUPABASE_URL") ? new URL(value("NEXT_PUBLIC_SUPABASE_URL")!).origin : "";
const owner = "00000000-0000-4000-8000-000000000001";
const professional = "00000000-0000-4000-8000-000000000002";
const briefId = "00000000-0000-4000-8000-000000000010";
const address = "0x1000000000000000000000000000000000000001";
const title = "A project for isolated conversation checks";

async function chatFixture(page: Page, options: { reject?: boolean; missing?: boolean; professional?: boolean; rejectLogout?: boolean } = {}) {
  const userId = options.professional ? professional : owner;
  const subject = `web3:ethereum:${address}`;
  const user = { id: userId, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z", identities: [{ id: subject, identity_id: userId, user_id: userId, provider: "web3", identity_data: { sub: subject } }] };
  const session = { user, access_token: `${Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url")}.${Buffer.from(JSON.stringify({ sub: userId, aud: "authenticated", exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url")}.fixture`, refresh_token: "not-a-real-token", token_type: "bearer", expires_at: Math.floor(Date.now() / 1000) + 3600 };
  const brief = { id: briefId, owner_id: owner, title, description: "A sufficiently detailed description for this isolated project and its acceptance criteria.", category: "Development", amount: 100, skills: ["React"], status: "selected", selected_user_id: professional };
  const application = { id: "00000000-0000-4000-8000-000000000020", brief_id: briefId, member_id: professional, introduction: "An isolated application for the project conversation checks.", proposed_wallet: "0x2000000000000000000000000000000000000002", status: "selected", created_at: "2026-12-29T10:00:00Z" };
  let signedOut = false;
  const sent: Record<string, unknown>[] = [];
  const messages = [{ id: "00000000-0000-4000-8000-000000000030", sender_id: professional, body: "Can we confirm the handover format?", created_at: "2026-12-29T10:01:00Z" }];
  await page.addInitScript(({ key, session }) => { localStorage.setItem(key, JSON.stringify(session)); localStorage.setItem("fieldwork:theme", "dark"); }, { key: `sb-${new URL(origin).hostname.split(".")[0]}-auth-token`, session });
  await page.route(`${origin}/**`, async route => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    if (method === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } });
    if (url.pathname === "/auth/v1/logout") { if (options.rejectLogout) return route.fulfill({ status: 500, json: { message: "Isolated sign-out rejection" } }); signedOut = true; return route.fulfill({ json: {} }); }
    if (url.pathname === "/auth/v1/user") return route.fulfill({ status: signedOut ? 401 : 200, json: signedOut ? { message: "No session" } : user });
    if (url.pathname === "/rest/v1/briefs" && method === "GET") return route.fulfill({ json: [brief] });
    if (url.pathname === "/rest/v1/profiles" && method === "GET") return route.fulfill({ json: [{ id: professional, display_name: "Test professional", bio: "An isolated profile", skills: ["React"], portfolio_url: "", availability: "Open to a good project" }, { id: owner, display_name: "Test client", bio: "", skills: [], portfolio_url: "", availability: "Open to a good project" }] });
    if (url.pathname === "/rest/v1/work_requests" && method === "GET") return route.fulfill({ json: signedOut ? [] : [application] });
    if (url.pathname === "/rest/v1/brief_messages") {
      if (options.missing) return route.fulfill({ status: 404, json: { code: "PGRST205", message: "Fixture table unavailable" } });
      if (method === "GET") return route.fulfill({ json: [...messages].reverse() });
      if (method === "POST") {
        const body = route.request().postDataJSON(); sent.push(body);
        if (options.reject) return route.fulfill({ status: 403, json: { code: "42501", message: "Fixture rejected" } });
        const message = { id: "00000000-0000-4000-8000-000000000031", sender_id: userId, body: body.body, created_at: "2026-12-29T10:02:00Z" };
        messages.push(message); return route.fulfill({ status: 201, json: message });
      }
    }
    return route.fulfill({ status: 500, json: { message: "Unexpected fixture request" } });
  });
  // All signed-in and message data are intercepted; no wallet or live write is used.
  await page.goto("/live");
  await expect(page.locator(".community-account")).toContainText(address);
  return { sent };
}

test.beforeEach(({ baseURL }) => {
  test.skip(!/^http:\/\/(127\.0\.0\.1|localhost):/.test(baseURL || ""), "Only run isolated UI fixtures locally.");
});

test("theme follows system preference, persists a choice, and updates native controls", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Switch to light theme", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Switch to dark theme", exact: true }).click();
  await page.getByRole("link", { name: "Sign in with wallet", exact: true }).click();
  await expect(page).toHaveURL(/\/live#wallet-access$/);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await page.locator("html").evaluate(element => getComputedStyle(element).colorScheme)).toBe("dark");
  const colors = await page.locator(".workspace-section-nav button:not(.active)").first().evaluate(element => ({ text: getComputedStyle(element).color, background: getComputedStyle(element).backgroundColor }));
  expect(colors.background).toBe("rgba(0, 0, 0, 0)");
});

test("visitors can preview the project without signing in and the chat explains account access", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "The delivery", exact: false }).click();
  await expect(page.getByRole("heading", { name: "Good work. A clear handover.", exact: true })).toBeVisible();
  await page.goto("/live");
  await page.getByRole("button", { name: "Open private messages", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Start with a hello.", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Open private messages", exact: true })).toBeFocused();
});

test("workspace navigation keeps account tools separate and exposes agreement verification on phones", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/live?section=manage");
  await expect(page.getByRole("heading", { name: "Manage agreements", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Open an agreement.", exact: true })).toBeVisible();
  const account = page.locator("#wallet-access");
  const tokens = page.locator("#test-token-access");
  await expect(account.getByRole("button", { name: "Connect a wallet", exact: true })).toBeVisible();
  await expect(tokens.getByRole("heading", { name: "Test tokens", exact: true })).toBeVisible();
  expect(await page.locator(".agreement-reader").evaluate(element => element.getBoundingClientRect().top < document.getElementById("wallet-access")!.getBoundingClientRect().top)).toBe(true);
  await expect(page.getByRole("link", { name: /Payment released/ })).toHaveAttribute("href", /\/live\/receipt\/1$/);
  await expect(page.getByRole("link", { name: /Dispute resolved/ })).toHaveAttribute("href", /\/live\/receipt\/2$/);
  await page.getByRole("link", { name: "Account", exact: true }).click();
  await expect(page).toHaveURL(/#wallet-access$/);
  await page.getByRole("button", { name: "Create agreement", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Create an agreement", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test("an application opens its private conversation and confirms a sent message", async ({ page }) => {
  test.skip(!origin, "Public Supabase configuration is required for interception.");
  const fixture = await chatFixture(page);
  await page.getByRole("button", { name: "Work requests", exact: true }).click();
  await page.getByRole("button", { name: "Message professional", exact: false }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Can we confirm the handover format?", { exact: true })).toBeVisible();
  await dialog.getByLabel("Message Test professional", { exact: true }).fill("Please share the files as SVG and PDF.");
  await dialog.getByRole("button", { name: "Send message", exact: true }).click();
  await expect(dialog.getByText("Message sent.", { exact: true })).toBeVisible();
  await expect(dialog.getByText("Please share the files as SVG and PDF.", { exact: true })).toBeVisible();
  await expect(dialog.getByLabel("Message Test professional", { exact: true })).toHaveValue("");
  expect(fixture.sent).toEqual([{ brief_id: briefId, member_id: professional, sender_id: owner, body: "Please share the files as SVG and PDF." }]);
  await dialog.screenshot({ path: "test-results/chat-dark.png" });
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  for (let index = 0; index < 6; index++) { await page.keyboard.press("Tab"); expect(await dialog.evaluate(element => element.contains(document.activeElement))).toBe(true); }
  await page.setViewportSize({ width: 812, height: 375 });
  await dialog.getByLabel("Message Test professional", { exact: true }).scrollIntoViewIfNeeded();
  await expect(dialog.getByLabel("Message Test professional", { exact: true })).toBeInViewport();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Sign out of community", exact: true }).click();
  await page.getByRole("button", { name: "Open private messages", exact: true }).click();
  await expect(page.getByRole("dialog").getByText("Please share the files as SVG and PDF.", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Start with a hello.", exact: true })).toBeVisible();
});

test("a rejected message preserves its draft and never reports success", async ({ page }) => {
  test.skip(!origin, "Public Supabase configuration is required for interception.");
  await chatFixture(page, { reject: true });
  await page.getByRole("button", { name: "Open private messages", exact: true }).click();
  await page.getByRole("button", { name: /Test professional.*A project for isolated/ }).click();
  const dialog = page.getByRole("dialog");
  const input = dialog.getByLabel("Message Test professional", { exact: true });
  await input.fill("Keep this text after the failed request.");
  await dialog.getByRole("button", { name: "Send message", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("Your message was not confirmed");
  await expect(input).toHaveValue("Keep this text after the failed request.");
  await expect(dialog.getByText("Message sent.", { exact: true })).toHaveCount(0);
});

test("the signed-in navigation opens the profile from an existing workspace tab", async ({ page }) => {
  test.skip(!origin, "Public Supabase configuration is required for interception.");
  await chatFixture(page);
  await page.getByRole("button", { name: "Read & manage", exact: true }).click();
  await page.getByRole("button", { name: "Open account menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Your profile", exact: false }).click();
  await expect(page.getByRole("heading", { name: "A little about you.", exact: true })).toBeVisible();
  await expect(page).toHaveURL(/section=community&view=profile$/);
});

test("the professional can open the client conversation", async ({ page }) => {
  test.skip(!origin, "Public Supabase configuration is required for interception.");
  await chatFixture(page, { professional: true });
  await page.getByRole("button", { name: "Work requests", exact: true }).click();
  await page.getByRole("button", { name: "Message client", exact: false }).click();
  await expect(page.getByRole("dialog").getByLabel("Message Test client", { exact: true })).toBeVisible();
});

test("the account menu can sign out from the homepage", async ({ page }) => {
  test.skip(!origin, "Public Supabase configuration is required for interception.");
  await chatFixture(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Open account menu", exact: true }).click();
  await page.getByRole("menu").screenshot({ path: "test-results/account-menu-dark.png" });
  await page.getByRole("menuitem", { name: "Sign out", exact: true }).click();
  await expect(page.getByRole("link", { name: "Sign in with wallet", exact: true })).toBeVisible();
  await expect(page.getByText("Signed out of Fieldwork.", { exact: true })).toBeVisible();
});

test("unavailable server confirmation still clears the local session and reports the limitation", async ({ page }) => {
  test.skip(!origin, "Public Supabase configuration is required for interception.");
  await chatFixture(page, { rejectLogout: true });
  await page.getByRole("button", { name: "Open account menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Sign out", exact: true }).click();
  await expect(page.getByText("Signed out on this browser. Server confirmation unavailable.", { exact: true })).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole("link", { name: "Sign in with wallet", exact: true })).toBeVisible();
  await expect(page.locator(".community-account")).toHaveCount(0);
  await expect(page.getByText("Signed out of Fieldwork.", { exact: true })).toHaveCount(0);
});

test("missing messaging setup produces a clear unavailable state", async ({ page }) => {
  test.skip(!origin, "Public Supabase configuration is required for interception.");
  await chatFixture(page, { missing: true });
  await page.getByRole("button", { name: "Open private messages", exact: true }).click();
  await page.getByRole("button", { name: /Test professional.*A project for isolated/ }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("Messaging is not enabled for this community yet.");
});

test("both themes fit mobile, tablet, and desktop and retain reduced-motion access", async ({ page }) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const theme of ["light", "dark"]) {
    await page.addInitScript(theme => localStorage.setItem("fieldwork:theme", theme), theme);
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of ["/", "/projects", "/live", "/workspace/morrow"]) {
        await page.goto(route);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${theme} ${route} ${width}`).toBe(true);
      }
    }
  }
  expect(await page.locator(".scroll-progress").evaluate(element => getComputedStyle(element).display)).toBe("none");
});
