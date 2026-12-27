import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarCheck,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  HelpCircle,
  Layers,
  Minus,
  Plus,
  ShieldCheck,
  Timer,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { useEffect, useState } from "react";
import { isDemoMode } from "@/lib/demo-config";
import { formatPlanTierLabel, type PlanTier } from "@/lib/saas-tenant";

interface DemoTriggerProps {
  onOpenDemo?: (planLabel?: string) => void;
}

export interface CanonicalPricingPlan {
  tier: PlanTier;
  monthlyUsd: number | null;
  yearlyMonthlyUsd: number | null;
  maxAthletesLabel: string;
  maxBranchesLabel: string;
  athletesPill: string;
  branchesPill: string;
  summary: string;
  featured?: boolean;
  ctaLabel: string;
  features: string[];
}

export const CANONICAL_PRICING_PLANS: CanonicalPricingPlan[] = [
  {
    tier: "starter",
    monthlyUsd: 99,
    yearlyMonthlyUsd: 79,
    maxAthletesLabel: "Up to 150 active athletes",
    maxBranchesLabel: "1 academy branch",
    athletesPill: "150 Athletes",
    branchesPill: "1 Branch",
    summary:
      "Single-location academies replacing scattered spreadsheets with one calm daily workflow.",
    ctaLabel: "Start Free Trial",
    features: [
      "Roster, squads, and branch attendance",
      "Coach session planning and evaluations",
      "USD tuition billing and payment tracking",
      "Admin, coach, and parent portals",
    ],
  },
  {
    tier: "growth",
    monthlyUsd: 249,
    yearlyMonthlyUsd: 199,
    maxAthletesLabel: "Up to 400 active athletes",
    maxBranchesLabel: "Up to 3 branches",
    athletesPill: "400 Athletes",
    branchesPill: "3 Branches",
    summary:
      "Growing academies coordinating multi-squad courts, recurring billing, and coach handoffs.",
    ctaLabel: "Start Growth Trial",
    features: [
      "Everything in Starter",
      "Cross-branch calendar and scheduling",
      "Recurring invoices and overdue flags",
      "Player development progress history",
    ],
  },
  {
    tier: "pro",
    monthlyUsd: 499,
    yearlyMonthlyUsd: 399,
    maxAthletesLabel: "Up to 1,000 active athletes",
    maxBranchesLabel: "Up to 10 branches",
    athletesPill: "1,000 Athletes",
    branchesPill: "10 Branches",
    summary:
      "High-volume multi-site programs requiring director-level financial visibility and quota scale.",
    featured: true,
    ctaLabel: "Start Pro Trial",
    features: [
      "Everything in Growth",
      "Multi-branch director P&L rollups",
      "Staff payroll and coach assignments",
      "Priority onboarding and migration",
    ],
  },
  {
    tier: "enterprise",
    monthlyUsd: null,
    yearlyMonthlyUsd: null,
    maxAthletesLabel: "Custom athlete quotas",
    maxBranchesLabel: "Unlimited branches",
    athletesPill: "Custom Athletes",
    branchesPill: "Unlimited Branches",
    summary: "National networks, federations, and academy groups with dedicated tenant governance.",
    ctaLabel: "Contact Sales",
    features: [
      "Isolated tenants and custom quotas",
      "Regional executive reporting",
      "Custom onboarding playbooks",
      "Dedicated support SLA",
    ],
  },
];

interface HeroSlide {
  index: string;
  tabTitle: string;
  tabSubtitle: string;
  eyebrow: string;
  headlineLead: string;
  headlineAccent: string;
  subtitle: string;
  statusLabel: string;
  statusMetricLabel: string;
  statusMetricValue: string;
  imageClassName: string;
  tintOverlay: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    index: "01",
    tabTitle: "Academy Operations",
    tabSubtitle: "Multi-branch scheduling & courts",
    eyebrow: "Enterprise Sports Academy OS",
    headlineLead: "Run Every Court, Coach, and Dollar",
    headlineAccent: "in One Place.",
    subtitle:
      "Coordinate multi-branch schedules, squad assignments, and court-side attendance from a single workspace engineered for directors and coaches.",
    statusLabel: "COURT 03 • HIGH PERFORMANCE",
    statusMetricLabel: "LIVE ATTENDANCE:",
    statusMetricValue: "94%",
    imageClassName: "object-[68%_35%] scale-[1.03]",
    tintOverlay: "radial-gradient(ellipse at 78% 28%, rgba(53, 212, 198, 0.20), transparent 52%)",
  },
  {
    index: "02",
    tabTitle: "Athlete Performance",
    tabSubtitle: "Player pulse, attendance & metrics",
    eyebrow: "Player Development System",
    headlineLead: "Turn Every Session Into Measurable",
    headlineAccent: "Athlete Growth.",
    subtitle:
      "Log player pulse ratings, technical evaluations, and cohort attendance trends between drills so coaching staff and families stay aligned.",
    statusLabel: "U16 SELECT • PERFORMANCE LAB",
    statusMetricLabel: "EVALUATIONS:",
    statusMetricValue: "22 / 24",
    imageClassName: "object-[76%_24%] scale-[1.09]",
    tintOverlay: "radial-gradient(ellipse at 74% 34%, rgba(200, 237, 105, 0.14), transparent 52%)",
  },
  {
    index: "03",
    tabTitle: "Automated Billing",
    tabSubtitle: "Invoices, memberships & USD billing",
    eyebrow: "Revenue & Tuition Control",
    headlineLead: "Keep Tuition, Memberships, and Revenue",
    headlineAccent: "On Schedule.",
    subtitle:
      "Issue recurring USD invoices, spot overdue balances early, and roll up branch-level cash flow automatically without manual spreadsheets.",
    statusLabel: "TERM 02 • USD LEDGER",
    statusMetricLabel: "COLLECTION RATE:",
    statusMetricValue: "92%",
    imageClassName: "object-[62%_48%] scale-[1.06]",
    tintOverlay: "radial-gradient(ellipse at 72% 40%, rgba(244, 170, 98, 0.15), transparent 52%)",
  },
];

const HERO_AUTO_ADVANCE_MS = 7000;

