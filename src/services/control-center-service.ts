import { collection, doc, getDoc, getDocs, onSnapshot, type Unsubscribe } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { db, functions } from "@/lib/firebase";
import {
  DEFAULT_CURRENCY,
  normalizeCurrency,
  normalizePlanTier,
  normalizeSubscriptionStatus,
  resolveTenantLimits,
  type CanonicalTenantSaasFields,
  type PlanTier,
  type SubscriptionStatus,
  type TrialEndsAtValue,
} from "@/lib/saas-tenant";
import { normalizeTenantSlug } from "@/lib/utils";

export const PLAN_TIER_DEFAULTS: Record<PlanTier, { maxAthletes: number; maxBranches: number }> = {
  starter: { maxAthletes: 150, maxBranches: 1 },
  growth: { maxAthletes: 400, maxBranches: 3 },
  pro: { maxAthletes: 1000, maxBranches: 10 },
  enterprise: { maxAthletes: 5000, maxBranches: 50 },
};

export interface ControlCenterTenant extends CanonicalTenantSaasFields {
  academyId: string;
  slug: string;
  name: string;
  adminEmail: string;
  adminName: string;
  seedSampleData: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface ProvisionAcademyInput {
  academyName: string;
  slug?: string;
  adminEmail: string;
  adminName: string;
  planTier: PlanTier;
  subscriptionStatus: "trialing" | "active";
  trialDays?: number;
  currency?: string;
  seedSampleData?: boolean;
  maxAthletes?: number;
  maxBranches?: number;
}

export interface ProvisionAcademyPayload {
  academyId: string;
  slug: string;
  academyName: string;
  name: string;
  adminEmail: string;
  adminName: string;
  planTier: PlanTier;
  subscriptionStatus: "trialing" | "active";
  trialDays: number | null;
  currency: string;
  seedSampleData: boolean;
  maxAthletes: number;
  maxBranches: number;
}

export interface ProvisionAcademyResult {
  academyId: string;
  slug: string;
  name: string;
  planTier: PlanTier;
  subscriptionStatus: SubscriptionStatus;
  trialEndsAt: string | null;
  currency: string;
  maxAthletes: number;
  maxBranches: number;
  seedSampleData: boolean;
  invitedAdminUid?: string | null;
  resetLink?: string | null;
}

export interface UpdateTenantPlanLimits {
  maxAthletes?: number;
  maxBranches?: number;
}

export interface UpdateTenantSubscriptionResult {
  academyId: string;
  planTier?: PlanTier;
  subscriptionStatus?: SubscriptionStatus;
  trialEndsAt?: string | null;
  maxAthletes?: number;
  maxBranches?: number;
  updatedAt?: string;
}

export interface TenantUsageStats {
  tenantId: string;
  activeAthletesCount: number;
  maxAthletes: number;
  athletesUtilizationPct: number;
  activeBranchesCount: number;
  maxBranches: number;
  branchesUtilizationPct: number;
  subscriptionStatus: SubscriptionStatus;
  planTier: PlanTier;
  trialEndsAt: TrialEndsAtValue;
  currency: string;
  isAthleteQuotaReached: boolean;
  isBranchQuotaReached: boolean;
}

export interface InviteAcademyMemberInput {
  tenantId: string;
  email: string;
  name: string;
  role: string;
  branch?: string;
}

export interface InviteAcademyMemberResult {
  academyId: string;
  email: string;
  name: string;
  role: string;
  uid?: string | null;
  invited: boolean;
  resetLink?: string | null;
}

function toIsoStringOrNull(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    const obj = value as { toDate?: () => Date; seconds?: number };
    if (typeof obj.toDate === "function") {
      const date = obj.toDate();
      return Number.isNaN(date.getTime()) ? null : date.toISOString();
    }
    if (typeof obj.seconds === "number") {
      const date = new Date(obj.seconds * 1000);
      return Number.isNaN(date.getTime()) ? null : date.toISOString();
    }
  }
  return null;
}

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function readNonNegativeInteger(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return Math.floor(value);
  }
  return undefined;
}

