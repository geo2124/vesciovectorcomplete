import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { Building2, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { isDemoMode } from "@/lib/demo-config";
import { DemoModeBanner } from "@/components/demo-mode-banner";

const TenantDataBoundary = lazy(() => import("@/components/tenant-data-boundary"));

export const Route = createFileRoute("/app")({
  component: TenantWorkspaceLayout,
});

function WorkspaceLoadingScreen({ label }: { label: string }) {
  return (
    <div className="vv-app flex min-h-screen flex-col items-center justify-center bg-ink-950 p-6 text-center text-ink-100">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-ink-800 bg-ink-900 ring-1 ring-court-500/20">
        <img src="/vescio-vector-logo.png" alt="Vescio Vector" className="h-9 w-9 object-contain" />
      </div>
      <div className="font-mono text-xs uppercase tracking-widest text-court-400">
        VESCIO VECTOR
      </div>
      <div className="mt-1 text-sm font-medium text-ink-300">{label}</div>
    </div>
  );
}

function TenantWorkspaceLayout() {
  const navigate = useNavigate();
  const {
    user,
    passwordUser,
    tenantId,
    academyId,
    isPlatformAdmin,
    hasNoWorkspace,
    loading,
    refreshClaims,
    logOut,
  } = useAuth();

  const [mounted, setMounted] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isAuthenticatedSession = Boolean(passwordUser || (user && !user.isAnonymous));
  const resolvedTenantId = tenantId || academyId || "";

  useEffect(() => {
    if (!mounted || loading) return;
    if (!isAuthenticatedSession) {
      navigate({ to: "/login", replace: true });
    }
  }, [mounted, loading, isAuthenticatedSession, navigate]);

  const handleSignOut = async () => {
    await logOut();
    navigate({ to: "/login", replace: true });
  };

  if (!mounted || (loading && !isAuthenticatedSession)) {
    return <WorkspaceLoadingScreen label="Verifying workspace authorization..." />;
  }

  if (!isAuthenticatedSession) {
    return <WorkspaceLoadingScreen label="Redirecting to sign in..." />;
  }

  if (hasNoWorkspace || (!isPlatformAdmin && !resolvedTenantId)) {
    return (
      <div
        data-testid="no-workspace-assigned-screen"
        className="vv-app flex min-h-screen flex-col items-center justify-center bg-ink-950 px-4 py-12 text-ink-100"
      >
        <div className="w-full max-w-md space-y-4 rounded-xl border border-ink-800 bg-ink-900 p-6 text-center shadow-xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ink-850 text-ink-300 ring-1 ring-ink-700">
            <Building2 className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-base font-semibold text-ink-100">No Workspace Assigned</h1>
            <p className="text-xs leading-relaxed text-ink-300">
              Signed in as{" "}
              <span className="font-mono text-court-400">
                {user?.email || passwordUser?.email || "Authenticated User"}
              </span>
              . Your account is not currently linked to an academy workspace. Please contact your
              academy administrator to be assigned access.
            </p>
          </div>
          <div className="flex flex-col gap-2 pt-2">
            <button
              type="button"
              disabled={isRefreshing}
              onClick={async () => {
                setIsRefreshing(true);
                try {
                  const updated = await refreshClaims();
                  if (updated.platformAdmin && !updated.academyId) {
                    toast.success("Platform administrator access verified.");
                    navigate({ to: "/control-center", replace: true });
                  } else if (updated.academyId) {
                    toast.success("Workspace access verified.");
                  } else {
                    toast.info("Still no workspace assigned to this account.");
                  }
                } finally {
                  setIsRefreshing(false);
                }
              }}
              className="w-full rounded-md bg-court-500 px-4 py-2 font-mono text-xs font-semibold text-ink-950 transition-colors hover:bg-court-400 disabled:opacity-50"
            >
              {isRefreshing ? "Checking Access..." : "Refresh Workspace Access"}
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-ink-700 bg-ink-850 px-4 py-2 font-mono text-xs text-ink-200 transition-colors hover:bg-ink-800"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isPlatformAdmin && !resolvedTenantId) {
    return (
      <div className="vv-app flex min-h-screen flex-col items-center justify-center bg-ink-950 px-4 py-12 text-ink-100">
        <div className="w-full max-w-md space-y-4 rounded-xl border border-ink-800 bg-ink-900 p-6 text-center shadow-xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-court-500/15 text-court-400 ring-1 ring-court-500/30">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-base font-semibold text-ink-100">No Tenant Selected</h1>
            <p className="text-xs leading-relaxed text-ink-300">
              You are signed in as a Platform Administrator without an active tenant selected for
              inspection. Open the Super-Admin Control Center to select or provision an academy
              workspace.
            </p>
          </div>
          <div className="flex flex-col gap-2 pt-2">
            <Link
              to="/control-center"
              className="inline-flex w-full items-center justify-center rounded-md bg-court-500 px-4 py-2 font-mono text-xs font-semibold text-ink-950 transition-colors hover:bg-court-400"
            >
              Open Super-Admin Control Center
            </Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-ink-700 bg-ink-850 px-4 py-2 font-mono text-xs text-ink-200 transition-colors hover:bg-ink-800"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-zone="tenant-workspace" className="vv-app min-h-screen bg-ink-950 text-ink-100">
      <Suspense fallback={<WorkspaceLoadingScreen label="Loading academy workspace..." />}>
        <TenantDataBoundary>
          {isDemoMode() ? <DemoModeBanner /> : null}
          <Outlet />
        </TenantDataBoundary>
      </Suspense>
    </div>
  );
}
