import { useCallback, useEffect, useState } from "react";
import { collection, onSnapshot, doc, setDoc, writeBatch } from "firebase/firestore";
import { db as firestore } from "./firebase";
import { useAuth } from "./auth";
import { emptyDB } from "./data-store";
import { cleanFirestoreData } from "./firestore-sync";
import { isDemoMode } from "./demo-config";
import { getTenantSlug, normalizeTenantSlug, setTenantSlug } from "./utils";
import {
  DEFAULT_CURRENCY,
  normalizePlanTier,
  normalizeSubscriptionStatus,
  type PlanTier,
  type SubscriptionStatus,
  type TrialEndsAtValue,
} from "./saas-tenant";

export { getTenantSlug, normalizeTenantSlug, setTenantSlug };

export const FEATURES = [
  { key: "calendar", label: "Calendar & scheduling", note: "Month / week / day planning" },
  { key: "sessions", label: "Sessions & attendance", note: "Practices, games, check-in" },
  { key: "players", label: "Player database", note: "Profiles, fees, documents" },
  { key: "teams", label: "Teams & rosters", note: "Age validation, assignments" },
  { key: "accounting", label: "Accounting", note: "Invoices, ledger, reports" },
  { key: "merchandise", label: "Merchandise & stock", note: "Inventory, orders, suppliers" },
  { key: "technical", label: "Technical portal", note: "Plans, approvals, seminars" },
  { key: "coach", label: "Coach mobile portal", note: "Geo check-in, attendance" },
  { key: "whatsapp", label: "WhatsApp communications", note: "Automated reminders" },
] as const;

export type FeatureKey = (typeof FEATURES)[number]["key"];

export const PACKAGES: Record<
  string,
  { players: number; branches: boolean; features: FeatureKey[] }
> = {
  Starter: {
    players: 100,
    branches: false,
    features: ["calendar", "sessions", "players", "teams"],
  },
  Pro: {
    players: 300,
    branches: true,
    features: ["calendar", "sessions", "players", "teams", "accounting", "merchandise", "coach"],
  },
  Elite: {
    players: 1000,
    branches: true,
    features: FEATURES.map((f) => f.key),
  },
};

export type Client = {
  id: string;
  name: string;
  contact: string;
  email?: string;
  phone: string;
  slug: string;
  pkg: string;
  planTier?: PlanTier;
  subscriptionStatus?: SubscriptionStatus;
  trialEndsAt?: TrialEndsAtValue;
  maxAthletes?: number;
  maxBranches?: number;
  activeAthletesCount?: number;
  activeBranchesCount?: number;
  currency?: string;
  playersLimit: number;
  playersCount?: number;
  branchesCount?: number;
  multiBranch: boolean;
  features: FeatureKey[];
  status: "Provisioning" | "Setup pending" | "Live";
  createdAt: string;
  sourceVersion: string;
};

export type MasterSupportTicket = {
  id: string;
  academySlug: string;
  academyName: string;
  subject: string;
  priority: "Low" | "Medium" | "High" | "Urgent";
  status: "Open" | "In Progress" | "Resolved";
  createdAt: string;
  updatedAt?: string;
};

export type MasterAuditLog = {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  severity: "info" | "warn" | "critical";
};

export const DEV_VERSION = "dev-2026.09.07";

