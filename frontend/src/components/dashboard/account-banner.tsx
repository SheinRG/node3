"use client";

import { KeyRound, UserRound } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import type { SessionUser } from "@/lib/supabase/user";

/**
 * Guests are nudged to create an account; guests who confirmed an email but
 * haven't set a password yet are nudged to finish.
 */
export function AccountBanner({ user, onUpgrade }: { user: SessionUser; onUpgrade: () => void }) {
  const finishing = !user.isAnonymous && user.passwordPending;
  if (!user.isAnonymous && !finishing) return null;

  const Icon = finishing ? KeyRound : UserRound;

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="mb-8 flex flex-col gap-3 rounded-2xl border border-primary/15 bg-terracotta-soft/70 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-card text-primary shadow-soft">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <p className="text-sm leading-relaxed">
          {finishing ? (
            <>
              <span className="font-medium">Almost done.</span> Set a password to finish creating your account.
            </>
          ) : (
            <>
              <span className="font-medium">You are in guest mode.</span> Create an account to keep your projects.
            </>
          )}
        </p>
      </div>
      <Button type="button" onClick={onUpgrade} className="h-9 shrink-0 px-4">
        {finishing ? "Set password" : "Create account"}
      </Button>
    </motion.div>
  );
}
