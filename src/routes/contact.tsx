import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Layers,
  Mail,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { PublicShell } from "@/components/public/public-shell";

const INQUIRY_TOPICS = [
  "Multi-Branch Rollout",
  "Enterprise & Federations",
  "Technical Support",
  "Partnerships",
] as const;

type InquiryTopic = (typeof INQUIRY_TOPICS)[number];

const BRANCH_OPTIONS = ["1 Branch", "2–5 Branches", "6–10 Branches", "10+ / Federation"] as const;

interface SubmittedContact {
  referenceId: string;
  topic: InquiryTopic;
  fullName: string;
  email: string;
  organization: string;
  region: string;
  branches: string;
  message: string;
}

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Vescio Vector" },
      {
        name: "description",
        content:
          "Reach the Vescio Vector onboarding team for multi-branch academy rollouts, federation deployments, technical support, or partnerships.",
      },
      { property: "og:title", content: "Contact — Vescio Vector" },
      {
        property: "og:description",
        content:
          "Connect with our specialists to architect your multi-branch sports academy operating system.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const [topic, setTopic] = useState<InquiryTopic>("Multi-Branch Rollout");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [region, setRegion] = useState("");
  const [branches, setBranches] = useState<string>("2–5 Branches");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedContact | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanOrg = organization.trim();
    const cleanMessage = message.trim();

    if (!cleanName || !cleanEmail || !cleanOrg || !cleanMessage) {
      setError("Please complete your name, work email, organization, and message.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid work email address.");
      return;
    }

    setError(null);
    const referenceId = `VV-${Math.floor(100000 + Math.random() * 900000)}`;
    setSubmitted({
      referenceId,
      topic,
      fullName: cleanName,
      email: cleanEmail,
      organization: cleanOrg,
      region: region.trim() || "Not specified",
      branches,
      message: cleanMessage,
    });
  };

  const handleReset = () => {
    setSubmitted(null);
    setTopic("Multi-Branch Rollout");
    setFullName("");
    setEmail("");
    setOrganization("");
    setRegion("");
    setBranches("2–5 Branches");
    setMessage("");
    setError(null);
  };

  const routingTiles = [
    {
      icon: Layers,
      title: "Multi-Branch Migration",
      body: "Roster, squad, and billing import support",
    },
    {
      icon: ShieldCheck,
      title: "Security & Compliance",
      body: "Claims-backed multi-tenant architecture docs",
    },
    {
      icon: Building2,
      title: "Dedicated Enterprise SLA",
      body: "Custom limits, onboarding playbooks, and priority support",
    },
  ];

  return (
    <PublicShell activeNav="contact">
      <main className="vv-public flex-1 bg-[#09161C]">
        <section className="mx-auto max-w-6xl px-4 sm:px-6 py-14 md:py-20 space-y-12">
          {/* Top Header */}
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#35D4C6]/25 bg-[#35D4C6]/10 px-3.5 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#35D4C6] shrink-0" aria-hidden="true" />
              <span className="vv-public-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#35D4C6]">
                Contact Vescio Vector
              </span>
            </div>
            <h1
              className="vv-public-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.025em] leading-[1.1] text-[#EEF7F9]"
              style={{ textWrap: "balance" }}
            >
              Let&apos;s architect your academy&apos;s operating system.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-[#96AAB2]">
              Reach our onboarding specialists for multi-branch rollouts, federation deployments, or
              platform questions.
            </p>
          </div>

          {/* Asymmetric 2-Column Enterprise Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Column: Interactive Dark Glass Contact Form */}
            <div className="lg:col-span-7 min-w-0">
              <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0D1B22]/95 p-6 sm:p-8 shadow-2xl">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#35D4C6]/65 to-transparent"
                />

                {submitted ? (
                  <div className="vv-public-stage-enter space-y-6">
                    <div className="flex items-start gap-4">
                      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#35D4C6]/35 bg-[#35D4C6]/10 text-[#35D4C6]">
                        <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                      </span>
                      <div className="space-y-1.5 min-w-0">
                        <p className="vv-public-mono text-xs uppercase tracking-[0.16em] text-[#35D4C6]">
                          Reference {submitted.referenceId}
                        </p>
                        <h2 className="vv-public-display text-2xl font-bold text-[#EEF7F9]">
                          Message received — our team responds within 1 business day
                        </h2>
                        <p className="text-sm leading-relaxed text-[#96AAB2]">
                          Thank you, <span className="text-[#EEF7F9]">{submitted.fullName}</span>.
                          We&apos;ve logged your inquiry for{" "}
                          <span className="text-[#EEF7F9]">{submitted.organization}</span> and will
                          follow up at{" "}
                          <span className="vv-public-mono text-[#EEF7F9]">{submitted.email}</span>.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-[#09161C]/75 p-4 sm:p-5 space-y-3">
                      <p className="vv-public-mono text-[11px] uppercase tracking-[0.16em] text-[#7D9AA4]">
                        Submission Summary
                      </p>
                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                        <div>
                          <dt className="text-xs text-[#7D9AA4]">Inquiry Topic</dt>
                          <dd className="font-medium text-[#EEF7F9]">{submitted.topic}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#7D9AA4]">Branch Count</dt>
                          <dd className="font-medium text-[#EEF7F9]">{submitted.branches}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#7D9AA4]">Country / Timezone</dt>
                          <dd className="font-medium text-[#EEF7F9]">{submitted.region}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#7D9AA4]">Organization</dt>
                          <dd className="font-medium text-[#EEF7F9]">{submitted.organization}</dd>
                        </div>
                      </dl>
                      <div className="border-t border-white/10 pt-3">
                        <dt className="text-xs text-[#7D9AA4]">Message</dt>
                        <dd className="mt-1 text-sm leading-relaxed text-[#C5D8DE]">
                          {submitted.message}
                        </dd>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        to="/demo"
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#35D4C6] hover:bg-[#2ec2b5] px-5 py-2.5 text-sm font-semibold text-[#09161C] shadow-[0_0_20px_rgba(53,212,198,0.22)] transition-colors whitespace-nowrap"
                      >
                        <span>Request Tailored Demo</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={handleReset}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#10212A]/80 hover:bg-[#172A33] px-5 py-2.5 text-sm font-medium text-[#EEF7F9] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        <span>Send Another Message</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                    {/* Inquiry Topic Segmented Pills */}
                    <div className="space-y-2.5">
                      <label className="block text-xs font-medium uppercase tracking-[0.14em] vv-public-mono text-[#96AAB2]">
                        Inquiry Topic
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {INQUIRY_TOPICS.map((item) => {
                          const isActive = item === topic;
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => setTopic(item)}
                              aria-pressed={isActive}
                              className={`rounded-lg border px-3.5 py-2 text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                                isActive
                                  ? "border-[#35D4C6]/60 bg-[#35D4C6]/15 text-[#35D4C6] shadow-[0_0_16px_rgba(53,212,198,0.12)]"
                                  : "border-white/10 bg-[#09161C]/75 text-[#A9C2CA] hover:border-white/25 hover:text-[#EEF7F9]"
                              }`}
                            >
                              {item}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2-Column Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="contact-name"
                          className="block text-xs font-medium text-[#C5D8DE]"
                        >
                          Full Name
                        </label>
                        <input
                          id="contact-name"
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
                          htmlFor="contact-email"
                          className="block text-xs font-medium text-[#C5D8DE]"
                        >
                          Work Email
                        </label>
                        <input
                          id="contact-email"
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
                          htmlFor="contact-org"
                          className="block text-xs font-medium text-[#C5D8DE]"
                        >
                          Academy / Organization Name
                        </label>
                        <input
                          id="contact-org"
                          type="text"
                          required
                          value={organization}
                          onChange={(e) => setOrganization(e.target.value)}
                          placeholder="Northstar Sports Academy"
                          className="w-full rounded-lg border border-white/10 bg-[#09161C]/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-[#35D4C6]/60 focus:outline-none focus:ring-1 focus:ring-[#35D4C6]/40"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="contact-region"
                          className="block text-xs font-medium text-[#C5D8DE]"
                        >
                          Country / Timezone
                        </label>
                        <input
                          id="contact-region"
                          type="text"
                          value={region}
                          onChange={(e) => setRegion(e.target.value)}
                          placeholder="United Kingdom (GMT)"
                          className="w-full rounded-lg border border-white/10 bg-[#09161C]/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-[#35D4C6]/60 focus:outline-none focus:ring-1 focus:ring-[#35D4C6]/40"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-branches"
                        className="block text-xs font-medium text-[#C5D8DE]"
                      >
                        Branch Count
                      </label>
                      <select
                        id="contact-branches"
                        value={branches}
                        onChange={(e) => setBranches(e.target.value)}
                        className="w-full rounded-lg border border-white/10 bg-[#09161C]/80 px-3.5 py-2.5 text-sm text-white transition-colors focus:border-[#35D4C6]/60 focus:outline-none focus:ring-1 focus:ring-[#35D4C6]/40"
                      >
                        {BRANCH_OPTIONS.map((option) => (
                          <option key={option} value={option} className="bg-[#0D1B22] text-white">
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-message"
                        className="block text-xs font-medium text-[#C5D8DE]"
                      >
                        Message
                      </label>
                      <textarea
                        id="contact-message"
                        rows={4}
                        required
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Share your active branch count, sports offered, target launch timeline, or technical questions..."
                        className="w-full rounded-lg border border-white/10 bg-[#09161C]/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-[#35D4C6]/60 focus:outline-none focus:ring-1 focus:ring-[#35D4C6]/40 resize-y"
                      />
                    </div>

                    {error && (
                      <p
                        role="alert"
                        className="rounded-lg border border-red-400/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
                      >
                        {error}
                      </p>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-1">
                      <p className="text-xs text-[#7D9AA4]">
                        All inquiries are handled confidentially by our onboarding specialists.
                      </p>
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#35D4C6] hover:bg-[#2ec2b5] px-6 py-3 text-sm font-semibold text-[#09161C] shadow-[0_0_20px_rgba(53,212,198,0.22)] transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6]"
                      >
                        <span>Send Message</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>

            {/* Right Column: Direct Channels & SLA Stack */}
            <aside className="lg:col-span-5 space-y-5 min-w-0">
              {/* Onboarding SLA Card */}
              <div className="rounded-2xl border border-white/10 bg-[#0D1B22]/95 p-6 space-y-5 shadow-xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#35D4C6]/25 bg-[#35D4C6]/10 px-3 py-1 text-xs text-slate-200">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#35D4C6] shadow-[0_0_8px_rgba(53,212,198,0.85)] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="vv-public-mono">Response SLA: &lt; 4 Business Hours</span>
                </div>

                <div className="space-y-2">
                  <h2 className="vv-public-display text-xl font-bold text-[#EEF7F9]">
                    Direct Onboarding Desk
                  </h2>
                  <p className="text-sm leading-relaxed text-[#96AAB2]">
                    Speak directly with product specialists who configure multi-branch academy
                    tenants, court calendars, and USD billing pipelines.
                  </p>
                </div>

                <a
                  href="mailto:onboarding@vesciovector.com"
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#10212A]/85 px-4 py-3 text-sm text-[#EEF7F9] hover:border-[#35D4C6]/45 transition-colors"
                >
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#35D4C6]/25 bg-[#35D4C6]/10 text-[#35D4C6]">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="vv-public-mono text-xs sm:text-sm truncate">
                    onboarding@vesciovector.com
                  </span>
                </a>

                <div className="border-t border-white/10 pt-4">
                  <Link
                    to="/demo"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#35D4C6] hover:text-[#58E5D8] transition-colors"
                  >
                    <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Want a tailored sandbox instead?</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {/* 3 Compact Proof / Routing Tiles */}
              <div className="space-y-3">
                {routingTiles.map((tile) => {
                  const Icon = tile.icon;
                  return (
                    <div
                      key={tile.title}
                      className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#10212A]/85 p-4"
                    >
                      <span className="inline-flex shrink-0 items-center justify-center rounded-lg border border-[#35D4C6]/25 bg-[#35D4C6]/10 p-2.5 text-[#35D4C6]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="vv-public-display text-sm sm:text-[15px] font-semibold text-[#EEF7F9]">
                          {tile.title}
                        </p>
                        <p className="mt-0.5 text-xs sm:text-[13px] text-[#96AAB2]">{tile.body}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </aside>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
