import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  Play,
  RotateCcw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { PublicShell } from "@/components/public/public-shell";
import { isDemoMode } from "@/lib/demo-config";
import { formatPlanTierLabel, type PlanTier } from "@/lib/saas-tenant";

const VALID_TIERS: PlanTier[] = ["starter", "growth", "pro", "enterprise"];

const SPORTS = [
  "Basketball",
  "Football / Soccer",
  "Multi-Sport",
  "Swimming",
  "Tennis / Padel",
  "Other",
] as const;

const ATHLETE_BANDS = ["< 150", "150 – 400", "400 – 1,000", "1,000+"] as const;

const PRIMARY_GOALS = [
  "Multi-branch scheduling",
  "Court-side attendance & evals",
  "Automated USD tuition billing",
  "Director P&L rollups",
] as const;

interface DemoSearch {
  tier?: PlanTier;
}

interface SubmittedDemo {
  referenceId: string;
  fullName: string;
  email: string;
  academyName: string;
  sport: string;
  athleteBand: string;
  planTier: PlanTier;
  goals: string[];
}

export const Route = createFileRoute("/demo")({
  validateSearch: (search: Record<string, unknown>): DemoSearch => {
    const rawTier = typeof search.tier === "string" ? search.tier.toLowerCase() : "";
    const tier = VALID_TIERS.includes(rawTier as PlanTier) ? (rawTier as PlanTier) : undefined;
    return tier ? { tier } : {};
  },
  head: () => ({
    meta: [
      { title: "Request a Demo — Vescio Vector" },
      {
        name: "description",
        content:
          "Launch a tailored Vescio Vector academy sandbox or schedule a multi-branch walkthrough for your sports organization.",
      },
      { property: "og:title", content: "Request a Demo — Vescio Vector" },
      {
        property: "og:description",
        content:
          "Configure your tailored multi-branch academy walkthrough and explore Vescio Vector in USD.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: DemoPage,
});

function DemoPage() {
  const { tier } = Route.useSearch();
  const demoActive = isDemoMode();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [academyName, setAcademyName] = useState("");
  const [sport, setSport] = useState<string>("Basketball");
  const [athleteBand, setAthleteBand] = useState<string>("150 – 400");
  const [planTier, setPlanTier] = useState<PlanTier>(tier ?? "growth");
  const [selectedGoals, setSelectedGoals] = useState<string[]>([
    "Multi-branch scheduling",
    "Automated USD tuition billing",
  ]);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedDemo | null>(null);

  const toggleGoal = (goal: string) => {
    setSelectedGoals((prev) =>
      prev.includes(goal) ? prev.filter((item) => item !== goal) : [...prev, goal],
    );
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanAcademy = academyName.trim();

    if (!cleanName || !cleanEmail || !cleanAcademy) {
      setError("Please enter your full name, work email, and academy name.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid work email address.");
      return;
    }

    setError(null);
    const referenceId = `DEMO-${Math.floor(100000 + Math.random() * 900000)}`;
    setSubmitted({
      referenceId,
      fullName: cleanName,
      email: cleanEmail,
      academyName: cleanAcademy,
      sport,
      athleteBand,
      planTier,
      goals: selectedGoals,
    });
  };

  const handleReset = () => {
    setSubmitted(null);
    setFullName("");
    setEmail("");
    setAcademyName("");
    setSport("Basketball");
    setAthleteBand("150 – 400");
    setPlanTier(tier ?? "growth");
    setSelectedGoals(["Multi-branch scheduling", "Automated USD tuition billing"]);
    setError(null);
  };

  const walkthroughHighlights = [
    {
      icon: ShieldCheck,
      title: "Dedicated Tenant Isolation",
      body: "Pre-configured squads, branches, and role permissions",
    },
    {
      icon: Users,
      title: "Director, Coach & Parent Views",
      body: "Test court-side attendance, evaluations, and USD ledgers",
    },
    {
      icon: Compass,
      title: "Zero-Friction Rollout Plan",
      body: "Transparent USD tier sizing and migration timeline",
    },
  ];

  return (
    <PublicShell activeNav="demo">
      <main className="vv-public flex-1 bg-[#09161C]">
        <section className="mx-auto max-w-6xl px-4 sm:px-6 py-14 md:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Column: Interactive Demo & Trial Request Form */}
            <div className="lg:col-span-7 min-w-0">
              <div className="relative overflow-hidden rounded-2xl border border-[#35D4C6]/35 bg-[#0D1B22]/95 p-6 sm:p-8 shadow-[0_0_32px_rgba(53,212,198,0.08)]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#35D4C6] to-transparent"
                />

                {submitted ? (
                  <div className="vv-public-stage-enter space-y-6">
                    <div className="flex items-start gap-4">
                      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#35D4C6]/35 bg-[#35D4C6]/10 text-[#35D4C6]">
                        <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                      </span>
                      <div className="space-y-1.5 min-w-0">
                        <p className="vv-public-mono text-xs uppercase tracking-[0.16em] text-[#35D4C6]">
                          Request {submitted.referenceId}
                        </p>
                        <h1 className="vv-public-display text-2xl sm:text-3xl font-bold text-[#EEF7F9]">
                          Your academy sandbox request is locked in.
                        </h1>
                        <p className="text-sm leading-relaxed text-[#96AAB2]">
                          Thanks, <span className="text-[#EEF7F9]">{submitted.fullName}</span>. Our
                          onboarding team will reach out to{" "}
                          <span className="vv-public-mono text-[#EEF7F9]">{submitted.email}</span>{" "}
                          with your tailored walkthrough for{" "}
                          <span className="text-[#EEF7F9]">{submitted.academyName}</span>.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-[#09161C]/75 p-4 sm:p-5 space-y-3">
                      <p className="vv-public-mono text-[11px] uppercase tracking-[0.16em] text-[#7D9AA4]">
                        Requested Configuration
                      </p>
                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                        <div>
                          <dt className="text-xs text-[#7D9AA4]">Academy / Club</dt>
                          <dd className="font-medium text-[#EEF7F9]">{submitted.academyName}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#7D9AA4]">Primary Sport</dt>
                          <dd className="font-medium text-[#EEF7F9]">{submitted.sport}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#7D9AA4]">Active Athletes</dt>
                          <dd className="font-medium text-[#EEF7F9] tabular-nums">
                            {submitted.athleteBand}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#7D9AA4]">Plan Interest</dt>
                          <dd className="font-medium text-[#35D4C6]">
                            {formatPlanTierLabel(submitted.planTier)}
                          </dd>
                        </div>
                      </dl>
                      {submitted.goals.length > 0 && (
                        <div className="border-t border-white/10 pt-3">
                          <p className="text-xs text-[#7D9AA4]">Primary Goals</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {submitted.goals.map((goal) => (
                              <span
                                key={goal}
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#35D4C6]/25 bg-[#35D4C6]/10 px-2.5 py-1 text-xs text-[#D6E6EB]"
                              >
                                <Check className="h-3 w-3 text-[#35D4C6]" aria-hidden="true" />
                                <span>{goal}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {demoActive && (
                        <Link
                          to="/app"
                          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#35D4C6] hover:bg-[#2ec2b5] px-5 py-3 text-sm font-semibold text-[#09161C] shadow-[0_0_20px_rgba(53,212,198,0.25)] transition-colors whitespace-nowrap"
                        >
                          <span>Launch Interactive Sandbox Now</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleReset}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#10212A]/80 hover:bg-[#172A33] px-5 py-2.5 text-sm font-medium text-[#EEF7F9] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        <span>Update Request</span>
                      </button>
                      <Link
                        to="/pricing"
                        className="text-sm font-medium text-[#96AAB2] hover:text-[#35D4C6] transition-colors px-2 py-2"
                      >
                        Compare USD plans
                      </Link>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                    <div className="space-y-3">
                      <div className="inline-flex items-center gap-2 rounded-full border border-[#35D4C6]/25 bg-[#35D4C6]/10 px-3.5 py-1.5">
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-[#35D4C6] shrink-0"
                          aria-hidden="true"
                        />
                        <span className="vv-public-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#35D4C6]">
                          Interactive Demo &amp; Free Trial
                        </span>
                      </div>
                      <h1 className="vv-public-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] leading-[1.12] text-[#EEF7F9]">
                        Launch your academy sandbox.
                      </h1>
                      <p className="text-sm sm:text-base leading-relaxed text-[#96AAB2]">
                        Tell us about your academy setup and we will configure a tailored
                        multi-branch walkthrough or trial tenant.
                      </p>
                    </div>

                    {/* Name & Email */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="demo-full-name"
                          className="block text-xs font-medium text-[#C5D8DE]"
                        >
                          Full Name
                        </label>
                        <input
                          id="demo-full-name"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Jordan Ellis"
                          className="w-full rounded-lg border border-white/10 bg-[#09161C]/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-[#35D4C6]/60 focus:outline-none focus:ring-1 focus:ring-[#35D4C6]/40"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="demo-work-email"
                          className="block text-xs font-medium text-[#C5D8DE]"
                        >
                          Work Email
                        </label>
                        <input
                          id="demo-work-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="director@academy.com"
                          className="w-full rounded-lg border border-white/10 bg-[#09161C]/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-[#35D4C6]/60 focus:outline-none focus:ring-1 focus:ring-[#35D4C6]/40"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="demo-academy-name"
                          className="block text-xs font-medium text-[#C5D8DE]"
                        >
                          Academy / Club Name
                        </label>
                        <input
                          id="demo-academy-name"
                          type="text"
                          required
                          value={academyName}
                          onChange={(e) => setAcademyName(e.target.value)}
                          placeholder="Metro Athletics Club"
                          className="w-full rounded-lg border border-white/10 bg-[#09161C]/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-[#35D4C6]/60 focus:outline-none focus:ring-1 focus:ring-[#35D4C6]/40"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="demo-sport"
                          className="block text-xs font-medium text-[#C5D8DE]"
                        >
                          Primary Sport
                        </label>
                        <select
                          id="demo-sport"
                          value={sport}
                          onChange={(e) => setSport(e.target.value)}
                          className="w-full rounded-lg border border-white/10 bg-[#09161C]/80 px-3.5 py-2.5 text-sm text-white transition-colors focus:border-[#35D4C6]/60 focus:outline-none focus:ring-1 focus:ring-[#35D4C6]/40"
                        >
                          {SPORTS.map((item) => (
                            <option key={item} value={item} className="bg-[#0D1B22] text-white">
                              {item}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Active Athletes Scale Selector */}
                    <div className="space-y-2.5">
                      <span className="block text-xs font-medium uppercase tracking-[0.14em] vv-public-mono text-[#96AAB2]">
                        Active Athletes
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {ATHLETE_BANDS.map((band) => {
                          const isActive = athleteBand === band;
                          return (
                            <button
                              key={band}
                              type="button"
                              aria-pressed={isActive}
                              onClick={() => setAthleteBand(band)}
                              className={`rounded-lg border px-3 py-2.5 text-xs sm:text-sm font-medium tabular-nums transition-all cursor-pointer ${
                                isActive
                                  ? "border-[#35D4C6]/65 bg-[#35D4C6]/15 text-[#35D4C6] shadow-[0_0_16px_rgba(53,212,198,0.12)]"
                                  : "border-white/10 bg-[#09161C]/75 text-[#A9C2CA] hover:border-white/25 hover:text-[#EEF7F9]"
                              }`}
                            >
                              {band}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Plan Interest Selector */}
                    <div className="space-y-2.5">
                      <span className="block text-xs font-medium uppercase tracking-[0.14em] vv-public-mono text-[#96AAB2]">
                        Plan Interest
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {VALID_TIERS.map((plan) => {
                          const isActive = planTier === plan;
                          return (
                            <button
                              key={plan}
                              type="button"
                              aria-pressed={isActive}
                              onClick={() => setPlanTier(plan)}
                              className={`rounded-lg border px-3 py-2.5 text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                                isActive
                                  ? "border-[#35D4C6]/65 bg-[#35D4C6] text-[#09161C] font-semibold shadow-[0_0_16px_rgba(53,212,198,0.22)]"
                                  : "border-white/10 bg-[#09161C]/75 text-[#A9C2CA] hover:border-white/25 hover:text-[#EEF7F9]"
                              }`}
                            >
                              {formatPlanTierLabel(plan)}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Primary Goal Checkboxes */}
                    <div className="space-y-2.5">
                      <span className="block text-xs font-medium uppercase tracking-[0.14em] vv-public-mono text-[#96AAB2]">
                        Primary Goals
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {PRIMARY_GOALS.map((goal) => {
                          const checked = selectedGoals.includes(goal);
                          return (
                            <label
                              key={goal}
                              className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-xs sm:text-sm transition-colors ${
                                checked
                                  ? "border-[#35D4C6]/45 bg-[#10232C] text-[#EEF7F9]"
                                  : "border-white/10 bg-[#09161C]/70 text-[#A9C2CA] hover:border-white/20"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleGoal(goal)}
                                className="h-4 w-4 rounded border-white/20 bg-[#09161C] accent-[#35D4C6]"
                              />
                              <span>{goal}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {error && (
                      <p
                        role="alert"
                        className="rounded-lg border border-red-400/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
                      >
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#35D4C6] hover:bg-[#2ec2b5] px-6 py-3.5 text-sm font-semibold text-[#09161C] shadow-[0_0_24px_rgba(53,212,198,0.25)] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6]"
                    >
                      <span>Request Tailored Demo</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <p className="text-center text-xs text-[#7D9AA4]">
                      Already have an account?{" "}
                      <Link
                        to="/login"
                        className="font-medium text-[#35D4C6] hover:text-[#58E5D8] transition-colors"
                      >
                        Sign in to your workspace
                      </Link>
                      .
                    </p>
                  </form>
                )}
              </div>
            </div>

            {/* Right Column: Sticky Walkthrough Summary */}
            <aside className="lg:col-span-5 space-y-5 lg:sticky lg:top-28 min-w-0">
              {demoActive && (
                <div className="rounded-2xl border border-[#35D4C6]/45 bg-[#10232C]/95 p-5 shadow-[0_0_24px_rgba(53,212,198,0.12)] space-y-3">
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-[#35D4C6] vv-public-mono">
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-[#35D4C6] shadow-[0_0_8px_rgba(53,212,198,0.85)]"
                      aria-hidden="true"
                    />
                    <span>Interactive Demo Mode Active</span>
                  </div>
                  <p className="text-sm leading-relaxed text-[#D6E6EB]">
                    Skip the form and explore the live sandbox immediately with local in-browser
                    academy data.
                  </p>
                  <Link
                    to="/app"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#35D4C6] hover:bg-[#2ec2b5] px-4 py-2.5 text-sm font-semibold text-[#09161C] shadow-[0_0_18px_rgba(53,212,198,0.22)] transition-colors"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>Enter Sandbox (/app)</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              )}

              <div className="rounded-2xl border border-white/10 bg-[#0D1B22]/95 p-6 space-y-6 shadow-2xl">
                <div className="space-y-2">
                  <p className="vv-public-mono text-[11px] uppercase tracking-[0.16em] text-[#35D4C6]">
                    Walkthrough Overview
                  </p>
                  <h2 className="vv-public-display text-xl font-bold text-[#EEF7F9]">
                    What&apos;s Included in Your Walkthrough
                  </h2>
                  <p className="text-sm leading-relaxed text-[#96AAB2]">
                    Every session is mapped to your active tier ({formatPlanTierLabel(planTier)}),
                    branch count, and sport structure.
                  </p>
                </div>

                <div className="space-y-4">
                  {walkthroughHighlights.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-[#10212A]/85 p-4"
                      >
                        <span className="inline-flex shrink-0 items-center justify-center rounded-lg border border-[#35D4C6]/25 bg-[#35D4C6]/10 p-2 text-[#35D4C6]">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="vv-public-display text-sm font-semibold text-[#EEF7F9]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#96AAB2]">
                            {item.body}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-white/10 pt-4 flex items-center justify-between text-xs text-[#96AAB2]">
                  <span className="vv-public-mono">Zero commitment • USD pricing</span>
                  <Link
                    to="/contact"
                    className="font-medium text-[#35D4C6] hover:text-[#58E5D8] transition-colors"
                  >
                    Questions? Contact us
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
