import { RotateCcw, Shield, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { useDB } from "@/lib/data-store";
import { isDemoMode } from "@/lib/demo-config";
import { DEMO_ACADEMY_NAME, DEMO_ROLE_OPTIONS, type DemoRoleKey } from "@/lib/demo-dataset";

export function DemoModeBanner() {
  if (!isDemoMode()) {
    return null;
  }

  return <DemoModeBannerInner />;
}

function DemoModeBannerInner() {
  const { demoRole, switchDemoRole } = useAuth();
  const { resetDemoState } = useDB();

  const handleRoleSwitch = (nextRole: DemoRoleKey) => {
    if (nextRole === demoRole) return;
    switchDemoRole(nextRole);
    const meta = DEMO_ROLE_OPTIONS.find((option) => option.role === nextRole);
    toast.success(`Switched demo view to ${meta?.label || nextRole}`);
  };

  const handleReset = () => {
    resetDemoState();
    toast.success(`Reset ${DEMO_ACADEMY_NAME} to a clean in-memory slate.`);
  };

  return (
    <div
      data-testid="demo-mode-banner"
      role="region"
      aria-label="Interactive demo controls"
      className="sticky top-0 z-40 border-b border-court-500/40 bg-ink-900/95 px-3 py-1.5 text-ink-100 backdrop-blur"
    >
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded bg-court-500/20 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-court-400 ring-1 ring-court-500/40">
            <Sparkles className="h-3 w-3 shrink-0" />
            <span>INTERACTIVE DEMO</span>
          </span>
          <span className="truncate font-mono text-xs text-ink-200">
            {DEMO_ACADEMY_NAME} <span className="text-ink-400">(In-memory sandbox)</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Switch demo role"
            className="inline-flex items-center rounded-md border border-ink-700 bg-ink-950 p-0.5"
          >
            <span className="hidden items-center gap-1 px-2 font-mono text-[10px] uppercase tracking-wider text-ink-400 sm:inline-flex">
              <Shield className="h-3 w-3" />
              Role
            </span>
            {DEMO_ROLE_OPTIONS.map((option) => {
              const active = demoRole === option.role;
              return (
                <button
                  key={option.role}
                  type="button"
                  data-testid={`demo-role-${option.role.toLowerCase().replace(/\s+/g, "-")}`}
                  aria-pressed={active}
                  onClick={() => handleRoleSwitch(option.role)}
                  className={`rounded px-2.5 py-1 font-mono text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-court-500 text-ink-950 font-semibold"
                      : "text-ink-300 hover:bg-ink-850 hover:text-ink-100"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="demo-reset-button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-md border border-ink-700 bg-ink-850 px-2.5 py-1 font-mono text-[11px] font-medium text-ink-100 transition-colors hover:border-court-500/60 hover:bg-ink-800 hover:text-court-400 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3 w-3 shrink-0" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
}
