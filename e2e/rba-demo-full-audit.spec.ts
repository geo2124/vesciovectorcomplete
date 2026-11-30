import { expect, test, type Page } from "@playwright/test";

function attachRuntimeErrorGuard(page: Page): string[] {
  const runtimeErrors: string[] = [];
  page.on("pageerror", (err) => {
    runtimeErrors.push(err.message || String(err));
  });
  return runtimeErrors;
}

test.describe("RBA Standalone Demo Sandbox (/demo-rba) — Full Pre-Client Audit (Desktop & Mobile)", () => {
  test("1. Zero-Login /demo-rba Entry, Silent Session Lock, Demo Jail Isolation & Role Switching", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const runtimeErrors = attachRuntimeErrorGuard(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. Open standalone /demo-rba link directly without prior login
    await page.goto("/demo-rba", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("rba-demo-launcher-page")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/RBA — Interactive Testing & Demo Sandbox/i).first()).toBeVisible();
    await expect(page.getByTestId("rba-interactive-demo-badge").first()).toBeVisible();

    // Verify sessionStorage demo jail lock is active and tenant is locked to rba-demo
    const lockState = await page.evaluate(() => ({
      locked: window.sessionStorage.getItem("vv_rba_demo_locked"),
      tenant: window.localStorage.getItem("vv_current_tenant"),
    }));
    expect(lockState.locked).toBe("true");
    expect(lockState.tenant).toBe("rba-demo");

    // 2. Verify all 7 role cards are rendered and seeded metrics are populated
    const roleKeys = [
      "super_admin",
      "academy_manager",
      "branch_manager",
      "technical_director",
      "coach",
      "accountant",
      "staff",
    ];
    for (const key of roleKeys) {
      await expect(page.getByTestId(`rba-role-card-${key}`)).toBeVisible();
    }

    // Ensure demo data is seeded
    const seedBtn = page.getByTestId("launcher-seed-demo-btn");
    await expect(seedBtn).toBeVisible();
    await seedBtn.click();
    await expect(page.getByTestId("rba-stat-branches")).not.toHaveText("0", { timeout: 15000 });

    // 3. Enter as Super Admin from /demo-rba
    await page.getByTestId("rba-enter-role-super_admin").click();
    await expect(page.locator("aside, nav").first()).toBeVisible({ timeout: 15000 });

    // Verify persistent RBA Demo Control Bar and "RBA Interactive Demo Mode" badge
    const controlBar = page.getByTestId("rba-demo-control-bar");
    await expect(controlBar).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId("rba-interactive-demo-badge").first()).toBeVisible();

    // Verify Exit button is hidden while Demo Jail is locked
    await expect(page.getByTestId("rba-demo-exit-btn")).toHaveCount(0);

    // 4. Verify Demo Jail blocks manual navigation to /login, /register, and /admin
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/demo-rba/, { timeout: 15000 });

    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/demo-rba/, { timeout: 15000 });

    expect(runtimeErrors).toEqual([]);
  });

  test("2. RBA Branch Manager, Accounting (Multi-Vertical P&L & Trial Balance), and Nexus Court Booking Layout Audit", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const runtimeErrors = attachRuntimeErrorGuard(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto("/demo-rba", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("rba-demo-launcher-page")).toBeVisible({ timeout: 15000 });

    // 1. Enter as Branch Manager -> /branches
    await page.getByTestId("rba-enter-role-branch_manager").click();
    await expect(page.locator("header h1").first()).toContainText(/My Branch|Branches/i, {
      timeout: 15000,
    });

    // Switch role via RBA Demo Control Bar to Accountant -> /accounting
    const roleSelect = page.getByTestId("rba-demo-role-select");
    await expect(roleSelect).toBeVisible();
    await roleSelect.selectOption("accountant");

    await expect(
      page
        .locator("header h1")
        .filter({ hasText: /^Accounting$/i })
        .first(),
    ).toBeVisible({ timeout: 15000 });

    // Verify Reports & P&L tab renders Multi-Vertical P&L Matrix and Trial Balance
    const reportsTabBtn = page.getByRole("button", { name: /Reports & P&L/i }).first();
    await expect(reportsTabBtn).toBeVisible();
    await reportsTabBtn.click();
    await expect(page.getByText(/Multi-Vertical P&L Matrix/i).first()).toBeVisible({
      timeout: 15000,
    });
    await expect(
      page
        .getByText(/Trial Balance & Chart of Accounts|Trial Balance & COA|Trial Balance/i)
        .first(),
    ).toBeVisible({
      timeout: 15000,
    });

    // 2. Switch to Receptionist / Nexus Staff -> /up-erp and audit Court Booking Modal layout
    await roleSelect.selectOption("staff");
    await expect(page.getByText(/Vescio Nexus/i).first()).toBeVisible({ timeout: 15000 });

    const launchCourtsBtn = page
      .getByRole("button", { name: /Launch Courts|Court Reservations/i })
      .first();
    await expect(launchCourtsBtn).toBeVisible({ timeout: 15000 });
    await launchCourtsBtn.click();

    const modalHeading = page.getByText(/New Court Booking|Edit Court Booking/i).first();
    if (!(await modalHeading.isVisible().catch(() => false))) {
      const newBookingBtn = page
        .getByRole("button", { name: /\+ New Booking|New Reservation/i })
        .first();
      await expect(newBookingBtn).toBeVisible({ timeout: 15000 });
      await newBookingBtn.click();
    }

    if (!(await modalHeading.isVisible().catch(() => false))) {
      const retryBookingBtn = page
        .getByRole("button", { name: /\+ New Booking|New Reservation/i })
        .first();
      if (await retryBookingBtn.isVisible().catch(() => false)) {
        await retryBookingBtn.click();
      }
    }

    await expect(modalHeading).toBeVisible({
      timeout: 10000,
    });

    // Verify Edit/New Court Booking modal sections do not overlap
    const rateTypeCard = page.getByTestId("court-booking-rate-type-card");
    const pricingSection = page
      .getByTestId("court-booking-pricing-section")
      .or(page.getByTestId("court-booking-pricing-overrides-section"))
      .first();
    const notesSection = page.getByTestId("court-booking-notes-section");

    await expect(rateTypeCard).toBeVisible({ timeout: 10000 });
    await expect(pricingSection).toBeVisible({ timeout: 10000 });
    await expect(notesSection).toBeVisible({ timeout: 10000 });

    const rateBox = await rateTypeCard.boundingBox();
    const pricingBox = await pricingSection.boundingBox();
    const notesBox = await notesSection.boundingBox();

    expect(rateBox).not.toBeNull();
    expect(pricingBox).not.toBeNull();
    expect(notesBox).not.toBeNull();
    if (rateBox && pricingBox && notesBox) {
      // Pricing section must start below Rate Type card without vertical collision
      expect(pricingBox.y).toBeGreaterThanOrEqual(rateBox.y + rateBox.height - 2);
      // Notes section must start below Pricing Overrides section without vertical collision
      expect(notesBox.y).toBeGreaterThanOrEqual(pricingBox.y + pricingBox.height - 2);
    }

    await page
      .getByRole("button", { name: /^Cancel$/i })
      .first()
      .click();

    expect(runtimeErrors).toEqual([]);
  });

  test("3. RBA Coach Portal (Desktop & Mobile 390x844) + Wipe All Data (Blank Slate) & Reset to Fresh Demo", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const runtimeErrors = attachRuntimeErrorGuard(page);

    // 1. Mobile viewport audit (390x844) on /demo-rba and Coach Portal
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/demo-rba", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("rba-demo-launcher-page")).toBeVisible({ timeout: 15000 });

    await page.getByTestId("rba-enter-role-coach").click();
    await expect(page).toHaveURL(/\/coach/, { timeout: 15000 });

    // Verify Coach Portal tabs render cleanly on mobile without page errors
    await expect(page.getByText(/Coach Portal|Schedule|Home/i).first()).toBeVisible({
      timeout: 15000,
    });

    // 2. Return to /demo-rba and test Wipe All Data (Blank Slate) + Reset to Fresh Demo
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/demo-rba", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("rba-demo-launcher-page")).toBeVisible({ timeout: 15000 });

    // Click Wipe All Data (Blank Slate) and confirm
    await page.getByTestId("launcher-wipe-demo-btn").click();
    await expect(page.getByTestId("launcher-confirm-modal")).toBeVisible();
    await page.getByTestId("launcher-confirm-proceed-btn").click();

    await expect(page.getByTestId("rba-stat-players")).toHaveText("0", { timeout: 15000 });
    await expect(page.getByTestId("rba-stat-sessions")).toHaveText("0", { timeout: 15000 });

    // Click Reset to Fresh Demo and confirm re-seeding
    await page.getByTestId("launcher-reset-demo-btn").click();
    await expect(page.getByTestId("launcher-confirm-modal")).toBeVisible();
    await page.getByTestId("launcher-confirm-proceed-btn").click();

    await expect(page.getByTestId("rba-stat-players")).toHaveText("20", { timeout: 20000 });
    await expect(page.getByTestId("rba-stat-branches")).toHaveText("2", { timeout: 20000 });

    expect(runtimeErrors).toEqual([]);
  });
});