export function useClients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [tickets, setTickets] = useState<MasterSupportTicket[]>([]);
  const [auditLogs, setAuditLogs] = useState<MasterAuditLog[]>([]);
  const [ready, setReady] = useState(false);
  const { user, passwordUser, isPlatformAdmin } = useAuth();
  const currentUser = user || passwordUser;

  useEffect(() => {
    if (isDemoMode() || !isPlatformAdmin || !firestore) {
      setClients([]);
      setReady(true);
      return;
    }

    let isMounted = true;
    const unsubTenants = onSnapshot(
      collection(firestore, "tenants"),
      (snap) => {
        if (!isMounted) return;
        const mapped: Client[] = snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          const slug = normalizeTenantSlug(
            (typeof data.slug === "string" && data.slug) ||
              (typeof data.academyId === "string" && data.academyId) ||
              d.id,
          );
          const planTier = normalizePlanTier(data.planTier ?? data.plan ?? data.package);
          const subscriptionStatus = normalizeSubscriptionStatus(data.subscriptionStatus);
          const maxAthletes =
            typeof data.maxAthletes === "number"
              ? data.maxAthletes
              : typeof data.playersLimit === "number"
                ? data.playersLimit
                : 300;
          const maxBranches =
            typeof data.maxBranches === "number"
              ? data.maxBranches
              : typeof data.branchesLimit === "number"
                ? data.branchesLimit
                : 1;
          const activeAthletesCount =
            typeof data.activeAthletesCount === "number"
              ? data.activeAthletesCount
              : typeof data.playersCount === "number"
                ? data.playersCount
                : typeof data.playersUsed === "number"
                  ? data.playersUsed
                  : 0;
          const activeBranchesCount =
            typeof data.activeBranchesCount === "number"
              ? data.activeBranchesCount
              : typeof data.branchesCount === "number"
                ? data.branchesCount
                : typeof data.branchesUsed === "number"
                  ? data.branchesUsed
                  : 0;
          const features = Array.isArray(data.features)
            ? (data.features as FeatureKey[])
            : FEATURES.map((f) => f.key);
          const status: Client["status"] =
            data.setupDone === true || data.status === "Live" || subscriptionStatus === "active"
              ? "Live"
              : "Setup pending";

          return {
            id: d.id,
            name: (typeof data.name === "string" && data.name) || slug,
            contact:
              (typeof data.adminName === "string" && data.adminName) ||
              (typeof data.contact === "string" && data.contact) ||
              "",
            email:
              (typeof data.adminEmail === "string" && data.adminEmail) ||
              (typeof data.email === "string" && data.email) ||
              "",
            phone: (typeof data.phone === "string" && data.phone) || "",
            slug,
            pkg:
              (typeof data.package === "string" && data.package) ||
              planTier.charAt(0).toUpperCase() + planTier.slice(1),
            planTier,
            subscriptionStatus,
            trialEndsAt: (data.trialEndsAt as TrialEndsAtValue) ?? null,
            maxAthletes,
            maxBranches,
            activeAthletesCount,
            activeBranchesCount,
            currency:
              (typeof data.currency === "string" && data.currency.trim().toUpperCase()) ||
              DEFAULT_CURRENCY,
            playersLimit: maxAthletes,
            playersCount: activeAthletesCount,
            branchesCount: activeBranchesCount,
            multiBranch: maxBranches > 1 || Boolean(data.multiBranch),
            features,
            status,
            createdAt:
              (typeof data.createdAt === "string" && data.createdAt) ||
              new Date().toISOString().slice(0, 10),
            sourceVersion:
              (typeof data.sourceVersion === "string" && data.sourceVersion) || DEV_VERSION,
          };
        });
        mapped.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setClients(mapped);
        setReady(true);
      },
      (error) => {
        console.warn("tenants snapshot error:", error.message);
        if (isMounted) {
          setReady(true);
        }
      },
    );

    const unsubTickets = onSnapshot(
      collection(firestore, "master_console", "global", "tickets"),
      (snap) => {
        if (!isMounted) return;
        const items = snap.docs.map((d) => ({ ...d.data(), id: d.id }) as MasterSupportTicket);
        items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setTickets(items);
      },
      () => {},
    );

    const unsubAudit = onSnapshot(
      collection(firestore, "master_console", "global", "auditLogs"),
      (snap) => {
        if (!isMounted) return;
        const items = snap.docs.map((d) => ({ ...d.data(), id: d.id }) as MasterAuditLog);
        items.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
        setAuditLogs(items);
      },
      () => {},
    );

    return () => {
      isMounted = false;
      unsubTenants();
      unsubTickets();
      unsubAudit();
    };
  }, [isPlatformAdmin]);

  const persistAuditLog = useCallback(async (entry: Omit<MasterAuditLog, "id" | "timestamp">) => {
    if (isDemoMode() || !firestore) return;
    const id = `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const full: MasterAuditLog = {
      ...entry,
      id,
      timestamp: new Date().toISOString(),
    };
    await setDoc(
      doc(firestore, "master_console", "global", "auditLogs", id),
      cleanFirestoreData(full),
      {
        merge: true,
      },
    );
  }, []);

  const persistTicket = useCallback(async (ticket: MasterSupportTicket) => {
    if (isDemoMode() || !firestore) return;
    await setDoc(
      doc(firestore, "master_console", "global", "tickets", ticket.id),
      cleanFirestoreData(ticket),
      {
        merge: true,
      },
    );
  }, []);

  const persist = useCallback(
    async (client: Client) => {
      if (isDemoMode() || !firestore) return;
      const batch = writeBatch(firestore);
      const targetSlug = normalizeTenantSlug(client.slug);
      const normalizedClient: Client = {
        ...client,
        slug: targetSlug,
        features: Array.isArray(client.features) ? client.features : FEATURES.map((f) => f.key),
      };

      // Initialize the canonical tenant document (SaaS fields + summary counts + RBAC credentials)
      const clientEmail = (normalizedClient.email || "").trim().toLowerCase();
      const canonicalPlanTier = normalizePlanTier(
        normalizedClient.planTier || normalizedClient.pkg,
      );
      const canonicalStatus = normalizeSubscriptionStatus(
        normalizedClient.subscriptionStatus || "active",
      );
      const maxAthletes = normalizedClient.maxAthletes ?? normalizedClient.playersLimit;
      const maxBranches = normalizedClient.maxBranches ?? (normalizedClient.multiBranch ? 10 : 1);
      const currency = normalizedClient.currency || DEFAULT_CURRENCY;

      batch.set(
        doc(firestore, "tenants", targetSlug),
        cleanFirestoreData({
          academyId: targetSlug,
          name: normalizedClient.name,
          slug: targetSlug,
          contact: normalizedClient.contact,
          email: normalizedClient.email || "",
          phone: normalizedClient.phone,
          package: normalizedClient.pkg,
          planTier: canonicalPlanTier,
          subscriptionStatus: canonicalStatus,
          trialEndsAt: normalizedClient.trialEndsAt ?? null,
          maxAthletes,
          maxBranches,
          activeAthletesCount: 0,
          activeBranchesCount: 0,
          currency,
          currencies: [currency],
          playersLimit: maxAthletes,
          branchesLimit: maxBranches,
          playersCount: 0,
          branchesCount: 0,
          multiBranch: normalizedClient.multiBranch,
          features: normalizedClient.features,
          status: "Setup pending",
          createdAt: normalizedClient.createdAt,
          memberEmails: clientEmail ? [clientEmail] : [],
          roleMap: clientEmail ? { [clientEmail]: "Academy Manager" } : {},
        }),
      );

      // Seed initial Academy Manager user profile if email is provided
      if (clientEmail) {
        batch.set(
          doc(firestore, "tenants", targetSlug, "users", `u-${targetSlug}-manager`),
          {
            id: `u-${targetSlug}-manager`,
            name: normalizedClient.contact || normalizedClient.name,
            email: clientEmail,
            role: "Academy Manager",
            branch: "All",
            branchScope: "All branches",
            active: true,
            method: "Google",
          },
          { merge: true },
        );
      }

      // Provision empty database foundation (settings, appearance, lists)
      const base = emptyDB();
      batch.set(
        doc(firestore, "tenants", targetSlug, "settings", "appearance"),
        cleanFirestoreData(base.appearance),
      );
      batch.set(
        doc(firestore, "tenants", targetSlug, "settings", "lists"),
        cleanFirestoreData(base.lists),
      );

      const auditId = `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      batch.set(doc(firestore, "master_console", "global", "auditLogs", auditId), {
        id: auditId,
        timestamp: new Date().toISOString(),
        actor: currentUser?.email || "master-admin",
        action: `Provisioned workspace (${normalizedClient.pkg})`,
        target: `${normalizedClient.name} (${targetSlug})`,
        severity: "info",
      });

      await batch.commit();
    },
    [currentUser?.email],
  );

  return { clients, tickets, auditLogs, ready, persist, persistTicket, persistAuditLog };
}

