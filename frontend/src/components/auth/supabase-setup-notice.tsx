import { ArrowLeft, ArrowRight, MonitorSmartphone } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STEPS = [
  <>
    Create a free project at{" "}
    <a
      href="https://supabase.com/dashboard"
      target="_blank"
      rel="noreferrer"
      className="font-medium text-foreground underline underline-offset-3 hover:text-primary"
    >
      supabase.com
    </a>{" "}
    and run the SQL migration.
  </>,
  <>
    Copy the project URL and anon (publishable) key into <code className="font-mono text-[13px]">frontend/.env.local</code>.
  </>,
  <>Restart the dev server so Next.js picks up the new variables.</>,
];

/**
 * Shown instead of the auth forms when Supabase isn't configured. The app
 * still works in local demo mode, so the main action is to carry on.
 */
export function SupabaseSetupNotice({ className }: { className?: string }) {
  return (
    <section
      aria-labelledby="setup-title"
      className={cn("rounded-2xl border bg-card p-6 shadow-soft sm:p-8", className)}
    >
      <span className="inline-flex size-10 items-center justify-center rounded-xl bg-terracotta-soft text-primary">
        <MonitorSmartphone className="size-5" aria-hidden="true" />
      </span>
      <h1 id="setup-title" className="mt-5 font-display text-3xl leading-tight">
        No account needed in demo mode
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        This copy of Facade runs without a database, so your projects and photos are saved privately in
        this browser. Everything else works the same: regions, scale, materials, estimate and the PDF report.
      </p>
      <Button asChild className="mt-6 h-11 w-full text-[15px]">
        <Link href="/dashboard">
          Continue to your projects
          <ArrowRight aria-hidden="true" />
        </Link>
      </Button>
      <p className="mt-8 text-sm font-medium text-foreground">To turn on accounts and cloud saving</p>
      <ol className="mt-3 grid gap-3">
        {STEPS.map((step, index) => (
          <li key={index} className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
            <span className="tabular mt-px inline-flex size-6 shrink-0 items-center justify-center rounded-full border bg-background text-xs font-medium text-foreground">
              {index + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>

      <pre className="mt-6 overflow-x-auto rounded-lg border bg-background px-4 py-3 font-mono text-[12.5px] leading-relaxed text-foreground">
        {"NEXT_PUBLIC_SUPABASE_URL=https://xyz.supabase.co\nNEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_..."}
      </pre>

      <Button asChild variant="ghost" className="mt-4 h-10">
        <Link href="/">
          <ArrowLeft aria-hidden="true" />
          Back to home
        </Link>
      </Button>
    </section>
  );
}