export function HeroSection(_props: DemoTriggerProps = {}) {
  const demoActive = isDemoMode();
  const [activeIndex, setActiveIndex] = useState(0);
  const [timerResetKey, setTimerResetKey] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slideCount = HERO_SLIDES.length;
  const activeSlide = HERO_SLIDES[activeIndex];

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slideCount);
    }, HERO_AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, slideCount, activeIndex, timerResetKey]);

  const selectSlide = (idx: number) => {
    setActiveIndex(idx);
    setTimerResetKey((prev) => prev + 1);
  };

  const goToPrev = () => {
    setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
    setTimerResetKey((prev) => prev + 1);
  };

  const goToNext = () => {
    setActiveIndex((prev) => (prev + 1) % slideCount);
    setTimerResetKey((prev) => prev + 1);
  };

  return (
    <section
      aria-label="Vescio Vector platform highlights"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      className="relative overflow-hidden border-b border-white/10 bg-[#09161C] min-h-[590px] sm:min-h-[630px] lg:min-h-[680px] flex flex-col justify-between"
    >
      {/* Full-bleed crossfading background imagery — strictly pointer-events-none */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {HERO_SLIDES.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <div
              key={slide.index}
              className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ease-out ${
                isActive ? "opacity-100" : "opacity-0"
              }`}
            >
              <img
                src="/assets/academy-training.jpg"
                alt=""
                referrerPolicy="no-referrer"
                className={`pointer-events-none h-full w-full object-cover transition-transform duration-[1200ms] ease-out ${slide.imageClassName} ${
                  isActive ? "opacity-85" : "opacity-60"
                }`}
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{ background: slide.tintOverlay }}
              />
            </div>
          );
        })}

        {/* Deep directional obsidian-teal left mask */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, #09161C 0%, rgba(9, 22, 28, 0.96) 34%, rgba(9, 22, 28, 0.80) 53%, rgba(9, 22, 28, 0.34) 76%, rgba(9, 22, 28, 0.16) 100%)",
          }}
        />
        {/* Bottom fade into canvas */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(0deg, #09161C 0%, rgba(9, 22, 28, 0.72) 26%, rgba(9, 22, 28, 0) 62%)",
          }}
        />
        {/* Subtle top edge vignette */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: "linear-gradient(180deg, rgba(9, 22, 28, 0.55) 0%, rgba(9, 22, 28, 0) 28%)",
          }}
        />
      </div>

      {/* Upper-right 2-line floating glass status card */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <div className="flex justify-start lg:justify-end">
          <div className="rounded-xl border border-white/15 bg-[#0D1B22]/80 backdrop-blur-md px-4 py-3 text-left shadow-xl">
            <p className="vv-public-mono flex items-center gap-2 text-[11px] font-medium tracking-wider text-[#35D4C6]">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#35D4C6] shadow-[0_0_8px_rgba(53,212,198,0.85)] shrink-0"
                aria-hidden="true"
              />
              <span>{activeSlide.statusLabel}</span>
            </p>
            <p className="mt-0.5 text-xs font-medium text-slate-200 tabular-nums">
              {activeSlide.statusMetricLabel}{" "}
              <span className="font-bold text-white">{activeSlide.statusMetricValue}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Left-aligned editorial copy & dual CTAs */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12 lg:py-14 my-auto">
        <div className="max-w-2xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#35D4C6]/30 bg-[#35D4C6]/10 px-3.5 py-1 text-xs font-semibold tracking-wider text-[#35D4C6] uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-[#35D4C6] shrink-0" aria-hidden="true" />
            <span>{activeSlide.eyebrow}</span>
          </div>

          <div key={activeSlide.index} className="space-y-4 transition-opacity duration-500">
            <h1
              className="vv-public-display text-4xl sm:text-5xl lg:text-[56px] font-bold leading-[1.06] tracking-tight text-white"
              style={{ textWrap: "balance" }}
            >
              {activeSlide.headlineLead}{" "}
              <span className="text-[#35D4C6]">{activeSlide.headlineAccent}</span>
            </h1>

            <p className="text-base sm:text-lg text-[#96AAB2] leading-relaxed max-w-xl">
              {activeSlide.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {demoActive ? (
              <Link
                to="/app"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#35D4C6] hover:bg-[#2ec2b5] px-6 py-3 text-sm font-semibold text-[#09161C] shadow-[0_0_20px_rgba(53,212,198,0.25)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6]"
              >
                <span>Enter Interactive Demo</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                to="/demo"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#35D4C6] hover:bg-[#2ec2b5] px-6 py-3 text-sm font-semibold text-[#09161C] shadow-[0_0_20px_rgba(53,212,198,0.25)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6]"
              >
                <span>Get Started Free</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}

            <a
              href="#platform"
              onClick={(event) => {
                const target = document.getElementById("platform");
                if (target) {
                  event.preventDefault();
                  target.scrollIntoView({ behavior: "smooth", block: "start" });
                  window.history.replaceState(null, "", "/#platform");
                }
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#10212A]/80 hover:bg-[#172A33] hover:border-[#35D4C6]/55 backdrop-blur-md px-6 py-3 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6]"
            >
              <span>Explore Platform</span>
            </a>
          </div>
        </div>
      </div>

      {/* Bottom-docked 3-tab interactive slider bar */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pb-6 sm:pb-8">
        <div
          role="region"
          aria-label="Hero slide selector"
          className="rounded-xl border border-white/10 bg-[#0D1B22]/90 backdrop-blur-md overflow-hidden p-1.5"
        >
          <div className="grid grid-cols-[1fr_auto] items-stretch gap-1.5 md:grid-cols-[1fr_1fr_1fr_auto]">
            {/* Tabs: compact horizontal row on mobile, equal 3-column dock on desktop */}
            <div className="grid grid-cols-3 gap-1 md:contents" role="tablist">
              {HERO_SLIDES.map((slide, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={slide.index}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => selectSlide(idx)}
                    className={`relative overflow-hidden rounded-lg px-2.5 sm:px-4 py-2.5 sm:py-3 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6] ${
                      isActive
                        ? "bg-[#172A33]/95 text-white"
                        : "text-[#8EA6AF] hover:bg-white/[0.04] hover:text-[#D6E6EB]"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`vv-public-mono text-xs font-medium tabular-nums shrink-0 ${
                          isActive ? "text-[#35D4C6]" : "text-[#6D8993]"
                        }`}
                      >
                        {slide.index}
                      </span>
                      <span className="text-xs sm:text-sm font-semibold truncate">
                        <span className="hidden sm:inline">{slide.tabTitle}</span>
                        <span className="sm:hidden">
                          {slide.tabTitle.split(" ")[1] ?? slide.tabTitle}
                        </span>
                      </span>
                      {isActive && (
                        <span
                          className="ml-auto hidden sm:inline-block h-1.5 w-1.5 rounded-full bg-[#35D4C6] shadow-[0_0_8px_rgba(53,212,198,0.85)] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <p className="mt-0.5 hidden md:block text-xs text-[#8BA3AC] truncate pl-6">
                      {slide.tabSubtitle}
                    </p>

                    {isActive && (
                      <span
                        key={`progress-${activeIndex}-${timerResetKey}`}
                        aria-hidden="true"
                        className={`vv-public-slide-progress absolute bottom-0 left-0 right-0 h-[2px] bg-[#35D4C6] ${
                          isPaused ? "vv-public-slide-progress-paused" : ""
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Prev / Next arrows on far right of dock */}
            <div className="flex items-center gap-1 pl-1 md:pl-2 md:border-l md:border-white/10 shrink-0">
              <button
                type="button"
                aria-label="Previous slide"
                onClick={goToPrev}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#09161C]/80 text-[#C5D8DE] hover:border-[#35D4C6]/60 hover:text-[#35D4C6] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={goToNext}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#09161C]/80 text-[#C5D8DE] hover:border-[#35D4C6]/60 hover:text-[#35D4C6] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6]"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProofStrip() {
  const items = [
    {
      label: "01",
      title: "One academy view",
      body: "Every branch, squad, court slot, and tuition balance sits in one structured tenant workspace.",
    },
    {
      label: "02",
      title: "Made for the court",
      body: "Coaches log attendance and skill ratings in seconds between sessions without wrestling forms.",
    },
    {
      label: "03",
      title: "Numbers in rhythm",
      body: "USD tuition invoices, payment status, and branch revenue roll up automatically for directors.",
    },
  ];

  return (
    <section className="border-b border-[#1A3037] bg-[#0B1B22]">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 py-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:divide-x md:divide-[#1D323A]">
          {items.map((item, idx) => (
            <div key={item.label} className={idx > 0 ? "md:pl-6" : ""}>
              <p className="vv-public-mono text-xs text-[#35D4C6]">{item.label}</p>
              <h2 className="vv-public-display mt-1 text-base font-bold text-[#EEF7F9]">
                {item.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#95B0B9]">{item.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

type PillarId = "operations" | "development" | "finance";

interface PillarDefinition {
  id: PillarId;
  code: string;
  label: string;
  title: string;
  description: string;
  tag: string;
  windowTitle: string;
  icon: typeof Clock;
}

const PILLAR_DEFINITIONS: PillarDefinition[] = [
  {
    id: "operations",
    code: "01",
    label: "OPERATIONS",
    title: "Branches, courts, and squads in sync",
    description:
      "Schedule recurring sessions across branches, assign coaches, and capture court-side attendance with zero double bookings.",
    tag: "Live Scheduling & Attendance",
    windowTitle: "Court & Branch Schedule • Downtown Center",
    icon: Clock,
  },
  {
    id: "development",
    code: "02",
    label: "PLAYER DEVELOPMENT",
    title: "Track every athlete over seasons",
    description:
      "Keep structured evaluation scores, coach notes, and attendance trends tied to each player profile so families and staff see real growth.",
    tag: "Evaluations & Player Pulse",
    windowTitle: "Athlete Evaluation & Pulse • U17 Elite",
    icon: Users,
  },
  {
    id: "finance",
    code: "03",
    label: "FINANCIAL CONTROL",
    title: "Clear monthly tuition & cash flow",
    description:
      "Monitor collected USD tuition, pending invoices, and branch expenses in real time so directors act before cash flow slips.",
    tag: "USD Tuition & Subscriptions",
    windowTitle: "Monthly Tuition & Cash Flow • USD",
    icon: CreditCard,
  },
];

const UTILIZATION_BARS = [
  { label: "M", pct: 74 },
  { label: "T", pct: 86 },
  { label: "W", pct: 92 },
  { label: "T", pct: 81 },
  { label: "F", pct: 95 },
  { label: "S", pct: 88 },
];

export function ThreePillarsSection() {
  const [activePillarId, setActivePillarId] = useState<PillarId>("operations");
  const activePillar =
    PILLAR_DEFINITIONS.find((p) => p.id === activePillarId) ?? PILLAR_DEFINITIONS[0];

  return (
    <section
      id="platform"
      className="scroll-mt-24 border-b border-white/10 bg-[#09161C] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8 space-y-10 lg:space-y-12">
        {/* Top-left section header */}
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#35D4C6]/25 bg-[#35D4C6]/10 px-3.5 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#35D4C6] shrink-0" aria-hidden="true" />
            <span className="vv-public-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#35D4C6]">
              Three Connected Pillars
            </span>
          </div>
          <h2
            className="vv-public-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-[-0.025em] leading-[1.12] text-[#EEF7F9]"
            style={{ textWrap: "balance" }}
          >
            One command surface across operations, coaching, and finance.
          </h2>
          <p className="text-base leading-relaxed text-[#96AAB2]">
            Replace disconnected chat threads, attendance sheets, and billing trackers with a single
            multi-tenant operating system engineered for sports academies.
          </p>
        </div>

        {/* Asymmetric 2-column interactive Command Stage */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8 items-stretch">
          {/* Left Column: 3-Pillar Tab Rail */}
          <div
            role="tablist"
            aria-label="Platform pillars"
            className="lg:col-span-5 flex flex-col gap-3.5 justify-between"
          >
            {PILLAR_DEFINITIONS.map((pillar) => {
              const Icon = pillar.icon;
              const isActive = pillar.id === activePillarId;

              return (
                <button
                  key={pillar.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`pillar-panel-${pillar.id}`}
                  onClick={() => setActivePillarId(pillar.id)}
                  className={`relative flex-1 rounded-2xl border p-5 sm:p-6 text-left transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6] ${
                    isActive
                      ? "bg-[#10212A]/90 border-[#35D4C6]/60 shadow-[0_0_24px_rgba(53,212,198,0.12)]"
                      : "bg-[#0D1C24]/60 border-white/10 hover:border-white/20 hover:bg-[#10212A]/60"
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-4 bottom-4 w-[3px] rounded-r-full bg-[#35D4C6] shadow-[0_0_12px_rgba(53,212,198,0.8)]"
                    />
                  )}

                  <div className="flex items-start justify-between gap-4">
                    <span
                      className={`vv-public-mono text-xs font-medium uppercase tracking-[0.14em] ${
                        isActive ? "text-[#35D4C6]" : "text-[#7A96A0]"
                      }`}
                    >
                      {pillar.code} • {pillar.label}
                    </span>
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border shrink-0 transition-colors ${
                        isActive
                          ? "border-[#35D4C6]/35 bg-[#35D4C6]/10 text-[#35D4C6]"
                          : "border-white/10 bg-[#0B1920] text-[#7A96A0]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>

                  <h3 className="vv-public-display mt-3 text-lg sm:text-[19px] font-bold tracking-tight text-[#EEF7F9]">
                    {pillar.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#96AAB2]">
                    {pillar.description}
                  </p>

                  <div className="mt-4">
                    <span
                      className={`vv-public-mono inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        isActive
                          ? "border-[#35D4C6]/30 bg-[#35D4C6]/10 text-[#35D4C6]"
                          : "border-white/10 bg-white/[0.03] text-[#8AA4AD]"
                      }`}
                    >
                      {pillar.tag}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Column: Live Glassmorphic Command Stage Preview Window */}
          <div className="lg:col-span-7 flex">
            <div className="relative flex w-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0D1B22]/95 shadow-2xl">
              {/* Faint teal top rim lighting */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#35D4C6]/70 to-transparent"
              />

              {/* Subtle app window chrome */}
              <div className="flex items-center justify-between gap-4 border-b border-white/10 bg-[#09161C]/90 px-4 sm:px-5 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  </div>
                  <p className="vv-public-mono text-xs text-[#A9C2CA] truncate">
                    {activePillar.windowTitle}
                  </p>
                </div>
                <span className="hidden sm:inline-flex vv-public-mono text-[11px] uppercase tracking-wider text-[#6E8E98] whitespace-nowrap shrink-0">
                  Interactive Preview
                </span>
              </div>

              {/* Active Dashboard Panel */}
              <div
                key={activePillar.id}
                id={`pillar-panel-${activePillar.id}`}
                role="tabpanel"
                className="vv-public-stage-enter flex flex-1 flex-col justify-between p-4 sm:p-6 space-y-5"
              >
                {activePillar.id === "operations" && (
                  <>
                    {/* Operations Top Bar */}
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <span className="vv-public-mono inline-flex items-center gap-2 rounded-full border border-[#35D4C6]/35 bg-[#35D4C6]/12 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-[#35D4C6] tabular-nums">
                          <span
                            className="h-1.5 w-1.5 rounded-full bg-[#35D4C6]"
                            aria-hidden="true"
                          />
                          94% Live Attendance
                        </span>
                        <span className="vv-public-mono inline-flex items-center rounded-full border border-white/10 bg-[#10212A] px-3 py-1 text-[11px] text-[#D6E6EB]">
                          All Branches
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {["Today", "This Week", "Basketball", "U14–U18"].map((chip, idx) => (
                          <span
                            key={chip}
                            className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                              idx === 0
                                ? "border-[#35D4C6]/40 bg-[#142F38] text-[#EEF7F9]"
                                : "border-white/10 bg-[#0B171E] text-[#8AA4AD]"
                            }`}
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Main Schedule List + Mini Metrics Panel */}
                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 items-stretch">
                      <div className="xl:col-span-8 flex flex-col gap-3">
                        {/* Court 1 */}
                        <div className="rounded-xl border border-white/10 bg-[#10212A]/80 p-4 space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#EEF7F9] truncate">
                                Court 1 — U14 Fundamentals
                              </p>
                              <p className="vv-public-mono mt-0.5 text-xs text-[#8AA4AD] tabular-nums">
                                16:00–17:30 · 24/25 Present (96%)
                              </p>
                            </div>
                            <span className="vv-public-mono rounded-md border border-[#C8ED69]/25 bg-[#1B2F23] px-2 py-0.5 text-[11px] font-medium text-[#C8ED69] shrink-0">
                              Done
                            </span>
                          </div>
                        </div>

                        {/* Court 2 (Highlighted Live) */}
                        <div className="rounded-xl border border-[#35D4C6]/55 bg-[#122B34]/95 p-4 space-y-3 shadow-[0_0_20px_rgba(53,212,198,0.1)]">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#EEF7F9] truncate">
                                Court 2 — U16 Shooting Lab
                              </p>
                              <p className="vv-public-mono mt-0.5 text-xs text-[#B9CFD6] tabular-nums">
                                17:30–19:00 · 18/20 Present (90%)
                              </p>
                            </div>
                            <span className="vv-public-mono inline-flex items-center gap-1.5 rounded-full border border-[#35D4C6]/45 bg-[#35D4C6]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#35D4C6] shrink-0">
                              <span
                                className="h-1.5 w-1.5 rounded-full bg-[#35D4C6]"
                                aria-hidden="true"
                              />
                              LIVE
                            </span>
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] vv-public-mono text-[#96AAB2] tabular-nums">
                              <span>Session Check-In</span>
                              <span className="text-[#35D4C6]">90%</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[#0A171E] overflow-hidden">
                              <div className="h-full w-[90%] rounded-full bg-[#35D4C6]" />
                            </div>
                          </div>
                        </div>

                        {/* Court 3 */}
                        <div className="rounded-xl border border-white/10 bg-[#10212A]/80 p-4 space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#EEF7F9] truncate">
                                Court 3 — U18 Game IQ
                              </p>
                              <p className="vv-public-mono mt-0.5 text-xs text-[#8AA4AD] tabular-nums">
                                19:00–20:30 · 22 Athletes
                              </p>
                            </div>
                            <span className="vv-public-mono rounded-md border border-white/10 bg-[#172A33] px-2 py-0.5 text-[11px] font-medium text-[#A9C2CA] shrink-0">
                              Upcoming
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right Mini-Panel: Live Metrics Summary */}
                      <div className="xl:col-span-4 flex flex-col justify-between rounded-xl border border-white/10 bg-[#0A171E]/90 p-4 space-y-4">
                        <div className="space-y-3">
                          <p className="vv-public-mono text-[11px] uppercase tracking-wider text-[#7D9AA4]">
                            Live Metrics Summary
                          </p>
                          <div className="space-y-2.5">
                            <div className="border-b border-white/10 pb-2.5">
                              <p className="vv-public-display text-2xl font-bold text-[#EEF7F9] tabular-nums">
                                3
                              </p>
                              <p className="text-xs text-[#96AAB2]">Active Courts</p>
                            </div>
                            <div>
                              <p className="vv-public-display text-2xl font-bold text-[#35D4C6] tabular-nums">
                                142
                              </p>
                              <p className="text-xs text-[#96AAB2]">Athletes Today</p>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-white/10">
                          <div className="flex items-center justify-between vv-public-mono text-[10px] uppercase tracking-wider text-[#7D9AA4]">
                            <span>Court Load</span>
                            <span className="text-[#35D4C6] tabular-nums">Avg 86%</span>
                          </div>
                          <div className="flex h-20 items-end justify-between gap-1.5 pt-1">
                            {UTILIZATION_BARS.map((bar, idx) => (
                              <div
                                key={`${bar.label}-${idx}`}
                                className="flex flex-1 flex-col items-center gap-1 h-full justify-end"
                              >
                                <div className="w-full flex-1 flex items-end">
                                  <div
                                    className={`w-full rounded-t-sm ${
                                      idx === 4 ? "bg-[#35D4C6]" : "bg-[#35D4C6]/45"
                                    }`}
                                    style={{ height: `${bar.pct}%` }}
                                  />
                                </div>
                                <span className="vv-public-mono text-[10px] text-[#7D9AA4]">
                                  {bar.label}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {activePillar.id === "development" && (
                  <>
                    {/* Development Top Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <span className="vv-public-mono inline-flex items-center gap-2 rounded-full border border-[#35D4C6]/35 bg-[#35D4C6]/12 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-[#35D4C6] tabular-nums">
                        <TrendingUp className="h-3.5 w-3.5" />
                        +12% Term Growth
                      </span>
                      <span className="vv-public-mono inline-flex items-center rounded-full border border-white/10 bg-[#10212A] px-3 py-1 text-[11px] text-[#D6E6EB]">
                        2026–27 Season
                      </span>
                    </div>

                    {/* Skill Progression Bars */}
                    <div className="rounded-xl border border-white/10 bg-[#10212A]/85 p-5 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#EEF7F9]">
                            Technical Evaluation Snapshot
                          </p>
                          <p className="text-xs text-[#96AAB2]">
                            Cohort average across 24 active U17 Elite athletes
                          </p>
                        </div>
                        <span className="vv-public-mono text-xs text-[#35D4C6] tabular-nums shrink-0">
                          Term 2
                        </span>
                      </div>

                      <div className="space-y-4">
                        {[
                          { metric: "Ball Handling & Poise", score: 88, delta: "+9%" },
                          { metric: "Finishing Through Contact", score: 82, delta: "+14%" },
                          { metric: "Help-Side Communication", score: 79, delta: "+11%" },
                        ].map((skill) => (
                          <div key={skill.metric} className="space-y-1.5">
                            <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                              <span className="font-medium text-[#D6E6EB]">{skill.metric}</span>
                              <div className="flex items-center gap-2 vv-public-mono tabular-nums shrink-0">
                                <span className="text-[11px] text-[#C8ED69]">{skill.delta}</span>
                                <span className="font-semibold text-[#EEF7F9]">{skill.score}%</span>
                              </div>
                            </div>
                            <div className="h-2 w-full rounded-full bg-[#0A171E] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#35D4C6] shadow-[0_0_10px_rgba(53,212,198,0.45)]"
                                style={{ width: `${skill.score}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Coach Note + Attendance Consistency */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                      <div className="sm:col-span-8 rounded-xl border border-white/10 bg-[#0A171E]/90 p-4 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="vv-public-mono uppercase tracking-wider text-[#35D4C6]">
                            Coach Note
                          </span>
                          <span className="vv-public-mono text-[#7D9AA4]">Downtown Center</span>
                        </div>
                        <p className="text-sm leading-relaxed text-[#C5D8DE]">
                          &ldquo;Strong defensive closeout discipline across full-court reps. Focus
                          next week on weak-side decision speed under trap pressure.&rdquo;
                        </p>
                      </div>

                      <div className="sm:col-span-4 rounded-xl border border-[#35D4C6]/35 bg-[#122B34]/85 p-4 flex flex-col justify-between">
                        <p className="vv-public-mono text-[11px] uppercase tracking-wider text-[#9BB6BF]">
                          Attendance Consistency
                        </p>
                        <div className="mt-2">
                          <p className="vv-public-display text-3xl font-bold text-[#35D4C6] tabular-nums">
                            96%
                          </p>
                          <p className="vv-public-mono text-[11px] text-[#C8ED69] tabular-nums mt-0.5">
                            23 / 24 sessions
                          </p>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {activePillar.id === "finance" && (
                  <>
                    {/* Finance Top Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <span className="vv-public-mono inline-flex items-center gap-2 rounded-full border border-[#35D4C6]/35 bg-[#35D4C6]/12 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-[#35D4C6] tabular-nums">
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-[#35D4C6]"
                          aria-hidden="true"
                        />
                        92% Collected
                      </span>
                      <span className="vv-public-mono inline-flex items-center rounded-full border border-white/10 bg-[#10212A] px-3 py-1 text-[11px] font-semibold text-[#EEF7F9]">
                        USD
                      </span>
                    </div>

                    {/* High-Contrast KPI Row */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl border border-[#35D4C6]/35 bg-[#122B34]/85 p-4">
                        <p className="vv-public-mono text-[11px] uppercase tracking-wider text-[#9BB6BF]">
                          Collected
                        </p>
                        <p className="vv-public-display mt-1 text-2xl font-bold text-[#35D4C6] tabular-nums">
                          $38,400
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#10212A]/85 p-4">
                        <p className="vv-public-mono text-[11px] uppercase tracking-wider text-[#7D9AA4]">
                          Pending
                        </p>
                        <p className="vv-public-display mt-1 text-2xl font-bold text-[#F4AA62] tabular-nums">
                          $3,350
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#10212A]/85 p-4">
                        <p className="vv-public-mono text-[11px] uppercase tracking-wider text-[#7D9AA4]">
                          Active Subscriptions
                        </p>
                        <p className="vv-public-display mt-1 text-2xl font-bold text-[#EEF7F9] tabular-nums">
                          214
                        </p>
                      </div>
                    </div>

                    {/* Segmented Collection Bar */}
                    <div className="rounded-xl border border-white/10 bg-[#0A171E]/90 p-4 space-y-2.5">
                      <div className="flex items-center justify-between text-xs vv-public-mono tabular-nums">
                        <span className="text-[#96AAB2]">Monthly Tuition Progress</span>
                        <span className="text-[#EEF7F9]">$38,400 / $41,750</span>
                      </div>
                      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#192D36] gap-0.5">
                        <div className="h-full w-[92%] bg-[#35D4C6]" />
                        <div className="h-full w-[8%] bg-[#F4AA62]" />
                      </div>
                      <div className="flex items-center justify-between vv-public-mono text-[11px] text-[#8AA4AD]">
                        <span>Collected (92%)</span>
                        <span>Pending (8%)</span>
                      </div>
                    </div>

                    {/* Recent Invoice Status Rows */}
                    <div className="rounded-xl border border-white/10 bg-[#10212A]/80 overflow-hidden">
                      <div className="border-b border-white/10 px-4 py-2.5 flex items-center justify-between vv-public-mono text-[11px] uppercase tracking-wider text-[#7D9AA4]">
                        <span>Recent Invoices</span>
                        <span>Downtown Center</span>
                      </div>
                      <div className="divide-y divide-white/[0.06]">
                        {[
                          {
                            account: "U16 Shooting Lab · Monthly Plan",
                            amount: "$240.00",
                            status: "Paid",
                            badgeClass: "border-[#35D4C6]/35 bg-[#35D4C6]/12 text-[#35D4C6]",
                          },
                          {
                            account: "U14 Fundamentals · Term Tuition",
                            amount: "$185.00",
                            status: "Pending",
                            badgeClass: "border-[#F4AA62]/35 bg-[#F4AA62]/12 text-[#F4AA62]",
                          },
                          {
                            account: "U18 Game IQ · Annual Membership",
                            amount: "$290.00",
                            status: "Auto-Pay",
                            badgeClass: "border-[#C8ED69]/35 bg-[#C8ED69]/12 text-[#C8ED69]",
                          },
                        ].map((row) => (
                          <div
                            key={row.account}
                            className="flex items-center justify-between gap-3 px-4 py-3 text-xs sm:text-sm"
                          >
                            <span className="font-medium text-[#EEF7F9] truncate">
                              {row.account}
                            </span>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="vv-public-mono text-xs text-[#C5D8DE] tabular-nums">
                                {row.amount}
                              </span>
                              <span
                                className={`vv-public-mono rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${row.badgeClass}`}
                              >
                                {row.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProductStorySection(_props: DemoTriggerProps = {}) {
  const demoActive = isDemoMode();

  return (
    <section className="vv-public-story-glow border-b border-white/10 py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8 space-y-10">
        {/* Top Full-Width Header Row */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#35D4C6]/25 bg-[#35D4C6]/10 px-3.5 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#35D4C6] shrink-0" aria-hidden="true" />
              <span className="vv-public-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#35D4C6]">
                Built For Daily Clarity
              </span>
            </div>
            <h2
              className="vv-public-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-[-0.025em] leading-[1.1] text-[#EEF7F9]"
              style={{ textWrap: "balance" }}
            >
              Less chasing. More coaching.
            </h2>
            <p className="text-base leading-relaxed text-[#96AAB2]">
              Every role signs into the exact view they need — directors see multi-branch health,
              coaches see today&apos;s court roster and evaluations, and parents see schedules and
              invoices.
            </p>
          </div>

          <div className="shrink-0 w-full sm:w-auto">
            <Link
              to="/demo"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#35D4C6] px-5 py-3 text-sm font-semibold text-[#09161C] shadow-[0_0_24px_rgba(53,212,198,0.25)] hover:bg-[#58E5D8] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6]"
            >
              <span>Schedule a live walkthrough</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Multi-Role Bento Grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
          {/* Left Main Column: Director Command View + Trust Strip */}
          <div className="lg:col-span-8 flex flex-col">
            <div className="relative flex-1 flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0D1B22]/95 shadow-2xl">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#35D4C6]/65 to-transparent"
              />

              {/* Window Chrome */}
              <div className="flex items-center justify-between gap-4 border-b border-white/10 bg-[#09161C]/90 px-4 sm:px-5 py-3">
                <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                </div>
                <span className="vv-public-mono text-[11px] text-[#7D9AA4] uppercase tracking-wider truncate">
                  Multi-Branch Workspace
                </span>
              </div>

              <div className="flex-1 flex flex-col justify-between p-5 sm:p-6 space-y-5">
                {/* Header row */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="vv-public-display text-base sm:text-lg font-bold text-[#EEF7F9]">
                      Director Command View — All Branches
                    </p>
                    <p className="vv-public-mono text-[11px] text-[#7D9AA4]">
                      Term 2 · Executive Rollup · USD
                    </p>
                  </div>
                  <span className="vv-public-mono inline-flex items-center gap-1.5 rounded-full border border-[#35D4C6]/35 bg-[#35D4C6]/12 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-[#35D4C6] shrink-0">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#35D4C6]" aria-hidden="true" />
                    LIVE SYNC
                  </span>
                </div>

                {/* 4-Column KPI Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl border border-white/10 bg-[#09161C]/90 p-3.5 sm:p-4">
                    <p className="vv-public-mono text-[11px] text-[#8AA4AD]">Active Athletes</p>
                    <p className="vv-public-display mt-1 text-2xl font-bold text-[#EEF7F9] tabular-nums">
                      284
                    </p>
                    <p className="vv-public-mono mt-1 text-[11px] text-[#35D4C6] tabular-nums">
                      +18 this month
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#09161C]/90 p-3.5 sm:p-4">
                    <p className="vv-public-mono text-[11px] text-[#8AA4AD]">Avg Attendance</p>
                    <p className="vv-public-display mt-1 text-2xl font-bold text-[#EEF7F9] tabular-nums">
                      93.4%
                    </p>
                    <p className="vv-public-mono mt-1 text-[11px] text-[#7D9AA4] tabular-nums">
                      Target: 95.0%
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#09161C]/90 p-3.5 sm:p-4">
                    <p className="vv-public-mono text-[11px] text-[#8AA4AD]">Branches Active</p>
                    <p className="vv-public-display mt-1 text-2xl font-bold text-[#EEF7F9] tabular-nums">
                      3 / 3
                    </p>
                    <p className="vv-public-mono mt-1 text-[11px] text-[#7D9AA4]">All online</p>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#09161C]/90 p-3.5 sm:p-4">
                    <p className="vv-public-mono text-[11px] text-[#8AA4AD]">Tuition On-Time</p>
                    <p className="vv-public-display mt-1 text-2xl font-bold text-[#EEF7F9] tabular-nums">
                      91.8%
                    </p>
                    <p className="vv-public-mono mt-1 text-[11px] text-[#35D4C6] tabular-nums">
                      +2.4% MoM
                    </p>
                  </div>
                </div>

                {/* Squad Performance Table */}
                <div className="rounded-xl border border-white/10 bg-[#09161C]/85 overflow-hidden">
                  <div className="border-b border-white/10 px-4 py-2.5 flex items-center justify-between">
                    <span className="vv-public-mono text-[11px] font-medium uppercase tracking-wider text-[#9BB6BF]">
                      Squads &amp; Performance
                    </span>
                    <span className="vv-public-mono text-[11px] text-[#6E8E98]">
                      3 active cohorts
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[460px] text-left border-collapse">
                      <thead>
                        <tr className="border-b border-white/[0.06] vv-public-mono text-[10px] uppercase tracking-wider text-[#7D9AA4]">
                          <th className="px-4 py-2.5 font-medium">Squad</th>
                          <th className="px-4 py-2.5 font-medium">Branch</th>
                          <th className="px-4 py-2.5 font-medium">Attendance</th>
                          <th className="px-4 py-2.5 font-medium text-right">Evaluated</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06] text-xs sm:text-sm">
                        {[
                          { squad: "U14 Core", branch: "North Court", pct: 95, evald: "24/24" },
                          { squad: "U16 Select", branch: "North Court", pct: 94, evald: "22/24" },
                          {
                            squad: "U18 Premier",
                            branch: "Central Arena",
                            pct: 91,
                            evald: "18/20",
                          },
                        ].map((row) => (
                          <tr key={row.squad} className="hover:bg-white/[0.02] transition-colors">
                            <td className="px-4 py-3 font-semibold text-[#EEF7F9] whitespace-nowrap">
                              {row.squad}
                            </td>
                            <td className="px-4 py-3 text-[#96AAB2] whitespace-nowrap">
                              {row.branch}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3 min-w-[130px]">
                                <span className="vv-public-mono text-xs text-[#35D4C6] tabular-nums w-9 shrink-0">
                                  {row.pct}%
                                </span>
                                <div className="h-1.5 flex-1 rounded-full bg-[#172B35] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#35D4C6] shadow-[0_0_8px_rgba(53,212,198,0.45)]"
                                    style={{ width: `${row.pct}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right vv-public-mono text-xs text-[#C5D8DE] tabular-nums whitespace-nowrap">
                              {row.evald}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Horizontal Trust Strip */}
            <div className="mt-4 rounded-xl border border-white/10 bg-[#10212A]/70 px-5 py-3.5">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between text-xs sm:text-sm text-[#D6E6EB]">
                {[
                  "Strict tenant isolation",
                  "Instant branch filtering",
                  "Real-time attendance tracking",
                ].map((label) => (
                  <div key={label} className="inline-flex items-center gap-2 whitespace-nowrap">
                    <Check className="h-4 w-4 text-[#35D4C6] shrink-0" />
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Stacked Column: Coach & Parent Role Cards */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            {/* Top Card: Coach Court-Side View */}
            <div className="flex-1 flex flex-col justify-between rounded-2xl border border-white/10 bg-[#10212A]/90 p-5 space-y-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="vv-public-mono text-[11px] font-medium uppercase tracking-wider text-[#9BB6BF]">
                    Coach Court-Side View
                  </span>
                  <span className="vv-public-mono inline-flex items-center gap-1.5 rounded-full border border-[#35D4C6]/35 bg-[#35D4C6]/12 px-2.5 py-0.5 text-[10px] font-medium text-[#35D4C6] whitespace-nowrap">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#35D4C6]" aria-hidden="true" />
                    Court 2 • U16 Shooting Lab
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs vv-public-mono tabular-nums">
                    <span className="text-[#EEF7F9] font-semibold">18 / 20 Checked In</span>
                    <span className="text-[#35D4C6]">90%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#0A171E] overflow-hidden">
                    <div className="h-full w-[90%] rounded-full bg-[#35D4C6]" />
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  {["Marcus Vance • U16", "Leo Carter • U16", "Tyler Jenkins • U16"].map(
                    (athlete) => (
                      <div
                        key={athlete}
                        className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#0B1920]/90 px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-[#EEF7F9] truncate">{athlete}</span>
                        <span className="vv-public-mono rounded-full border border-[#35D4C6]/30 bg-[#35D4C6]/12 px-2 py-0.5 text-[10px] font-medium text-[#35D4C6] shrink-0">
                          Checked In
                        </span>
                      </div>
                    ),
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-dashed border-[#35D4C6]/35 bg-[#0B1D24]/70 px-3 py-2 text-center vv-public-mono text-xs font-medium text-[#35D4C6]">
                + Tap to Evaluate
              </div>
            </div>

            {/* Bottom Card: Parent Portal View */}
            <div className="flex-1 flex flex-col justify-between rounded-2xl border border-white/10 bg-[#10212A]/90 p-5 space-y-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="vv-public-mono text-[11px] font-medium uppercase tracking-wider text-[#9BB6BF]">
                    Parent Portal View
                  </span>
                  <span className="vv-public-mono rounded-full border border-white/10 bg-[#172A33] px-2.5 py-0.5 text-[10px] text-[#A9C2CA]">
                    Family App
                  </span>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-[#0B1920]/90 p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#EEF7F9] truncate">
                        Next: U14 Practice
                      </p>
                      <p className="vv-public-mono mt-0.5 text-[11px] text-[#8AA4AD]">
                        Today, 16:00 • North Court
                      </p>
                    </div>
                  </div>
                  <span className="vv-public-mono inline-flex items-center rounded-full border border-white/10 bg-[#122630] px-2.5 py-0.5 text-[11px] text-[#C5D8DE]">
                    Leo Vance • U14 Core
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#0B1920]/90 px-3.5 py-3">
                  <div>
                    <p className="text-xs font-medium text-[#96AAB2]">December Tuition</p>
                    <p className="vv-public-display text-lg font-bold text-[#EEF7F9] tabular-nums">
                      $145.00
                    </p>
                  </div>
                  <span className="vv-public-mono rounded-full border border-[#35D4C6]/35 bg-[#35D4C6]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#35D4C6]">
                    Paid
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                <span className="text-[#8AA4AD]">Season Consistency</span>
                <span className="vv-public-mono font-semibold text-[#C8ED69] tabular-nums">
                  96% Attendance Streak
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HowItWorksSection() {
  const ringRadius = 24;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const checkInOffset = ringCircumference * (1 - 0.9);
  const miniRingRadius = 15;
  const miniRingCircumference = 2 * Math.PI * miniRingRadius;
  const capacityOffset = miniRingCircumference * (1 - 0.84);

  return (
    <section
      id="how-it-works"
      className="scroll-mt-24 border-b border-white/10 bg-[#09161C] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        {/* Centered Header */}
        <div className="mx-auto max-w-2xl text-center space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#35D4C6]/25 bg-[#35D4C6]/10 px-3.5 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#35D4C6] shrink-0" aria-hidden="true" />
            <span className="vv-public-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#35D4C6]">
              How It Works
            </span>
          </div>
          <h2
            className="vv-public-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-[-0.025em] leading-[1.12] text-[#EEF7F9]"
            style={{ textWrap: "balance" }}
          >
            From scattered tools to one calm weekly rhythm.
          </h2>
          <p className="text-base leading-relaxed text-[#96AAB2]">
            Replace chaotic spreadsheets and messy chat groups with an automated, step-by-step
            weekly operating flow.
          </p>
        </div>

        {/* 3-Column Visual Step Cards */}
        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3 items-stretch">
          {/* Card 01: Bring it together */}
          <article className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0D1B22]/90">
            <div className="flex flex-col justify-between bg-[#09161C]/70 p-5 border-b border-white/10 space-y-3">
              <div className="rounded-xl border border-white/10 bg-[#10212A]/90 p-4 space-y-3.5 min-h-[196px] flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#EEF7F9]">Onboard Academy</span>
                  <span className="vv-public-mono text-[10px] text-[#35D4C6]">Step 1/3</span>
                </div>

                <div className="space-y-1.5">
                  <p className="vv-public-mono text-[10px] uppercase tracking-wider text-[#7D9AA4]">
                    Primary Branch
                  </p>
                  <div className="rounded-lg border border-white/10 bg-[#0B1820] px-3 py-2 text-xs font-medium text-[#EEF7F9] flex items-center justify-between">
                    <span>Downtown Complex</span>
                    <ChevronDown className="h-3.5 w-3.5 text-[#7D9AA4]" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="vv-public-mono text-[10px] uppercase tracking-wider text-[#7D9AA4]">
                    Active Squads
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {["U14 Core", "U16 Select", "U18 Premier"].map((squad) => (
                      <span
                        key={squad}
                        className="vv-public-mono rounded-full border border-[#35D4C6]/25 bg-[#0E262E] px-2.5 py-0.5 text-[10px] text-[#C5D8DE]"
                      >
                        {squad}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="vv-public-mono text-[10px] text-[#7D9AA4]">Coaching Staff</span>
                  <div className="flex items-center -space-x-2">
                    {["JE", "MR", "AK"].map((initials) => (
                      <span
                        key={initials}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#10212A] bg-[#17303C] vv-public-mono text-[10px] font-semibold text-[#EEF7F9]"
                      >
                        {initials}
                      </span>
                    ))}
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#10212A] bg-[#35D4C6]/20 vv-public-mono text-[10px] font-semibold text-[#35D4C6]">
                      +4
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-center vv-public-mono text-[11px] text-[#7D9AA4]">
                Tenant Configuration
              </p>
            </div>

            <div className="flex flex-1 flex-col justify-between p-6 space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#10212A] text-[#35D4C6]">
                    <Layers className="h-5 w-5" />
                  </span>
                  <span className="vv-public-display text-3xl font-bold text-white/20 tabular-nums">
                    01
                  </span>
                </div>
                <h3 className="vv-public-display text-xl font-bold text-[#EEF7F9]">
                  Bring it together
                </h3>
                <p className="text-sm leading-relaxed text-[#96AAB2]">
                  Configure your branches, age-group squads, and coaching staff inside your
                  dedicated academy tenant in minutes.
                </p>
              </div>
              <p className="vv-public-mono border-t border-white/[0.08] pt-3.5 text-[11px] text-[#7D9AA4]">
                Instant tenant setup • Zero code required
              </p>
            </div>
          </article>

          {/* Card 02: Build the player picture (Highlighted Center Card) */}
          <article className="relative flex flex-col overflow-hidden rounded-2xl border border-[#35D4C6]/50 bg-[#0D1B22]/95 shadow-[0_0_28px_rgba(53,212,198,0.12)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#35D4C6] to-transparent"
            />
            <div className="flex flex-col justify-between bg-[#09161C]/70 p-5 border-b border-white/10 space-y-3">
              <div className="rounded-xl border border-[#35D4C6]/35 bg-[#10242E]/95 p-4 space-y-3.5 min-h-[196px] flex flex-col justify-between">
                <div>
                  <p className="text-xs font-bold text-[#EEF7F9]">
                    Court-Side Check-In &amp; Evaluation
                  </p>
                  <p className="vv-public-mono text-[10px] text-[#8AA4AD]">
                    U16 Shooting Lab • Court 2
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="relative h-14 w-14 shrink-0 flex items-center justify-center">
                    <svg className="h-14 w-14 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
                      <circle
                        cx="30"
                        cy="30"
                        r={ringRadius}
                        fill="none"
                        stroke="#19303B"
                        strokeWidth="5"
                      />
                      <circle
                        cx="30"
                        cy="30"
                        r={ringRadius}
                        fill="none"
                        stroke="#35D4C6"
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={checkInOffset}
                      />
                    </svg>
                    <span className="vv-public-mono absolute text-[11px] font-bold text-[#EEF7F9] tabular-nums">
                      90%
                    </span>
                  </div>

                  <div className="flex-1 min-w-0 space-y-2">
                    <p className="vv-public-mono text-[11px] font-semibold text-[#EEF7F9] tabular-nums">
                      18 / 20 Checked In
                    </p>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-[#96AAB2]">
                        <span>Ball Handling</span>
                        <span className="vv-public-mono text-[#EEF7F9] tabular-nums">88%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#09161C] overflow-hidden">
                        <div className="h-full w-[88%] rounded-full bg-[#35D4C6]" />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-[#96AAB2]">
                        <span>Decision Making</span>
                        <span className="vv-public-mono text-[#EEF7F9] tabular-nums">82%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#09161C] overflow-hidden">
                        <div className="h-full w-[82%] rounded-full bg-[#35D4C6]" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <span className="vv-public-mono inline-flex items-center gap-1 rounded-full bg-[#35D4C6] px-2.5 py-1 text-[10px] font-bold text-[#09161C]">
                    <Check className="h-3 w-3" />
                    Save Evaluation
                  </span>
                </div>
              </div>
              <p className="text-center vv-public-mono text-[11px] text-[#35D4C6]">
                Live Court-Side Tablet
              </p>
            </div>

            <div className="flex flex-1 flex-col justify-between p-6 space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#35D4C6]/40 bg-[#35D4C6]/15 text-[#35D4C6]">
                    <TrendingUp className="h-5 w-5" />
                  </span>
                  <span className="vv-public-display text-3xl font-bold text-[#35D4C6] tabular-nums">
                    02
                  </span>
                </div>
                <h3 className="vv-public-display text-xl font-bold text-[#EEF7F9]">
                  Build the player picture
                </h3>
                <p className="text-sm leading-relaxed text-[#96AAB2]">
                  Capture attendance, session drills, and structured player evaluations directly
                  from court-side tablets or laptops.
                </p>
              </div>
              <p className="vv-public-mono border-t border-[#35D4C6]/20 pt-3.5 text-[11px] text-[#35D4C6]">
                Real-time sync • Court-side ready
              </p>
            </div>
          </article>

          {/* Card 03: Make the next call */}
          <article className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0D1B22]/90">
            <div className="flex flex-col justify-between bg-[#09161C]/70 p-5 border-b border-white/10 space-y-3">
              <div className="rounded-xl border border-white/10 bg-[#10212A]/90 p-4 space-y-3.5 min-h-[196px] flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#EEF7F9]">
                    Director Weekly Analytics
                  </span>
                  <span className="vv-public-mono text-[10px] text-[#7D9AA4]">USD</span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-lg border border-white/[0.08] bg-[#0B1820] p-3 space-y-1">
                    <p className="vv-public-mono text-[10px] text-[#7D9AA4]">Tuition</p>
                    <p className="vv-public-display text-lg font-bold text-[#EEF7F9] tabular-nums">
                      $38,400
                    </p>
                    <p className="vv-public-mono text-[10px] text-[#35D4C6] tabular-nums">
                      92% Collected
                    </p>
                  </div>

                  <div className="rounded-lg border border-white/[0.08] bg-[#0B1820] p-3 flex flex-col justify-between">
                    <p className="vv-public-mono text-[10px] text-[#7D9AA4]">Branch Utilization</p>
                    <div className="mt-1 flex items-center gap-2">
                      <svg
                        className="h-9 w-9 -rotate-90 shrink-0"
                        viewBox="0 0 38 38"
                        aria-hidden="true"
                      >
                        <circle
                          cx="19"
                          cy="19"
                          r={miniRingRadius}
                          fill="none"
                          stroke="#1A323D"
                          strokeWidth="3.5"
                        />
                        <circle
                          cx="19"
                          cy="19"
                          r={miniRingRadius}
                          fill="none"
                          stroke="#35D4C6"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          strokeDasharray={miniRingCircumference}
                          strokeDashoffset={capacityOffset}
                        />
                      </svg>
                      <div>
                        <p className="vv-public-display text-sm font-bold text-[#EEF7F9] tabular-nums leading-none">
                          84%
                        </p>
                        <p className="vv-public-mono text-[9px] text-[#8AA4AD] mt-0.5">
                          Court Capacity
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-[#F4AA62]/25 bg-[#261D14]/65 px-3 py-2 text-[11px]">
                  <span className="vv-public-mono text-[#F4AA62]">Alerts</span>
                  <span className="font-medium text-[#EEF7F9] tabular-nums">
                    3 Upcoming Renewals
                  </span>
                </div>
              </div>
              <p className="text-center vv-public-mono text-[11px] text-[#7D9AA4]">
                Director Command Hub
              </p>
            </div>

            <div className="flex flex-1 flex-col justify-between p-6 space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#10212A] text-[#35D4C6]">
                    <CalendarCheck className="h-5 w-5" />
                  </span>
                  <span className="vv-public-display text-3xl font-bold text-white/20 tabular-nums">
                    03
                  </span>
                </div>
                <h3 className="vv-public-display text-xl font-bold text-[#EEF7F9]">
                  Make the next call
                </h3>
                <p className="text-sm leading-relaxed text-[#96AAB2]">
                  Review live tuition collection, athlete progress, and branch capacity from one
                  director dashboard.
                </p>
              </div>
              <p className="vv-public-mono border-t border-white/[0.08] pt-3.5 text-[11px] text-[#7D9AA4]">
                Executive overview • 1-click reporting
              </p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

interface CanonicalPricingGridProps extends DemoTriggerProps {
  showSectionHeader?: boolean;
}

export function CanonicalPricingGrid({ showSectionHeader = true }: CanonicalPricingGridProps) {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("yearly");
  const demoActive = isDemoMode();

  return (
    <section
      id="pricing"
      className="scroll-mt-24 border-b border-white/10 bg-[#09161C] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        {/* Centered Header & High-Contrast Segmented Toggle */}
        <div className="mx-auto max-w-2xl text-center">
          {showSectionHeader && (
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#35D4C6]/25 bg-[#35D4C6]/10 px-3.5 py-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[#35D4C6] shrink-0"
                  aria-hidden="true"
                />
                <span className="vv-public-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#35D4C6]">
                  Transparent USD Pricing
                </span>
              </div>
              <h2
                className="vv-public-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-[-0.025em] leading-[1.12] text-[#EEF7F9]"
                style={{ textWrap: "balance" }}
              >
                Plans built for every stage of academy growth.
              </h2>
              <p className="text-base leading-relaxed text-[#96AAB2]">
                Every plan includes isolated multi-tenant security, role-based portals, and live
                quota clarity.
              </p>
            </div>
          )}

          <div
            role="group"
            aria-label="Billing cycle"
            className={`${showSectionHeader ? "mt-6" : ""} inline-flex items-center p-1 rounded-lg bg-[#0D1B22] border border-white/10`}
          >
            <button
              type="button"
              onClick={() => setBillingCycle("monthly")}
              className={`px-4 py-2 text-sm rounded-md transition-all cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6] ${
                billingCycle === "monthly"
                  ? "bg-[#35D4C6] text-[#09161C] font-semibold shadow-[0_0_16px_rgba(53,212,198,0.28)]"
                  : "text-[#96AAB2] hover:text-white font-medium"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle("yearly")}
              className={`px-4 py-2 text-sm rounded-md transition-all cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6] ${
                billingCycle === "yearly"
                  ? "bg-[#35D4C6] text-[#09161C] font-semibold shadow-[0_0_16px_rgba(53,212,198,0.28)]"
                  : "text-[#96AAB2] hover:text-white font-medium"
              }`}
            >
              Yearly • Save 20%
            </button>
          </div>
        </div>

        {/* Centered 4-Column Dark Glass Tier Deck */}
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4 items-stretch">
          {CANONICAL_PRICING_PLANS.map((plan) => {
            const label = formatPlanTierLabel(plan.tier);
            const price = billingCycle === "yearly" ? plan.yearlyMonthlyUsd : plan.monthlyUsd;

            return (
              <article
                key={plan.tier}
                data-plan-tier={plan.tier}
                className={`relative flex flex-col rounded-2xl p-6 transition-colors ${
                  plan.featured
                    ? "bg-[#10232C]/95 border border-[#35D4C6]/65 shadow-[0_0_32px_rgba(53,212,198,0.14)]"
                    : "bg-[#0D1B22]/90 border border-white/10 hover:border-white/20"
                }`}
              >
                {plan.featured && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#35D4C6] to-transparent"
                  />
                )}

                {/* 1. Header Row */}
                <div className="flex items-center justify-between gap-2">
                  <h3 className="vv-public-display text-xl font-bold tracking-tight text-[#EEF7F9]">
                    {label}
                  </h3>
                  {plan.featured && (
                    <span className="vv-public-mono inline-flex items-center gap-1 rounded-full border border-[#35D4C6]/40 bg-[#35D4C6]/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#35D4C6] whitespace-nowrap shrink-0">
                      <span aria-hidden="true">✦</span>
                      <span>Most Popular</span>
                    </span>
                  )}
                </div>

                {/* 2. Price Block */}
                <div className="mt-5">
                  <div className="flex items-baseline gap-1.5">
                    <span className="vv-public-display text-4xl font-bold tracking-tight text-[#EEF7F9] tabular-nums">
                      {price !== null ? `$${price}` : "Custom"}
                    </span>
                    {price !== null && (
                      <span className="vv-public-mono text-xs text-[#8AA4AD] whitespace-nowrap">
                        / mo USD
                      </span>
                    )}
                  </div>
                  <p className="vv-public-mono mt-1.5 text-xs text-[#7D9AA4] tabular-nums">
                    {price !== null
                      ? billingCycle === "yearly"
                        ? `Billed annually ($${price * 12}/yr)`
                        : "Monthly billing"
                      : "Annual agreement • Custom SLA"}
                  </p>
                </div>

                {/* 3. Short Summary */}
                <p className="mt-4 min-h-[44px] text-sm leading-relaxed text-[#96AAB2]">
                  {plan.summary}
                </p>

                {/* 4. Clean Dual Quota Pills */}
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <div
                    className={`rounded-lg border px-2.5 py-2 text-center text-xs font-medium tabular-nums ${
                      plan.featured
                        ? "border-[#35D4C6]/35 bg-[#35D4C6]/10 text-[#EEF7F9]"
                        : "border-white/10 bg-[#09161C]/70 text-slate-200"
                    }`}
                  >
                    {plan.athletesPill}
                  </div>
                  <div
                    className={`rounded-lg border px-2.5 py-2 text-center text-xs font-medium tabular-nums ${
                      plan.featured
                        ? "border-[#35D4C6]/35 bg-[#35D4C6]/10 text-[#35D4C6]"
                        : "border-white/10 bg-[#09161C]/70 text-slate-200"
                    }`}
                  >
                    {plan.branchesPill}
                  </div>
                </div>

                {/* 5. Primary CTA Button (Above feature list) */}
                <div className="mt-5">
                  <Link
                    to="/demo"
                    search={{ tier: plan.tier }}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-lg py-2.5 px-4 text-sm transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6] ${
                      plan.featured
                        ? "bg-[#35D4C6] hover:bg-[#2ec2b5] text-[#09161C] font-semibold shadow-[0_0_20px_rgba(53,212,198,0.25)]"
                        : "bg-[#10212A]/80 hover:bg-[#172A33] border border-white/15 text-white font-medium"
                    }`}
                  >
                    <span>{plan.ctaLabel}</span>
                    {plan.featured && <ArrowRight className="h-4 w-4" />}
                  </Link>
                </div>

                {/* 6. Feature Checklist */}
                <ul className="mt-6 pt-5 border-t border-white/10 space-y-2.5 text-xs sm:text-[13px] leading-relaxed text-[#C5D8DE] flex-1">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-[#35D4C6] shrink-0 mt-0.5" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

interface FaqSectionProps {
  onOpenDemo?: (planLabel?: string) => void;
}

const FAQ_ITEMS = [
  {
    q: "How is each academy's data isolated in Vescio Vector?",
    a: "Every academy operates inside its own dedicated multi-tenant workspace with strict server-side access enforcement. Staff, coaches, and parents only ever access data belonging to their assigned academy and permitted role.",
  },
  {
    q: "Can we manage multiple branches and age-group squads under one subscription?",
    a: "Yes. Growth supports up to 3 branches, Pro supports up to 10 branches, and Enterprise supports unlimited branches with unified director reporting and branch-level filtering across attendance, evaluations, and billing.",
  },
  {
    q: "What happens if our academy grows past its current athlete or branch quota?",
    a: "Your workspace displays live utilization against your active plan tier. When you are ready to expand, upgrading to the next tier unlocks higher athlete and branch limits immediately without migrating data.",
  },
  {
    q: "How do coaches, billing managers, and parents sign in?",
    a: "Academy administrators invite staff and families directly by email. Each account receives scoped permissions so coaches focus on training and evaluations while directors oversee financial ledgers.",
  },
  {
    q: "Can we evaluate the workspace with sample academy data before onboarding?",
    a: "Yes. You can book a tailored walkthrough or test a seeded prospect trial workspace configured with your academy's name, squads, and branch structure.",
  },
];

function FaqSupportCard({ className = "" }: { className?: string }) {
  return (
    <div
      className={`rounded-2xl border border-white/10 bg-[#0D1B22]/90 p-6 space-y-4 ${className}`}
    >
      <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#35D4C6]/25 bg-[#35D4C6]/10 text-[#35D4C6]">
        <HelpCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <h3 className="vv-public-display text-lg font-bold tracking-tight text-[#EEF7F9]">
          Still have questions about multi-branch onboarding?
        </h3>
        <p className="text-sm leading-relaxed text-[#96AAB2]">
          Talk with an academy specialist to map your squads, courts, and billing structure.
        </p>
      </div>
      <Link
        to="/demo"
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#35D4C6] hover:bg-[#2ec2b5] px-5 py-2.5 text-sm font-semibold text-[#09161C] shadow-[0_0_18px_rgba(53,212,198,0.22)] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6]"
      >
        <span>Schedule a walkthrough</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

export function FaqSection(_props: FaqSectionProps = {}) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="scroll-mt-24 border-b border-white/10 bg-[#09161C] py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Sticky Header & Support Walkthrough Card */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 min-w-0">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#35D4C6]/25 bg-[#35D4C6]/10 px-3.5 py-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[#35D4C6] shrink-0"
                  aria-hidden="true"
                />
                <span className="vv-public-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#35D4C6]">
                  Frequently Asked Questions
                </span>
              </div>
              <h2
                className="vv-public-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-[-0.025em] leading-[1.12] text-[#EEF7F9]"
                style={{ textWrap: "balance" }}
              >
                Clear answers before your first season.
              </h2>
              <p className="text-base leading-relaxed text-[#96AAB2]">
                Find quick clarity on multi-tenant security, branch quotas, roles, and our
                interactive sandbox environment.
              </p>
            </div>

            <FaqSupportCard className="mt-8 hidden lg:block" />
          </div>

          {/* Right Column: Elevated Dark Glass Accordion Cards */}
          <div className="lg:col-span-7 space-y-3.5 min-w-0">
            {FAQ_ITEMS.map((item, idx) => {
              const isExpanded = expandedIndex === idx;
              const triggerId = `faq-trigger-${idx}`;
              const panelId = `faq-panel-${idx}`;

              return (
                <div
                  key={item.q}
                  className={`relative overflow-hidden rounded-2xl border transition-all ${
                    isExpanded
                      ? "bg-[#10232C]/95 border-[#35D4C6]/45 shadow-[0_0_24px_rgba(53,212,198,0.10)]"
                      : "bg-[#0D1B22]/85 border-white/10 hover:border-white/20"
                  }`}
                >
                  {isExpanded && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-0 top-0 bottom-0 w-[3px] bg-[#35D4C6] shadow-[0_0_12px_rgba(53,212,198,0.65)]"
                    />
                  )}

                  <button
                    id={triggerId}
                    type="button"
                    aria-expanded={isExpanded}
                    aria-controls={panelId}
                    onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 sm:px-6 py-5 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#35D4C6]"
                  >
                    <span className="vv-public-display text-base sm:text-[17px] font-semibold tracking-tight text-[#EEF7F9] leading-snug">
                      {item.q}
                    </span>
                    <span
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                        isExpanded
                          ? "border-[#35D4C6]/35 bg-[#35D4C6]/10 text-[#35D4C6]"
                          : "border-white/10 bg-[#09161C]/70 text-[#8AA4AD]"
                      }`}
                    >
                      {isExpanded ? (
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                  </button>

                  {isExpanded && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      className="border-t border-white/10 px-5 sm:px-6 py-4 sm:py-5"
                    >
                      <p className="text-sm sm:text-[15px] leading-relaxed text-[#96AAB2]">
                        {item.a}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Mobile-only Support Walkthrough Card stacked below accordions */}
          <FaqSupportCard className="lg:hidden" />
        </div>
      </div>
    </section>
  );
}

export function FinalCtaSection(_props: DemoTriggerProps = {}) {
  const demoActive = isDemoMode();

  const proofItems = [
    {
      icon: Timer,
      title: "< 10 min Tenant Provisioning",
      subtitle: "Instant workspace & branch creation",
    },
    {
      icon: ShieldCheck,
      title: "100% Isolated Multi-Tenant Security",
      subtitle: "Firebase custom claims & rules lock",
    },
    {
      icon: Wallet,
      title: "USD Automated Tuition & Quotas",
      subtitle: "Real-time billing & athlete caps",
    },
  ];

  return (
    <section className="bg-[#09161C] py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0D1B22]/90 p-8 md:p-12 shadow-2xl">
          {/* Top-edge Vector Teal rim highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#35D4C6]/80 to-transparent"
          />
          {/* Soft radial ambient glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 left-1/4 h-72 w-72 rounded-full bg-[#35D4C6]/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 right-8 h-64 w-64 rounded-full bg-[#35D4C6]/[0.06] blur-3xl"
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Column: Headline, Copy & Dual CTAs */}
            <div className="lg:col-span-7 min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#35D4C6]/25 bg-[#35D4C6]/10 px-3.5 py-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[#35D4C6] shrink-0"
                  aria-hidden="true"
                />
                <span className="vv-public-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#35D4C6]">
                  Ready For Season Launch
                </span>
              </div>

              <h2
                className="vv-public-display mt-5 text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-[-0.025em] leading-[1.12] text-[#EEF7F9]"
                style={{ textWrap: "balance" }}
              >
                Ready to run a sharper academy from court to ledger?
              </h2>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#96AAB2]">
                Bring schedules, athlete evaluations, and tuition collection into one workspace your
                coaches and directors trust every day.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                {demoActive ? (
                  <Link
                    to="/app"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#35D4C6] hover:bg-[#2ec2b5] px-6 py-3 text-sm font-semibold text-[#09161C] shadow-[0_0_20px_rgba(53,212,198,0.25)] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6]"
                  >
                    <span>Enter Interactive Demo</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <Link
                    to="/demo"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#35D4C6] hover:bg-[#2ec2b5] px-6 py-3 text-sm font-semibold text-[#09161C] shadow-[0_0_20px_rgba(53,212,198,0.25)] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6]"
                  >
                    <span>Book a Demo</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}

                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-lg border border-white/15 bg-[#10212A]/80 hover:bg-[#172A33] px-6 py-3 text-sm font-medium text-white transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6]"
                >
                  Sign In to Workspace
                </Link>
              </div>
            </div>

            {/* Right Column: 3 Stacked Mini Dark Glass Proof Cards */}
            <div className="lg:col-span-5 space-y-3 min-w-0">
              {proofItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#10212A]/85 p-4"
                  >
                    <span className="inline-flex shrink-0 items-center justify-center rounded-lg border border-[#35D4C6]/25 bg-[#35D4C6]/10 p-2.5 text-[#35D4C6]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="vv-public-display text-sm sm:text-[15px] font-semibold text-[#EEF7F9] leading-snug">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs sm:text-[13px] text-[#96AAB2]">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
