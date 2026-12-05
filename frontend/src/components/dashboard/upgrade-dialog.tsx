"use client";

import { CircleCheck } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SessionUser } from "@/lib/supabase/user";
import { UpgradeEmailStep } from "./upgrade-email-step";
import { UpgradePasswordStep } from "./upgrade-password-step";
import { UpgradeVerifyStep } from "./upgrade-verify-step";

type Step = "email" | "verify" | "password" | "done";

const COPY: Record<Step, { title: string; description: string }> = {
  email: { title: "Keep your projects", description: "Turn this guest session into a free account." },
  verify: { title: "Confirm your email", description: "One click in your inbox and you're nearly there." },
  password: { title: "Choose a password", description: "Last step: secure your new account." },
  done: { title: "Your account is ready", description: "Every project you made as a guest is saved." },
};

export function initialUpgradeStep(user: SessionUser): Step {
  if (!user.isAnonymous) return user.passwordPending ? "password" : "done";
  return user.pendingEmail ? "verify" : "email";
}

/** Steps live in this child so they reset each time the dialog opens. */
function UpgradeFlow({ user }: { user: SessionUser }) {
  const [step, setStep] = useState<Step>(() => initialUpgradeStep(user));
  const [email, setEmail] = useState(user.pendingEmail ?? user.email ?? "");

  return (
    <>
      <DialogHeader>
        <p className="tabular text-xs font-medium tracking-[0.16em] text-primary uppercase">
          {step === "done" ? "Done" : `Step ${["email", "verify", "password"].indexOf(step) + 1} of 3`}
        </p>
        <DialogTitle className="font-display text-3xl leading-tight font-normal">{COPY[step].title}</DialogTitle>
        <DialogDescription>{COPY[step].description}</DialogDescription>
      </DialogHeader>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          {step === "email" ? (
            <UpgradeEmailStep
              onSent={(value) => {
                setEmail(value);
                setStep("verify");
              }}
            />
          ) : null}
          {step === "verify" ? (
            <UpgradeVerifyStep email={email} onVerified={() => setStep("password")} onChangeEmail={() => setStep("email")} />
          ) : null}
          {step === "password" ? <UpgradePasswordStep onDone={() => setStep("done")} /> : null}
          {step === "done" ? (
            <div className="grid gap-5">
              <div className="flex items-start gap-3 rounded-xl border border-sage/20 bg-sage-soft px-4 py-3.5 text-sm text-sage">
                <CircleCheck className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                <p>
                  You can now sign in{email ? <> with <span className="font-medium break-all">{email}</span></> : null} from
                  any device.
                </p>
              </div>
              <DialogClose asChild>
                <Button type="button" className="h-10 w-full">
                  Back to my projects
                </Button>
              </DialogClose>
            </div>
          ) : null}
        </motion.div>
      </AnimatePresence>
    </>
  );
}

interface UpgradeDialogProps {
  user: SessionUser;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Guest -> permanent account (see lib/supabase/upgrade.ts for the Supabase flow). */
export function UpgradeDialog({ user, open, onOpenChange }: UpgradeDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-6 p-6 sm:max-w-md">
        <UpgradeFlow user={user} />
      </DialogContent>
    </Dialog>
  );
}