export function generateAcademySlug(academyName: string, explicitSlug?: string): string {
  const candidate = (explicitSlug ?? "").trim() || academyName.trim();
  const slugified = candidate
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return normalizeTenantSlug(slugified);
}

export function mapTenantDoc(
  id: string,
  raw: Record<string, unknown> | undefined | null,
): ControlCenterTenant {
  const data = raw ?? {};
  const academyId = normalizeTenantSlug(readString(data.academyId) || readString(data.slug) || id);
  const slug = normalizeTenantSlug(readString(data.slug) || academyId || id);
  const planTier = normalizePlanTier(data.planTier ?? data.plan ?? data.package);
  const defaults = PLAN_TIER_DEFAULTS[planTier];

  const resolved = resolveTenantLimits({
    academyId,
    planTier,
    subscriptionStatus: normalizeSubscriptionStatus(data.subscriptionStatus),
    trialEndsAt: (data.trialEndsAt as TrialEndsAtValue) ?? null,
    maxAthletes:
      readNonNegativeInteger(data.maxAthletes) ??
      readNonNegativeInteger(data.playersLimit) ??
      defaults.maxAthletes,
    maxBranches:
      readNonNegativeInteger(data.maxBranches) ??
      readNonNegativeInteger(data.branchesLimit) ??
      defaults.maxBranches,
    activeAthletesCount:
      readNonNegativeInteger(data.activeAthletesCount) ??
      readNonNegativeInteger(data.playersCount) ??
      readNonNegativeInteger(data.playersUsed) ??
      0,
    activeBranchesCount:
      readNonNegativeInteger(data.activeBranchesCount) ??
      readNonNegativeInteger(data.branchesCount) ??
      readNonNegativeInteger(data.branchesUsed) ??
      0,
    currency: normalizeCurrency(data.currency),
  });

  const adminEmail =
    readString(data.adminEmail) ||
    readString(data.email) ||
    (Array.isArray(data.memberEmails) && typeof data.memberEmails[0] === "string"
      ? data.memberEmails[0].trim()
      : "");

  const adminName = readString(data.adminName) || readString(data.contact) || "";

  return {
    academyId,
    slug,
    name: readString(data.name) || academyId,
    adminEmail,
    adminName,
    planTier: resolved.planTier,
    subscriptionStatus: resolved.subscriptionStatus,
    trialEndsAt: resolved.trialEndsAt,
    maxAthletes: resolved.maxAthletes,
    maxBranches: resolved.maxBranches,
    activeAthletesCount: resolved.activeAthletesCount,
    activeBranchesCount: resolved.activeBranchesCount,
    currency: resolved.currency,
    seedSampleData: Boolean(data.seedSampleData),
    createdAt: toIsoStringOrNull(data.createdAt),
    updatedAt: toIsoStringOrNull(data.updatedAt),
  };
}

export function buildProvisionAcademyPayload(
  input: ProvisionAcademyInput,
): ProvisionAcademyPayload {
  const academyName = input.academyName.trim();
  if (!academyName) {
    throw new Error("Academy name is required.");
  }

  const slug = generateAcademySlug(academyName, input.slug);
  if (!slug) {
    throw new Error("A valid academy slug is required (alphanumeric characters and hyphens).");
  }

  const adminEmail = input.adminEmail.trim().toLowerCase();
  if (!adminEmail || !adminEmail.includes("@")) {
    throw new Error("A valid administrator email address is required.");
  }

  const adminName = input.adminName.trim() || academyName;
  const planTier = normalizePlanTier(input.planTier);
  const subscriptionStatus: "trialing" | "active" =
    input.subscriptionStatus === "trialing" ? "trialing" : "active";
  const defaults = PLAN_TIER_DEFAULTS[planTier];

  const maxAthletes = readNonNegativeInteger(input.maxAthletes) ?? defaults.maxAthletes;
  const maxBranches = readNonNegativeInteger(input.maxBranches) ?? defaults.maxBranches;

  const rawTrialDays =
    typeof input.trialDays === "number" && Number.isFinite(input.trialDays)
      ? Math.max(1, Math.min(365, Math.floor(input.trialDays)))
      : null;

  const trialDays = subscriptionStatus === "trialing" ? (rawTrialDays ?? 14) : null;
  const currency = normalizeCurrency(input.currency || DEFAULT_CURRENCY);
  const seedSampleData = Boolean(input.seedSampleData);

  return {
    academyId: slug,
    slug,
    academyName,
    name: academyName,
    adminEmail,
    adminName,
    planTier,
    subscriptionStatus,
    trialDays,
    currency,
    seedSampleData,
    maxAthletes,
    maxBranches,
  };
}

