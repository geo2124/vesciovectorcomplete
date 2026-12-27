export type PlanTier = "starter" | "growth" | "pro" | "enterprise";

export type SubscriptionStatus = "trialing" | "active" | "past_due" | "suspended" | "canceled";

export type TrialEndsAtValue =
  string | { toDate: () => Date } | { seconds: number; nanoseconds?: number } | null;

export interface CanonicalTenantSaasFields {
  academyId?: string;
  planTier: PlanTier;
  subscriptionStatus: SubscriptionStatus;
  trialEndsAt: TrialEndsAtValue;
  maxAthletes: number;
  maxBranches: number;
  activeAthletesCount: number;
  activeBranchesCount: number;
  currency: string;
}

/**
 * Protected billing, quota, and identity fields on `/tenants/{academyId}`.
 * Non-platformAdmin clients MUST NEVER send these keys in Firestore writes so
 * client payloads remain 100% aligned with server-side Firestore field locks.
 */
export const PROTECTED_TENANT_BILLING_FIELDS = [
  "academyId",
  "planTier",
  "subscriptionStatus",
  "trialEndsAt",
  "maxAthletes",
  "maxBranches",
  "activeAthletesCount",
  "activeBranchesCount",
  // Legacy aliases locked alongside canonical billing/quota keys
  "plan",
  "playersLimit",
  "branchesLimit",
] as const;

export const DEFAULT_CURRENCY = "USD";

export const DEFAULT_SUPPORTED_CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "CAD",
  "AUD",
  "AED",
  "SAR",
] as const;

export const DEFAULT_PAYMENT_METHODS = ["Card", "Bank Transfer", "Cash", "Online Payment"] as const;

export function normalizePlanTier(raw?: unknown): PlanTier {
  const val = String(raw ?? "")
    .trim()
    .toLowerCase();
  if (val === "starter") return "starter";
  if (val === "growth") return "growth";
  if (val === "pro") return "pro";
  if (val === "enterprise" || val === "elite") return "enterprise";
  return "pro";
}

export function normalizeSubscriptionStatus(raw?: unknown): SubscriptionStatus {
  const val = String(raw ?? "")
    .trim()
    .toLowerCase();
  if (val === "trialing") return "trialing";
  if (val === "active") return "active";
  if (val === "past_due") return "past_due";
  if (val === "suspended") return "suspended";
  if (val === "canceled" || val === "cancelled") return "canceled";
  return "active";
}

export function normalizeCurrency(raw?: unknown): string {
  const val = String(raw ?? "")
    .trim()
    .toUpperCase();
  return val || DEFAULT_CURRENCY;
}

export function formatPlanTierLabel(tier: PlanTier): string {
  switch (tier) {
    case "starter":
      return "Starter";
    case "growth":
      return "Growth";
    case "pro":
      return "Pro";
    case "enterprise":
      return "Enterprise";
  }
}

export function formatSubscriptionStatusLabel(status: SubscriptionStatus): string {
  switch (status) {
    case "trialing":
      return "Trialing";
    case "active":
      return "Active";
    case "past_due":
      return "Past Due";
    case "suspended":
      return "Suspended";
    case "canceled":
      return "Canceled";
  }
}

export function formatTrialEndsAt(trialEndsAt?: TrialEndsAtValue): string | null {
  if (!trialEndsAt) return null;
  if (typeof trialEndsAt === "string") {
    const d = new Date(trialEndsAt);
    return Number.isNaN(d.getTime()) ? trialEndsAt : d.toISOString().slice(0, 10);
  }
  if (typeof trialEndsAt === "object") {
    if ("toDate" in trialEndsAt && typeof trialEndsAt.toDate === "function") {
      const d = trialEndsAt.toDate();
      return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
    }
    if ("seconds" in trialEndsAt && typeof trialEndsAt.seconds === "number") {
      const d = new Date(trialEndsAt.seconds * 1000);
      return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
    }
  }
  return null;
}

export function stripProtectedTenantFields<T extends Record<string, unknown>>(
  payload: T,
  allowProtectedFields = false,
): T {
  if (allowProtectedFields) {
    return { ...payload };
  }
  const copy = { ...payload };
  for (const key of PROTECTED_TENANT_BILLING_FIELDS) {
    if (key in copy) {
      delete copy[key];
    }
  }
  return copy;
}

export interface ResolvedTenantSaasState extends CanonicalTenantSaasFields {
  isSuspended: boolean;
  isAthleteQuotaReached: boolean;
  isBranchQuotaReached: boolean;
}

type PartialTenantLike = Partial<CanonicalTenantSaasFields> & {
  plan?: string;
  playersLimit?: number;
  branchesLimit?: number;
  playersUsed?: number;
  branchesUsed?: number;
};

export function resolveTenantLimits(
  academy?: PartialTenantLike | null,
  liveAthletesCount?: number,
  liveBranchesCount?: number,
): ResolvedTenantSaasState {
  const planTier = normalizePlanTier(academy?.planTier ?? academy?.plan);
  const subscriptionStatus = normalizeSubscriptionStatus(academy?.subscriptionStatus);
  const trialEndsAt = academy?.trialEndsAt ?? null;
  const maxAthletes =
    typeof academy?.maxAthletes === "number" && Number.isFinite(academy.maxAthletes)
      ? academy.maxAthletes
      : typeof academy?.playersLimit === "number" && Number.isFinite(academy.playersLimit)
        ? academy.playersLimit
        : 400;
  const maxBranches =
    typeof academy?.maxBranches === "number" && Number.isFinite(academy.maxBranches)
      ? academy.maxBranches
      : typeof academy?.branchesLimit === "number" && Number.isFinite(academy.branchesLimit)
        ? academy.branchesLimit
        : 10;

  const storedAthletes =
    typeof academy?.activeAthletesCount === "number" && Number.isFinite(academy.activeAthletesCount)
      ? academy.activeAthletesCount
      : typeof academy?.playersUsed === "number" && Number.isFinite(academy.playersUsed)
        ? academy.playersUsed
        : 0;
  const storedBranches =
    typeof academy?.activeBranchesCount === "number" && Number.isFinite(academy.activeBranchesCount)
      ? academy.activeBranchesCount
      : typeof academy?.branchesUsed === "number" && Number.isFinite(academy.branchesUsed)
        ? academy.branchesUsed
        : 0;

  const activeAthletesCount =
    typeof liveAthletesCount === "number" && Number.isFinite(liveAthletesCount)
      ? Math.max(storedAthletes, liveAthletesCount)
      : storedAthletes;
  const activeBranchesCount =
    typeof liveBranchesCount === "number" && Number.isFinite(liveBranchesCount)
      ? Math.max(storedBranches, liveBranchesCount)
      : storedBranches;

  const currency = normalizeCurrency(academy?.currency);
  const isSuspended = subscriptionStatus === "suspended";
  const isAthleteQuotaReached = maxAthletes > 0 && activeAthletesCount >= maxAthletes;
  const isBranchQuotaReached = maxBranches > 0 && activeBranchesCount >= maxBranches;

  return {
    academyId: academy?.academyId,
    planTier,
    subscriptionStatus,
    trialEndsAt,
    maxAthletes,
    maxBranches,
    activeAthletesCount,
    activeBranchesCount,
    currency,
    isSuspended,
    isAthleteQuotaReached,
    isBranchQuotaReached,
  };
}
