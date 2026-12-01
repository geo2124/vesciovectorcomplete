import { expect, test } from "@playwright/test";

const LIVE_STAGING_URL = (process.env.LIVE_STAGING_URL || "").trim().replace(/\/+$/, "");

test.describe("Live Staging URL Smoke Audit (Real Firebase Hosting + Real Anonymous Auth + Real Firestore Rules)", () => {
  test.skip(
    !LIVE_STAGING_URL,
    "Skipping live staging smoke test because LIVE_STAGING_URL is not set.",
  );

  test("Verify standalone /demo-rba on live staging URL with zero auth bypass and zero Firestore permission errors", async ({
    page,
  }) => {
    test.setTimeout(120_000);

    const pageErrors: string[] = [];
    const permissionErrors: string[] = [];
    const serverErrors: string[] = [];

    page.on("pageerror", (err) => {
      pageErrors.push(err.message || String(err));
    });

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        if (/permission-denied|Missing or insufficient permissions/i.test(text)) {
          permissionErrors.push(text);
        }
      }
    });

    page.on("response", (res) => {
      if (res.status() >= 500 || (res.status() === 404 && !res.url().includes("favicon"))) {
        serverErrors.push(`${res.status()} ${res.url()}`);
      }
    });

    // 1. Open live staging /demo-rba URL directly
    await page.goto(`${LIVE_STAGING_URL}/demo-rba`, { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("rba-demo-launcher-page")).toBeVisible({ timeout: 25000 });
    await expect(page.getByTestId("rba-interactive-demo-badge").first()).toBeVisible();

    // 2. Click Reset to Fresh Demo (or Seed if fresh) and verify live Firestore writes succeed
    const resetBtn = page.getByTestId("launcher-reset-demo-btn");
    await expect(resetBtn).toBeVisible({ timeout: 15000 });
    await resetBtn.click();
    await expect(page.getByTestId("launcher-confirm-modal")).toBeVisible({ timeout: 10000 });
    await page.getByTestId("launcher-confirm-proceed-btn").click();

    await expect(page.getByTestId("rba-stat-players")).toHaveText("20", { timeout: 30000 });
    await expect(page.getByTestId("rba-stat-branches")).toHaveText("2", { timeout: 30000 });

    // 3. Enter as Super Admin, then switch to Coach and Accountant via RBA Demo Control Bar
    await page.getByTestId("rba-enter-role-super_admin").click();
    const roleSelect = page.getByTestId("rba-demo-role-select");
    await expect(roleSelect).toBeVisible({ timeout: 20000 });

    await roleSelect.selectOption("coach");
    await expect(page).toHaveURL(/\/coach/, { timeout: 20000 });
    await expect(page.getByText(/Coach Portal|Report Issue/i).first()).toBeVisible({
      timeout: 20000,
    });

    await roleSelect.selectOption("accountant");
    await expect(page.getByText(/Accounting/i).first()).toBeVisible({ timeout: 20000 });

    expect(
      permissionErrors,
      `Firestore permission-denied errors on live staging: ${permissionErrors.join(" | ")}`,
    ).toEqual([]);
    expect(
      serverErrors,
      `HTTP 404/500 responses on live staging: ${serverErrors.join(" | ")}`,
    ).toEqual([]);
    expect(pageErrors, `Uncaught pageerrors on live staging: ${pageErrors.join(" | ")}`).toEqual(
      [],
    );
  });
});
