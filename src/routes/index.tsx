import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  CanonicalPricingGrid,
  FaqSection,
  FinalCtaSection,
  HeroSection,
  HowItWorksSection,
  ProductStorySection,
  ProofStrip,
  ThreePillarsSection,
} from "@/components/public/command-court-sections";
import { DemoRequestDialog, PublicShell } from "@/components/public/public-shell";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vescio Vector — Sports Academy Operating System" },
      {
        name: "description",
        content:
          "Run your sports academy and develop every player. Schedules, athlete evaluations, multi-branch rosters, and USD tuition billing in one platform.",
      },
      { property: "og:title", content: "Vescio Vector — Sports Academy Operating System" },
      {
        property: "og:description",
        content:
          "Multi-tenant sports academy platform for scheduling, player development, and tuition control.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: PublicLandingPage,
});

function PublicLandingPage() {
  const [demoDialogOpen, setDemoDialogOpen] = useState(false);
  const [demoPlanLabel, setDemoPlanLabel] = useState<string | undefined>(undefined);

  const openDemo = (planLabel?: string) => {
    setDemoPlanLabel(planLabel);
    setDemoDialogOpen(true);
  };

  return (
    <PublicShell activeNav="home" showAnnouncement>
      <main>
        <HeroSection onOpenDemo={openDemo} />
        <ProofStrip />
        <ThreePillarsSection />
        <ProductStorySection onOpenDemo={openDemo} />
        <HowItWorksSection />
        <CanonicalPricingGrid onOpenDemo={openDemo} showSectionHeader />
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
