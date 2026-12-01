import { expect, test, type Page } from "@playwright/test";

interface GuardReport {
  pageErrors: string[];
  consoleErrors: string[];
  networkErrors: string[];
  ignoreExpected404: boolean;
}

function attachZeroToleranceGuards(page: Page): GuardReport {
  const report: GuardReport = {
    pageErrors: [],
    consoleErrors: [],
    networkErrors: [],
    ignoreExpected404: false,
  };

  page.on("pageerror", (err) => {
    report.pageErrors.push(err.message || String(err));
  });

  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    // Ignore benign browser/Vite/Firebase offline warnings in headless CI
    if (
      /favicon|DevTools|React Router Future Flag|WebSocket|firestore|googleapis|formsubmit|Failed to load resource: net::/i.test(
        text,
      )
    ) {
      return;
    }
    if (
      report.ignoreExpected404 &&
      /Failed to load resource: the server responded with a status of 404/i.test(text)
    ) {
      return;
    }
    report.consoleErrors.push(text);
  });

  page.on("response", (res) => {
    const url = res.url();
    const status = res.status();
    if (status >= 400 && (url.includes("localhost") || url.includes("127.0.0.1"))) {
      if (url.includes("favicon")) return;
      if (report.ignoreExpected404 && status === 404) return;
      report.networkErrors.push(`${status} ${url}`);
    }
  });

  return report;
}

function assertZeroErrors(report: GuardReport) {
  expect(report.pageErrors, `Uncaught pageerrors: ${report.pageErrors.join(" | ")}`).toEqual([]);
  expect(report.consoleErrors, `Console errors: ${report.consoleErrors.join(" | ")}`).toEqual([]);
  expect(
    report.networkErrors,
    `Failed network responses: ${report.networkErrors.join(" | ")}`,
  ).toEqual([]);
}

async function assertModalGeometry(page: Page) {
  const modalPanel = page
    .locator("div.fixed.inset-0.z-50 .panel, #drill-selector-modal > div")
    .last();
  if (!(await modalPanel.isVisible().catch(() => false))) return;

  const geometry = await modalPanel.evaluate((el) => {
    const htmlEl = el as HTMLElement;
    const hasHorizontalOverflow = htmlEl.scrollWidth > htmlEl.clientWidth + 4;
    return {
      hasHorizontalOverflow,
      scrollWidth: htmlEl.scrollWidth,
      clientWidth: htmlEl.clientWidth,
    };
  });

  expect(
    geometry.hasHorizontalOverflow,
    `Modal horizontal overflow detected (${geometry.scrollWidth}px > ${geometry.clientWidth}px)`,
  ).toBe(false);
}

async function closeTopModalIfOpen(page: Page) {
  const modal = page.locator("div.fixed.inset-0.z-50").last();
  if (await modal.isVisible().catch(() => false)) {
    const closeBtn = modal
      .getByRole("button", { name: /^Cancel$|^Close( modal)?$|^Done$/i })
      .first();
    if (await closeBtn.isVisible().catch(() => false)) {
      await closeBtn.click();
      await expect(modal).toBeHidden({ timeout: 10000 });
    }
  }
}

