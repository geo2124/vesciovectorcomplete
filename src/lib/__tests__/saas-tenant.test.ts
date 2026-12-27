import { describe, it, expect } from "vitest";
import {
  DEFAULT_CURRENCY,
  PROTECTED_TENANT_BILLING_FIELDS,
  normalizePlanTier,
  normalizeSubscriptionStatus,
  normalizeCurrency,
  stripProtectedTenantFields,
  resolveTenantLimits,
  formatPlanTierLabel,
  formatSubscriptionStatusLabel,
  formatTrialEndsAt,
} from "../saas-tenant";

describe("Canonical SaaS Tenant Schema, Field Locks & Quota/Suspension Gates", () => {
  it("normalizes canonical planTier, subscriptionStatus, and currency with USD default", () => {
    expect(DEFAULT_CURRENCY).toBe("USD");
    expect(normalizePlanTier("starter")).toBe("starter");
    expect(normalizePlanTier("Growth")).toBe("growth");
    expect(normalizePlanTier("PRO")).toBe("pro");
    expect(normalizePlanTier("Elite")).toBe("enterprise");
    expect(normalizePlanTier("Enterprise")).toBe("enterprise");
    expect(normalizePlanTier(undefined)).toBe("pro");

    expect(normalizeSubscriptionStatus("trialing")).toBe("trialing");
    expect(normalizeSubscriptionStatus("ACTIVE")).toBe("active");
    expect(normalizeSubscriptionStatus("past_due")).toBe("past_due");
    expect(normalizeSubscriptionStatus("suspended")).toBe("suspended");
    expect(normalizeSubscriptionStatus("canceled")).toBe("canceled");
    expect(normalizeSubscriptionStatus("cancelled")).toBe("canceled");
    expect(normalizeSubscriptionStatus(undefined)).toBe("active");

    expect(normalizeCurrency(undefined)).toBe("USD");
    expect(normalizeCurrency("")).toBe("USD");
    expect(normalizeCurrency("eur")).toBe("EUR");
  });

  it("strips all protected billing and quota fields for non-platformAdmin writes", () => {
    const payload = {
      name: "Apex Sports Academy",
      currency: "EUR",
      sport: "Basketball",
      planTier: "enterprise",
      subscriptionStatus: "active",
      trialEndsAt: "2027-01-01T00:00:00Z",
      maxAthletes: 9999,
      maxBranches: 99,
      activeAthletesCount: 0,
      activeBranchesCount: 0,
      academyId: "hijacked-id",
      plan: "Elite",
      playersLimit: 9999,
      branchesLimit: 99,
    };

    const stripped = stripProtectedTenantFields(payload);
    expect(stripped).toEqual({
      name: "Apex Sports Academy",
      currency: "EUR",
      sport: "Basketball",
    });

    for (const key of PROTECTED_TENANT_BILLING_FIELDS) {
      expect(Object.prototype.hasOwnProperty.call(stripped, key)).toBe(false);
    }

    // platformAdmin writes may preserve protected fields
    const adminPayload = stripProtectedTenantFields(payload, true);
    expect(adminPayload.planTier).toBe("enterprise");
    expect(adminPayload.maxAthletes).toBe(9999);
  });

  it("evaluates suspension gate when subscriptionStatus is suspended", () => {
    const suspendedState = resolveTenantLimits(
      {
        planTier: "growth",
        subscriptionStatus: "suspended",
        maxAthletes: 250,
        maxBranches: 5,
        activeAthletesCount: 40,
        activeBranchesCount: 2,
        currency: "USD",
      },
      40,
      2,
    );

    expect(suspendedState.isSuspended).toBe(true);
    expect(suspendedState.subscriptionStatus).toBe("suspended");
    expect(formatSubscriptionStatusLabel(suspendedState.subscriptionStatus)).toBe("Suspended");
    expect(formatPlanTierLabel(suspendedState.planTier)).toBe("Growth");
  });

  it("enforces athlete and branch quota gates when counts reach max limits", () => {
    const atLimits = resolveTenantLimits(
      {
        planTier: "starter",
        subscriptionStatus: "active",
        maxAthletes: 100,
        maxBranches: 2,
        activeAthletesCount: 100,
        activeBranchesCount: 2,
        currency: "USD",
      },
      100,
      2,
    );

    expect(atLimits.isSuspended).toBe(false);
    expect(atLimits.isAthleteQuotaReached).toBe(true);
    expect(atLimits.isBranchQuotaReached).toBe(true);

    const underLimits = resolveTenantLimits(
      {
        planTier: "pro",
        subscriptionStatus: "trialing",
        trialEndsAt: "2026-12-31T00:00:00.000Z",
        maxAthletes: 400,
        maxBranches: 10,
        activeAthletesCount: 12,
        activeBranchesCount: 1,
        currency: "GBP",
      },
      12,
      1,
    );

    expect(underLimits.isAthleteQuotaReached).toBe(false);
    expect(underLimits.isBranchQuotaReached).toBe(false);
    expect(underLimits.currency).toBe("GBP");
    expect(formatTrialEndsAt(underLimits.trialEndsAt)).toBeTruthy();
  });

  it("treats maxAthletes/maxBranches === 0 as uncapped (quota not reached)", () => {
    const uncapped = resolveTenantLimits(
      {
        planTier: "enterprise",
        subscriptionStatus: "active",
        maxAthletes: 0,
        maxBranches: 0,
        activeAthletesCount: 500,
        activeBranchesCount: 25,
      },
      500,
      25,
    );

    expect(uncapped.isAthleteQuotaReached).toBe(false);
    expect(uncapped.isBranchQuotaReached).toBe(false);
  });
});
