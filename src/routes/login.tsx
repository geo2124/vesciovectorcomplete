import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Building2, Check, Eye, EyeOff, Lock, LogIn, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PublicShell } from "@/components/public/public-shell";
import { useAuth } from "@/lib/auth";
import { isDemoMode } from "@/lib/demo-config";
import { DEMO_ACADEMY_NAME } from "@/lib/demo-dataset";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign In — Vescio Vector" },
      {
        name: "description",
        content: "Sign in to your Vescio Vector academy workspace or super-admin control center.",
      },
      { property: "og:title", content: "Sign In — Vescio Vector" },
      {
        property: "og:description",
        content: "Sign in to your Vescio Vector academy workspace.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const {
    user,
    passwordUser,
    isPlatformAdmin,
    hasNoWorkspace,
    academyId,
    tenantId,
    loading,
    refreshClaims,
    signInWithGoogle,
    signInWithPassword,
    logOut,
  } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isRefreshingWorkspace, setIsRefreshingWorkspace] = useState(false);

  const demoActive = isDemoMode();
  const isAuthenticatedSession = Boolean(passwordUser || (user && !user.isAnonymous));

  useEffect(() => {
    if (demoActive) {
      navigate({ to: "/app", replace: true });
      return;
    }
    if (loading || !isAuthenticatedSession) return;
    if (isPlatformAdmin) {
      navigate({ to: "/control-center", replace: true });
      return;
    }
    if (!hasNoWorkspace && (academyId || tenantId)) {
      navigate({ to: "/app", replace: true });
    }
  }, [
    demoActive,
    loading,
    isAuthenticatedSession,
    isPlatformAdmin,
    hasNoWorkspace,
    academyId,
    tenantId,
    navigate,
  ]);

  const handlePasswordSignIn = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();
    if (!cleanEmail) {
      toast.error("Please enter your email address.");
      return;
    }
    if (!cleanPassword) {
      toast.error("Please enter your password.");
      return;
    }
    try {
      setIsSubmitting(true);
      const result = await signInWithPassword(cleanEmail, cleanPassword);
      if (!result.success) {
        toast.error(result.message || "Invalid email or password.");
        return;
      }
      toast.success(result.message || "Signed in successfully.");
    } catch (err) {
      console.error("Sign in error:", err);
      toast.error("An unexpected error occurred during sign in.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setIsGoogleLoading(true);
      const result = await signInWithGoogle();
      if (result.success) {
        toast.success(result.message || "Signed in with Google successfully.");
      } else {
        toast.error(result.message || "Google sign-in could not be completed.");
      }
    } catch (err) {
      console.error("Google sign-in error:", err);
      toast.error("Google sign-in failed. Please try again.");
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <PublicShell activeNav="login">
      <main className="flex flex-1 items-center justify-center bg-[#09161C]">
        {demoActive ? (
          <div className="w-full max-w-md mx-auto px-4 py-12 md:py-16">
            <div className="rounded-2xl border border-white/10 bg-[#0D1B22]/95 p-8 shadow-2xl text-center space-y-5">
              <div className="space-y-2">
                <p className="vv-public-mono text-xs font-medium uppercase tracking-wider text-[#35D4C6]">
                  Interactive Demo Mode
                </p>
                <h1 className="vv-public-display text-2xl font-bold text-[#EEF7F9]">
                  {DEMO_ACADEMY_NAME}
                </h1>
                <p className="text-sm leading-relaxed text-[#96AAB2]">
                  Explore the full academy workspace locally in your browser with zero sign-in
                  required.
                </p>
              </div>
              <Link
                to="/app"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#35D4C6] px-4 py-3 text-sm font-semibold text-[#09161C] shadow-[0_0_20px_rgba(53,212,198,0.22)] transition-colors hover:bg-[#2ec2b5]"
              >
                <span>Enter Interactive Demo</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : isAuthenticatedSession && hasNoWorkspace ? (
          <div className="w-full max-w-md mx-auto px-4 py-12 md:py-16">
            <div
              data-testid="no-workspace-assigned-screen"
              className="rounded-2xl border border-white/10 bg-[#0D1B22]/95 p-8 shadow-2xl text-center space-y-5"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#35D4C6]/25 bg-[#35D4C6]/10 text-[#35D4C6]">
                <Building2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-2">
                <h1 className="vv-public-display text-xl font-bold text-[#EEF7F9]">
                  No Workspace Assigned
                </h1>
                <p className="text-sm leading-relaxed text-[#96AAB2]">
                  Signed in as{" "}
                  <span className="vv-public-mono text-[#EEF7F9]">
                    {user?.email || "Authenticated User"}
                  </span>
                  . Your account is not currently linked to an academy workspace. Contact your
                  academy administrator to be assigned access.
                </p>
              </div>
              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isRefreshingWorkspace}
                  onClick={async () => {
                    setIsRefreshingWorkspace(true);
                    try {
                      const updated = await refreshClaims();
                      if (updated.platformAdmin) {
                        toast.success("Platform administrator access verified.");
                        navigate({ to: "/control-center", replace: true });
                      } else if (updated.academyId) {
                        toast.success("Workspace access verified.");
                        navigate({ to: "/app", replace: true });
                      } else {
                        toast.info("Still no workspace assigned to this account.");
                      }
                    } finally {
                      setIsRefreshingWorkspace(false);
                    }
                  }}
                  className="w-full rounded-lg bg-[#35D4C6] px-4 py-3 text-sm font-semibold text-[#09161C] shadow-[0_0_20px_rgba(53,212,198,0.22)] transition-colors hover:bg-[#2ec2b5] disabled:opacity-50 cursor-pointer"
                >
                  {isRefreshingWorkspace ? "Checking Access..." : "Refresh Workspace Access"}
                </button>
                <button
                  type="button"
                  onClick={() => void logOut()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#10212A]/80 px-4 py-2.5 text-sm font-medium text-[#EEF7F9] transition-colors hover:bg-[#172A33] cursor-pointer"
                >
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-5xl mx-auto px-4 py-12 md:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-2 bg-[#0D1B22]/95 border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
              {/* Left Column: Sign-In Form */}
              <div className="p-8 sm:p-10 lg:p-12 flex flex-col justify-center">
                <div className="mb-6 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#10212A] p-2">
                  <img
                    src="/assets/vector-runner.png"
                    alt="Vescio Vector"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                </div>

                <h1 className="vv-public-display text-2xl sm:text-3xl font-bold tracking-tight text-[#EEF7F9]">
                  Sign in to Vescio Vector
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#96AAB2]">
                  Access your academy workspace or platform control center.
                </p>

                <button
                  type="button"
                  onClick={() => void handleGoogleSignIn()}
                  disabled={isGoogleLoading || loading}
                  className="mt-7 flex w-full items-center justify-center gap-2.5 rounded-lg bg-[#35D4C6] hover:bg-[#2ec2b5] px-4 py-3 text-sm font-semibold text-[#09161C] shadow-[0_0_20px_rgba(53,212,198,0.22)] transition-all disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6]"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isGoogleLoading ? "Connecting to Google..." : "Continue with Google"}
                  </span>
                </button>

                {/* Centered Horizontal Divider */}
                <div className="my-6 flex items-center gap-3">
                  <div className="h-px flex-1 bg-white/10" />
                  <span className="text-xs font-medium text-[#96AAB2] whitespace-nowrap">
                    Or sign in with email
                  </span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>

                <form onSubmit={(e) => void handlePasswordSignIn(e)} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-email"
                      className="block text-xs font-medium text-[#C5D8DE]"
                    >
                      Email address
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@academy.com"
                      className="w-full rounded-lg border border-white/10 bg-[#09161C]/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-[#35D4C6]/60 focus:outline-none focus:ring-1 focus:ring-[#35D4C6]/40"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-medium text-[#C5D8DE]"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full rounded-lg border border-white/10 bg-[#09161C]/80 pl-3.5 pr-10 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-[#35D4C6]/60 focus:outline-none focus:ring-1 focus:ring-[#35D4C6]/40"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-md text-[#8AA4AD] hover:text-[#EEF7F9] transition-colors cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || loading}
                    className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#35D4C6] hover:bg-[#2ec2b5] px-4 py-3 text-sm font-semibold text-[#09161C] shadow-[0_0_20px_rgba(53,212,198,0.22)] transition-all disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6]"
                  >
                    <span>{isSubmitting ? "Signing In..." : "Sign In"}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>

                <p className="mt-6 text-center text-xs leading-relaxed text-[#96AAB2]">
                  Accounts are provisioned by your academy administrator or Vescio Vector
                  onboarding.
                </p>
              </div>

              {/* Right Column: Command Court Visual Panel */}
              <div className="hidden lg:flex relative items-center justify-center p-10 overflow-hidden border-l border-white/10">
                <img
                  src="/assets/academy-training.jpg"
                  alt=""
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#09161C]/85 via-[#09161C]/65 to-[#09161C]/90"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#35D4C6]/15 blur-3xl"
                />

                <div className="relative z-10 w-full max-w-sm rounded-2xl border border-white/15 bg-[#0D1B22]/85 backdrop-blur-md p-6 shadow-2xl">
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#35D4C6]/25 bg-[#35D4C6]/10 px-3 py-1 text-xs text-slate-200">
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-[#35D4C6] shadow-[0_0_8px_rgba(53,212,198,0.85)] shrink-0"
                      aria-hidden="true"
                    />
                    <span>All Systems Operational</span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="h-5 w-5 text-[#35D4C6] shrink-0" aria-hidden="true" />
                    <h2 className="vv-public-display text-lg font-bold tracking-tight text-[#EEF7F9]">
                      Academy Workspace Ready
                    </h2>
                  </div>

                  <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-[#35D4C6] shrink-0" aria-hidden="true" />
                      <span>Strict tenant isolation</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-[#35D4C6] shrink-0" aria-hidden="true" />
                      <span>Role-based access control</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-[#35D4C6] shrink-0" aria-hidden="true" />
                      <span>Real-time sync &amp; live quotas</span>
                    </li>
                  </ul>

                  <p className="mt-5 pt-4 border-t border-white/10 text-xs text-[#96AAB2] vv-public-mono">
                    Multi-tenant sports academy OS • USD ready
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </PublicShell>
  );
}