export type SetupState = {
  done: boolean;
  academyName: string;
  sport: "Basketball" | "Football" | "Volleyball";
  logo: string | null;
  admins: { email: string; username: string; password: string }[];
};

const getSetupKey = (tenantId?: string) => {
  const tid = normalizeTenantSlug(tenantId || getTenantSlug());
  return `vv-setup-${tid}`;
};

export const emptySetup: SetupState = {
  done: false,
  academyName: "",
  sport: "Basketball",
  logo: null,
  admins: [],
};

export const SETUP_SYNC_EVENT = "vv-setup-sync";

let hasSetupHydrated = false;

export function useSetup(overrideTenantId?: string) {
  const tenantId = normalizeTenantSlug(overrideTenantId || getTenantSlug());

  const getSnapshot = useCallback((): SetupState => {
    if (typeof window === "undefined" || isDemoMode()) return emptySetup;
    try {
      if (!tenantId) return emptySetup;
      const key = getSetupKey(tenantId);
      const raw = window.localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as SetupState;
    } catch {
      /* ignore */
    }
    return emptySetup;
  }, [tenantId]);

  const [setup, setSetup] = useState<SetupState>(() =>
    hasSetupHydrated ? getSnapshot() : emptySetup,
  );
  const [ready, setReady] = useState<boolean>(() => hasSetupHydrated);

  useEffect(() => {
    hasSetupHydrated = true;
    const syncIfChanged = () => {
      const nextSnap = getSnapshot();
      setSetup((prev) => (JSON.stringify(prev) === JSON.stringify(nextSnap) ? prev : nextSnap));
    };
    syncIfChanged();
    setReady((prev) => (prev ? prev : true));

    window.addEventListener(SETUP_SYNC_EVENT, syncIfChanged);
    window.addEventListener("storage", syncIfChanged);
    return () => {
      window.removeEventListener(SETUP_SYNC_EVENT, syncIfChanged);
      window.removeEventListener("storage", syncIfChanged);
    };
  }, [getSnapshot]);

  const save = useCallback(
    (next: SetupState) => {
      setSetup(next);
      if (isDemoMode()) return;
      try {
        window.localStorage.setItem(getSetupKey(tenantId), JSON.stringify(next));
        window.dispatchEvent(new Event(SETUP_SYNC_EVENT));
      } catch {
        /* ignore */
      }
    },
    [tenantId],
  );

  return { setup, ready, save };
}

export const slugify = (s: string) =>
  normalizeTenantSlug(
    s
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, ""),
  );
