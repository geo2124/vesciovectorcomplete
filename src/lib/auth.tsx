import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import {
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithCredential,
  GoogleAuthProvider,
  browserPopupRedirectResolver,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { initializeApp, getApps } from "firebase/app";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db, firebaseConfig } from "./firebase";
import { isDemoMode } from "./demo-config";
import { DEMO_ACADEMY_ID, DEMO_ROLE_PRESETS, type DemoRoleKey } from "./demo-dataset";
import type { UserAccount } from "./auth-users";
import type { Coach } from "./mock-data";
import { clearTenantSlug, getTenantSlug, normalizeTenantSlug, setTenantSlug } from "./utils";

export type AuthClaims = {
  platformAdmin: boolean;
  academyId: string | null;
  role: string | null;
  planTier: string | null;
};

const EMPTY_CLAIMS: AuthClaims = {
  platformAdmin: false,
  academyId: null,
  role: null,
  planTier: null,
};

type AuthContextType = {
  user: User | null;
  passwordUser: UserAccount | null;
  role?: string;
  userRole?: string;
  userBranch?: string;
  tenantId: string;
  academyId: string | null;
  claims: AuthClaims;
  isPlatformAdmin: boolean;
  hasNoWorkspace: boolean;
  isDemoLocked: boolean;
  isDemoSession: boolean;
  demoRole: DemoRoleKey;
  switchDemoRole: (role: DemoRoleKey) => void;
  loading: boolean;
  refreshClaims: () => Promise<AuthClaims>;
  setActiveTenant: (slug: string) => void;
  signInWithGoogle: () => Promise<{
    success: boolean;
    user?: User;
    resolvedUser?: UserAccount;
    hasNoWorkspace?: boolean;
    message?: string;
    errorCode?: string;
  }>;
  signInWithGoogleToken?: (
    idToken: string,
  ) => Promise<{ success: boolean; user?: User; message?: string }>;
  signInWithPassword: (
    usernameOrEmail: string,
    passwordAttempt: string,
    users?: UserAccount[],
    coaches?: Partial<Coach>[],
  ) => Promise<{
    success: boolean;
    message?: string;
    user?: UserAccount;
    hasNoWorkspace?: boolean;
  }>;
  registerWithPassword: (
    account: {
      name: string;
      email: string;
      username: string;
      password: string;
      role?: string;
      branch?: string;
    },
    existingUsers: UserAccount[],
  ) => Promise<{ success: boolean; message?: string; user?: UserAccount }>;
  logOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

/**
 * Provisions a user in native Firebase Auth using an isolated secondary app instance.
 * This guarantees the currently active administrator session is never replaced or interrupted.
 */
export async function provisionFirebaseAuthUser(
  email: string,
  password: string,
): Promise<{ success: boolean; uid?: string; message?: string }> {
  if (typeof window === "undefined") {
    return { success: false, message: "Window is not defined." };
  }
  const rawEmail = email.trim().toLowerCase();
  if (!rawEmail.includes("@")) {
    return { success: false, message: "A valid email address is required." };
  }
  const secondaryAppName = "secondary-auth-provisioner";
  const existingApp = getApps().find((a) => a.name === secondaryAppName);
  const secondaryApp = existingApp || initializeApp(firebaseConfig, secondaryAppName);
  const secondaryAuth = getAuth(secondaryApp);

  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, rawEmail, password);
    const uid = cred.user.uid;
    await signOut(secondaryAuth);
    return { success: true, uid };
  } catch (err: unknown) {
    const fbErr = err as { code?: string; message?: string };
    if (fbErr?.code === "auth/email-already-in-use") {
      try {
        const existingCred = await signInWithEmailAndPassword(secondaryAuth, rawEmail, password);
        const uid = existingCred.user.uid;
        await signOut(secondaryAuth);
        return { success: true, uid };
      } catch {
        await signOut(secondaryAuth).catch(() => {});
        return { success: true };
      }
    }
    return {
      success: false,
      message: fbErr?.message || "Failed to provision Firebase Auth account.",
    };
  }
}

