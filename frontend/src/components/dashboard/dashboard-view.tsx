"use client";

import { Loader2, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useUser } from "@/hooks/use-user";
import { firstName, type SessionUser } from "@/lib/supabase/user";
import { AccountBanner } from "./account-banner";
import { LocalModeBanner, LocalModeChip } from "./local-mode";
import { DashboardShell } from "./dashboard-shell";
import { ProjectGrid } from "./project-grid";
import { UpgradeDialog } from "./upgrade-dialog";
import { useCreateProject } from "./use-create-project";
import { UserMenu } from "./user-menu";

interface DashboardViewProps {
  initialUser: SessionUser;
  hasSample: boolean;
  /** `?upgrade=` from the URL: "1" from /signup as a guest, "password" from the email link. */
  upgradeParam: string | null;
  /** no Supabase: projects live in this browser, no account UI */
  localMode?: boolean;
}

function needsUpgrade(user: SessionUser): boolean {
  return user.isAnonymous || user.passwordPending;
}

export function DashboardView({ initialUser, hasSample, upgradeParam, localMode = false }: DashboardViewProps) {
  const router = useRouter();
  const user = useUser(initialUser);
  const { creating, create } = useCreateProject();
  const [upgradeOpen, setUpgradeOpen] = useState(() => upgradeParam !== null && needsUpgrade(initialUser));

  // Drop the one-shot ?upgrade= param so a refresh doesn't reopen the dialog.
  useEffect(() => {
    if (upgradeParam !== null) router.replace("/dashboard", { scroll: false });
  }, [upgradeParam, router]);

  // Signed out (here or in another tab).
  useEffect(() => {
    if (user === null) router.replace("/");
  }, [user, router]);

  if (!user) return null;

  const name = firstName(user.displayName);

  return (
    <DashboardShell
      actions={localMode ? <LocalModeChip /> : <UserMenu user={user} onUpgrade={() => setUpgradeOpen(true)} />}
    >
      {localMode ? <LocalModeBanner /> : <AccountBanner user={user} onUpgrade={() => setUpgradeOpen(true)} />}

      <section className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-[0.16em] text-primary uppercase">Your studio</p>
          <h1 className="mt-2 truncate font-display text-4xl leading-[1.05] sm:text-5xl">
            Hello {name ?? "there"}.
          </h1>
          <p className="mt-2 text-[15px] text-muted-foreground">
            Facade studies, design variants and estimates, all in one place.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => void create()}
          disabled={creating}
          aria-busy={creating}
          className="h-11 shrink-0 px-5 text-[15px]"
        >
          {creating ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Plus aria-hidden="true" />}
          {creating ? "Creating…" : "New project"}
        </Button>
      </section>

      <ProjectGrid hasSample={hasSample} creating={creating} onCreate={() => void create()} />

      {needsUpgrade(user) || upgradeOpen ? (
        <UpgradeDialog user={user} open={upgradeOpen} onOpenChange={setUpgradeOpen} />
      ) : null}
    </DashboardShell>
  );
}