export function calculateUtilizationPct(active: number, max: number): number {
  const safeActive = Number.isFinite(active) && active > 0 ? active : 0;
  if (!Number.isFinite(max) || max <= 0) {
    return 0;
  }
  return Math.round((safeActive / max) * 1000) / 10;
}

export function computeTenantUsageStats(
  tenantId: string,
  source: Record<string, unknown> | ControlCenterTenant,
): TenantUsageStats {
  const normalizedId = normalizeTenantSlug(tenantId);
  const tenant =
    "academyId" in source &&
    "maxAthletes" in source &&
    "activeAthletesCount" in source &&
    typeof source.maxAthletes === "number" &&
    typeof source.activeAthletesCount === "number"
      ? (source as ControlCenterTenant)
      : mapTenantDoc(normalizedId, source as Record<string, unknown>);

  const athletesUtilizationPct = calculateUtilizationPct(
    tenant.activeAthletesCount,
    tenant.maxAthletes,
  );
  const branchesUtilizationPct = calculateUtilizationPct(
    tenant.activeBranchesCount,
    tenant.maxBranches,
  );

  return {
    tenantId: tenant.academyId || normalizedId,
    activeAthletesCount: tenant.activeAthletesCount,
    maxAthletes: tenant.maxAthletes,
    athletesUtilizationPct,
    activeBranchesCount: tenant.activeBranchesCount,
    maxBranches: tenant.maxBranches,
    branchesUtilizationPct,
    subscriptionStatus: tenant.subscriptionStatus,
    planTier: tenant.planTier,
    trialEndsAt: tenant.trialEndsAt,
    currency: tenant.currency,
    isAthleteQuotaReached:
      tenant.maxAthletes > 0 && tenant.activeAthletesCount >= tenant.maxAthletes,
    isBranchQuotaReached:
      tenant.maxBranches > 0 && tenant.activeBranchesCount >= tenant.maxBranches,
  };
}

function sortTenants(tenants: ControlCenterTenant[]): ControlCenterTenant[] {
  return [...tenants].sort((a, b) => {
    const timeA = a.createdAt || "";
    const timeB = b.createdAt || "";
    if (timeA !== timeB) {
      return timeB.localeCompare(timeA);
    }
    return a.name.localeCompare(b.name);
  });
}

/**
 * Fetches all academy tenants from canonical `/tenants` mapped to the SaaS schema.
 */
export async function listTenants(): Promise<ControlCenterTenant[]> {
  const snapshot = await getDocs(collection(db, "tenants"));
  const mapped = snapshot.docs.map((docSnap) =>
    mapTenantDoc(docSnap.id, docSnap.data() as Record<string, unknown>),
  );
  return sortTenants(mapped);
}

/**
 * Subscribes in real time to canonical `/tenants` and returns an unsubscribe handler.
 */
export function subscribeTenants(
  onData: (tenants: ControlCenterTenant[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, "tenants"),
    (snapshot) => {
      const mapped = snapshot.docs.map((docSnap) =>
        mapTenantDoc(docSnap.id, docSnap.data() as Record<string, unknown>),
      );
      onData(sortTenants(mapped));
    },
    (error) => {
      if (onError) {
        onError(error instanceof Error ? error : new Error(String(error)));
      }
    },
  );
}

/**
 * Calls the `provisionAcademy` Cloud Function v2 to atomically create a canonical
 * `/tenants/{academyId}` workspace, assign initial admin membership/claims, and
 * optionally seed bespoke prospect demo data.
 */
export async function provisionAcademy(
  input: ProvisionAcademyInput,
): Promise<ProvisionAcademyResult> {
  const payload = buildProvisionAcademyPayload(input);
  const callable = httpsCallable<ProvisionAcademyPayload, ProvisionAcademyResult>(
    functions,
    "provisionAcademy",
  );
  const response = await callable(payload);
  return response.data;
}

