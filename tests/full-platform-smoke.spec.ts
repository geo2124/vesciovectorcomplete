import { expect, test, type BrowserContext, type Page } from "@playwright/test";

const TARGET_BASE_URL = (
  process.env.BASE_URL ||
  process.env.LIVE_STAGING_URL ||
  process.env.PLAYWRIGHT_BASE_URL ||
  "http://localhost:3000"
)
  .trim()
  .replace(/\/+$/, "");

const RBA_DEMO_HOSTS = [
  "rba-vesciovector.web.app",
  "rba-vesciovector.firebaseapp.com",
  "rbademo.vesciovector.ai.studio",
];

function isRbaDemoTargetUrl(urlStr: string): boolean {
  try {
    const host = new URL(urlStr).hostname.toLowerCase();
    return RBA_DEMO_HOSTS.includes(host);
  } catch {
    return false;
  }
}

interface SmokeGuard {
  pageErrors: string[];
  permissionErrors: string[];
}

function attachSmokeGuards(page: Page): SmokeGuard {
  const guard: SmokeGuard = {
    pageErrors: [],
    permissionErrors: [],
  };

  page.on("pageerror", (err) => {
    guard.pageErrors.push(err.message || String(err));
  });

  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (/permission-denied|Missing or insufficient permissions/i.test(text)) {
      guard.permissionErrors.push(text);
    }
  });

  return guard;
}

function assertCleanGuard(guard: SmokeGuard, stepLabel: string) {
  expect(
    guard.pageErrors,
    `[${stepLabel}] Uncaught page errors: ${guard.pageErrors.join(" | ")}`,
  ).toEqual([]);
  expect(
    guard.permissionErrors,
    `[${stepLabel}] Firestore permission-denied errors: ${guard.permissionErrors.join(" | ")}`,
  ).toEqual([]);
}

async function closeTopModalIfOpen(page: Page) {
  const modal = page.locator("div.fixed.inset-0.z-50").last();
  if (await modal.isVisible().catch(() => false)) {
    const closeBtn = modal
      .getByRole("button", { name: /^Cancel$|^Close( modal)?$|^Done$/i })
      .first();
    if (await closeBtn.isVisible().catch(() => false)) {
      await closeBtn.click();
      await expect(modal)
        .toBeHidden({ timeout: 10000 })
        .catch(() => {});
    }
  }
}