function stripPassword(user: UserAccount): UserAccount {
  const clean = { ...user };
  delete (clean as Record<string, unknown>).password;
  delete (clean as Record<string, unknown>).passwordHash;
  return clean;
}

export function normalizeUiRole(role?: string | null): string {
  if (!role) return "Staff";
  const normalized = role
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  switch (normalized) {
    case "owner":
    case "super_admin":
      return "Super Admin";
    case "admin":
    case "academy_manager":
    case "tenant_admin":
    case "academy_director":
      return "Academy Manager";
    case "branch_manager":
      return "Branch Manager";
    case "technical_director":
      return "Technical Director";
    case "accountant":
      return "Accountant";
    case "coach":
      return "Coach";
    case "staff":
      return "Staff";
    default:
      return role.trim();
  }
}

export function isSuperAdminRoleOrEmail(role?: string | null, _email?: string | null): boolean {
  const normRole = normalizeUiRole(role);
  return normRole === "Super Admin";
}

export function isTenantAdminRoleOrEmail(role?: string | null, _email?: string | null): boolean {
  const normRole = normalizeUiRole(role);
  return normRole === "Super Admin" || normRole === "Academy Manager";
}

/**
 * Syncs verified tenant user profile fields inside `/tenants/{tenantId}/users/{uid}`.
 * Never writes to root `/users/{uid}` or `/tenants/{tenantId}/public/auth_lookup`.
 */
export async function bootstrapFirestoreUserDocument(
  tenantId: string,
  uid: string,
  userAccount: UserAccount,
  permissions?: unknown,
): Promise<void> {
  if (isDemoMode() || !db || !uid || !tenantId) return;
  const cleanUser = stripPassword(userAccount);
  const isTenantAdmin = isTenantAdminRoleOrEmail(cleanUser.role);
  if (!isTenantAdmin) {
    return;
  }

  const uiRole = normalizeUiRole(cleanUser.role);
  const tenantUserPayload: Record<string, unknown> = {
    ...cleanUser,
    id: uid,
    authUid: uid,
    role: uiRole,
    uiRole,
    active: cleanUser.active !== false,
    updatedAt: new Date().toISOString(),
    ...(permissions ? { permissions } : {}),
  };
  delete tenantUserPayload.password;
  delete tenantUserPayload.passwordHash;

  await setDoc(doc(db, "tenants", tenantId, "users", uid), tenantUserPayload, {
    merge: true,
  }).catch(() => {});
}

/**
 * Auth bypass for local/CI Playwright tests.
 * Hard-disabled in all production builds (`import.meta.env.PROD === true`).
 */
export function isE2EBypassEnabled(): boolean {
  if (import.meta.env.PROD) {
    return false;
  }
  if (import.meta.env.VITE_E2E_BYPASS_AUTH === "true") {
    return true;
  }
  if (typeof window !== "undefined") {
    try {
      return window.localStorage.getItem("vv_e2e_bypass_auth") === "true";
    } catch {
      return false;
    }
  }
  return false;
}

const DEFAULT_E2E_BYPASS_USER: UserAccount = {
  id: "e2e-admin",
  authUid: "e2e-admin",
  email: "e2e.admin@vescio.test",
  username: "e2e_admin",
  name: "E2E Admin",
  role: "Super Admin",
  branch: "All",
  branchScope: "All branches",
  active: true,
  method: "Password",
};

