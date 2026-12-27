import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  ArrowUpRight,
  Building2,
  CreditCard,
  ExternalLink,
  LayoutGrid,
  Lock,
  Menu,
  Plus,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  CONTROL_CENTER_TAB_LABELS,
  ControlCenterShellProvider,
  useControlCenterShell,
  type ControlCenterTab,
} from "@/components/control-center/control-center-context";
import { useAuth } from "@/lib/auth";
import { isDemoMode } from "@/lib/demo-config";
import { ThemeToggle } from "@/lib/theme";

export const Route = createFileRoute("/control-center")({
  component: ControlCenterLayout,
});

function ControlCenterLayout() {
  const navigate = useNavigate();
  const { user, passwordUser, isPlatformAdmin, tenantId, academyId, loading, logOut } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isAuthenticatedSession = Boolean(passwordUser || (user && !user.isAnonymous));
  const inspectableTenantId = tenantId || academyId || "";
  const demoActive = isDemoMode();

  useEffect(() => {
    if (!mounted) return;
    if (demoActive) {
      navigate({ to: "/app", replace: true });
      return;
    }
    if (loading) return;
    if (!isAuthenticatedSession) {
      navigate({ to: "/login", replace: true });
      return;
    }
    if (!isPlatformAdmin) {
      navigate({ to: "/app", replace: true });
    }
  }, [mounted, demoActive, loading, isAuthenticatedSession, isPlatformAdmin, navigate]);

  const handleSignOut = async () => {
    await logOut();
    navigate({ to: "/login", replace: true });
  };

  if (demoActive) {
    return null;
  }

  if (!mounted || (loading && !isAuthenticatedSession)) {
    return (
      <div className="vv-app flex min-h-screen flex-col items-center justify-center bg-[#09161C] p-6 text-center text-[#EEF7F9]">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#243B44] bg-[#10212A] text-[#35D4C6]">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div className="font-mono text-xs uppercase tracking-widest text-[#35D4C6]">
          CONTROL CENTER
        </div>
        <div className="mt-1 text-sm text-[#A9C2CA]">
          Verifying platform administrator claims...
        </div>
      </div>
    );
  }

  if (!isAuthenticatedSession || !isPlatformAdmin) {
    return null;
  }

  const operatorName = user?.displayName || passwordUser?.name || "Platform Admin";
  const operatorEmail = user?.email || passwordUser?.email || "Super-Admin Session";

  return (
    <ControlCenterShellProvider>
      <ControlCenterShellFrame
        operatorName={operatorName}
        operatorEmail={operatorEmail}
        inspectableTenantId={inspectableTenantId}
        onSignOut={() => void handleSignOut()}
      />
    </ControlCenterShellProvider>
  );
}

interface ControlCenterShellFrameProps {
  operatorName: string;
  operatorEmail: string;
  inspectableTenantId: string;
  onSignOut: () => void;
}