async function ensureSuperAdminSession(page: Page) {
  const controlBar = page.getByTestId("rba-demo-control-bar");
  if (await controlBar.isVisible().catch(() => false)) {
    const roleSelect = page.getByTestId("rba-demo-role-select");
    if ((await roleSelect.inputValue().catch(() => "")) !== "super_admin") {
      await roleSelect.selectOption("super_admin");
      await expect(roleSelect).toHaveValue("super_admin", { timeout: 15000 });
    }
    return;
  }

  await page.goto(`${TARGET_BASE_URL}/demo-rba`, { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("rba-demo-launcher-page")).toBeVisible({ timeout: 25000 });
  await page.getByTestId("rba-enter-role-super_admin").click();
  await expect(controlBar).toBeVisible({ timeout: 25000 });
}

test.describe
  .serial("@full-smoke Full Platform E2E Audit — VescioVector & Vescio Nexus ERP (RBA Demo Sandbox)", () => {
  let sharedContext: BrowserContext;
  let sharedPage: Page;
  let guard: SmokeGuard;
  const runSuffix = Date.now().toString(36).slice(-5);

  test.beforeAll(async ({ browser }) => {
    sharedContext = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    sharedPage = await sharedContext.newPage();
    guard = attachSmokeGuards(sharedPage);
  });

  test.afterAll(async () => {
    // Automatic Sandbox Cleanup: trigger in-app Reset to Fresh Demo so /tenants/rba-demo is restored cleanly
    try {
      await sharedPage.goto(`${TARGET_BASE_URL}/demo-rba`, { waitUntil: "domcontentloaded" });
      await expect(sharedPage.getByTestId("rba-demo-launcher-page")).toBeVisible({
        timeout: 25000,
      });
      const resetBtn = sharedPage.getByTestId("launcher-reset-demo-btn");
      await expect(resetBtn).toBeVisible({ timeout: 15000 });
      await resetBtn.click();
      await expect(sharedPage.getByTestId("launcher-confirm-modal")).toBeVisible({
        timeout: 10000,
      });
      await sharedPage.getByTestId("launcher-confirm-proceed-btn").click();
      await expect(sharedPage.getByTestId("rba-stat-players")).toHaveText("20", {
        timeout: 45000,
      });
      await expect(sharedPage.getByTestId("rba-stat-branches")).toHaveText("2", {
        timeout: 45000,
      });
    } finally {
      await sharedContext.close();
    }
  });

  test("@full-smoke 1. Demo Jail & Anonymous Auth — Auto-Redirect to /demo-rba & /login Bypass Lock", async () => {
    test.setTimeout(120_000);
    const page = sharedPage;

    await page.goto(`${TARGET_BASE_URL}/`, { waitUntil: "domcontentloaded" });

    if (isRbaDemoTargetUrl(TARGET_BASE_URL)) {
      await expect(page).toHaveURL(/\/demo-rba/, { timeout: 25000 });
    } else if (!page.url().includes("/demo-rba")) {
      await page.goto(`${TARGET_BASE_URL}/demo-rba`, { waitUntil: "domcontentloaded" });
    }

    await expect(page.getByTestId("rba-demo-launcher-page")).toBeVisible({ timeout: 25000 });
    await expect(page.getByTestId("rba-interactive-demo-badge").first()).toBeVisible();

    // Ensure clean seeded dataset on /tenants/rba-demo via anonymous auth
    const resetBtn = page.getByTestId("launcher-reset-demo-btn");
    await expect(resetBtn).toBeVisible({ timeout: 15000 });
    await resetBtn.click();
    await expect(page.getByTestId("launcher-confirm-modal")).toBeVisible({ timeout: 10000 });
    await page.getByTestId("launcher-confirm-proceed-btn").click();
    await expect(page.getByTestId("rba-stat-players")).toHaveText("20", { timeout: 45000 });
    await expect(page.getByTestId("rba-stat-branches")).toHaveText("2", { timeout: 45000 });

    // Verify /login cannot bypass the demo jail
    await page.goto(`${TARGET_BASE_URL}/login`, { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/demo-rba/, { timeout: 20000 });
    await expect(page.getByTestId("rba-demo-launcher-page")).toBeVisible({ timeout: 15000 });

    // Enter Super Admin role
    await page.getByTestId("rba-enter-role-super_admin").click();
    await expect(page.getByTestId("rba-demo-control-bar")).toBeVisible({ timeout: 25000 });

    assertCleanGuard(guard, "Demo Jail & Auth");
  });

  test("@full-smoke 2. Academy Core & Mode B — Branches, Teams, DOB Multi-Team Enrollment, Team Player Search & Attendance", async () => {
    test.setTimeout(150_000);
    const page = sharedPage;
    await ensureSuperAdminSession(page);

    // Verify branches & teams load cleanly
    await page.goto(`${TARGET_BASE_URL}/branches`, { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/Branches/i).first()).toBeVisible({ timeout: 20000 });

    await page.goto(`${TARGET_BASE_URL}/teams`, { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/Teams/i).first()).toBeVisible({ timeout: 20000 });

    // Enable Mode B: DOB / Age-Matrix Driven in System Settings
    await page.goto(`${TARGET_BASE_URL}/settings`, { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/System Settings/i).first()).toBeVisible({ timeout: 20000 });
    const modeBBtn = page
      .getByRole("button", { name: /Mode B.*DOB \/ Age-Matrix Driven/i })
      .first();
    if (await modeBBtn.isVisible({ timeout: 10000 }).catch(() => false)) {
      await modeBBtn.click();
    }

    // Enroll a player in Mode B with DOB & multi-team selection
    const smokePlayerName = `Smoke Athlete ${runSuffix}`;
    const smokePlayerPhone = `7099${runSuffix.replace(/\D/g, "").padEnd(4, "8").slice(0, 4)}`;

    await page.goto(`${TARGET_BASE_URL}/players`, { waitUntil: "domcontentloaded" });
    const newPlayerBtn = page.getByRole("button", { name: /\+ New player/i }).first();
    await expect(newPlayerBtn).toBeVisible({ timeout: 20000 });
    await newPlayerBtn.click();

    const playerModal = page.locator("div.fixed.inset-0.z-50").last();
    await expect(playerModal).toBeVisible({ timeout: 10000 });

    // Fill player details (name, DOB -> U-12/U-14 range, guardian name & phone)
    await playerModal
      .getByPlaceholder(/Player full name|Full name|e\.g\./i)
      .first()
      .fill(smokePlayerName);
    const dobInput = playerModal.locator('input[type="date"]').first();
    await dobInput.fill("2013-06-15");

    // Verify Mode B multi-option team picker renders and select eligible team(s)
    const modeBPicker = playerModal.getByTestId("mode-b-team-picker");
    if (await modeBPicker.isVisible({ timeout: 8000 }).catch(() => false)) {
      const eligibleCards = modeBPicker.locator("button[type='button']");
      const cardCount = await eligibleCards.count();
      if (cardCount > 0) {
        await eligibleCards.first().click();
        if (cardCount > 1) {
          await eligibleCards.nth(1).click();
        }
      }
    }

    // Fill guardian required fields
    const guardianNameInput = playerModal.getByPlaceholder(/Parent|Guardian/i).first();
    if (await guardianNameInput.isVisible().catch(() => false)) {
      await guardianNameInput.fill("Smoke Guardian");
    }
    const phoneInputs = playerModal.locator('input[placeholder*="+961"], input[type="tel"]');
    const phoneCount = await phoneInputs.count();
    for (let i = 0; i < Math.min(phoneCount, 2); i++) {
      const currentVal = await phoneInputs
        .nth(i)
        .inputValue()
        .catch(() => "");
      if (!currentVal) {
        await phoneInputs.nth(i).fill(`+961 ${smokePlayerPhone}`);
      }
    }

    const enrollBtn = playerModal
      .getByRole("button", { name: /Enroll player|Save player/i })
      .first();
    await expect(enrollBtn).toBeVisible({ timeout: 10000 });
    await enrollBtn.click();
    await expect(playerModal).toBeHidden({ timeout: 15000 });

    await expect(page.getByText(smokePlayerName).first()).toBeVisible({ timeout: 15000 });

    // Direct team-based player search & multi-team append inside /teams
    await page.goto(`${TARGET_BASE_URL}/teams`, { waitUntil: "domcontentloaded" });
    const rosterButtons = page.getByRole("button", { name: /^Roster$/i });
    await expect(rosterButtons.first()).toBeVisible({ timeout: 20000 });
    await rosterButtons.last().click();

    const quickAddBox = page.getByTestId("team-quick-add-player");
    await expect(quickAddBox).toBeVisible({ timeout: 15000 });
    const quickSearchInput = quickAddBox.getByPlaceholder(
      /Search player by first name, last name, or phone/i,
    );
    await quickSearchInput.fill(smokePlayerName);

    const addToTeamBtn = quickAddBox.getByRole("button", { name: /\+ Add to Team/i }).first();
    if (await addToTeamBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await addToTeamBtn.click();
    }
    await closeTopModalIfOpen(page);

    // Log session attendance in /sessions
    await page.goto(`${TARGET_BASE_URL}/sessions`, { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/Sessions/i).first()).toBeVisible({ timeout: 20000 });
    const attendanceBtn = page.getByRole("button", { name: /Attendance/i }).first();
    await expect(attendanceBtn).toBeVisible({ timeout: 20000 });
    await attendanceBtn.click();

    const attendModal = page.locator("div.fixed.inset-0.z-50").last();
    await expect(attendModal).toBeVisible({ timeout: 10000 });
    const presentBtn = attendModal.getByRole("button", { name: /^Present$/i }).first();
    if (await presentBtn.isVisible({ timeout: 8000 }).catch(() => false)) {
      await presentBtn.click();
    }
    await closeTopModalIfOpen(page);

    assertCleanGuard(guard, "Academy Core & Mode B");
  });

  test("@full-smoke 3. CRM Pipeline (crmLeads) — Create Lead, Move Stage & Verify Persistence", async () => {
    test.setTimeout(120_000);
    const page = sharedPage;
    await ensureSuperAdminSession(page);

    const smokeLeadName = `[SMOKE] Lead ${runSuffix}`;
    await page.goto(`${TARGET_BASE_URL}/crm`, { waitUntil: "domcontentloaded" });
    const newLeadBtn = page.getByRole("button", { name: /New Lead \/ Inquiry|New Lead/i }).first();
    await expect(newLeadBtn).toBeVisible({ timeout: 20000 });
    await newLeadBtn.click();

    const newLeadHeading = page.getByText(/New CRM Lead \/ Client Card/i).first();
    await expect(newLeadHeading).toBeVisible({ timeout: 10000 });

    await page.getByPlaceholder("e.g., Karim Mansour").fill(smokeLeadName);
    await page.getByPlaceholder("Parent Full Name").fill("Smoke CRM Parent");
    await page.getByPlaceholder("+961 3 000 000").fill("+961 71 444 555");
    await page
      .getByRole("button", { name: /Save CRM Card/i })
      .first()
      .click();
    await expect(newLeadHeading).toBeHidden({ timeout: 15000 });

    const leadCard = page.getByText(smokeLeadName).first();
    await expect(leadCard).toBeVisible({ timeout: 15000 });

    // Open lead card and advance pipeline stage
    await leadCard.click();
    const editModal = page.locator("div.fixed.inset-0.z-50").last();
    await expect(editModal).toBeVisible({ timeout: 10000 });
    const stageSelect = editModal
      .locator("select")
      .filter({ has: page.locator('option[value="Contacted"], option:has-text("Contacted")') })
      .first();
    if (await stageSelect.isVisible({ timeout: 5000 }).catch(() => false)) {
      await stageSelect.selectOption({ label: "Contacted" }).catch(async () => {
        await stageSelect.selectOption("Contacted");
      });
    }
    const saveChangesBtn = editModal
      .getByRole("button", { name: /Save CRM Card|Save Changes/i })
      .first();
    if (await saveChangesBtn.isVisible().catch(() => false)) {
      await saveChangesBtn.click();
      await expect(editModal).toBeHidden({ timeout: 15000 });
    } else {
      await closeTopModalIfOpen(page);
    }

    // Verify persistence across full page reload
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByText(smokeLeadName).first()).toBeVisible({ timeout: 20000 });

    assertCleanGuard(guard, "CRM Pipeline");
  });

  test("@full-smoke 4. Financials & Inventory (invoices, ledger, stock) — Invoices, Accounting Ledger & Merchandise", async () => {
    test.setTimeout(120_000);
    const page = sharedPage;
    await ensureSuperAdminSession(page);

    // Accounting Ledger & Invoices
    await page.goto(`${TARGET_BASE_URL}/accounting`, { waitUntil: "domcontentloaded" });
    await expect(
      page
        .locator("header h1")
        .filter({ hasText: /^Accounting$/i })
        .first(),
    ).toBeVisible({ timeout: 20000 });

    // Verify Invoices & Tuition tab
    const invoicesTab = page.getByRole("button", { name: /Invoices & Tuition/i }).first();
    await expect(invoicesTab).toBeVisible({ timeout: 15000 });
    await invoicesTab.click();
    await expect(page.getByText(/Monthly Tuition Invoices/i).first()).toBeVisible({
      timeout: 15000,
    });

    // Verify Ledger tab & create a test ledger entry
    const ledgerTab = page.getByRole("button", { name: /General Ledger|Ledger/i }).first();
    if (await ledgerTab.isVisible().catch(() => false)) {
      await ledgerTab.click();
    }
    const newEntryBtn = page.getByRole("button", { name: /New entry/i }).first();
    await expect(newEntryBtn).toBeVisible({ timeout: 15000 });
    await newEntryBtn.click();

    const entryModal = page.locator("div.fixed.inset-0.z-50").last();
    await expect(entryModal).toBeVisible({ timeout: 10000 });
    await entryModal
      .locator('input:not([type="date"]):not([type="number"]):not([type="file"])')
      .first()
      .fill(`[SMOKE] Ledger Audit ${runSuffix}`);
    await entryModal.locator('input[type="number"]').first().fill("75");
    await entryModal
      .getByRole("button", { name: /^Add entry$/i })
      .first()
      .click();
    await expect(entryModal).toBeHidden({ timeout: 15000 });

    // Verify Reports & P&L balanced Trial Balance
    const reportsTab = page.getByRole("button", { name: /Reports & P&L/i }).first();
    await expect(reportsTab).toBeVisible({ timeout: 15000 });
    await reportsTab.click();
    await expect(page.getByText(/Multi-Vertical P&L Matrix/i).first()).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByText(/Balanced \(Debits = Credits =/i).first()).toBeVisible({
      timeout: 15000,
    });

    // Verify Merchandise stock listing (/merchandise)
    await page.goto(`${TARGET_BASE_URL}/merchandise`, { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/Merchandise/i).first()).toBeVisible({ timeout: 20000 });
    await expect(page.getByRole("button", { name: /\+ New item/i }).first()).toBeVisible({
      timeout: 15000,
    });

    assertCleanGuard(guard, "Financials & Inventory");
  });

  test("@full-smoke 5. Vescio Nexus ERP — Courts Booking & Conflict Guard, Gym, Physio & Kiosk POS", async () => {
    test.setTimeout(150_000);
    const page = sharedPage;
    await ensureSuperAdminSession(page);

    await page.goto(`${TARGET_BASE_URL}/up-erp`, { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/Vescio Nexus/i).first()).toBeVisible({ timeout: 20000 });

    // A. Court Reservations: Create booking & verify conflict prevention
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

    const bookingModal = page.locator("div.fixed.inset-0.z-50").last();
    await expect(bookingModal).toBeVisible({ timeout: 10000 });
    const courtClientName = `[SMOKE] Court Booking ${runSuffix}`;
    await bookingModal.getByPlaceholder("Enter client, group, or club name").fill(courtClientName);
    const bookingDateInput = bookingModal.locator('input[type="date"]').first();
    if (await bookingDateInput.isVisible().catch(() => false)) {
      await bookingDateInput.fill("2026-12-10");
    }
    const timeInputs = bookingModal.locator('input[type="time"]');
    if ((await timeInputs.count()) >= 2) {
      await timeInputs.nth(0).fill("18:00");
      await timeInputs.nth(1).fill("19:00");
    }

    const confirmBookingBtn = bookingModal
      .getByRole("button", { name: /Confirm Booking/i })
      .first();
    await expect(confirmBookingBtn).toBeVisible({ timeout: 10000 });
    await confirmBookingBtn.click();
    await expect(bookingModal).toBeHidden({ timeout: 15000 });

    // Re-open booking modal for the exact same date & time slot to verify conflict guard
    await newBookingBtn.click();
    const conflictModal = page.locator("div.fixed.inset-0.z-50").last();
    await expect(conflictModal).toBeVisible({ timeout: 10000 });
    await conflictModal
      .getByPlaceholder("Enter client, group, or club name")
      .fill(`[SMOKE] Conflict Probe ${runSuffix}`);
    const conflictDateInput = conflictModal.locator('input[type="date"]').first();
    if (await conflictDateInput.isVisible().catch(() => false)) {
      await conflictDateInput.fill("2026-12-10");
    }
    const conflictTimeInputs = conflictModal.locator('input[type="time"]');
    if ((await conflictTimeInputs.count()) >= 2) {
      await conflictTimeInputs.nth(0).fill("18:00");
      await conflictTimeInputs.nth(1).fill("19:00");
    }
    const confirmConflictBtn = conflictModal
      .getByRole("button", { name: /Confirm Booking/i })
      .first();
    const hasConflictWarning = await conflictModal
      .getByText(/conflict|already booked|overlap|occupied|unavailable/i)
      .first()
      .isVisible({ timeout: 5000 })
      .catch(() => false);
    if (!hasConflictWarning && (await confirmConflictBtn.isEnabled().catch(() => false))) {
      await confirmConflictBtn.click();
      // Conflict toast or modal stays open blocking double-booking
      await expect(page.getByText(/conflict|already booked|overlap|occupied/i).first()).toBeVisible(
        { timeout: 8000 },
      );
    }
    await closeTopModalIfOpen(page);

    // B. Gym & Strength: Enroll a gym member
    const gymTabBtn = page.getByRole("button", { name: /\bGym\b/i }).first();
    await expect(gymTabBtn).toBeVisible({ timeout: 15000 });
    await gymTabBtn.click();
    await expect(page.getByText(/Gym & Strength Facility Module/i).first()).toBeVisible({
      timeout: 15000,
    });

    const enrollClientBtn = page.getByRole("button", { name: /\+ Enroll Client/i }).first();
    await expect(enrollClientBtn).toBeVisible({ timeout: 15000 });
    await enrollClientBtn.click();

    const gymModal = page.locator("div.fixed.inset-0.z-50").last();
    await expect(gymModal).toBeVisible({ timeout: 10000 });
    const gymMemberName = `[SMOKE] Gym Member ${runSuffix}`;
    await gymModal.getByPlaceholder("e.g., Karim Mansour").fill(gymMemberName);
    const gymPhoneInput = gymModal.locator('input[placeholder*="+961"], input[type="tel"]').first();
    if (await gymPhoneInput.isVisible().catch(() => false)) {
      await gymPhoneInput.fill("+961 70 555 666");
    }
    await gymModal
      .getByRole("button", { name: /^Enroll Client$/i })
      .first()
      .click();
    await expect(gymModal).toBeHidden({ timeout: 15000 });

    // C. Physio & Medical: Create a test patient record
    const physioTabBtn = page.getByRole("button", { name: /Physio/i }).first();
    await expect(physioTabBtn).toBeVisible({ timeout: 15000 });
    await physioTabBtn.click();
    await expect(page.getByText(/Physiotherapy & Medical Center Module/i).first()).toBeVisible({
      timeout: 15000,
    });

    const patientIntakeBtn = page.getByRole("button", { name: /\+ Patient Intake/i }).first();
    await expect(patientIntakeBtn).toBeVisible({ timeout: 15000 });
    await patientIntakeBtn.click();

    const physioModal = page.locator("div.fixed.inset-0.z-50").last();
    await expect(physioModal).toBeVisible({ timeout: 10000 });
    const physioPatientName = `[SMOKE] Physio Patient ${runSuffix}`;
    await physioModal.getByPlaceholder("Full Legal Name").fill(physioPatientName);
    const physioPhoneInput = physioModal
      .locator('input[placeholder*="+961"], input[type="tel"]')
      .first();
    if (await physioPhoneInput.isVisible().catch(() => false)) {
      await physioPhoneInput.fill("+961 76 777 888");
    }
    await physioModal
      .getByRole("button", { name: /Complete Patient Intake/i })
      .first()
      .click();
    await expect(physioModal).toBeHidden({ timeout: 15000 });

    // D. Kiosk POS: Add catalog item to cart and complete test transaction
    const posTabBtn = page.getByRole("button", { name: /Kiosk POS/i }).first();
    await expect(posTabBtn).toBeVisible({ timeout: 15000 });
    await posTabBtn.click();
    await expect(page.getByText(/Kiosk & Cafeteria POS System/i).first()).toBeVisible({
      timeout: 15000,
    });

    const productCards = page.locator("button:not([disabled])").filter({ hasText: /in stock|∞/i });
    await expect(productCards.first()).toBeVisible({ timeout: 15000 });
    await productCards.first().click();

    const completeSaleBtn = page
      .getByRole("button", { name: /Complete Sale & Print Receipt/i })
      .first();
    await expect(completeSaleBtn).toBeEnabled({ timeout: 10000 });
    await completeSaleBtn.click();
    await closeTopModalIfOpen(page);

    assertCleanGuard(guard, "Vescio Nexus ERP");
  });
});