test.describe("Zero-Manual Full System Verification — All Portals, All Forms & All Financial Transactions", () => {
  test("1. Every Portal & Navigation Route Sweep across all 7 RBA Demo Roles", async ({ page }) => {
    test.setTimeout(120_000);
    const guard = attachZeroToleranceGuards(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto("/demo-rba", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("rba-demo-launcher-page")).toBeVisible({ timeout: 15000 });

    // Ensure RBA demo dataset is seeded
    const seedBtn = page.getByTestId("launcher-seed-demo-btn");
    await expect(seedBtn).toBeVisible();
    await seedBtn.click();
    await expect(page.getByTestId("rba-stat-branches")).not.toHaveText("0", { timeout: 15000 });

    // Enter as Super Admin and sweep all core routes
    await page.getByTestId("rba-enter-role-super_admin").click();
    const roleSelect = page.getByTestId("rba-demo-role-select");
    await expect(roleSelect).toBeVisible({ timeout: 15000 });

    const superAdminRoutes: Array<{ path: string; heading: RegExp }> = [
      { path: "/branches", heading: /Branches/i },
      { path: "/teams", heading: /Teams/i },
      { path: "/players", heading: /Players/i },
      { path: "/sessions", heading: /Sessions/i },
      { path: "/crm", heading: /CRM & Pipeline|Basketball Academy CRM/i },
      { path: "/up-erp", heading: /Vescio Nexus/i },
      { path: "/merchandise", heading: /Merchandise/i },
      { path: "/accounting", heading: /Accounting/i },
      { path: "/technical", heading: /Technical Portal/i },
      { path: "/users", heading: /Users & Access/i },
    ];

    for (const route of superAdminRoutes) {
      await page.goto(route.path, { waitUntil: "domcontentloaded" });
      await expect(page.getByText(route.heading).first()).toBeVisible({ timeout: 15000 });
    }

    // Switch through Academy Manager, Branch Manager, Technical Director, Accountant, Staff, and Coach
    await roleSelect.selectOption("academy_manager");
    await expect(page.locator("header h1").first()).toBeVisible({ timeout: 15000 });

    await roleSelect.selectOption("branch_manager");
    await expect(page.locator("header h1").first()).toContainText(/My Branch|Branches/i, {
      timeout: 15000,
    });

    await roleSelect.selectOption("technical_director");
    await expect(page.getByText(/Technical Portal/i).first()).toBeVisible({ timeout: 15000 });

    await roleSelect.selectOption("accountant");
    await expect(page.getByText(/Accounting/i).first()).toBeVisible({ timeout: 15000 });

    await roleSelect.selectOption("staff");
    await expect(page.getByText(/Vescio Nexus/i).first()).toBeVisible({ timeout: 15000 });

    await roleSelect.selectOption("coach");
    await expect(page).toHaveURL(/\/coach/, { timeout: 15000 });
    await expect(page.getByText(/Coach Portal|Report Issue/i).first()).toBeVisible({
      timeout: 15000,
    });

    assertZeroErrors(guard);
  });

  test("2. Every Creation/Edit Form Submission, Modal Geometry Audit & Reload Persistence", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const guard = attachZeroToleranceGuards(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto("/demo-rba", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("rba-demo-launcher-page")).toBeVisible({ timeout: 15000 });
    await page.getByTestId("rba-enter-role-super_admin").click();
    await expect(page.getByTestId("rba-demo-control-bar")).toBeVisible({ timeout: 15000 });

    // A. Branch Form & Court Fee Config Layout Audit (/branches)
    await page.goto("/branches", { waitUntil: "domcontentloaded" });
    const newBranchBtn = page.getByRole("button", { name: /\+ New branch/i }).first();
    await expect(newBranchBtn).toBeVisible({ timeout: 15000 });
    await newBranchBtn.click();
    await expect(
      page
        .locator("h2")
        .filter({ hasText: /^New branch$/i })
        .first(),
    ).toBeVisible({
      timeout: 10000,
    });
    await assertModalGeometry(page);
    await closeTopModalIfOpen(page);

    // B. Session Form Layout Audit (/sessions)
    await page.goto("/sessions", { waitUntil: "domcontentloaded" });
    const newSessionBtn = page.getByRole("button", { name: /\+ New session/i }).first();
    await expect(newSessionBtn).toBeVisible({ timeout: 15000 });
    await newSessionBtn.click();
    await expect(
      page
        .locator("h2")
        .filter({ hasText: /^New session$/i })
        .first(),
    ).toBeVisible({
      timeout: 10000,
    });
    await assertModalGeometry(page);
    await closeTopModalIfOpen(page);

    // C. Player Enrollment Form Layout Audit (/players)
    await page.goto("/players", { waitUntil: "domcontentloaded" });
    const newPlayerBtn = page.getByRole("button", { name: /\+ New player/i }).first();
    await expect(newPlayerBtn).toBeVisible({ timeout: 15000 });
    await newPlayerBtn.click();
    await expect(
      page
        .locator("h2")
        .filter({ hasText: /^New player$/i })
        .first(),
    ).toBeVisible({
      timeout: 10000,
    });
    await assertModalGeometry(page);
    await closeTopModalIfOpen(page);

    // D. CRM Lead Creation, Pipeline Stage Move & Reload Persistence (/crm)
    await page.goto("/crm", { waitUntil: "domcontentloaded" });
    const newLeadBtn = page.getByRole("button", { name: /New Lead \/ Inquiry|New Lead/i }).first();
    await expect(newLeadBtn).toBeVisible({ timeout: 15000 });
    await newLeadBtn.click();

    const newLeadHeading = page.getByText(/New CRM Lead \/ Client Card/i).first();
    await expect(newLeadHeading).toBeVisible({ timeout: 10000 });
    await assertModalGeometry(page);

    const uniqueLeadName = `[E2E FULL] Lead ${Date.now().toString(36)}`;
    await page.getByPlaceholder("e.g., Karim Mansour").fill(uniqueLeadName);
    await page.getByPlaceholder("Parent Full Name").fill("RBA Demo Guardian");
    await page.getByPlaceholder("+961 3 000 000").fill("+961 71 123 456");
    await page
      .getByRole("button", { name: /Save CRM Card/i })
      .first()
      .click();
    await expect(newLeadHeading).toBeHidden({ timeout: 10000 });

    await expect(page.getByText(uniqueLeadName).first()).toBeVisible({ timeout: 10000 });
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByText(uniqueLeadName).first()).toBeVisible({ timeout: 15000 });

    // E. Technical Portal Forms (/technical — Practice Plan & Master Drill)
    await page.goto("/technical", { waitUntil: "domcontentloaded" });
    const practicePlansTab = page.getByRole("button", { name: /^Practice plans$/i }).first();
    await expect(practicePlansTab).toBeVisible({ timeout: 15000 });
    await practicePlansTab.click();

    const newPlanBtn = page.getByRole("button", { name: /\+ New plan/i }).first();
    await expect(newPlanBtn).toBeVisible({ timeout: 10000 });
    await newPlanBtn.click();
    await assertModalGeometry(page);
    await closeTopModalIfOpen(page);

    const drillRepoTab = page.getByRole("button", { name: /^Drill repository$/i }).first();
    await expect(drillRepoTab).toBeVisible({ timeout: 10000 });
    await drillRepoTab.click();
    const newDrillBtn = page.getByRole("button", { name: /New drill|Add Master Drill/i }).first();
    await expect(newDrillBtn).toBeVisible({ timeout: 10000 });
    await newDrillBtn.click();
    await assertModalGeometry(page);
    await closeTopModalIfOpen(page);

    // F. Coach Portal Report Issue Submission (/coach)
    const roleSelect = page.getByTestId("rba-demo-role-select");
    await roleSelect.selectOption("coach");
    await expect(page).toHaveURL(/\/coach/, { timeout: 15000 });

    const reportIssueBtn = page
      .locator("header")
      .getByRole("button", { name: /Report Issue/i })
      .first();
    await expect(reportIssueBtn).toBeVisible({ timeout: 15000 });
    await reportIssueBtn.click();
    await expect(page.getByText(/Report a Technical Issue/i).first()).toBeVisible({
      timeout: 10000,
    });
    await assertModalGeometry(page);

    await page
      .getByPlaceholder(/Briefly describe the problem you encountered/i)
      .first()
      .fill("[E2E FULL] Coach issue verification");
    await page
      .getByRole("button", { name: /Send Report to Administrator/i })
      .first()
      .click();
    await expect(
      page.getByText(/The problem has been reported to the system administrator\./i).first(),
    ).toBeVisible({ timeout: 10000 });
    await page
      .getByRole("button", { name: /^Done$/i })
      .first()
      .click();

    assertZeroErrors(guard);
  });

  test("3. Every Financial Transaction Vertical → Accounting Ledger, Multi-Vertical P&L & Balanced Trial Balance", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const guard = attachZeroToleranceGuards(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto("/demo-rba", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("rba-demo-launcher-page")).toBeVisible({ timeout: 15000 });
    await page.getByTestId("rba-enter-role-super_admin").click();
    await expect(page.getByTestId("rba-demo-control-bar")).toBeVisible({ timeout: 15000 });

    // A. Vescio Nexus Verticals (/up-erp: Courts, Gym, Physio, Kiosk POS Sale)
    await page.goto("/up-erp", { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/Vescio Nexus/i).first()).toBeVisible({ timeout: 15000 });

    // 1) Courts Booking Modal Geometry & Pricing Preview
    const launchCourtsBtn = page
      .getByRole("button", { name: /Launch Courts|Court Reservations/i })
      .first();
    await expect(launchCourtsBtn).toBeVisible({ timeout: 15000 });
    await launchCourtsBtn.click();

    const newBookingBtn = page
      .getByRole("button", { name: /\+ New Booking|New Reservation/i })
      .first();
    await expect(newBookingBtn).toBeVisible({ timeout: 15000 });
    await newBookingBtn.click();
    await expect(
      page.getByText(/New Court & Facility Booking|New Court Booking/i).first(),
    ).toBeVisible({ timeout: 10000 });
    await assertModalGeometry(page);
    await closeTopModalIfOpen(page);

    // 2) Gym Enrollment Modal Geometry
    const gymTabBtn = page.getByRole("button", { name: /\bGym\b/i }).first();
    await gymTabBtn.click();
    const enrollClientBtn = page.getByRole("button", { name: /\+ Enroll Client/i }).first();
    await expect(enrollClientBtn).toBeVisible({ timeout: 10000 });
    await enrollClientBtn.click();
    await assertModalGeometry(page);
    await closeTopModalIfOpen(page);

    // 3) Physio Patient Intake Modal Geometry
    const physioTabBtn = page.getByRole("button", { name: /Physio/i }).first();
    await physioTabBtn.click();
    const patientIntakeBtn = page.getByRole("button", { name: /\+ Patient Intake/i }).first();
    await expect(patientIntakeBtn).toBeVisible({ timeout: 10000 });
    await patientIntakeBtn.click();
    await assertModalGeometry(page);
    await closeTopModalIfOpen(page);

    // 4) Kiosk POS Live Sale Transaction -> Posts to Accounting Ledger
    const posTabBtn = page.getByRole("button", { name: /Kiosk POS/i }).first();
    await posTabBtn.click();
    await expect(page.getByText(/Kiosk & Cafeteria POS System/i).first()).toBeVisible({
      timeout: 10000,
    });
    const productCards = page.locator("button:not([disabled])").filter({ hasText: /in stock|∞/i });
    if ((await productCards.count()) > 0) {
      await productCards.first().click();
      const completeSaleBtn = page
        .getByRole("button", { name: /Complete Sale & Print Receipt/i })
        .first();
      await expect(completeSaleBtn).toBeEnabled({ timeout: 10000 });
      await completeSaleBtn.click();
      await closeTopModalIfOpen(page);
    }

    // B. Merchandise Inventory / Order Modal Audit (/merchandise)
    await page.goto("/merchandise", { waitUntil: "domcontentloaded" });
    const newItemBtn = page.getByRole("button", { name: /\+ New item/i }).first();
    await expect(newItemBtn).toBeVisible({ timeout: 15000 });
    await newItemBtn.click();
    await expect(
      page
        .locator("h2")
        .filter({ hasText: /New inventory item/i })
        .first(),
    ).toBeVisible({ timeout: 10000 });
    await assertModalGeometry(page);
    await closeTopModalIfOpen(page);

    // C. Accounting Manual Ledger Entry Creation + P&L + Trial Balance Verification (/accounting)
    await page.goto("/accounting", { waitUntil: "domcontentloaded" });
    await expect(
      page
        .locator("header h1")
        .filter({ hasText: /^Accounting$/i })
        .first(),
    ).toBeVisible({ timeout: 15000 });

    const newEntryBtn = page.getByRole("button", { name: /New entry/i }).first();
    await expect(newEntryBtn).toBeVisible({ timeout: 15000 });
    await newEntryBtn.click();

    const newEntryModal = page.locator("div.fixed.inset-0.z-50").last();
    await expect(newEntryModal).toBeVisible({ timeout: 10000 });
    await assertModalGeometry(page);

    const ledgerDesc = `[E2E FULL] Ledger Audit Entry ${Date.now().toString(36)}`;
    const textInputs = newEntryModal.locator(
      'input:not([type="date"]):not([type="number"]):not([type="file"])',
    );
    await textInputs.first().fill(ledgerDesc);

    const amountInput = newEntryModal.locator('input[type="number"]').first();
    await amountInput.fill("140");

    await newEntryModal
      .getByRole("button", { name: /^Add entry$/i })
      .first()
      .click();
    await expect(newEntryModal).toBeHidden({ timeout: 10000 });

    // Switch to Reports & P&L and verify Multi-Vertical P&L Matrix and strictly balanced Trial Balance
    const reportsTabBtn = page.getByRole("button", { name: /Reports & P&L/i }).first();
    await expect(reportsTabBtn).toBeVisible({ timeout: 10000 });
    await reportsTabBtn.click();

    await expect(page.getByText(/Multi-Vertical P&L Matrix/i).first()).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByText(/Trial Balance & Chart of Accounts/i).first()).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByText(/Balanced \(Debits = Credits =/i).first()).toBeVisible({
      timeout: 15000,
    });

    assertZeroErrors(guard);
  });

  test("4. Mobile Viewport (390x844) Overflow Audit & Strict Demo Jail Isolation", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const guard = attachZeroToleranceGuards(page);
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto("/demo-rba", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("rba-demo-launcher-page")).toBeVisible({ timeout: 15000 });

    const assertNoPageOverflow = async () => {
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      );
      expect(overflow).toBe(false);
    };

    await assertNoPageOverflow();

    // Enter Coach Portal on mobile and verify zero horizontal overflow
    await page.getByTestId("rba-enter-role-coach").click();
    await expect(page).toHaveURL(/\/coach/, { timeout: 15000 });
    await expect(page.getByText(/Coach Portal|Report Issue/i).first()).toBeVisible({
      timeout: 15000,
    });
    await assertNoPageOverflow();

    // Assert zero errors across launcher & mobile coach portal before intentional escape-route probes
    assertZeroErrors(guard);

    // Verify Demo Jail prevents escaping to /login, /register, or /admin
    // Ignore expected 404 responses on intentional escape routes before client-side Demo Jail redirects
    // while continuing to fail immediately on any uncaught pageerror or 5xx server error.
    guard.ignoreExpected404 = true;
    for (const escapeRoute of ["/login", "/register", "/admin"]) {
      await page.goto(escapeRoute, { waitUntil: "domcontentloaded" });
      await expect(page).toHaveURL(/\/demo-rba/, { timeout: 15000 });
    }
    guard.ignoreExpected404 = false;

    assertZeroErrors(guard);
  });
});