function ControlCenterShellFrame({
  operatorName,
  operatorEmail,
  inspectableTenantId,
  onSignOut,
}: ControlCenterShellFrameProps) {
  const {
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    searchInputRef,
    counts,
    openProvisionModal,
  } = useControlCenterShell();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (event.key === "Escape" && sidebarOpen) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [searchInputRef, sidebarOpen]);

  const navItems: Array<{
    id: ControlCenterTab;
    label: string;
    icon: typeof LayoutGrid;
    badge?: number;
    badgeTone?: "default" | "warn";
  }> = [
    { id: "overview", label: "Overview", icon: LayoutGrid },
    { id: "academies", label: "Academies", icon: Building2, badge: counts.total },
    {
      id: "subscriptions",
      label: "Subscriptions",
      icon: CreditCard,
      badge: counts.attention > 0 ? counts.attention : undefined,
      badgeTone: "warn",
    },
    { id: "activity", label: "Activity Log", icon: Activity },
  ];

  const handleSelectTab = (tab: ControlCenterTab) => {
    setActiveTab(tab);
    setSidebarOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#0B1A21] text-[#EEF7F9]">
      <div className="space-y-6 p-4">
        <div className="flex items-center justify-between gap-2 px-1">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6] rounded-md"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#243E48] bg-[#0F2630] p-1.5 shrink-0">
              <img
                src="/assets/vector-runner.png"
                alt="Vescio Vector"
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </span>
            <div className="min-w-0">
              <p className="font-display text-sm font-bold tracking-tight text-[#EEF7F9] truncate">
                Vescio Vector
              </p>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#35D4C6]">
                Control Center
              </p>
            </div>
          </Link>
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#243B44] bg-[#10212A] text-[#A9C2CA] hover:text-[#EEF7F9] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Control center sections" className="space-y-1">
          <p className="px-2.5 pb-1 font-mono text-[11px] uppercase tracking-wider text-[#6E8E98]">
            Platform
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[#14303B] text-[#EEF7F9] border border-[#29515E]"
                    : "text-[#A0BAC3] border border-transparent hover:bg-[#10242D] hover:text-[#EEF7F9]"
                }`}
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${isActive ? "text-[#35D4C6]" : "text-[#7A99A4]"}`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === "number" && (
                  <span
                    className={`font-mono rounded px-1.5 py-0.5 text-[11px] tabular-nums shrink-0 ${
                      item.badgeTone === "warn"
                        ? "bg-[#3A281A] text-[#F4AA62]"
                        : isActive
                          ? "bg-[#0B1C23] text-[#35D4C6]"
                          : "bg-[#132832] text-[#8FAAB3]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-1 pt-2 border-t border-[#1A3037]">
          <p className="px-2.5 pb-1 font-mono text-[11px] uppercase tracking-wider text-[#6E8E98]">
            Navigation
          </p>
          {inspectableTenantId ? (
            <Link
              to="/app"
              className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-[#A0BAC3] hover:bg-[#10242D] hover:text-[#EEF7F9] transition-colors"
            >
              <span className="truncate">Inspect Workspace</span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-[#35D4C6]" />
            </Link>
          ) : null}
          <Link
            to="/"
            className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-[#A0BAC3] hover:bg-[#10242D] hover:text-[#EEF7F9] transition-colors"
          >
            <span className="truncate">Public Site</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#7A99A4]" />
          </Link>
        </div>
      </div>

      <div className="border-t border-[#1A3037] p-4 space-y-3">
        <div className="rounded-xl border border-[#203640] bg-[#10212A] p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#EEF7F9] truncate">{operatorName}</p>
              <p className="font-mono text-[11px] text-[#7D9AA4] truncate">{operatorEmail}</p>
            </div>
            <ThemeToggle compact />
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3 py-1.5 font-mono text-xs text-[#C5D8DE] transition-colors hover:border-[#35D4C6]/50 hover:text-[#EEF7F9] cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div
      data-zone="control-center"
      className="vv-app flex min-h-screen bg-[#09161C] text-[#EEF7F9]"
    >
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 border-r border-[#1C323B] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-[#040B0E]/80 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSidebarOpen(false);
          }}
        >
          <aside className="w-72 max-w-[85vw] h-full border-r border-[#1C323B] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[#1C323B] bg-[#09161C]/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 h-16">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#243B44] bg-[#10212A] text-[#EEF7F9] hover:border-[#35D4C6]/60 cursor-pointer shrink-0"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="hidden sm:flex items-center gap-2 text-xs text-[#7D9AA4] min-w-0">
                <span className="font-mono uppercase tracking-wider text-[#6E8E98] whitespace-nowrap">
                  Control Center
                </span>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-[#EEF7F9] truncate">
                  {CONTROL_CENTER_TAB_LABELS[activeTab]}
                </span>
              </div>
            </div>

            <div className="flex flex-1 max-w-md items-center justify-end gap-3">
              <div className="relative flex-1 max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E8E98]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search academies, slugs, admins..."
                  aria-label="Search academies"
                  className="w-full rounded-lg border border-[#243B44] bg-[#0E1F27] pl-9 pr-14 py-2 text-xs sm:text-sm text-[#EEF7F9] placeholder:text-[#68858F] focus:border-[#35D4C6] focus:outline-none focus:ring-2 focus:ring-[#35D4C6]/20"
                />
                <kbd className="pointer-events-none hidden sm:inline-flex absolute right-2.5 top-1/2 -translate-y-1/2 items-center rounded border border-[#28414B] bg-[#132832] px-1.5 py-0.5 font-mono text-[10px] text-[#8AA4AD]">
                  ⌘K
                </kbd>
              </div>

              <button
                type="button"
                onClick={openProvisionModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#35D4C6] px-3.5 py-2 text-xs sm:text-sm font-bold text-[#052124] hover:bg-[#58E5D8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add Academy</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-6 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
