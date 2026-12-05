import { ArrowLeft, DatabaseZap } from "lucide-react";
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
 * Shown instead of auth forms and the dashboard when the Supabase env vars
 * are missing. A setup step, not an error, so the tone stays calm.
 */
export function SupabaseSetupNotice({ className }: { className?: string }) {
  return (
    <section
      aria-labelledby="setup-title"
      className={cn("rounded-2xl border bg-card p-6 shadow-soft sm:p-8", className)}
    >
      <span className="inline-flex size-10 items-center justify-center rounded-xl bg-terracotta-soft text-primary">
        <DatabaseZap className="size-5" aria-hidden="true" />
      </span>
      <h1 id="setup-title" className="mt-5 font-display text-3xl leading-tight">
        Connect Supabase to continue
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Accounts and saved projects use Supabase, and it isn&apos;t configured yet. Add{" "}
        <code className="font-mono text-[13px] text-foreground">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
        <code className="font-mono text-[13px] text-foreground">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
        <code className="font-mono text-[13px] text-foreground">.env.local</code>.
      </p>

      <ol className="mt-6 grid gap-3">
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

      <Button asChild variant="outline" className="mt-6 h-10">
        <Link href="/">
          <ArrowLeft aria-hidden="true" />
          Back to home
        </Link>
      </Button>
    </section>
  );
}
