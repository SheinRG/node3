"use client";

import { Loader2, MailCheck } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { resendSignupEmail } from "@/lib/supabase/auth";

interface CheckEmailProps {
  email: string;
  onUseDifferentEmail: () => void;
}

/** Shown after sign-up when the project requires email confirmation. */
export function CheckEmail({ email, onUseDifferentEmail }: CheckEmailProps) {
  const [sending, setSending] = useState(false);

  async function resend() {
    setSending(true);
    const result = await resendSignupEmail(email, window.location.origin);
    setSending(false);
    if (result.ok) toast.success(`We sent a new link to ${email}.`);
    else toast.error(result.message, { action: { label: "Retry", onClick: () => void resend() } });
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="rounded-2xl border bg-card p-6 shadow-soft sm:p-8"
      role="status"
    >
      <span className="inline-flex size-11 items-center justify-center rounded-xl bg-sage-soft text-sage">
        <MailCheck className="size-5" aria-hidden="true" />
      </span>
      <h1 className="mt-5 font-display text-3xl leading-tight">Check your inbox</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
        We sent a confirmation link to <span className="font-medium break-all text-foreground">{email}</span>.
        Open it on this device to finish creating your account.
      </p>
      <p className="mt-3 text-[13px] text-muted-foreground">
        Nothing there after a minute? Check your spam folder.
      </p>

      <div className="mt-6 grid gap-3">
        <Button type="button" variant="outline" onClick={resend} disabled={sending} className="h-11 w-full">
          {sending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {sending ? "Sending…" : "Resend the link"}
        </Button>
        <Button type="button" variant="ghost" onClick={onUseDifferentEmail} className="h-10 w-full">
          Use a different email
        </Button>
      </div>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already confirmed?{" "}
        <Link href="/login" className="font-medium text-foreground underline underline-offset-4 hover:text-primary">
          Sign in
        </Link>
      </p>
    </motion.div>
  );
}