function resolveE2ETestUser(): UserAccount {
  if (import.meta.env.PROD) {
    return DEFAULT_E2E_BYPASS_USER;
  }
  if (typeof window !== "undefined") {
    try {
      const explicitRoleOverride = window.localStorage.getItem("e2e_test_role")?.trim();
      const explicitBranchOverride = window.localStorage.getItem("e2e_test_branch")?.trim();
      if (explicitRoleOverride || explicitBranchOverride) {
        const role = normalizeUiRole(explicitRoleOverride || "Super Admin");
        const branch =
          explicitBranchOverride ||
          (role === "Branch Manager" || role === "Coach" || role === "Staff" ? "HQ" : "All");
        const branchScope =
          branch !== "All" && (role === "Branch Manager" || role === "Coach" || role === "Staff")
            ? ("Assigned branch only" as const)
            : ("All branches" as const);
        const slug = role.toLowerCase().replace(/[^a-z0-9]+/g, ".");
        return {
          ...DEFAULT_E2E_BYPASS_USER,
          id: `e2e-${slug}`,
          authUid: `e2e-${slug}`,
          email: `e2e.${slug}@vescio.test`,
          username: `e2e_${slug}`,
          name: `E2E ${role}`,
          role,
          branch,
          branchScope,
        };
      }
    } catch {
      // ignore storage errors
    }
  }
  return DEFAULT_E2E_BYPASS_USER;
}

function purgeLegacyClientSessionKeys(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem("vv_auth_session_user");
    window.sessionStorage.removeItem("vv_auth_session_user");
    window.localStorage.removeItem("vescio_active_password_user");
    window.localStorage.removeItem("vv-password-user");
  } catch {
    // ignore storage errors
  }
}

function extractClaimsFromToken(claims: Record<string, unknown>): AuthClaims {
  const platformAdmin = claims.platformAdmin === true;
  const rawAcademyId = typeof claims.academyId === "string" ? claims.academyId.trim() : "";
  const academyId = rawAcademyId ? normalizeTenantSlug(rawAcademyId) || null : null;
  const role = typeof claims.role === "string" && claims.role.trim() ? claims.role.trim() : null;
  const planTier =
    typeof claims.planTier === "string" && claims.planTier.trim() ? claims.planTier.trim() : null;
  return { platformAdmin, academyId, role, planTier };
}

type ResolvedSession = {
  claims: AuthClaims;
  activeTenantId: string;
  profile: UserAccount | null;
  hasNoWorkspace: boolean;
};

/**
 * Claims-first post-login tenant & role resolution:
 * 1. Calls `getIdTokenResult(true)` to read verified Custom Claims (`platformAdmin`, `academyId`, `role`, `planTier`).
 * 2. If `academyId` is absent on the token, falls back strictly to reading `/userMemberships/{uid}`
 *    (read-only doc written by Cloud Functions) and triggers a token refresh.
 * 3. Never falls back to hardcoded tenants, hostname guessing, unauthenticated `auth_lookup`, or client-mutable storage.
 * 4. Derives the active tenant user profile strictly from verified claims + `/tenants/{academyId}/users/{uid}`.
 */
