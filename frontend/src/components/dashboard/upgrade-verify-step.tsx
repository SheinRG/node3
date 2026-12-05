"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MailCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { fieldA11y, FormAlert, FormField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { otpSchema } from "@/lib/supabase/auth-schemas";
import { checkUpgradeVerified, resendUpgradeEmail, verifyUpgradeCode } from "@/lib/supabase/upgrade";

interface VerifyStepProps {
  email: string;
  onVerified: () => void;
  onChangeEmail: () => void;
}

export function UpgradeVerifyStep({ email, onVerified, onChangeEmail }: VerifyStepProps) {
  const [message, setMessage] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const onVerifiedRef = useRef(onVerified);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(otpSchema), defaultValues: { code: "" } });

  useEffect(() => {
    onVerifiedRef.current = onVerified;
  }, [onVerified]);

  // Opening the link in another tab confirms the email; re-check when the user comes back.
  useEffect(() => {
    async function silentCheck() {
      const result = await checkUpgradeVerified();
      if (result.ok && result.data) onVerifiedRef.current();
    }
    window.addEventListener("focus", silentCheck);
    return () => window.removeEventListener("focus", silentCheck);
  }, []);

  async function confirmedViaLink() {
    setChecking(true);
    setMessage(null);
    const result = await checkUpgradeVerified();
    setChecking(false);
    if (!result.ok) setMessage(result.message);
    else if (result.data) onVerified();
    else setMessage("We haven't seen the confirmation yet. Open the link in the email, then try again.");
  }

  const submitCode = handleSubmit(async ({ code }) => {
    setMessage(null);
    const result = await verifyUpgradeCode(email, code);
    if (result.ok) onVerified();
    else setMessage(result.message);
  });

  async function resend() {
    setResending(true);
    const result = await resendUpgradeEmail(email);
    setResending(false);
    if (result.ok) toast.success(`We sent a new link to ${email}.`);
    else toast.error(result.message);
  }

  return (
    <div className="grid gap-5">
      <div className="flex items-start gap-3 rounded-xl border bg-background px-4 py-3.5">
        <MailCheck className="mt-0.5 size-5 shrink-0 text-sage" aria-hidden="true" />
        <p className="text-sm leading-relaxed text-muted-foreground">
          We sent a confirmation link to <span className="font-medium break-all text-foreground">{email}</span>.
          Open it, then come back to this tab.
        </p>
      </div>

      <Button type="button" onClick={confirmedViaLink} disabled={checking} className="h-10 w-full">
        {checking ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {checking ? "Checking…" : "I've confirmed my email"}
      </Button>

      <form onSubmit={submitCode} noValidate className="grid gap-3">
        <FormField id="upgrade-code" label="Or enter the 6-digit code from the email" error={errors.code?.message}>
          <div className="flex gap-2">
            <Input
              {...fieldA11y("upgrade-code", errors.code?.message)}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              className="tabular h-10 tracking-[0.3em]"
              {...register("code")}
            />
            <Button type="submit" variant="outline" disabled={isSubmitting} className="h-10 shrink-0 px-4">
              {isSubmitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              Verify
            </Button>
          </div>
        </FormField>
      </form>

      <FormAlert message={message} />

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Button type="button" variant="link" onClick={resend} disabled={resending} className="h-auto px-0">
          {resending ? "Sending…" : "Resend the link"}
        </Button>
        <Button type="button" variant="link" onClick={onChangeEmail} className="h-auto px-0 text-muted-foreground">
          Use a different email
        </Button>
      </div>
    </div>
  );
}