/**
 * Calls the `updateTenantSubscription` Cloud Function v2 to transition a tenant's
 * canonical `subscriptionStatus` (and optionally adjust `trialEndsAt`).
 */
export async function updateTenantStatus(
  tenantId: string,
  subscriptionStatus: SubscriptionStatus,
  trialEndsAt?: string | null,
): Promise<UpdateTenantSubscriptionResult> {
  const normalizedId = normalizeTenantSlug(tenantId);
  if (!normalizedId) {
    throw new Error("A valid tenantId is required.");
  }

  const normalizedStatus = normalizeSubscriptionStatus(subscriptionStatus);
  const payload: {
    academyId: string;
    tenantId: string;
    subscriptionStatus: SubscriptionStatus;
    trialEndsAt?: string | null;
  } = {
    academyId: normalizedId,
    tenantId: normalizedId,
    subscriptionStatus: normalizedStatus,
  };

  if (trialEndsAt !== undefined) {
    payload.trialEndsAt = trialEndsAt;
  }

  const callable = httpsCallable<typeof payload, UpdateTenantSubscriptionResult>(
    functions,
    "updateTenantSubscription",
  );
  const response = await callable(payload);
  return response.data;
}

/**
 * Calls the `updateTenantSubscription` Cloud Function v2 to update canonical
 * `planTier`, `maxAthletes`, and `maxBranches`.
 */
export async function updateTenantPlan(
  tenantId: string,
  planTier: PlanTier,
  limits?: UpdateTenantPlanLimits,
): Promise<UpdateTenantSubscriptionResult> {
  const normalizedId = normalizeTenantSlug(tenantId);
  if (!normalizedId) {
    throw new Error("A valid tenantId is required.");
  }

  const normalizedTier = normalizePlanTier(planTier);
  const defaults = PLAN_TIER_DEFAULTS[normalizedTier];
  const maxAthletes = readNonNegativeInteger(limits?.maxAthletes) ?? defaults.maxAthletes;
  const maxBranches = readNonNegativeInteger(limits?.maxBranches) ?? defaults.maxBranches;

  const payload = {
    academyId: normalizedId,
    tenantId: normalizedId,
    planTier: normalizedTier,
    maxAthletes,
    maxBranches,
  };

  const callable = httpsCallable<typeof payload, UpdateTenantSubscriptionResult>(
    functions,
    "updateTenantSubscription",
  );
  const response = await callable(payload);
  return response.data;
}

/**
 * Loads canonical quota and utilization metrics for a specific tenant from `/tenants/{tenantId}`.
 */
export async function getTenantUsageStats(tenantId: string): Promise<TenantUsageStats> {
  const normalizedId = normalizeTenantSlug(tenantId);
  if (!normalizedId) {
    throw new Error("A valid tenantId is required.");
  }

  const snap = await getDoc(doc(db, "tenants", normalizedId));
  if (!snap.exists()) {
    throw new Error(`Tenant "${normalizedId}" not found.`);
  }

  return computeTenantUsageStats(normalizedId, snap.data() as Record<string, unknown>);
}

/**
 * Calls the `inviteAcademyMember` Cloud Function v2 to invite or assign a user
 * to an academy workspace with canonical membership claims.
 */
export async function inviteAcademyMember(
  input: InviteAcademyMemberInput,
): Promise<InviteAcademyMemberResult> {
  const academyId = normalizeTenantSlug(input.tenantId);
  if (!academyId) {
    throw new Error("A valid tenantId is required.");
  }

  const email = input.email.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    throw new Error("A valid email address is required.");
  }

  const name = input.name.trim() || email.split("@")[0] || "Academy Member";
  const role = input.role.trim() || "Coach";
  const branch = input.branch?.trim() || "All";

  const payload = {
    academyId,
    tenantId: academyId,
    email,
    name,
    role,
    branch,
  };

  const callable = httpsCallable<typeof payload, InviteAcademyMemberResult>(
    functions,
    "inviteAcademyMember",
  );
  const response = await callable(payload);
  return response.data;
}
