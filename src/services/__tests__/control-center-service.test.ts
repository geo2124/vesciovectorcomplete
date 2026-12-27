import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockHttpsCallable,
  mockCallableFn,
  mockGetDocs,
  mockGetDoc,
  mockOnSnapshot,
  mockCollection,
  mockDoc,
} = vi.hoisted(() => {
  const callableFn = vi.fn();
  return {
    mockCallableFn: callableFn,
    mockHttpsCallable: vi.fn(() => callableFn),
    mockGetDocs: vi.fn(),
    mockGetDoc: vi.fn(),
    mockOnSnapshot: vi.fn(),
    mockCollection: vi.fn((_db: unknown, path: string) => ({ path })),
    mockDoc: vi.fn((_db: unknown, path: string, id: string) => ({ path, id })),
  };
});

vi.mock("firebase/functions", () => ({
  httpsCallable: mockHttpsCallable,
}));

vi.mock("firebase/firestore", () => ({
  collection: mockCollection,
  doc: mockDoc,
  getDocs: mockGetDocs,
  getDoc: mockGetDoc,
  onSnapshot: mockOnSnapshot,
}));

vi.mock("@/lib/firebase", () => ({
  db: { __mockDb: true },
  functions: { __mockFunctions: true },
}));

import {
  PLAN_TIER_DEFAULTS,
  buildProvisionAcademyPayload,
  calculateUtilizationPct,
  computeTenantUsageStats,
  generateAcademySlug,
  getTenantUsageStats,
  inviteAcademyMember,
  listTenants,
  mapTenantDoc,
  provisionAcademy,
  subscribeTenants,
  updateTenantPlan,
  updateTenantStatus,
} from "../control-center-service";

