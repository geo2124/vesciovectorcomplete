import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Menu, X } from "lucide-react";
import { useEffect, useState, type FormEvent, type MouseEvent, type ReactNode } from "react";
import { isDemoMode } from "@/lib/demo-config";

export type PublicNavKey = "home" | "pricing" | "login" | "contact" | "demo";

interface PublicShellProps {
  children: ReactNode;
  activeNav?: PublicNavKey;
  showAnnouncement?: boolean;
  onOpenDemoModal?: () => void;
}

export function PublicShell({ children, activeNav = "home", onOpenDemoModal }: PublicShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [internalDemoOpen, setInternalDemoOpen] = useState(false);
  const demoActive = isDemoMode();
  const location = useLocation();
  const navigate = useNavigate();

  const handleHashNav = (event: MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    setMobileMenuOpen(false);
    if (location.pathname === "/") {
      event.preventDefault();
      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        window.history.replaceState(null, "", `/#${sectionId}`);
      } else {
        window.location.hash = sectionId;
      }
      return;
    }
    event.preventDefault();
    void navigate({ to: "/", hash: sectionId });
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div
      data-zone="public"
      className="vv-public min-h-screen flex flex-col bg-[#09161C] text-[#EEF7F9] antialiased selection:bg-[#35D4C6]/30 selection:text-[#EEF7F9]"
    >
      <header className="sticky top-0 z-50 w-full">
        {/* Top Utility Row — account & conversion actions aligned right */}
        <div className="hidden md:block h-11 border-b border-white/10 bg-[#071217]/95 backdrop-blur-md">
          <div className="mx-auto flex h-full max-w-7xl items-center justify-end gap-5 px-4 sm:px-6 lg:px-8">
            <Link
              to="/login"
              className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6] rounded ${
                activeNav === "login" ? "text-[#35D4C6]" : "text-slate-300 hover:text-white"
              }`}
            >
              Sign In
            </Link>

            {demoActive ? (
              <Link
                to="/app"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#35D4C6] hover:bg-[#2ec2b5] px-4 py-1.5 text-sm font-semibold text-[#09161C] shadow-[0_0_16px_rgba(53,212,198,0.28)] transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6]"
              >
                <span>Enter Interactive Demo</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                to="/demo"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#35D4C6] hover:bg-[#2ec2b5] px-4 py-1.5 text-sm font-semibold text-[#09161C] shadow-[0_0_16px_rgba(53,212,198,0.28)] transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6]"
              >
                <span>Start Free Trial</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>

        {/* Main Navigation Row */}
        <div className="h-16 border-b border-white/10 bg-[#09161C]/90 backdrop-blur-md">
          <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center gap-3 text-white hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D4C6] rounded-md"
            >
              <img
                src="/assets/vector-runner.png"
                alt="Vescio Vector"
                referrerPolicy="no-referrer"
                className="h-7 w-7 object-contain brightness-110 contrast-110"
              />
              <span className="vv-public-display text-base font-bold uppercase tracking-[0.14em] text-white">
                Vescio Vector
              </span>
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
            >
              <a
                href="/#platform"
                onClick={(e) => handleHashNav(e, "platform")}
                className="hover:text-[#35D4C6] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#35D4C6] rounded"
              >
                Platform
              </a>
              <a
                href="/#how-it-works"
                onClick={(e) => handleHashNav(e, "how-it-works")}
                className="hover:text-[#35D4C6] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#35D4C6] rounded"
              >
                How It Works
              </a>
              <Link
                to="/pricing"
                className={`transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#35D4C6] rounded ${
                  activeNav === "pricing" ? "text-[#35D4C6] font-semibold" : "hover:text-[#35D4C6]"
                }`}
              >
                Pricing
              </Link>
              <a
                href="/#faq"
                onClick={(e) => handleHashNav(e, "faq")}
                className="hover:text-[#35D4C6] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#35D4C6] rounded"
              >
                FAQ
              </a>
              <Link
                to="/contact"
                className={`transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#35D4C6] rounded ${
                  activeNav === "contact" ? "text-[#35D4C6] font-semibold" : "hover:text-[#35D4C6]"
                }`}
              >
                Contact
              </Link>
            </nav>

            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#10212A] text-white hover:border-[#35D4C6]/60 transition-colors cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-Down Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-white/10 bg-[#071217]/98 backdrop-blur-md px-4 sm:px-6 py-4 space-y-4">
            <nav
              aria-label="Mobile navigation"
              className="flex flex-col space-y-1 text-sm font-medium text-slate-200"
            >
              <a
                href="/#platform"
                onClick={(e) => handleHashNav(e, "platform")}
                className="rounded-lg px-3 py-2.5 hover:bg-[#10212A] hover:text-[#35D4C6] transition-colors"
              >
                Platform
              </a>
              <a
                href="/#how-it-works"
                onClick={(e) => handleHashNav(e, "how-it-works")}
                className="rounded-lg px-3 py-2.5 hover:bg-[#10212A] hover:text-[#35D4C6] transition-colors"
              >
                How It Works
              </a>
              <Link
                to="/pricing"
                onClick={() => setMobileMenuOpen(false)}
                className={`rounded-lg px-3 py-2.5 hover:bg-[#10212A] transition-colors ${
                  activeNav === "pricing" ? "text-[#35D4C6] font-semibold" : "hover:text-[#35D4C6]"
                }`}
              >
                Pricing
              </Link>
              <a
                href="/#faq"
                onClick={(e) => handleHashNav(e, "faq")}
                className="rounded-lg px-3 py-2.5 hover:bg-[#10212A] hover:text-[#35D4C6] transition-colors"
              >
                FAQ
              </a>
              <Link
                to="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className={`rounded-lg px-3 py-2.5 hover:bg-[#10212A] transition-colors ${
                  activeNav === "contact" ? "text-[#35D4C6] font-semibold" : "hover:text-[#35D4C6]"
                }`}
              >
                Contact
              </Link>
            </nav>

            <div className="flex flex-col gap-2.5 pt-3 border-t border-white/10">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex w-full items-center justify-center rounded-lg border border-white/15 bg-[#10212A] px-4 py-2.5 text-sm font-semibold text-white hover:border-[#35D4C6]/50 transition-colors"
              >
                Sign In
              </Link>

              {demoActive ? (
                <Link
                  to="/app"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#35D4C6] hover:bg-[#2ec2b5] px-4 py-2.5 text-sm font-semibold text-[#09161C] shadow-[0_0_16px_rgba(53,212,198,0.28)] transition-colors"
                >
                  <span>Enter Interactive Demo</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  to="/demo"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#35D4C6] hover:bg-[#2ec2b5] px-4 py-2.5 text-sm font-semibold text-[#09161C] shadow-[0_0_16px_rgba(53,212,198,0.28)] transition-colors"
                >
                  <span>Start Free Trial</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <div className="flex-1 flex flex-col">{children}</div>

      <footer className="border-t border-white/10 bg-[#09161C] pt-14 pb-8">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-5 space-y-4">
              <Link to="/" className="inline-flex items-center gap-3">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#10212A] p-1.5">
                  <img
                    src="/assets/vector-runner.png"
                    alt="Vescio Vector"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                </span>
                <span className="vv-public-display text-base font-bold uppercase tracking-[0.14em] text-[#EEF7F9]">
                  Vescio Vector
                </span>
              </Link>
              <p className="max-w-sm text-sm leading-relaxed text-[#96AAB2]">
                Build better systems around every player. Operations, coaching evaluations, and
                tuition clarity engineered for modern sports academies.
              </p>
            </div>

            <div className="md:col-span-3 space-y-3.5">
              <p className="vv-public-mono text-xs font-medium uppercase tracking-[0.16em] text-[#7D9AA4]">
                Explore
              </p>
              <ul className="space-y-2.5 text-sm text-[#A9C2CA]">
                <li>
                  <a href="/#platform" className="hover:text-[#35D4C6] transition-colors">
                    Platform Pillars
                  </a>
                </li>
                <li>
                  <a href="/#how-it-works" className="hover:text-[#35D4C6] transition-colors">
                    How It Works
                  </a>
                </li>
                <li>
                  <Link to="/pricing" className="hover:text-[#35D4C6] transition-colors">
                    Pricing &amp; Plans
                  </Link>
                </li>
                <li>
                  <a href="/#faq" className="hover:text-[#35D4C6] transition-colors">
                    FAQ
                  </a>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-[#35D4C6] transition-colors">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-3.5">
              <p className="vv-public-mono text-xs font-medium uppercase tracking-[0.16em] text-[#7D9AA4]">
                Academy Access
              </p>
              <ul className="space-y-2.5 text-sm text-[#A9C2CA]">
                <li>
                  <Link to="/login" className="hover:text-[#35D4C6] transition-colors">
                    Sign In to Workspace
                  </Link>
                </li>
                <li>
                  <Link to="/app" className="hover:text-[#35D4C6] transition-colors">
                    Open Academy Workspace
                  </Link>
                </li>
                <li>
                  <Link
                    to="/demo"
                    search={{ tier: "enterprise" }}
                    className="hover:text-[#35D4C6] transition-colors"
                  >
                    Enterprise Multi-Branch Onboarding
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#96AAB2]">
            <p>© 2026 Vescio Vector. All rights reserved.</p>
            <p className="vv-public-mono text-[#7D9AA4]">
              Multi-tenant sports academy platform • USD billing
            </p>
          </div>
        </div>
      </footer>

      {!onOpenDemoModal && (
        <DemoRequestDialog open={internalDemoOpen} onClose={() => setInternalDemoOpen(false)} />
      )}
    </div>
  );
}

interface DemoRequestDialogProps {
  open: boolean;
  onClose: () => void;
  defaultPlanLabel?: string;
}

export function DemoRequestDialog({ open, onClose, defaultPlanLabel }: DemoRequestDialogProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [academySize, setAcademySize] = useState("150-400");
  const [submitted, setSubmitted] = useState(false);
  const demoActive = isDemoMode();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setSubmitted(true);
  };

  const handleClose = () => {
    setSubmitted(false);
    setName("");
    setEmail("");
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040B0E]/80 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#2B4149] bg-[#10212A] p-6 sm:p-7 text-[#EEF7F9] shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="vv-public-mono text-xs uppercase tracking-wider text-[#35D4C6]">
              {defaultPlanLabel ? `${defaultPlanLabel} Walkthrough` : "Guided Walkthrough"}
            </p>
            <h2
              id="demo-dialog-title"
              className="vv-public-display text-xl font-bold tracking-tight text-[#EEF7F9]"
            >
              Book an academy walkthrough
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#283F48] bg-[#142831] text-[#A9C2CA] hover:text-[#EEF7F9] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submitted ? (
          <div className="mt-6 space-y-5">
            <div className="rounded-xl border border-[#35D4C6]/35 bg-[#0D242C] p-4 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-[#35D4C6] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#EEF7F9]">Walkthrough request noted</p>
                <p className="text-xs leading-relaxed text-[#A9C2CA]">
                  Thank you, <span className="text-[#EEF7F9] font-medium">{name}</span>. Our
                  onboarding team will reach out to{" "}
                  <span className="vv-public-mono text-[#EEF7F9]">{email}</span> with a tailored
                  academy setup session.
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              {demoActive ? (
                <Link
                  to="/app"
                  onClick={handleClose}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#35D4C6] px-4 py-2.5 text-sm font-bold text-[#052124] hover:bg-[#58E5D8] transition-colors"
                >
                  <span>Enter Interactive Demo</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link
                  to="/login"
                  onClick={handleClose}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#35D4C6] px-4 py-2.5 text-sm font-bold text-[#052124] hover:bg-[#58E5D8] transition-colors"
                >
                  <span>Sign In</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg border border-[#2B4149] bg-[#142831] px-4 py-2.5 text-sm font-semibold text-[#EEF7F9] hover:bg-[#19323D] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <p className="text-sm leading-relaxed text-[#A9C2CA]">
              See how directors, coaches, and billing staff run schedules, athlete evaluations, and
              tuition from one shared academy workspace.
            </p>

            <div className="space-y-1.5">
              <label htmlFor="demo-name" className="block text-xs font-medium text-[#C5D8DE]">
                Your name
              </label>
              <input
                id="demo-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Ellis"
                className="w-full rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3.5 py-2.5 text-sm text-[#EEF7F9] placeholder:text-[#68858F] focus:border-[#35D4C6] focus:outline-none focus:ring-2 focus:ring-[#35D4C6]/25"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="demo-email" className="block text-xs font-medium text-[#C5D8DE]">
                Work email
              </label>
              <input
                id="demo-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="director@academy.com"
                className="w-full rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3.5 py-2.5 text-sm text-[#EEF7F9] placeholder:text-[#68858F] focus:border-[#35D4C6] focus:outline-none focus:ring-2 focus:ring-[#35D4C6]/25"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="demo-size" className="block text-xs font-medium text-[#C5D8DE]">
                Active athletes across branches
              </label>
              <select
                id="demo-size"
                value={academySize}
                onChange={(e) => setAcademySize(e.target.value)}
                className="w-full rounded-lg border border-[#2B4149] bg-[#0B1B22] px-3.5 py-2.5 text-sm text-[#EEF7F9] focus:border-[#35D4C6] focus:outline-none focus:ring-2 focus:ring-[#35D4C6]/25"
              >
                <option value="up-to-150">Up to 150 athletes (Starter)</option>
                <option value="150-400">150 – 400 athletes (Growth)</option>
                <option value="400-1000">400 – 1,000 athletes (Pro)</option>
                <option value="1000-plus">1,000+ athletes / Multi-region (Enterprise)</option>
              </select>
            </div>

            <div className="pt-1 flex flex-col gap-2.5">
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#35D4C6] px-4 py-2.5 text-sm font-bold text-[#052124] hover:bg-[#58E5D8] transition-colors cursor-pointer"
              >
                <span>Request Walkthrough</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              {demoActive && (
                <Link
                  to="/app"
                  onClick={handleClose}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#2B4149] bg-[#142831] px-4 py-2.5 text-sm font-semibold text-[#EEF7F9] hover:border-[#35D4C6]/60 transition-colors"
                >
                  <span>Or enter Interactive Demo immediately</span>
                </Link>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