async function resolveVerifiedSession(firebaseUser: User): Promise<ResolvedSession> {
  let tokenResult = await firebaseUser.getIdTokenResult(true);
  let claims = extractClaimsFromToken(tokenResult.claims as Record<string, unknown>);

  // Fallback strictly to read-only /userMemberships/{uid} if academyId is not yet on the token
  if (!claims.academyId && db) {
    try {
      const membershipSnap = await getDoc(doc(db, "userMemberships", firebaseUser.uid));
      if (membershipSnap.exists()) {
        const mData = membershipSnap.data() as {
          academyId?: unknown;
          role?: unknown;
          planTier?: unknown;
          platformAdmin?: unknown;
        };
        const mAcademyId =
          typeof mData.academyId === "string" ? normalizeTenantSlug(mData.academyId) : "";
        const mRole =
          typeof mData.role === "string" && mData.role.trim() ? mData.role.trim() : null;
        const mPlanTier =
          typeof mData.planTier === "string" && mData.planTier.trim()
            ? mData.planTier.trim()
            : null;
        const mPlatformAdmin = mData.platformAdmin === true;

        if (mAcademyId || (mPlatformAdmin && !claims.platformAdmin)) {
          // Trigger token refresh so newly minted Custom Claims propagate immediately
          tokenResult = await firebaseUser.getIdTokenResult(true);
          const refreshed = extractClaimsFromToken(tokenResult.claims as Record<string, unknown>);
          claims = {
            // Platform admin privilege is strictly derived from verified Custom Claims
            platformAdmin: refreshed.platformAdmin,
            academyId: refreshed.academyId || mAcademyId || null,
            role: refreshed.role || mRole,
            planTier: refreshed.planTier || mPlanTier,
          };
        }
      }
    } catch (err) {
      console.warn("Could not read /userMemberships document:", err);
    }
  }

  // If user has neither platformAdmin claim nor an assigned academyId, route to No Workspace Assigned screen
  if (!claims.platformAdmin && !claims.academyId) {
    clearTenantSlug();
    return {
      claims,
      activeTenantId: "",
      profile: null,
      hasNoWorkspace: true,
    };
  }

  // Determine active tenant: claims.academyId takes precedence; platform admins without a single academyId
  // may inspect a selected tenant (if any) or operate at platform scope (/admin).
  const activeTenantId = claims.academyId || (claims.platformAdmin ? getTenantSlug() : "");
  if (claims.academyId) {
    setTenantSlug(claims.academyId);
  }

  const realEmail = (firebaseUser.email || "").trim().toLowerCase();
  const isPasswordAuth = firebaseUser.providerData.some((p) => p.providerId === "password");
  const authMethod: "Google" | "Password" = isPasswordAuth ? "Password" : "Google";
  const fallbackName =
    firebaseUser.displayName || (realEmail ? realEmail.split("@")[0] : "Academy User");

  // Load authoritative tenant member document strictly from /tenants/{activeTenantId}/users/{uid}
  let tenantUserDoc: (UserAccount & { permissions?: unknown }) | null = null;
  if (db && activeTenantId) {
    try {
      const snap = await getDoc(doc(db, "tenants", activeTenantId, "users", firebaseUser.uid));
      if (snap.exists()) {
        const raw = snap.data() as UserAccount & { permissions?: unknown };
        tenantUserDoc = stripPassword(raw) as UserAccount & { permissions?: unknown };
      }
    } catch (err) {
      console.warn("Could not read tenant member profile:", err);
    }
  }

  const resolvedRole = claims.platformAdmin
    ? "Super Admin"
    : normalizeUiRole(tenantUserDoc?.role || claims.role || "Staff");

  const defaultScope: "All branches" | "Assigned branch only" =
    claims.platformAdmin || resolvedRole === "Super Admin" || resolvedRole === "Academy Manager"
      ? "All branches"
      : "Assigned branch only";

  const profile: UserAccount & { permissions?: unknown } = {
    ...(tenantUserDoc || {}),
    id: firebaseUser.uid,
    authUid: firebaseUser.uid,
    name: tenantUserDoc?.name || fallbackName,
    email: firebaseUser.email || realEmail,
    username: tenantUserDoc?.username || (realEmail ? realEmail.split("@")[0] : firebaseUser.uid),
    role: resolvedRole,
    branch: tenantUserDoc?.branch || (defaultScope === "All branches" ? "All" : ""),
    branchScope: tenantUserDoc?.branchScope || defaultScope,
    active: tenantUserDoc ? tenantUserDoc.active !== false : true,
    method: authMethod,
    ...(tenantUserDoc?.permissions ? { permissions: tenantUserDoc.permissions } : {}),
  };

  return {
    claims,
    activeTenantId,
    profile: stripPassword(profile),
    hasNoWorkspace: false,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const demoActive = isDemoMode();
  const [demoRole, setDemoRole] = useState<DemoRoleKey>("Academy Manager");
  const initialDemoPreset = DEMO_ROLE_PRESETS["Academy Manager"];

  const [user, setUser] = useState<User | null>(null);
  const [passwordUser, setPasswordUser] = useState<UserAccount | null>(() =>
    demoActive ? { ...initialDemoPreset.account } : null,
  );
  const [claims, setClaims] = useState<AuthClaims>(() =>
    demoActive
      ? {
          platformAdmin: false,
          academyId: DEMO_ACADEMY_ID,
          role: initialDemoPreset.role,
          planTier: "pro",
        }
      : EMPTY_CLAIMS,
  );
  const [tenantId, setTenantIdState] = useState<string>(() => (demoActive ? DEMO_ACADEMY_ID : ""));
  const [hasNoWorkspace, setHasNoWorkspace] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(() => !demoActive);

  const switchDemoRole = useCallback(
    (nextRole: DemoRoleKey) => {
      if (!demoActive) return;
      const preset = DEMO_ROLE_PRESETS[nextRole] ?? DEMO_ROLE_PRESETS["Academy Manager"];
      setDemoRole(preset.role);
      setPasswordUser({ ...preset.account });
      setClaims({
        platformAdmin: false,
        academyId: DEMO_ACADEMY_ID,
        role: preset.role,
        planTier: "pro",
      });
      setTenantIdState(DEMO_ACADEMY_ID);
      setHasNoWorkspace(false);
      setLoading(false);
    },
    [demoActive],
  );

  const setActiveTenant = useCallback(
    (slug: string) => {
      if (demoActive) {
        setTenantIdState(DEMO_ACADEMY_ID);
        return;
      }
      const normalized = normalizeTenantSlug(slug);
      // Only platform admins can switch tenants freely; tenant members stay bound to their claim academyId
      if (!claims.platformAdmin && claims.academyId && normalized !== claims.academyId) {
        return;
      }
      if (normalized) {
        setTenantSlug(normalized);
        setTenantIdState(normalized);
      } else {
        clearTenantSlug();
        setTenantIdState("");
      }
    },
    [demoActive, claims.platformAdmin, claims.academyId],
  );

  const refreshClaims = useCallback(async (): Promise<AuthClaims> => {
    if (demoActive) {
      return {
        platformAdmin: false,
        academyId: DEMO_ACADEMY_ID,
        role: demoRole,
        planTier: "pro",
      };
    }
    const currentUser = auth?.currentUser;
    if (!currentUser || currentUser.isAnonymous) {
      setClaims(EMPTY_CLAIMS);
      setHasNoWorkspace(false);
      return EMPTY_CLAIMS;
    }
    const resolved = await resolveVerifiedSession(currentUser);
    setClaims(resolved.claims);
    setTenantIdState(resolved.activeTenantId);
    setPasswordUser(resolved.profile);
    setHasNoWorkspace(resolved.hasNoWorkspace);
    return resolved.claims;
  }, [demoActive, demoRole]);

  // Purge legacy client-mutable session keys and handle explicit lock/signout query flags
  useEffect(() => {
    if (demoActive || typeof window === "undefined") return;
    purgeLegacyClientSessionKeys();

    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("lock") === "1" || params.get("signout") === "1") {
        clearTenantSlug();
        setPasswordUser(null);
        setUser(null);
        setClaims(EMPTY_CLAIMS);
        setTenantIdState("");
        setHasNoWorkspace(false);
        setLoading(false);
        signOut(auth).catch(() => {});
        params.delete("lock");
        params.delete("signout");
        const nextQuery = params.toString() ? `?${params.toString()}` : "";
        window.history.replaceState(null, "", window.location.pathname + nextQuery);
        return;
      }

      if (isE2EBypassEnabled()) {
        const e2eUser = resolveE2ETestUser();
        const e2eTenant = getTenantSlug() || "e2e-academy";
        setTenantSlug(e2eTenant);
        setPasswordUser(e2eUser);
        setClaims({
          platformAdmin: e2eUser.role === "Super Admin",
          academyId: e2eTenant,
          role: e2eUser.role,
          planTier: "pro",
        });
        setTenantIdState(e2eTenant);
        setHasNoWorkspace(false);
        setLoading(false);
      }
    } catch {
      // ignore
    }
  }, []);

  // Listen to verified Firebase Auth sessions (completely skipped in ephemeral demo mode)
  useEffect(() => {
    if (demoActive) {
      setLoading(false);
      return;
    }
    let active = true;
    if (typeof window !== "undefined") {
      getRedirectResult(auth).catch((err) => {
        console.warn("Google OAuth redirect check:", err);
      });
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!active) return;

      if (!currentUser) {
        if (isE2EBypassEnabled()) {
          const e2eUser = resolveE2ETestUser();
          const e2eTenant = getTenantSlug() || "e2e-academy";
          setTenantSlug(e2eTenant);
          setPasswordUser(e2eUser);
          setClaims({
            platformAdmin: e2eUser.role === "Super Admin",
            academyId: e2eTenant,
            role: e2eUser.role,
            planTier: "pro",
          });
          setTenantIdState(e2eTenant);
          setHasNoWorkspace(false);
          setLoading(false);
          return;
        }
        purgeLegacyClientSessionKeys();
        clearTenantSlug();
        setUser(null);
        setPasswordUser(null);
        setClaims(EMPTY_CLAIMS);
        setTenantIdState("");
        setHasNoWorkspace(false);
        setLoading(false);
        return;
      }

      // Strictly reject anonymous sessions across all production workspaces
      if (currentUser.isAnonymous) {
        purgeLegacyClientSessionKeys();
        clearTenantSlug();
        await signOut(auth).catch(() => {});
        if (!active) return;
        setUser(null);
        setPasswordUser(null);
        setClaims(EMPTY_CLAIMS);
        setTenantIdState("");
        setHasNoWorkspace(false);
        setLoading(false);
        return;
      }

      try {
        const resolved = await resolveVerifiedSession(currentUser);
        if (!active) return;
        setUser(currentUser);
        setClaims(resolved.claims);
        setTenantIdState(resolved.activeTenantId);
        setPasswordUser(resolved.profile);
        setHasNoWorkspace(resolved.hasNoWorkspace);
        setLoading(false);
      } catch (err) {
        console.error("Failed to resolve verified session:", err);
        if (!active) return;
        setUser(currentUser);
        setClaims(EMPTY_CLAIMS);
        setTenantIdState("");
        setPasswordUser(null);
        setHasNoWorkspace(true);
        setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = async (): Promise<{
    success: boolean;
    user?: User;
    resolvedUser?: UserAccount;
    hasNoWorkspace?: boolean;
    message?: string;
    errorCode?: string;
  }> => {
    if (demoActive) {
      const preset = DEMO_ROLE_PRESETS[demoRole] ?? DEMO_ROLE_PRESETS["Academy Manager"];
      setPasswordUser({ ...preset.account });
      setTenantIdState(DEMO_ACADEMY_ID);
      setClaims({
        platformAdmin: false,
        academyId: DEMO_ACADEMY_ID,
        role: preset.role,
        planTier: "pro",
      });
      setHasNoWorkspace(false);
      setLoading(false);
      return {
        success: true,
        resolvedUser: { ...preset.account },
        hasNoWorkspace: false,
        message: "Entered Apex Athletics Academy interactive demo.",
      };
    }

    const provider = new GoogleAuthProvider();
    provider.addScope("profile");
    provider.addScope("email");
    provider.addScope("openid");
    provider.setCustomParameters({ prompt: "select_account" });

    try {
      const cred = await signInWithPopup(auth, provider, browserPopupRedirectResolver);
      const authUser = cred.user;
      const resolved = await resolveVerifiedSession(authUser);

      setUser(authUser);
      setClaims(resolved.claims);
      setTenantIdState(resolved.activeTenantId);
      setPasswordUser(resolved.profile);
      setHasNoWorkspace(resolved.hasNoWorkspace);
      setLoading(false);

      if (resolved.hasNoWorkspace) {
        return {
          success: true,
          user: authUser,
          hasNoWorkspace: true,
          message: "Signed in. No academy workspace is currently assigned to this account.",
        };
      }

      return {
        success: true,
        user: authUser,
        resolvedUser: resolved.profile || undefined,
        hasNoWorkspace: false,
        message: `Signed in successfully as ${resolved.profile?.name || authUser.email || "User"}.`,
      };
    } catch (err: unknown) {
      const fbErr = err as { code?: string; message?: string };
      console.error("Google Sign-In error:", fbErr);
      if (
        fbErr?.code === "auth/popup-blocked" ||
        fbErr?.code === "auth/operation-not-supported-in-this-environment"
      ) {
        try {
          await signInWithRedirect(auth, provider, browserPopupRedirectResolver);
          return {
            success: true,
            message: "Redirecting to Google Sign-In...",
          };
        } catch (redirErr) {
          console.error("Google Sign-In redirect fallback error:", redirErr);
        }
      }
      let msg = "Google Sign-In failed. Please try again.";
      if (fbErr?.code === "auth/popup-closed-by-user") {
        msg = "Sign-in cancelled: Google pop-up window was closed.";
      } else if (fbErr?.code === "auth/popup-blocked") {
        msg = "Google sign-in pop-up was blocked by browser. Please allow popups for this site.";
      } else if (fbErr?.code === "auth/unauthorized-domain") {
        msg =
          "This domain is not yet in the Firebase Auth authorized domains list. Please sign in with Email & Password.";
      } else if (fbErr?.message) {
        msg = fbErr.message;
      }
      return {
        success: false,
        errorCode: fbErr?.code,
        message: msg,
      };
    }
  };

  const signInWithGoogleToken = async (
    idToken: string,
  ): Promise<{ success: boolean; user?: User; message?: string }> => {
    try {
      const credential = GoogleAuthProvider.credential(idToken);
      const cred = await signInWithCredential(auth, credential);
      const resolved = await resolveVerifiedSession(cred.user);
      setUser(cred.user);
      setClaims(resolved.claims);
      setTenantIdState(resolved.activeTenantId);
      setPasswordUser(resolved.profile);
      setHasNoWorkspace(resolved.hasNoWorkspace);
      return { success: true, user: cred.user };
    } catch (err: unknown) {
      const fbErr = err as { code?: string; message?: string };
      console.error("Google token authentication error:", fbErr);
      return { success: false, message: fbErr?.message || "Google token sign-in failed." };
    }
  };

  /**
   * Authenticates any paying academy user or platform admin using native Firebase Auth Email/Password.
   * Resolves tenant & role strictly from Custom Claims + /userMemberships/{uid} + /tenants/{academyId}/users/{uid}.
   */
  const signInWithPassword = async (
    usernameOrEmail: string,
    passwordAttempt: string,
  ): Promise<{
    success: boolean;
    message?: string;
    user?: UserAccount;
    hasNoWorkspace?: boolean;
  }> => {
    if (demoActive) {
      const preset = DEMO_ROLE_PRESETS[demoRole] ?? DEMO_ROLE_PRESETS["Academy Manager"];
      setPasswordUser({ ...preset.account });
      setTenantIdState(DEMO_ACADEMY_ID);
      setClaims({
        platformAdmin: false,
        academyId: DEMO_ACADEMY_ID,
        role: preset.role,
        planTier: "pro",
      });
      setHasNoWorkspace(false);
      setLoading(false);
      return {
        success: true,
        user: { ...preset.account },
        hasNoWorkspace: false,
        message: "Entered Apex Athletics Academy interactive demo.",
      };
    }

    const rawInput = (usernameOrEmail || "").trim().toLowerCase();
    const rawPassword = (passwordAttempt || "").trim();

    if (!rawInput) {
      return { success: false, message: "Please enter your email address." };
    }
    if (!rawInput.includes("@")) {
      return {
        success: false,
        message: "Please sign in using your full email address.",
      };
    }
    if (!rawPassword) {
      return { success: false, message: "Please enter your account password." };
    }

    let nativeUser: User;
    try {
      const cred = await signInWithEmailAndPassword(auth, rawInput, rawPassword);
      nativeUser = cred.user;
    } catch (err: unknown) {
      const fbErr = err as { code?: string; message?: string };
      if (
        fbErr?.code === "auth/invalid-credential" ||
        fbErr?.code === "auth/wrong-password" ||
        fbErr?.code === "auth/user-not-found" ||
        fbErr?.code === "auth/invalid-email"
      ) {
        return { success: false, message: "Invalid email or password." };
      }
      if (fbErr?.code === "auth/too-many-requests") {
        return {
          success: false,
          message:
            "Too many failed login attempts. Access is temporarily locked. Please try again later.",
        };
      }
      return {
        success: false,
        message: fbErr?.message || "Sign-in failed. Please try again.",
      };
    }

    const resolved = await resolveVerifiedSession(nativeUser);

    if (resolved.profile && resolved.profile.active === false) {
      await signOut(auth).catch(() => {});
      purgeLegacyClientSessionKeys();
      clearTenantSlug();
      setUser(null);
      setPasswordUser(null);
      setClaims(EMPTY_CLAIMS);
      setTenantIdState("");
      setHasNoWorkspace(false);
      return {
        success: false,
        message: "This account has been deactivated. Please contact an Academy Manager.",
      };
    }

    setUser(nativeUser);
    setClaims(resolved.claims);
    setTenantIdState(resolved.activeTenantId);
    setPasswordUser(resolved.profile);
    setHasNoWorkspace(resolved.hasNoWorkspace);
    setLoading(false);

    if (resolved.hasNoWorkspace) {
      return {
        success: true,
        hasNoWorkspace: true,
        message: "Signed in. No academy workspace is currently assigned to this account.",
      };
    }

    return {
      success: true,
      user: resolved.profile || undefined,
      hasNoWorkspace: false,
      message: `Signed in successfully as ${resolved.profile?.name || nativeUser.email || "User"}.`,
    };
  };

  /**
   * Self-registration is disabled because accounts are provisioned via academy invitations.
   */
  const registerWithPassword = async (): Promise<{
    success: boolean;
    message?: string;
    user?: UserAccount;
  }> => {
    return {
      success: false,
      message:
        "Self-service account registration is disabled. User accounts are provisioned by Academy Administrators.",
    };
  };

  const logOut = async () => {
    if (demoActive) {
      switchDemoRole("Academy Manager");
      return;
    }
    purgeLegacyClientSessionKeys();
    clearTenantSlug();
    setPasswordUser(null);
    setUser(null);
    setClaims(EMPTY_CLAIMS);
    setTenantIdState("");
    setHasNoWorkspace(false);
    try {
      await signOut(auth);
    } catch (e) {
      console.warn("Sign out error:", e);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        passwordUser,
        role: passwordUser?.role,
        userRole: passwordUser?.role,
        userBranch: passwordUser?.branch,
        tenantId,
        academyId: claims.academyId,
        claims,
        isPlatformAdmin: demoActive ? false : claims.platformAdmin,
        hasNoWorkspace: demoActive ? false : hasNoWorkspace,
        isDemoLocked: false,
        isDemoSession: demoActive,
        demoRole,
        switchDemoRole,
        loading,
        refreshClaims,
        setActiveTenant,
        signInWithGoogle,
        signInWithGoogleToken,
        signInWithPassword,
        registerWithPassword,
        logOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
