import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createInitialDemoState,
  DEMO_ACADEMY_ID,
  DEMO_ACADEMY_NAME,
  DEMO_ROLE_OPTIONS,
  DEMO_ROLE_PRESETS,
  DEMO_TENANT_SLUG,
} from "../demo-dataset";
import { isDemoMode } from "../demo-config";
import { validateFirebaseConfig } from "../firebase";

const EMPTY_ENV = {
  VITE_FIREBASE_API_KEY: "",
  VITE_FIREBASE_AUTH_DOMAIN: "",
  VITE_FIREBASE_PROJECT_ID: "",
  VITE_FIREBASE_STORAGE_BUCKET: "",
  VITE_FIREBASE_MESSAGING_SENDER_ID: "",
  VITE_FIREBASE_APP_ID: "",
  VITE_FIREBASE_MEASUREMENT_ID: "",
  VITE_FIREBASE_DATABASE_ID: "",
};

const POPULATED_ENV = {
  VITE_FIREBASE_API_KEY: "demo-test-api-key",
  VITE_FIREBASE_AUTH_DOMAIN: "demo-test.firebaseapp.com",
  VITE_FIREBASE_PROJECT_ID: "demo-test-project",
  VITE_FIREBASE_STORAGE_BUCKET: "demo-test.appspot.com",
  VITE_FIREBASE_MESSAGING_SENDER_ID: "1234567890",
  VITE_FIREBASE_APP_ID: "1:1234567890:web:abcdef123456",
  VITE_FIREBASE_MEASUREMENT_ID: "",
  VITE_FIREBASE_DATABASE_ID: "",
};

const FORBIDDEN_REGIONAL_PATTERN =
  /\b(lbp|lebanese|beirut|lebanon|jounieh|antounieh|donbosco|don\s+bosco|omt|whish)\b/i;

describe("Interactive Customer Demo Mode (VITE_APP_MODE=demo)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns a valid international USD Apex Athletics Academy dataset with zero regional or LBP leaks", () => {
    const state = createInitialDemoState();

    expect(state.academy.academyId).toBe(DEMO_ACADEMY_ID);
    expect(state.academy.url).toContain(DEMO_TENANT_SLUG);
    expect(state.academy.name).toBe(DEMO_ACADEMY_NAME);
    expect(state.academy.currency).toBe("USD");
    expect(state.academy.currencies).toEqual(["USD"]);
    expect(state.academy.planTier).toBe("pro");
    expect(state.academy.subscriptionStatus).toBe("active");
    expect(state.academy.maxAthletes).toBe(500);
    expect(state.academy.maxBranches).toBe(5);
    expect(state.academy.activeAthletesCount).toBe(state.players.length);
    expect(state.academy.activeBranchesCount).toBe(state.branches.length);

    expect(state.branches.length).toBeGreaterThanOrEqual(2);
    expect(state.teams.length).toBeGreaterThanOrEqual(4);
    expect(state.players.length).toBeGreaterThanOrEqual(10);
    expect(state.coaches.length).toBeGreaterThanOrEqual(4);
    expect(state.sessions.length).toBeGreaterThanOrEqual(4);
    expect(Object.keys(state.attendance).length).toBeGreaterThanOrEqual(2);
    expect(state.invoices.length).toBeGreaterThanOrEqual(6);
    expect(state.ledger.length).toBeGreaterThanOrEqual(6);
    expect(state.crmLeads.length).toBeGreaterThanOrEqual(4);
    expect(state.stock.length).toBeGreaterThanOrEqual(2);
    expect(state.orders.length).toBeGreaterThanOrEqual(2);
    expect(state.drills.length).toBeGreaterThanOrEqual(2);
    expect(state.courtReservations.length).toBeGreaterThanOrEqual(1);
    expect(state.notifications.length).toBeGreaterThanOrEqual(1);
    expect(state.users.length).toBeGreaterThanOrEqual(3);

    expect(state.invoices.every((inv) => inv.amount > 0)).toBe(true);
    expect(state.ledger.every((entry) => entry.amount > 0)).toBe(true);

    const serialized = JSON.stringify(state);
    expect(FORBIDDEN_REGIONAL_PATTERN.test(serialized)).toBe(false);
    expect(serialized).not.toContain("LBP");
  });

  it("enforces deep-clone isolation across createInitialDemoState() invocations", () => {
    const first = createInitialDemoState();
    const originalAcademyName = first.academy.name;
    const originalFirstPlayerName = first.players[0].name;
    const originalFirstInvoiceAmount = first.invoices[0].amount;
    const originalBranchName = first.branches[0].name;
    const originalPlayerCount = first.players.length;
    const firstAttendanceKey = Object.keys(first.attendance)[0];
    const originalAttendanceCount = Object.keys(first.attendance[firstAttendanceKey]).length;

    // Mutate nested properties and arrays aggressively
    first.academy.name = "Mutated Academy Name";
    first.players[0].name = "Mutated Player";
    first.players[0].teams.push("Injected Squad");
    first.players.push({
      ...first.players[0],
      id: "mutated-extra-player",
      name: "Temporary Demo Athlete",
    });
    first.invoices[0].amount = 999999;
    first.branches[0].name = "Mutated Branch";
    first.attendance[firstAttendanceKey]["mutated-extra-player"] = "Present";

    // A fresh call must be completely unaffected
    const second = createInitialDemoState();
    expect(second.academy.name).toBe(originalAcademyName);
    expect(second.players).toHaveLength(originalPlayerCount);
    expect(second.players[0].name).toBe(originalFirstPlayerName);
    expect(second.players[0].teams).not.toContain("Injected Squad");
    expect(second.invoices[0].amount).toBe(originalFirstInvoiceAmount);
    expect(second.branches[0].name).toBe(originalBranchName);
    expect(Object.keys(second.attendance[firstAttendanceKey])).toHaveLength(
      originalAttendanceCount,
    );
  });

  it("requires zero Firebase environment variables and skips Firebase initialization when demoMode is true", () => {
    // Even with zero VITE_FIREBASE_* vars, demoMode must return null cleanly without throwing
    expect(() =>
      validateFirebaseConfig({
        envSnapshot: EMPTY_ENV,
        demoMode: true,
        testMode: false,
      }),
    ).not.toThrow();

    expect(
      validateFirebaseConfig({
        envSnapshot: EMPTY_ENV,
        demoMode: true,
        testMode: false,
      }),
    ).toBeNull();

    // Even if Firebase env vars exist, demoMode must STILL return null so zero Firebase SDK network calls occur
    expect(
      validateFirebaseConfig({
        envSnapshot: POPULATED_ENV,
        demoMode: true,
        testMode: false,
      }),
    ).toBeNull();
  });

  it("detects VITE_APP_MODE=demo via isDemoMode() and exposes safe non-platform-admin role presets", () => {
    vi.stubEnv("VITE_APP_MODE", "demo");
    expect(isDemoMode()).toBe(true);

    vi.stubEnv("VITE_APP_MODE", "production");
    expect(isDemoMode()).toBe(false);

    expect(DEMO_ROLE_OPTIONS.map((o) => o.role)).toEqual([
      "Academy Manager",
      "Coach",
      "Accountant",
    ]);

    for (const option of DEMO_ROLE_OPTIONS) {
      const preset = DEMO_ROLE_PRESETS[option.role];
      expect(preset.account.active).toBe(true);
      expect(preset.account.role).not.toBe("Super Admin");
      expect(preset.account.email).toContain("@apexathletics.demo");
    }
  });
});
