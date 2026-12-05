import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { AuditSection } from "@/components/marketing/audit-section";
import { ClosingCta } from "@/components/marketing/closing-cta";
import { Features } from "@/components/marketing/features";
import { Hero } from "@/components/marketing/hero";
import type { HeroPhotos } from "@/components/marketing/hero-visual";
import { HowItWorks } from "@/components/marketing/how-it-works";

export const metadata: Metadata = {
  title: { absolute: "Facade · See your home renovated before you spend a rupee" },
  description:
    "Upload a photo of your house, try paint, stone cladding, tiles and railings on the real facade, and get a material and cost estimate in INR you can check line by line.",
};

const publicFile = (relative: string) => fs.existsSync(path.join(process.cwd(), "public", relative));

function heroPhotos(): HeroPhotos | null {
  const before = "samples/hero-before.jpg";
  const after = "samples/hero-after.jpg";
  return publicFile(before) && publicFile(after) ? { before: `/${before}`, after: `/${after}` } : null;
}

export default function LandingPage() {
  return (
    <>
      <Hero showSampleCta={publicFile("samples/house-1.jpg")} photos={heroPhotos()} />
      <HowItWorks />
      <Features />
      <AuditSection />
      <ClosingCta />
    </>
  );
}
