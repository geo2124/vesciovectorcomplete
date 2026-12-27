import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Copy,
  CreditCard,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useControlCenterShell } from "@/components/control-center/control-center-context";
import { useAuth } from "@/lib/auth";
import {
  DEFAULT_CURRENCY,
  DEFAULT_SUPPORTED_CURRENCIES,
  formatPlanTierLabel,
  formatSubscriptionStatusLabel,
  formatTrialEndsAt,
  type PlanTier,
  type SubscriptionStatus,
} from "@/lib/saas-tenant";
import {
  calculateUtilizationPct,
  computeTenantUsageStats,
  generateAcademySlug,
  getTenantUsageStats,
  inviteAcademyMember,
  listTenants,
  PLAN_TIER_DEFAULTS,
  provisionAcademy,
  subscribeTenants,
  updateTenantPlan,
  updateTenantStatus,
  type ControlCenterTenant,
  type TenantUsageStats,
} from "@/services/control-center-service";

export const Route = createFileRoute("/control-center/")({
  head: () => ({
    meta: [
      { title: "Control Center — Vescio Vector" },
      {
        name: "description",
        content:
          "Vescio Vector Super-Admin Control Center for multi-tenant academy provisioning, plans, quotas, and lifecycle governance.",
      },
      { property: "og:title", content: "Control Center — Vescio Vector" },
      {
        property: "og:description",
        content: "Manage Vescio Vector academy tenants, subscriptions, and trial workspaces.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: ControlCenterDashboardPage,
});

const PLAN_TIERS: PlanTier[] = ["starter", "growth", "pro", "enterprise"];
const SUBSCRIPTION_STATUSES: SubscriptionStatus[] = [
  "active",
  "trialing",
  "past_due",
  "suspended",
  "canceled",
];
const INVITE_ROLES = ["Academy Admin", "Branch Manager", "Coach", "Accountant", "Parent"] as const;

function statusBadgeClass(status: SubscriptionStatus): string {
  switch (status) {
    case "active":
      return "border-[#225848] bg-[#102E29] text-[#4DE2C2]";
    case "trialing":
      return "border-[#254C61] bg-[#102736] text-[#66D2F5]";
    case "past_due":
      return "border-[#5D4120] bg-[#2F2112] text-[#F4AA62]";
    case "suspended":
      return "border-[#63292C] bg-[#301619] text-[#F2A49A]";
    case "canceled":
      return "border-[#2A3F47] bg-[#14252C] text-[#9BB6BF]";
  }
}

function planBadgeClass(tier: PlanTier): string {
  switch (tier) {
    case "starter":
      return "border-[#2A3F47] bg-[#14252C] text-[#C5D8DE]";
    case "growth":
      return "border-[#254D57] bg-[#102930] text-[#58E5D8]";
    case "pro":
      return "border-[#25555B] bg-[#113038] text-[#35D4C6]";
    case "enterprise":
      return "border-[#4A5A2A] bg-[#222E14] text-[#C8ED69]";
  }
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (typeof error === "object" && error !== null && "message" in error) {
    const msg = (error as { message?: unknown }).message;
    if (typeof msg === "string" && msg.trim()) return msg;
  }
  return fallback;
}

function formatIsoTimestamp(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ControlCenterDashboardPage() {
  const navigate = useNavigate();
  const { setActiveTenant } = useAuth();
  const {
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    setCounts,
    registerProvisionTrigger,
  } = useControlCenterShell();

  const [tenants, setTenants] = useState<ControlCenterTenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [listenerError, setListenerError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<"all" | SubscriptionStatus>("all");
  const [planFilter, setPlanFilter] = useState<"all" | PlanTier>("all");

  // Provision Modal State
  const [showProvisionModal, setShowProvisionModal] = useState(false);
  const [provisionName, setProvisionName] = useState("");
  const [provisionSlug, setProvisionSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [provisionAdminName, setProvisionAdminName] = useState("");
  const [provisionAdminEmail, setProvisionAdminEmail] = useState("");
  const [provisionPlanTier, setProvisionPlanTier] = useState<PlanTier>("pro");
  const [provisionStatus, setProvisionStatus] = useState<"trialing" | "active">("active");
  const [provisionTrialDays, setProvisionTrialDays] = useState(14);
  const [provisionCurrency, setProvisionCurrency] = useState(DEFAULT_CURRENCY);
  const [provisionSeedSample, setProvisionSeedSample] = useState(false);
  const [provisionMaxAthletes, setProvisionMaxAthletes] = useState(
    PLAN_TIER_DEFAULTS.pro.maxAthletes,
  );
  const [provisionMaxBranches, setProvisionMaxBranches] = useState(
    PLAN_TIER_DEFAULTS.pro.maxBranches,
  );
  const [provisioning, setProvisioning] = useState(false);
  const [lastProvisionBanner, setLastProvisionBanner] = useState<{
    academyName: string;
    academyId: string;
    resetLink?: string | null;
  } | null>(null);

  // Manage Tenant Lifecycle Drawer State
  const [managedTenantId, setManagedTenantId] = useState<string | null>(null);
  const [managedUsage, setManagedUsage] = useState<TenantUsageStats | null>(null);
  const [usageLoading, setUsageLoading] = useState(false);
  const [editPlanTier, setEditPlanTier] = useState<PlanTier>("pro");
  const [editMaxAthletes, setEditMaxAthletes] = useState(1000);
  const [editMaxBranches, setEditMaxBranches] = useState(10);
  const [editStatus, setEditStatus] = useState<SubscriptionStatus>("active");
  const [editTrialEndsAt, setEditTrialEndsAt] = useState("");
  const [confirmSuspendArmed, setConfirmSuspendArmed] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);

  // Invite Academy Member State (inside Manage Drawer)
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState<string>("Academy Admin");
  const [inviteBranch, setInviteBranch] = useState("All");
  const [invitingMember, setInvitingMember] = useState(false);
  const [lastInviteLink, setLastInviteLink] = useState<string | null>(null);

  useEffect(() => {
    registerProvisionTrigger(() => setShowProvisionModal(true));
    return () => registerProvisionTrigger(null);
  }, [registerProvisionTrigger]);

  useEffect(() => {
    setLoading(true);
    setListenerError(null);
    const unsubscribe = subscribeTenants(
      (nextTenants) => {
        setTenants(nextTenants);
        setLoading(false);
        setListenerError(null);
      },
      (err) => {
        setListenerError(getErrorMessage(err, "Unable to subscribe to academy tenants."));
        setLoading(false);
      },
    );
    return () => unsubscribe();
  }, []);

  const handleManualRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const fresh = await listTenants();
      setTenants(fresh);
      setListenerError(null);
      toast.success(`Synced ${fresh.length} academy workspaces.`);
    } catch (err) {
      const message = getErrorMessage(err, "Failed to refresh tenants.");
      setListenerError(message);
      toast.error(message);
    } finally {
      setRefreshing(false);
    }
  }, []);

  const managedTenant = useMemo(
    () => (managedTenantId ? tenants.find((t) => t.academyId === managedTenantId) || null : null),
    [managedTenantId, tenants],
  );

  const openManageDrawer = useCallback(async (tenant: ControlCenterTenant) => {
    setManagedTenantId(tenant.academyId);
    setEditPlanTier(tenant.planTier);
    setEditMaxAthletes(tenant.maxAthletes);
    setEditMaxBranches(tenant.maxBranches);
    setEditStatus(tenant.subscriptionStatus);
    setEditTrialEndsAt(formatTrialEndsAt(tenant.trialEndsAt) || "");
    setConfirmSuspendArmed(false);
    setLastInviteLink(null);
    setInviteEmail("");
    setInviteName("");
    setInviteRole("Academy Admin");
    setInviteBranch("All");

    setManagedUsage(computeTenantUsageStats(tenant.academyId, tenant));
    setUsageLoading(true);
    try {
      const liveStats = await getTenantUsageStats(tenant.academyId);
      setManagedUsage(liveStats);
    } catch {
      // Keep local computed snapshot if getDoc fails transiently
    } finally {
      setUsageLoading(false);
    }
  }, []);

  const closeManageDrawer = () => {
    setManagedTenantId(null);
    setConfirmSuspendArmed(false);
    setLastInviteLink(null);
  };

  const handleInspectWorkspace = (academyId: string) => {
    setActiveTenant(academyId);
    navigate({ to: "/app" });
  };

  const resetProvisionForm = () => {
    setProvisionName("");
    setProvisionSlug("");
    setSlugTouched(false);
    setProvisionAdminName("");
    setProvisionAdminEmail("");
    setProvisionPlanTier("pro");
    setProvisionStatus("active");
    setProvisionTrialDays(14);
    setProvisionCurrency(DEFAULT_CURRENCY);
    setProvisionSeedSample(false);
    setProvisionMaxAthletes(PLAN_TIER_DEFAULTS.pro.maxAthletes);
    setProvisionMaxBranches(PLAN_TIER_DEFAULTS.pro.maxBranches);
  };

  const handleProvisionPlanChange = (tier: PlanTier) => {
    setProvisionPlanTier(tier);
    setProvisionMaxAthletes(PLAN_TIER_DEFAULTS[tier].maxAthletes);
    setProvisionMaxBranches(PLAN_TIER_DEFAULTS[tier].maxBranches);
  };

  const handleProvisionSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setProvisioning(true);
    try {
      const result = await provisionAcademy({
        academyName: provisionName,
        slug: provisionSlug || undefined,
        adminEmail: provisionAdminEmail,
        adminName: provisionAdminName || provisionName,
        planTier: provisionPlanTier,
        subscriptionStatus: provisionStatus,
        trialDays: provisionStatus === "trialing" ? provisionTrialDays : undefined,
        currency: provisionCurrency,
        seedSampleData: provisionSeedSample,
        maxAthletes: provisionMaxAthletes,
        maxBranches: provisionMaxBranches,
      });

      toast.success(
        `Provisioned ${result.name} (${result.academyId})${result.seedSampleData ? " with demo data" : ""}.`,
      );
      setLastProvisionBanner({
        academyName: result.name,
        academyId: result.academyId,
        resetLink: result.resetLink,
      });
      setShowProvisionModal(false);
      resetProvisionForm();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to provision academy workspace."));
    } finally {
      setProvisioning(false);
    }
  };

  const handleEditPlanTierChange = (tier: PlanTier) => {
    setEditPlanTier(tier);
    setEditMaxAthletes(PLAN_TIER_DEFAULTS[tier].maxAthletes);
    setEditMaxBranches(PLAN_TIER_DEFAULTS[tier].maxBranches);
  };

  const handleSavePlan = async (e: FormEvent) => {
    e.preventDefault();
    if (!managedTenant) return;
    setSavingPlan(true);
    try {
      await updateTenantPlan(managedTenant.academyId, editPlanTier, {
        maxAthletes: editMaxAthletes,
        maxBranches: editMaxBranches,
      });
      toast.success(
        `Updated ${managedTenant.name} to ${formatPlanTierLabel(editPlanTier)} (${editMaxAthletes} athletes / ${editMaxBranches} branches).`,
      );
      const refreshed = await getTenantUsageStats(managedTenant.academyId);
      setManagedUsage(refreshed);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update tenant plan and quotas."));
    } finally {
      setSavingPlan(false);
    }
  };

  const handleSaveStatus = async (e: FormEvent) => {
    e.preventDefault();
    if (!managedTenant) return;

    if (
      editStatus === "suspended" &&
      managedTenant.subscriptionStatus !== "suspended" &&
      !confirmSuspendArmed
    ) {
      setConfirmSuspendArmed(true);
      return;
    }

    setSavingStatus(true);
    try {
      const normalizedTrialEnd =
        editStatus === "trialing" && editTrialEndsAt.trim()
          ? new Date(`${editTrialEndsAt.trim()}T23:59:59.000Z`).toISOString()
          : editStatus === "trialing"
            ? undefined
            : null;

      await updateTenantStatus(managedTenant.academyId, editStatus, normalizedTrialEnd);
      toast.success(
        `${managedTenant.name} status updated to ${formatSubscriptionStatusLabel(editStatus)}.`,
      );
      setConfirmSuspendArmed(false);
      const refreshed = await getTenantUsageStats(managedTenant.academyId);
      setManagedUsage(refreshed);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update tenant subscription status."));
    } finally {
      setSavingStatus(false);
    }
  };

  const handleInviteMember = async (e: FormEvent) => {
    e.preventDefault();
    if (!managedTenant) return;
    setInvitingMember(true);
    try {
      const res = await inviteAcademyMember({
        tenantId: managedTenant.academyId,
        email: inviteEmail,
        name: inviteName,
        role: inviteRole,
        branch: inviteBranch,
      });
      toast.success(`Assigned ${res.email} as ${res.role} in ${managedTenant.name}.`);
      setLastInviteLink(res.resetLink || null);
      setInviteEmail("");
      setInviteName("");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to invite academy member."));
    } finally {
      setInvitingMember(false);
    }
  };

  const copyToClipboard = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied to clipboard.`);
    } catch {
      toast.error("Unable to copy to clipboard.");
    }
  };

  const kpis = useMemo(() => {
    const total = tenants.length;
    const active = tenants.filter((t) => t.subscriptionStatus === "active").length;
    const trialing = tenants.filter((t) => t.subscriptionStatus === "trialing").length;
    const seededDemos = tenants.filter((t) => t.seedSampleData).length;
    const pastDue = tenants.filter((t) => t.subscriptionStatus === "past_due").length;
    const suspended = tenants.filter((t) => t.subscriptionStatus === "suspended").length;
    const attention = pastDue + suspended;
    const totalAthletes = tenants.reduce((sum, t) => sum + t.activeAthletesCount, 0);
    const totalMaxAthletes = tenants.reduce((sum, t) => sum + t.maxAthletes, 0);
    const totalBranches = tenants.reduce((sum, t) => sum + t.activeBranchesCount, 0);
    const totalMaxBranches = tenants.reduce((sum, t) => sum + t.maxBranches, 0);

    const byPlan: Record<PlanTier, number> = {
      starter: 0,
      growth: 0,
      pro: 0,
      enterprise: 0,
    };
    for (const tenant of tenants) {
      byPlan[tenant.planTier] += 1;
    }

    return {
      total,
      active,
      trialing,
      seededDemos,
      pastDue,
      suspended,
      attention,
      totalAthletes,
      totalMaxAthletes,
      totalBranches,
      totalMaxBranches,
      byPlan,
    };
  }, [tenants]);

  useEffect(() => {
    setCounts({ total: kpis.total, attention: kpis.attention });
  }, [kpis.total, kpis.attention, setCounts]);

  const filteredTenants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tenants.filter((tenant) => {
      if (statusFilter !== "all" && tenant.subscriptionStatus !== statusFilter) {
        return false;
      }
      if (planFilter !== "all" && tenant.planTier !== planFilter) {
        return false;
      }
      if (q) {
        const matches =
          tenant.name.toLowerCase().includes(q) ||
          tenant.slug.toLowerCase().includes(q) ||
          tenant.academyId.toLowerCase().includes(q) ||
          tenant.adminEmail.toLowerCase().includes(q) ||
          tenant.adminName.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [tenants, statusFilter, planFilter, searchQuery]);

  const topUtilizationTenants = useMemo(() => {
    return [...tenants]
      .map((tenant) => ({
        tenant,
        pct: calculateUtilizationPct(tenant.activeAthletesCount, tenant.maxAthletes),
      }))
      .sort((a, b) => b.pct - a.pct || b.tenant.activeAthletesCount - a.tenant.activeAthletesCount)
      .slice(0, 4);
  }, [tenants]);

  const activityEntries = useMemo(() => {
    const items: Array<{
      id: string;
      timestamp: string;
      academyId: string;
      academyName: string;
      action: string;
      detail: string;
      status: SubscriptionStatus;
      planTier: PlanTier;
    }> = [];

    for (const tenant of filteredTenants) {
      if (tenant.createdAt) {
        items.push({
          id: `${tenant.academyId}-created`,
          timestamp: tenant.createdAt,
          academyId: tenant.academyId,
          academyName: tenant.name,
          action: tenant.seedSampleData
            ? "Prospect demo workspace provisioned"
            : "Academy workspace provisioned",
          detail: `${formatPlanTierLabel(tenant.planTier)} · ${tenant.maxAthletes} athletes / ${tenant.maxBranches} branches (${tenant.currency})`,
          status: tenant.subscriptionStatus,
          planTier: tenant.planTier,
        });
      }
      if (tenant.updatedAt && tenant.updatedAt !== tenant.createdAt) {
        items.push({
          id: `${tenant.academyId}-updated`,
          timestamp: tenant.updatedAt,
          academyId: tenant.academyId,
          academyName: tenant.name,
          action: "Tenant record updated",
          detail: `Status: ${formatSubscriptionStatusLabel(tenant.subscriptionStatus)} · Plan: ${formatPlanTierLabel(tenant.planTier)}`,
          status: tenant.subscriptionStatus,
          planTier: tenant.planTier,
        });
      }
    }

    return items.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [filteredTenants]);

  const computedPreviewSlug = slugTouched
    ? provisionSlug
    : generateAcademySlug(provisionName, undefined);

  const renderTenantRow = (tenant: ControlCenterTenant, compact = false) => {
    const athletePct = calculateUtilizationPct(tenant.activeAthletesCount, tenant.maxAthletes);
    const trialDate = formatTrialEndsAt(tenant.trialEndsAt);
    const quotaAlert = tenant.maxAthletes > 0 && tenant.activeAthletesCount >= tenant.maxAthletes;

    return (
      <tr key={tenant.academyId} className="hover:bg-[#132832]/65 transition-colors">
        <td className="px-4 py-3.5 align-middle">
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[#EEF7F9]">{tenant.name}</span>
              {tenant.seedSampleData && (
                <span className="inline-flex items-center gap-1 rounded border border-[#244E5B] bg-[#102933] px-1.5 py-0.5 font-mono text-[10px] text-[#35D4C6]">
                  <Sparkles className="h-2.5 w-2.5" />
                  Demo Seed
                </span>
              )}
            </div>
            <span className="font-mono text-xs text-[#7D9AA4]">{tenant.slug}</span>
            {!compact && tenant.adminEmail && (
              <span className="text-xs text-[#9BB6BF]">{tenant.adminEmail}</span>
            )}
          </div>
        </td>

        <td className="px-4 py-3.5 align-middle">
          <span
            className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-xs font-medium ${planBadgeClass(tenant.planTier)}`}
          >
            {formatPlanTierLabel(tenant.planTier)}
          </span>
        </td>

        <td className="px-4 py-3.5 align-middle">
          <span
            className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-xs font-medium ${statusBadgeClass(tenant.subscriptionStatus)}`}
          >
            {formatSubscriptionStatusLabel(tenant.subscriptionStatus)}
          </span>
        </td>

        <td className="px-4 py-3.5 align-middle">
          <div className="min-w-[130px] space-y-1">
            <div className="flex items-center justify-between gap-2 font-mono text-xs tabular-nums">
              <span className={quotaAlert ? "font-semibold text-[#F4AA62]" : "text-[#EEF7F9]"}>
                {tenant.activeAthletesCount} / {tenant.maxAthletes}
              </span>
              <span className="text-[#7D9AA4]">{athletePct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1C333D]">
              <div
                className={`h-full rounded-full ${
                  quotaAlert ? "bg-[#F4AA62]" : athletePct >= 80 ? "bg-[#C8ED69]" : "bg-[#35D4C6]"
                }`}
                style={{ width: `${Math.min(100, athletePct)}%` }}
              />
            </div>
          </div>
        </td>

        {!compact && (
          <td className="px-4 py-3.5 align-middle font-mono text-xs text-[#C5D8DE] tabular-nums">
            {tenant.activeBranchesCount} / {tenant.maxBranches}
          </td>
        )}

        {!compact && (
          <td className="px-4 py-3.5 align-middle font-mono text-xs text-[#A9C2CA]">
            {tenant.currency}
          </td>
        )}

        {!compact && (
          <td className="px-4 py-3.5 align-middle font-mono text-xs text-[#9BB6BF] tabular-nums">
            {trialDate || "—"}
          </td>
        )}

        <td className="px-4 py-3.5 align-middle text-right">
          <div className="inline-flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => void openManageDrawer(tenant)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B4149] bg-[#142831] px-2.5 py-1.5 font-mono text-xs text-[#EEF7F9] hover:border-[#35D4C6]/60 hover:bg-[#19323D] transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#35D4C6]" />
              <span>Manage</span>
            </button>
            <button
              type="button"
              onClick={() => handleInspectWorkspace(tenant.academyId)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#22464F] bg-[#0E242B] px-2.5 py-1.5 font-mono text-xs text-[#35D4C6] hover:bg-[#13323B] transition-colors cursor-pointer"
            >
              <span>Inspect</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#35D4C6]">
            Multi-Tenant Platform Governance
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#EEF7F9]">
            {activeTab === "overview" && "Platform Overview"}
            {activeTab === "academies" && "Academy Directory"}
            {activeTab === "subscriptions" && "Subscriptions & Quotas"}
            {activeTab === "activity" && "Tenant Activity Log"}
          </h1>
          <p className="mt-1 text-sm text-[#9BB6BF]">
            {activeTab === "overview" &&
              "Live health, plan distribution, and quota capacity across canonical /tenants workspaces."}
            {activeTab === "academies" &&
              "Provision workspaces, inspect tenant usage, and manage academy administrator access."}
            {activeTab === "subscriptions" &&
              "Govern canonical plan tiers, athlete and branch limits, trials, and suspension gates."}
            {activeTab === "activity" &&
              "Chronological provisioning and update events sourced directly from live /tenants records."}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleManualRefresh()}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-[#2B4149] bg-[#10212A] px-3.5 py-2 font-mono text-xs text-[#C5D8DE] hover:border-[#35D4C6]/60 hover:text-[#EEF7F9] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span>Sync</span>
          </button>
          <button
            type="button"
            onClick={() => setShowProvisionModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#35D4C6] px-4 py-2 text-xs sm:text-sm font-bold text-[#052124] hover:bg-[#58E5D8] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Provision Academy</span>
          </button>
        </div>
      </div>

      {/* Recently Provisioned Onboarding Banner */}
      {lastProvisionBanner && (
        <div className="rounded-xl border border-[#255852] bg-[#0E2829] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#EEF7F9]">
              <CheckCircle2 className="h-4 w-4 text-[#35D4C6]" />
              <span>
                {lastProvisionBanner.academyName} ({lastProvisionBanner.academyId}) is live.
              </span>
            </div>
            {lastProvisionBanner.resetLink ? (
              <p className="text-xs text-[#A9C2CA]">
                Initial administrator password-setup link generated. Copy and share securely with
                the academy admin.
              </p>
            ) : (
              <p className="text-xs text-[#A9C2CA]">
                Tenant workspace and administrator claims are ready for immediate sign-in.
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {lastProvisionBanner.resetLink && (
              <button
                type="button"
                onClick={() =>
                  void copyToClipboard(lastProvisionBanner.resetLink || "", "Onboarding link")
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#2C6862] bg-[#143738] px-3 py-1.5 font-mono text-xs text-[#35D4C6] hover:bg-[#194546] cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Setup Link</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleInspectWorkspace(lastProvisionBanner.academyId)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#35D4C6] px-3 py-1.5 font-mono text-xs font-bold text-[#052124] hover:bg-[#58E5D8] cursor-pointer"
            >
              <span>Inspect</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Dismiss notice"
              onClick={() => setLastProvisionBanner(null)}
              className="rounded-lg p-1 text-[#8AA4AD] hover:text-[#EEF7F9] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Listener Error Banner */}
      {listenerError && (
        <div className="rounded-xl border border-[#63292C] bg-[#2B1417] p-4 flex items-start gap-3 text-sm text-[#F2A49A]">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold">Unable to stream /tenants</p>
            <p className="text-xs text-[#F2A49A]/85">{listenerError}</p>
          </div>
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* 4 Live KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#233A43] bg-[#10212A] p-5">
              <div className="flex items-center justify-between">
                <p className="font-mono text-xs uppercase tracking-wider text-[#8AA4AD]">
                  Total Academies
                </p>
                <Building2 className="h-4 w-4 text-[#35D4C6]" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold text-[#EEF7F9] tabular-nums">
                {kpis.total}
              </p>
              <p className="mt-1 font-mono text-xs text-[#7D9AA4] tabular-nums">
                {kpis.totalAthletes.toLocaleString()} active athletes tracked
              </p>
            </div>

            <div className="rounded-2xl border border-[#233A43] bg-[#10212A] p-5">
              <div className="flex items-center justify-between">
                <p className="font-mono text-xs uppercase tracking-wider text-[#8AA4AD]">
                  Active Subscriptions
                </p>
                <CheckCircle2 className="h-4 w-4 text-[#4DE2C2]" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold text-[#4DE2C2] tabular-nums">
                {kpis.active}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#1C333D]">
                  <div
                    className="h-full rounded-full bg-[#35D4C6]"
                    style={{
                      width: `${kpis.total > 0 ? Math.round((kpis.active / kpis.total) * 100) : 0}%`,
                    }}
                  />
                </div>
                <span className="font-mono text-[11px] text-[#8AA4AD] tabular-nums">
                  {kpis.total > 0 ? `${Math.round((kpis.active / kpis.total) * 100)}%` : "0%"}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-[#233A43] bg-[#10212A] p-5">
              <div className="flex items-center justify-between">
                <p className="font-mono text-xs uppercase tracking-wider text-[#8AA4AD]">
                  Trialing / Demos
                </p>
                <Sparkles className="h-4 w-4 text-[#66D2F5]" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold text-[#66D2F5] tabular-nums">
                {kpis.trialing}
              </p>
              <p className="mt-1 font-mono text-xs text-[#7D9AA4] tabular-nums">
                {kpis.seededDemos} seeded prospect workspaces
              </p>
            </div>

            <div className="rounded-2xl border border-[#233A43] bg-[#10212A] p-5">
              <div className="flex items-center justify-between">
                <p className="font-mono text-xs uppercase tracking-wider text-[#8AA4AD]">
                  Past Due / Suspended
                </p>
                <ShieldAlert className="h-4 w-4 text-[#F4AA62]" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold text-[#F4AA62] tabular-nums">
                {kpis.attention}
              </p>
              <p className="mt-1 font-mono text-xs text-[#7D9AA4] tabular-nums">
                {kpis.pastDue} past due · {kpis.suspended} suspended
              </p>
            </div>
          </div>

          {/* 2-Column Live Analytics Row */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Plan Tier Distribution */}
            <div className="lg:col-span-6 rounded-2xl border border-[#233A43] bg-[#10212A] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-[#EEF7F9]">
                    Plan Tier Distribution
                  </h2>
                  <p className="text-xs text-[#8AA4AD]">
                    Live tenant allocation across canonical USD tiers
                  </p>
                </div>
                <CreditCard className="h-4 w-4 text-[#35D4C6]" />
              </div>

              <div className="space-y-3">
                {PLAN_TIERS.map((tier) => {
                  const count = kpis.byPlan[tier];
                  const pct = kpis.total > 0 ? Math.round((count / kpis.total) * 100) : 0;
                  const barColor =
                    tier === "enterprise"
                      ? "bg-[#C8ED69]"
                      : tier === "pro"
                        ? "bg-[#35D4C6]"
                        : tier === "growth"
                          ? "bg-[#66D2F5]"
                          : "bg-[#8AA4AD]";
                  return (
                    <div key={tier} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#EEF7F9]">
                          {formatPlanTierLabel(tier)}
                        </span>
                        <span className="font-mono text-[#A9C2CA] tabular-nums">
                          {count} {count === 1 ? "academy" : "academies"} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#192F38]">
                        <div
                          className={`h-full rounded-full ${barColor}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Network Quota Utilization */}
            <div className="lg:col-span-6 rounded-2xl border border-[#233A43] bg-[#10212A] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-[#EEF7F9]">
                    Network Quota Utilization
                  </h2>
                  <p className="text-xs text-[#8AA4AD]">
                    Aggregate athlete and branch usage across provisioned tenants
                  </p>
                </div>
                <Users className="h-4 w-4 text-[#C8ED69]" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#1E343D] bg-[#0B1920] p-3.5 space-y-1">
                  <p className="font-mono text-[11px] uppercase text-[#7D9AA4]">Athletes Used</p>
                  <p className="font-display text-lg font-bold text-[#EEF7F9] tabular-nums">
                    {kpis.totalAthletes.toLocaleString()}{" "}
                    <span className="font-mono text-xs font-normal text-[#7D9AA4]">
                      / {kpis.totalMaxAthletes.toLocaleString()}
                    </span>
                  </p>
                  <p className="font-mono text-[11px] text-[#35D4C6] tabular-nums">
                    {calculateUtilizationPct(kpis.totalAthletes, kpis.totalMaxAthletes)}% capacity
                  </p>
                </div>
                <div className="rounded-xl border border-[#1E343D] bg-[#0B1920] p-3.5 space-y-1">
                  <p className="font-mono text-[11px] uppercase text-[#7D9AA4]">Branches Used</p>
                  <p className="font-display text-lg font-bold text-[#EEF7F9] tabular-nums">
                    {kpis.totalBranches.toLocaleString()}{" "}
                    <span className="font-mono text-xs font-normal text-[#7D9AA4]">
                      / {kpis.totalMaxBranches.toLocaleString()}
                    </span>
                  </p>
                  <p className="font-mono text-[11px] text-[#C8ED69] tabular-nums">
                    {calculateUtilizationPct(kpis.totalBranches, kpis.totalMaxBranches)}% capacity
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#6E8E98]">
                  Highest Athlete Utilization
                </p>
                {topUtilizationTenants.length === 0 ? (
                  <p className="text-xs text-[#7D9AA4]">No academy tenants provisioned yet.</p>
                ) : (
                  topUtilizationTenants.map(({ tenant, pct }) => (
                    <div
                      key={tenant.academyId}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[#1B3038] bg-[#0C1B22] px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-[#EEF7F9] truncate">{tenant.name}</span>
                      <span className="font-mono text-[#A9C2CA] tabular-nums shrink-0">
                        {tenant.activeAthletesCount}/{tenant.maxAthletes} ({pct}%)
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Recent Academy Accounts */}
          <div className="rounded-2xl border border-[#233A43] bg-[#10212A] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E343D] px-5 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-[#EEF7F9]">
                  Recent Academy Workspaces
                </h2>
                <p className="text-xs text-[#8AA4AD]">
                  Showing up to 6 workspaces from canonical /tenants
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("academies")}
                className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#35D4C6] hover:text-[#58E5D8] cursor-pointer"
              >
                <span>View all academies</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#8AA4AD]">
                <Loader2 className="h-4 w-4 animate-spin text-[#35D4C6]" />
                <span>Loading academy tenants...</span>
              </div>
            ) : filteredTenants.length === 0 ? (
              <div className="py-12 px-6 text-center space-y-3">
                <p className="text-sm font-medium text-[#EEF7F9]">No matching academy workspaces</p>
                <p className="text-xs text-[#8AA4AD]">
                  {tenants.length === 0
                    ? "Provision your first academy tenant to populate the control center."
                    : "Adjust your search query to see provisioned academies."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#1E343D] bg-[#0B1920] font-mono text-[11px] uppercase tracking-wider text-[#7D9AA4]">
                      <th className="px-4 py-3 font-medium">Academy</th>
                      <th className="px-4 py-3 font-medium">Plan</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Athletes Usage</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A2F37] text-sm">
                    {filteredTenants.slice(0, 6).map((tenant) => renderTenantRow(tenant, true))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ACADEMIES */}
      {activeTab === "academies" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#233A43] bg-[#10212A] p-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Filter by subscription status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as "all" | SubscriptionStatus)}
                className="rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-2 font-mono text-xs text-[#EEF7F9] focus:border-[#35D4C6] focus:outline-none"
              >
                <option value="all">All Statuses</option>
                {SUBSCRIPTION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {formatSubscriptionStatusLabel(status)}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by plan tier"
                value={planFilter}
                onChange={(e) => setPlanFilter(e.target.value as "all" | PlanTier)}
                className="rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-2 font-mono text-xs text-[#EEF7F9] focus:border-[#35D4C6] focus:outline-none"
              >
                <option value="all">All Plan Tiers</option>
                {PLAN_TIERS.map((tier) => (
                  <option key={tier} value={tier}>
                    {formatPlanTierLabel(tier)}
                  </option>
                ))}
              </select>

              {(statusFilter !== "all" || planFilter !== "all" || searchQuery.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("all");
                    setPlanFilter("all");
                    setSearchQuery("");
                  }}
                  className="rounded-lg border border-[#2B4149] bg-[#142831] px-3 py-2 font-mono text-xs text-[#A9C2CA] hover:text-[#EEF7F9] cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>

            <p className="font-mono text-xs text-[#7D9AA4] tabular-nums">
              Showing {filteredTenants.length} of {tenants.length} academies
            </p>
          </div>

          <div className="rounded-2xl border border-[#233A43] bg-[#10212A] overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-16 text-sm text-[#8AA4AD]">
                <Loader2 className="h-4 w-4 animate-spin text-[#35D4C6]" />
                <span>Loading academy tenants...</span>
              </div>
            ) : filteredTenants.length === 0 ? (
              <div className="py-16 px-6 text-center space-y-3">
                <Building2 className="mx-auto h-8 w-8 text-[#52707B]" />
                <p className="text-sm font-medium text-[#EEF7F9]">
                  No academies match your filters
                </p>
                <p className="text-xs text-[#8AA4AD]">
                  {tenants.length === 0
                    ? "Provision your first academy workspace to begin managing multi-tenant customers."
                    : "Try clearing your search or status filter."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#1E343D] bg-[#0B1920] font-mono text-[11px] uppercase tracking-wider text-[#7D9AA4]">
                      <th className="px-4 py-3 font-medium">Academy / Slug</th>
                      <th className="px-4 py-3 font-medium">Plan</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Athletes Usage</th>
                      <th className="px-4 py-3 font-medium">Branches</th>
                      <th className="px-4 py-3 font-medium">Currency</th>
                      <th className="px-4 py-3 font-medium">Trial Ends</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A2F37] text-sm">
                    {filteredTenants.map((tenant) => renderTenantRow(tenant, false))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SUBSCRIPTIONS */}
      {activeTab === "subscriptions" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PLAN_TIERS.map((tier) => (
              <div
                key={tier}
                className="rounded-2xl border border-[#233A43] bg-[#10212A] p-5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-xs font-medium ${planBadgeClass(tier)}`}
                  >
                    {formatPlanTierLabel(tier)}
                  </span>
                  <span className="font-mono text-xs text-[#7D9AA4] tabular-nums">
                    {PLAN_TIER_DEFAULTS[tier].maxAthletes} ath ·{" "}
                    {PLAN_TIER_DEFAULTS[tier].maxBranches} br
                  </span>
                </div>
                <p className="font-display text-2xl font-bold text-[#EEF7F9] tabular-nums">
                  {kpis.byPlan[tier]}{" "}
                  <span className="font-mono text-xs font-normal text-[#8AA4AD]">tenants</span>
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[#233A43] bg-[#10212A] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E343D] px-5 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-[#EEF7F9]">
                  Subscription &amp; Quota Governance
                </h2>
                <p className="text-xs text-[#8AA4AD]">
                  Update plan tiers, athlete/branch quotas, trials, or suspend workspaces via Cloud
                  Functions
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Filter subscriptions by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as "all" | SubscriptionStatus)}
                  className="rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-1.5 font-mono text-xs text-[#EEF7F9] focus:border-[#35D4C6] focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  {SUBSCRIPTION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {formatSubscriptionStatusLabel(status)}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter subscriptions by plan tier"
                  value={planFilter}
                  onChange={(e) => setPlanFilter(e.target.value as "all" | PlanTier)}
                  className="rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-1.5 font-mono text-xs text-[#EEF7F9] focus:border-[#35D4C6] focus:outline-none"
                >
                  <option value="all">All Plans</option>
                  {PLAN_TIERS.map((tier) => (
                    <option key={tier} value={tier}>
                      {formatPlanTierLabel(tier)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#8AA4AD]">
                <Loader2 className="h-4 w-4 animate-spin text-[#35D4C6]" />
                <span>Loading subscription records...</span>
              </div>
            ) : filteredTenants.length === 0 ? (
              <div className="py-12 px-6 text-center text-sm text-[#8AA4AD]">
                No subscriptions match your current filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#1E343D] bg-[#0B1920] font-mono text-[11px] uppercase tracking-wider text-[#7D9AA4]">
                      <th className="px-4 py-3 font-medium">Academy</th>
                      <th className="px-4 py-3 font-medium">Plan Tier</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Athlete Quota</th>
                      <th className="px-4 py-3 font-medium">Branch Quota</th>
                      <th className="px-4 py-3 font-medium">Currency</th>
                      <th className="px-4 py-3 font-medium">Trial Ends</th>
                      <th className="px-4 py-3 font-medium text-right">Governance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A2F37] text-sm">
                    {filteredTenants.map((tenant) => (
                      <tr
                        key={tenant.academyId}
                        className="hover:bg-[#132832]/65 transition-colors"
                      >
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#EEF7F9]">{tenant.name}</p>
                          <p className="font-mono text-xs text-[#7D9AA4]">{tenant.slug}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-xs font-medium ${planBadgeClass(tenant.planTier)}`}
                          >
                            {formatPlanTierLabel(tenant.planTier)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-xs font-medium ${statusBadgeClass(tenant.subscriptionStatus)}`}
                          >
                            {formatSubscriptionStatusLabel(tenant.subscriptionStatus)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-[#EEF7F9] tabular-nums">
                          {tenant.activeAthletesCount} / {tenant.maxAthletes}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-[#C5D8DE] tabular-nums">
                          {tenant.activeBranchesCount} / {tenant.maxBranches}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-[#A9C2CA]">
                          {tenant.currency}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-[#9BB6BF] tabular-nums">
                          {formatTrialEndsAt(tenant.trialEndsAt) || "—"}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => void openManageDrawer(tenant)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B4149] bg-[#142831] px-3 py-1.5 font-mono text-xs text-[#EEF7F9] hover:border-[#35D4C6]/60 cursor-pointer"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5 text-[#35D4C6]" />
                            <span>Manage Plan &amp; Status</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: ACTIVITY LOG */}
      {activeTab === "activity" && (
        <div className="rounded-2xl border border-[#233A43] bg-[#10212A] overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-[#1E343D] px-5 py-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#EEF7F9]">
                Live Tenant Activity Timeline
              </h2>
              <p className="text-xs text-[#8AA4AD]">
                Derived exclusively from canonical /tenants provisioning and update timestamps
              </p>
            </div>
            <span className="font-mono text-xs text-[#7D9AA4] tabular-nums">
              {activityEntries.length} events
            </span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#8AA4AD]">
              <Loader2 className="h-4 w-4 animate-spin text-[#35D4C6]" />
              <span>Loading tenant timeline...</span>
            </div>
          ) : activityEntries.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-2">
              <Activity className="mx-auto h-7 w-7 text-[#52707B]" />
              <p className="text-sm font-medium text-[#EEF7F9]">No recorded tenant activity yet</p>
              <p className="text-xs text-[#8AA4AD]">
                Provisioning and subscription updates on /tenants will appear here automatically.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#1A2F37]">
              {activityEntries.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-5 py-4 hover:bg-[#132832]/50 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#EEF7F9]">
                        {entry.academyName}
                      </span>
                      <span className="font-mono text-xs text-[#7D9AA4]">{entry.academyId}</span>
                      <span
                        className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[11px] ${statusBadgeClass(entry.status)}`}
                      >
                        {formatSubscriptionStatusLabel(entry.status)}
                      </span>
                    </div>
                    <p className="text-xs text-[#C5D8DE]">{entry.action}</p>
                    <p className="font-mono text-[11px] text-[#7D9AA4]">{entry.detail}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xs text-[#8AA4AD] tabular-nums">
                      {formatIsoTimestamp(entry.timestamp)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleInspectWorkspace(entry.academyId)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#22464F] bg-[#0E242B] px-2.5 py-1 font-mono text-xs text-[#35D4C6] hover:bg-[#13323B] cursor-pointer"
                    >
                      <span>Inspect</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* PROVISION NEW ACADEMY MODAL */}
      {showProvisionModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="provision-academy-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040B0E]/80 backdrop-blur-sm p-4 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget && !provisioning) {
              setShowProvisionModal(false);
            }
          }}
        >
          <div className="w-full max-w-2xl rounded-2xl border border-[#2B4149] bg-[#10212A] p-6 shadow-2xl my-auto">
            <div className="flex items-start justify-between gap-4 border-b border-[#1E343D] pb-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-[#35D4C6]">
                  Cloud Function · provisionAcademy
                </p>
                <h2
                  id="provision-academy-title"
                  className="mt-0.5 font-display text-xl font-bold text-[#EEF7F9]"
                >
                  Provision New Academy
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                disabled={provisioning}
                onClick={() => setShowProvisionModal(false)}
                className="rounded-lg border border-[#243B44] bg-[#0B1B22] p-1.5 text-[#A9C2CA] hover:text-[#EEF7F9] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleProvisionSubmit(e)} className="mt-5 space-y-5">
              {/* Quick Mode Toggle */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setProvisionStatus("active");
                    setProvisionSeedSample(false);
                  }}
                  className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                    provisionStatus === "active" && !provisionSeedSample
                      ? "border-[#35D4C6] bg-[#112D35]"
                      : "border-[#243B44] bg-[#0B1B22] hover:border-[#304D57]"
                  }`}
                >
                  <p className="text-xs font-bold text-[#EEF7F9]">Standard Production Academy</p>
                  <p className="mt-0.5 text-xs text-[#8AA4AD]">
                    Active subscription with clean workspace ready for live onboarding.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProvisionStatus("trialing");
                    setProvisionSeedSample(true);
                  }}
                  className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                    provisionStatus === "trialing" && provisionSeedSample
                      ? "border-[#35D4C6] bg-[#112D35]"
                      : "border-[#243B44] bg-[#0B1B22] hover:border-[#304D57]"
                  }`}
                >
                  <p className="text-xs font-bold text-[#35D4C6]">
                    Bespoke Prospect Demo (Seeded Trial)
                  </p>
                  <p className="mt-0.5 text-xs text-[#8AA4AD]">
                    Trialing workspace pre-populated with realistic sample academy data.
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="prov-name" className="block text-xs font-medium text-[#C5D8DE]">
                    Academy Name
                  </label>
                  <input
                    id="prov-name"
                    type="text"
                    required
                    value={provisionName}
                    onChange={(e) => setProvisionName(e.target.value)}
                    placeholder="Summit Hoops Academy"
                    className="w-full rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3.5 py-2 text-sm text-[#EEF7F9] placeholder:text-[#68858F] focus:border-[#35D4C6] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="prov-slug" className="block text-xs font-medium text-[#C5D8DE]">
                    Workspace Slug (academyId)
                  </label>
                  <input
                    id="prov-slug"
                    type="text"
                    value={computedPreviewSlug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setProvisionSlug(e.target.value);
                    }}
                    placeholder="summit-hoops-academy"
                    className="w-full rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3.5 py-2 font-mono text-sm text-[#EEF7F9] placeholder:text-[#68858F] focus:border-[#35D4C6] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="prov-admin-name"
                    className="block text-xs font-medium text-[#C5D8DE]"
                  >
                    Primary Admin Name
                  </label>
                  <input
                    id="prov-admin-name"
                    type="text"
                    required
                    value={provisionAdminName}
                    onChange={(e) => setProvisionAdminName(e.target.value)}
                    placeholder="Morgan Rivera"
                    className="w-full rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3.5 py-2 text-sm text-[#EEF7F9] placeholder:text-[#68858F] focus:border-[#35D4C6] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="prov-admin-email"
                    className="block text-xs font-medium text-[#C5D8DE]"
                  >
                    Primary Admin Email
                  </label>
                  <input
                    id="prov-admin-email"
                    type="email"
                    required
                    value={provisionAdminEmail}
                    onChange={(e) => setProvisionAdminEmail(e.target.value)}
                    placeholder="director@summithoops.com"
                    className="w-full rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3.5 py-2 text-sm text-[#EEF7F9] placeholder:text-[#68858F] focus:border-[#35D4C6] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label htmlFor="prov-plan" className="block text-xs font-medium text-[#C5D8DE]">
                    Plan Tier
                  </label>
                  <select
                    id="prov-plan"
                    value={provisionPlanTier}
                    onChange={(e) => handleProvisionPlanChange(e.target.value as PlanTier)}
                    className="w-full rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-2 text-sm text-[#EEF7F9] focus:border-[#35D4C6] focus:outline-none"
                  >
                    {PLAN_TIERS.map((tier) => (
                      <option key={tier} value={tier}>
                        {formatPlanTierLabel(tier)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="prov-status" className="block text-xs font-medium text-[#C5D8DE]">
                    Initial Status
                  </label>
                  <select
                    id="prov-status"
                    value={provisionStatus}
                    onChange={(e) => setProvisionStatus(e.target.value as "trialing" | "active")}
                    className="w-full rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-2 text-sm text-[#EEF7F9] focus:border-[#35D4C6] focus:outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="trialing">Trialing</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="prov-currency"
                    className="block text-xs font-medium text-[#C5D8DE]"
                  >
                    Currency
                  </label>
                  <select
                    id="prov-currency"
                    value={provisionCurrency}
                    onChange={(e) => setProvisionCurrency(e.target.value)}
                    className="w-full rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-2 font-mono text-sm text-[#EEF7F9] focus:border-[#35D4C6] focus:outline-none"
                  >
                    {DEFAULT_SUPPORTED_CURRENCIES.map((curr) => (
                      <option key={curr} value={curr}>
                        {curr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="prov-max-athletes"
                    className="block text-xs font-medium text-[#C5D8DE]"
                  >
                    Max Athletes
                  </label>
                  <input
                    id="prov-max-athletes"
                    type="number"
                    min={1}
                    required
                    value={provisionMaxAthletes}
                    onChange={(e) => setProvisionMaxAthletes(Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-2 font-mono text-sm text-[#EEF7F9] tabular-nums focus:border-[#35D4C6] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="prov-max-branches"
                    className="block text-xs font-medium text-[#C5D8DE]"
                  >
                    Max Branches
                  </label>
                  <input
                    id="prov-max-branches"
                    type="number"
                    min={1}
                    required
                    value={provisionMaxBranches}
                    onChange={(e) => setProvisionMaxBranches(Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-2 font-mono text-sm text-[#EEF7F9] tabular-nums focus:border-[#35D4C6] focus:outline-none"
                  />
                </div>

                {provisionStatus === "trialing" ? (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="prov-trial-days"
                      className="block text-xs font-medium text-[#C5D8DE]"
                    >
                      Trial Duration (days)
                    </label>
                    <input
                      id="prov-trial-days"
                      type="number"
                      min={1}
                      max={365}
                      value={provisionTrialDays}
                      onChange={(e) => setProvisionTrialDays(Number(e.target.value) || 14)}
                      className="w-full rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-2 font-mono text-sm text-[#EEF7F9] tabular-nums focus:border-[#35D4C6] focus:outline-none"
                    />
                  </div>
                ) : (
                  <div className="flex items-end">
                    <label className="flex items-center gap-2.5 rounded-lg border border-[#243B44] bg-[#0B1B22] px-3 py-2.5 text-xs text-[#C5D8DE] w-full cursor-pointer">
                      <input
                        type="checkbox"
                        checked={provisionSeedSample}
                        onChange={(e) => setProvisionSeedSample(e.target.checked)}
                        className="accent-[#35D4C6]"
                      />
                      <span>Seed sample demo data</span>
                    </label>
                  </div>
                )}
              </div>

              {provisionStatus === "trialing" && (
                <label className="flex items-center gap-2.5 rounded-xl border border-[#243B44] bg-[#0B1B22] px-4 py-3 text-xs text-[#C5D8DE] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={provisionSeedSample}
                    onChange={(e) => setProvisionSeedSample(e.target.checked)}
                    className="accent-[#35D4C6]"
                  />
                  <span>
                    Seed sample rosters, sessions, and USD invoices for a bespoke prospect demo
                  </span>
                </label>
              )}

              <div className="flex items-center justify-end gap-3 border-t border-[#1E343D] pt-4">
                <button
                  type="button"
                  disabled={provisioning}
                  onClick={() => setShowProvisionModal(false)}
                  className="rounded-lg border border-[#2B4149] bg-[#142831] px-4 py-2 text-xs sm:text-sm font-medium text-[#EEF7F9] hover:bg-[#1A333E] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={provisioning}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#35D4C6] px-5 py-2 text-xs sm:text-sm font-bold text-[#052124] hover:bg-[#58E5D8] disabled:opacity-50 cursor-pointer"
                >
                  {provisioning && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{provisioning ? "Provisioning..." : "Provision Academy"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MANAGE TENANT LIFECYCLE DRAWER */}
      {managedTenant && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="manage-tenant-title"
          className="fixed inset-0 z-50 flex justify-end bg-[#040B0E]/80 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeManageDrawer();
          }}
        >
          <div className="flex h-full w-full max-w-xl flex-col border-l border-[#233A43] bg-[#0D1E26] text-[#EEF7F9] shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#1E343D] px-6 py-5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-[#35D4C6]">{managedTenant.slug}</span>
                  <span
                    className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] ${statusBadgeClass(managedTenant.subscriptionStatus)}`}
                  >
                    {formatSubscriptionStatusLabel(managedTenant.subscriptionStatus)}
                  </span>
                </div>
                <h2
                  id="manage-tenant-title"
                  className="mt-1 font-display text-xl font-bold text-[#EEF7F9] truncate"
                >
                  {managedTenant.name}
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleInspectWorkspace(managedTenant.academyId)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#234B54] bg-[#102930] px-3 py-1.5 font-mono text-xs text-[#35D4C6] hover:bg-[#14353E] cursor-pointer"
                >
                  <span>Inspect</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Close drawer"
                  onClick={closeManageDrawer}
                  className="rounded-lg border border-[#243B44] bg-[#10212A] p-1.5 text-[#A9C2CA] hover:text-[#EEF7F9] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* Live Usage Telemetry */}
              <div className="rounded-xl border border-[#233A43] bg-[#0A171D] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-xs uppercase tracking-wider text-[#8AA4AD]">
                    Live Quota Utilization
                  </p>
                  {usageLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#35D4C6]" />}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-[#1E343D] bg-[#10212A] p-3">
                    <p className="font-mono text-[11px] text-[#7D9AA4]">Athletes</p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-[#EEF7F9] tabular-nums">
                      {managedUsage?.activeAthletesCount ?? managedTenant.activeAthletesCount} /{" "}
                      {managedUsage?.maxAthletes ?? managedTenant.maxAthletes}
                    </p>
                    <p className="font-mono text-[11px] text-[#35D4C6] tabular-nums">
                      {managedUsage?.athletesUtilizationPct ??
                        calculateUtilizationPct(
                          managedTenant.activeAthletesCount,
                          managedTenant.maxAthletes,
                        )}
                      % used
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#1E343D] bg-[#10212A] p-3">
                    <p className="font-mono text-[11px] text-[#7D9AA4]">Branches</p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-[#EEF7F9] tabular-nums">
                      {managedUsage?.activeBranchesCount ?? managedTenant.activeBranchesCount} /{" "}
                      {managedUsage?.maxBranches ?? managedTenant.maxBranches}
                    </p>
                    <p className="font-mono text-[11px] text-[#C8ED69] tabular-nums">
                      {managedUsage?.branchesUtilizationPct ??
                        calculateUtilizationPct(
                          managedTenant.activeBranchesCount,
                          managedTenant.maxBranches,
                        )}
                      % used
                    </p>
                  </div>
                </div>
              </div>

              {/* Plan & Quotas Form */}
              <form
                onSubmit={(e) => void handleSavePlan(e)}
                className="rounded-xl border border-[#233A43] bg-[#10212A] p-4 space-y-4"
              >
                <h3 className="font-display text-sm font-bold text-[#EEF7F9]">
                  Plan Tier &amp; Quota Limits
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="edit-plan-tier"
                      className="block text-xs font-medium text-[#C5D8DE]"
                    >
                      Plan Tier
                    </label>
                    <select
                      id="edit-plan-tier"
                      value={editPlanTier}
                      onChange={(e) => handleEditPlanTierChange(e.target.value as PlanTier)}
                      className="w-full rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-2 text-xs sm:text-sm text-[#EEF7F9] focus:border-[#35D4C6] focus:outline-none"
                    >
                      {PLAN_TIERS.map((tier) => (
                        <option key={tier} value={tier}>
                          {formatPlanTierLabel(tier)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="edit-max-athletes"
                      className="block text-xs font-medium text-[#C5D8DE]"
                    >
                      Max Athletes
                    </label>
                    <input
                      id="edit-max-athletes"
                      type="number"
                      min={1}
                      required
                      value={editMaxAthletes}
                      onChange={(e) => setEditMaxAthletes(Number(e.target.value) || 0)}
                      className="w-full rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-2 font-mono text-xs sm:text-sm text-[#EEF7F9] tabular-nums focus:border-[#35D4C6] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="edit-max-branches"
                      className="block text-xs font-medium text-[#C5D8DE]"
                    >
                      Max Branches
                    </label>
                    <input
                      id="edit-max-branches"
                      type="number"
                      min={1}
                      required
                      value={editMaxBranches}
                      onChange={(e) => setEditMaxBranches(Number(e.target.value) || 0)}
                      className="w-full rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-2 font-mono text-xs sm:text-sm text-[#EEF7F9] tabular-nums focus:border-[#35D4C6] focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingPlan}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#35D4C6] px-4 py-2 text-xs font-bold text-[#052124] hover:bg-[#58E5D8] disabled:opacity-50 cursor-pointer"
                >
                  {savingPlan && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{savingPlan ? "Saving Plan..." : "Save Plan & Quotas"}</span>
                </button>
              </form>

              {/* Subscription Status Form */}
              <form
                onSubmit={(e) => void handleSaveStatus(e)}
                className="rounded-xl border border-[#233A43] bg-[#10212A] p-4 space-y-4"
              >
                <h3 className="font-display text-sm font-bold text-[#EEF7F9]">
                  Subscription Lifecycle Status
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label
                      htmlFor="edit-status"
                      className="block text-xs font-medium text-[#C5D8DE]"
                    >
                      Status
                    </label>
                    <select
                      id="edit-status"
                      value={editStatus}
                      onChange={(e) => {
                        setEditStatus(e.target.value as SubscriptionStatus);
                        setConfirmSuspendArmed(false);
                      }}
                      className="w-full rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-2 text-xs sm:text-sm text-[#EEF7F9] focus:border-[#35D4C6] focus:outline-none"
                    >
                      {SUBSCRIPTION_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {formatSubscriptionStatusLabel(status)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {editStatus === "trialing" && (
                    <div className="space-y-1">
                      <label
                        htmlFor="edit-trial-end"
                        className="block text-xs font-medium text-[#C5D8DE]"
                      >
                        Trial Ends Date
                      </label>
                      <input
                        id="edit-trial-end"
                        type="date"
                        value={editTrialEndsAt}
                        onChange={(e) => setEditTrialEndsAt(e.target.value)}
                        className="w-full rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-2 font-mono text-xs sm:text-sm text-[#EEF7F9] focus:border-[#35D4C6] focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {confirmSuspendArmed && (
                  <div className="rounded-lg border border-[#63292C] bg-[#2D1417] p-3 text-xs text-[#F2A49A] space-y-1">
                    <p className="font-semibold">Confirm tenant suspension</p>
                    <p>
                      Suspending {managedTenant.name} will immediately lock non-admin workspace
                      access until reactivated. Click again to confirm.
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={savingStatus}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer ${
                    confirmSuspendArmed
                      ? "bg-[#E05252] text-white hover:bg-[#EB6565]"
                      : "border border-[#2B4149] bg-[#16303B] text-[#EEF7F9] hover:border-[#35D4C6]/60"
                  }`}
                >
                  {savingStatus && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>
                    {savingStatus
                      ? "Updating Status..."
                      : confirmSuspendArmed
                        ? "Confirm Suspend Workspace"
                        : "Update Subscription Status"}
                  </span>
                </button>
              </form>

              {/* Invite Academy Member Form */}
              <form
                onSubmit={(e) => void handleInviteMember(e)}
                className="rounded-xl border border-[#233A43] bg-[#10212A] p-4 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-[#35D4C6]" />
                  <h3 className="font-display text-sm font-bold text-[#EEF7F9]">
                    Invite or Assign Academy Member
                  </h3>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    placeholder="Full name"
                    className="rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-2 text-xs sm:text-sm text-[#EEF7F9] placeholder:text-[#68858F] focus:border-[#35D4C6] focus:outline-none"
                  />
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="member@academy.com"
                    className="rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-2 text-xs sm:text-sm text-[#EEF7F9] placeholder:text-[#68858F] focus:border-[#35D4C6] focus:outline-none"
                  />
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className="rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-2 text-xs sm:text-sm text-[#EEF7F9] focus:border-[#35D4C6] focus:outline-none"
                  >
                    {INVITE_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={inviteBranch}
                    onChange={(e) => setInviteBranch(e.target.value)}
                    placeholder="Branch (e.g. All)"
                    className="rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-2 text-xs sm:text-sm text-[#EEF7F9] placeholder:text-[#68858F] focus:border-[#35D4C6] focus:outline-none"
                  />
                </div>

                {lastInviteLink && (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-[#255852] bg-[#0E2829] px-3 py-2 text-xs text-[#35D4C6]">
                    <span className="truncate">Password setup link ready</span>
                    <button
                      type="button"
                      onClick={() => void copyToClipboard(lastInviteLink, "Invite link")}
                      className="inline-flex items-center gap-1 font-mono font-semibold hover:underline shrink-0 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={invitingMember}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#2B4149] bg-[#16303B] px-4 py-2 text-xs font-semibold text-[#EEF7F9] hover:border-[#35D4C6]/60 disabled:opacity-50 cursor-pointer"
                >
                  {invitingMember && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{invitingMember ? "Assigning..." : "Send Workspace Invite"}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