describe("control-center-service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("generateAcademySlug", () => {
    it("auto-generates a clean URL slug from academyName when explicitSlug is omitted", () => {
      expect(generateAcademySlug("Apex Hoops Academy (North)")).toBe("apex-hoops-academy-north");
    });

    it("normalizes an explicit slug override", () => {
      expect(generateAcademySlug("Ignored Name", "  Metro_Elite-2026! ")).toBe("metro-elite-2026");
    });
  });

  describe("buildProvisionAcademyPayload", () => {
    it("defaults currency to USD, maps canonical plan defaults, and normalizes fields", () => {
      const payload = buildProvisionAcademyPayload({
        academyName: "Summit Basketball Club",
        adminEmail: "  Director@SummitClub.ORG ",
        adminName: "  Jordan Blake ",
        planTier: "growth",
        subscriptionStatus: "active",
      });

      expect(payload).toEqual({
        academyId: "summit-basketball-club",
        slug: "summit-basketball-club",
        academyName: "Summit Basketball Club",
        name: "Summit Basketball Club",
        adminEmail: "director@summitclub.org",
        adminName: "Jordan Blake",
        planTier: "growth",
        subscriptionStatus: "active",
        trialDays: null,
        currency: "USD",
        seedSampleData: false,
        maxAthletes: PLAN_TIER_DEFAULTS.growth.maxAthletes,
        maxBranches: PLAN_TIER_DEFAULTS.growth.maxBranches,
      });
    });

    it("passes seedSampleData: true and trialDays cleanly for bespoke prospect demo provisioning", () => {
      const payload = buildProvisionAcademyPayload({
        academyName: "Prospect Hoops Lab",
        slug: "prospect-hoops",
        adminEmail: "vp@prospecthoops.io",
        adminName: "Elena Vance",
        planTier: "pro",
        subscriptionStatus: "trialing",
        trialDays: 21,
        currency: "eur",
        seedSampleData: true,
        maxAthletes: 500,
        maxBranches: 5,
      });

      expect(payload).toMatchObject({
        academyId: "prospect-hoops",
        slug: "prospect-hoops",
        planTier: "pro",
        subscriptionStatus: "trialing",
        trialDays: 21,
        currency: "EUR",
        seedSampleData: true,
        maxAthletes: 500,
        maxBranches: 5,
      });
    });

    it("defaults trialDays to 14 when subscriptionStatus is trialing and trialDays is omitted", () => {
      const payload = buildProvisionAcademyPayload({
        academyName: "Trial Academy",
        adminEmail: "owner@trialacademy.com",
        adminName: "Sam Park",
        planTier: "starter",
        subscriptionStatus: "trialing",
        seedSampleData: true,
      });

      expect(payload.trialDays).toBe(14);
      expect(payload.currency).toBe("USD");
      expect(payload.seedSampleData).toBe(true);
    });

    it("throws clear validation errors on missing academy name or invalid admin email", () => {
      expect(() =>
        buildProvisionAcademyPayload({
          academyName: "   ",
          adminEmail: "admin@club.com",
          adminName: "Admin",
          planTier: "starter",
          subscriptionStatus: "active",
        }),
      ).toThrow(/Academy name is required/i);

      expect(() =>
        buildProvisionAcademyPayload({
          academyName: "Valid Club",
          adminEmail: "invalid-email",
          adminName: "Admin",
          planTier: "starter",
          subscriptionStatus: "active",
        }),
      ).toThrow(/valid administrator email/i);
    });
  });

  describe("mapTenantDoc & utilization math", () => {
    it("maps raw Firestore tenant documents to canonical SaaS schema with USD fallback", () => {
      const mapped = mapTenantDoc("apex-academy", {
        name: "Apex Academy",
        planTier: "pro",
        subscriptionStatus: "trialing",
        trialEndsAt: "2026-06-30T00:00:00.000Z",
        maxAthletes: 1000,
        maxBranches: 10,
        activeAthletesCount: 250,
        activeBranchesCount: 3,
        adminEmail: "lead@apex.io",
        seedSampleData: true,
      });

      expect(mapped).toMatchObject({
        academyId: "apex-academy",
        slug: "apex-academy",
        name: "Apex Academy",
        planTier: "pro",
        subscriptionStatus: "trialing",
        trialEndsAt: "2026-06-30T00:00:00.000Z",
        maxAthletes: 1000,
        maxBranches: 10,
        activeAthletesCount: 250,
        activeBranchesCount: 3,
        currency: "USD",
        seedSampleData: true,
      });
    });

    it("computes accurate utilization percentages and quota flags", () => {
      expect(calculateUtilizationPct(75, 150)).toBe(50);
      expect(calculateUtilizationPct(1, 3)).toBe(33.3);
      expect(calculateUtilizationPct(25, 0)).toBe(0);
      expect(calculateUtilizationPct(180, 150)).toBe(120);

      const stats = computeTenantUsageStats("north-hoops", {
        academyId: "north-hoops",
        planTier: "starter",
        subscriptionStatus: "active",
        trialEndsAt: null,
        maxAthletes: 150,
        maxBranches: 2,
        activeAthletesCount: 150,
        activeBranchesCount: 1,
        currency: "USD",
      });

      expect(stats).toEqual({
        tenantId: "north-hoops",
        activeAthletesCount: 150,
        maxAthletes: 150,
        athletesUtilizationPct: 100,
        activeBranchesCount: 1,
        maxBranches: 2,
        branchesUtilizationPct: 50,
        subscriptionStatus: "active",
        planTier: "starter",
        trialEndsAt: null,
        currency: "USD",
        isAthleteQuotaReached: true,
        isBranchQuotaReached: false,
      });
    });
  });

  describe("Firestore & Cloud Functions v2 service calls", () => {
    it("listTenants reads exclusively from canonical /tenants", async () => {
      mockGetDocs.mockResolvedValue({
        docs: [
          {
            id: "alpha",
            data: () => ({
              name: "Alpha Academy",
              planTier: "starter",
              subscriptionStatus: "active",
              createdAt: "2026-01-10T00:00:00.000Z",
            }),
          },
          {
            id: "beta",
            data: () => ({
              name: "Beta Academy",
              planTier: "pro",
              subscriptionStatus: "trialing",
              createdAt: "2026-02-15T00:00:00.000Z",
            }),
          },
        ],
      });

      const tenants = await listTenants();
      expect(mockCollection).toHaveBeenCalledWith({ __mockDb: true }, "tenants");
      expect(tenants.map((t) => t.academyId)).toEqual(["beta", "alpha"]);
      expect(tenants[0]!.currency).toBe("USD");
    });

    it("subscribeTenants attaches an onSnapshot listener to /tenants and returns unsubscribe", () => {
      const unsub = vi.fn();
      mockOnSnapshot.mockImplementation((_ref, onNext) => {
        onNext({
          docs: [
            {
              id: "demo-one",
              data: () => ({
                name: "Demo One",
                planTier: "growth",
                subscriptionStatus: "trialing",
                seedSampleData: true,
              }),
            },
          ],
        });
        return unsub;
      });

      const onData = vi.fn();
      const stop = subscribeTenants(onData);
      expect(mockCollection).toHaveBeenCalledWith({ __mockDb: true }, "tenants");
      expect(onData).toHaveBeenCalledTimes(1);
      expect(onData.mock.calls[0]![0][0]).toMatchObject({
        academyId: "demo-one",
        planTier: "growth",
        subscriptionStatus: "trialing",
        currency: "USD",
        seedSampleData: true,
      });
      stop();
      expect(unsub).toHaveBeenCalledTimes(1);
    });

    it("provisionAcademy invokes the provisionAcademy callable with normalized payload and seedSampleData", async () => {
      mockCallableFn.mockResolvedValue({
        data: {
          academyId: "prospect-demo",
          slug: "prospect-demo",
          name: "Prospect Demo",
          planTier: "pro",
          subscriptionStatus: "trialing",
          trialEndsAt: "2026-07-01T00:00:00.000Z",
          currency: "USD",
          maxAthletes: 1000,
          maxBranches: 10,
          seedSampleData: true,
        },
      });

      const result = await provisionAcademy({
        academyName: "Prospect Demo",
        adminEmail: "buyer@prospect.com",
        adminName: "Buyer Lead",
        planTier: "pro",
        subscriptionStatus: "trialing",
        seedSampleData: true,
      });

      expect(mockHttpsCallable).toHaveBeenCalledWith({ __mockFunctions: true }, "provisionAcademy");
      expect(mockCallableFn).toHaveBeenCalledWith(
        expect.objectContaining({
          academyId: "prospect-demo",
          currency: "USD",
          seedSampleData: true,
          subscriptionStatus: "trialing",
          trialDays: 14,
        }),
      );
      expect(result.seedSampleData).toBe(true);
    });

    it("updateTenantStatus and updateTenantPlan invoke updateTenantSubscription callable", async () => {
      mockCallableFn.mockResolvedValue({
        data: { academyId: "club-a", subscriptionStatus: "suspended" },
      });

      await updateTenantStatus("Club-A", "suspended", null);
      expect(mockHttpsCallable).toHaveBeenCalledWith(
        { __mockFunctions: true },
        "updateTenantSubscription",
      );
      expect(mockCallableFn).toHaveBeenCalledWith({
        academyId: "club-a",
        tenantId: "club-a",
        subscriptionStatus: "suspended",
        trialEndsAt: null,
      });

      mockCallableFn.mockResolvedValue({
        data: { academyId: "club-a", planTier: "enterprise", maxAthletes: 2500, maxBranches: 25 },
      });

      await updateTenantPlan("club-a", "enterprise", { maxAthletes: 2500, maxBranches: 25 });
      expect(mockCallableFn).toHaveBeenLastCalledWith({
        academyId: "club-a",
        tenantId: "club-a",
        planTier: "enterprise",
        maxAthletes: 2500,
        maxBranches: 25,
      });
    });

    it("getTenantUsageStats reads /tenants/{tenantId} and returns computed utilization metrics", async () => {
      mockGetDoc.mockResolvedValue({
        exists: () => true,
        data: () => ({
          academyId: "metro-hoops",
          planTier: "growth",
          subscriptionStatus: "active",
          trialEndsAt: null,
          maxAthletes: 400,
          maxBranches: 4,
          activeAthletesCount: 300,
          activeBranchesCount: 3,
          currency: "USD",
        }),
      });

      const stats = await getTenantUsageStats("Metro-Hoops");
      expect(mockDoc).toHaveBeenCalledWith({ __mockDb: true }, "tenants", "metro-hoops");
      expect(stats.athletesUtilizationPct).toBe(75);
      expect(stats.branchesUtilizationPct).toBe(75);
      expect(stats.planTier).toBe("growth");
    });

    it("inviteAcademyMember invokes inviteAcademyMember callable with normalized arguments", async () => {
      mockCallableFn.mockResolvedValue({
        data: {
          academyId: "metro-hoops",
          email: "coach@metro.org",
          name: "Coach Lee",
          role: "Coach",
          invited: true,
        },
      });

      const result = await inviteAcademyMember({
        tenantId: "Metro-Hoops",
        email: "  COACH@METRO.ORG ",
        name: " Coach Lee ",
        role: "Coach",
      });

      expect(mockHttpsCallable).toHaveBeenCalledWith(
        { __mockFunctions: true },
        "inviteAcademyMember",
      );
      expect(mockCallableFn).toHaveBeenCalledWith({
        academyId: "metro-hoops",
        tenantId: "metro-hoops",
        email: "coach@metro.org",
        name: "Coach Lee",
        role: "Coach",
        branch: "All",
      });
      expect(result.invited).toBe(true);
    });
  });
});
