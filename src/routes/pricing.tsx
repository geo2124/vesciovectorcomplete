import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  CanonicalPricingGrid,
  FaqSection,
  FinalCtaSection,
} from "@/components/public/command-court-sections";
import { DemoRequestDialog, PublicShell } from "@/components/public/public-shell";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — Vescio Vector" },
      {
        name: "description",
        content:
          "Transparent USD subscription plans for sports academies: Starter, Growth, Pro, and Enterprise.",
      },
      { property: "og:title", content: "Pricing — Vescio Vector" },
      {
        property: "og:description",
        content: "Compare Starter, Growth, Pro, and Enterprise academy tiers in USD.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: PublicPricingPage,
});

function PublicPricingPage() {
  const [demoDialogOpen, setDemoDialogOpen] = useState(false);
  const [demoPlanLabel, setDemoPlanLabel] = useState<string | undefined>(undefined);

  const openDemo = (planLabel?: string) => {
    setDemoPlanLabel(planLabel);
    setDemoDialogOpen(true);
  };

  return (
    <PublicShell activeNav="pricing">
      <main>
        <section className="vv-public-hero-glow border-b border-white/10 py-14 lg:py-16">
          <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8 text-center">
            <div className="mx-auto max-w-3xl space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#35D4C6]/25 bg-[#35D4C6]/10 px-3.5 py-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[#35D4C6] shrink-0"
                  aria-hidden="true"
                />
                <span className="vv-public-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#35D4C6]">
                  Transparent USD Pricing
                </span>
              </div>
              <h1
                className="vv-public-display text-4xl sm:text-5xl font-bold tracking-tight text-[#EEF7F9]"
                style={{ textWrap: "balance" }}
              >
                Predictable pricing built around active athletes and branches.
              </h1>
              <p className="mx-auto max-w-2xl text-base leading-relaxed text-[#96AAB2]">
                Every plan includes isolated multi-tenant security, role-based portals, and live
                quota clarity. Save 20% when billed yearly.
              </p>
            </div>
          </div>
        </section>

        <CanonicalPricingGrid onOpenDemo={openDemo} showSectionHeader={false} />
        <FaqSection />
        <FinalCtaSection onOpenDemo={openDemo} />
      </main>
      <DemoRequestDialog
        open={demoDialogOpen}
        onClose={() => setDemoDialogOpen(false)}
        defaultPlanLabel={demoPlanLabel}
      />
    </PublicShell>
  );
}
