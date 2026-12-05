"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { fieldA11y, FormAlert, FormField } from "@/components/auth/form-field";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { setPasswordSchema } from "@/lib/supabase/auth-schemas";
import { NONCE_REQUIRED_CODE, setUpgradePassword } from "@/lib/supabase/upgrade";

export function UpgradePasswordStep({ onDone }: { onDone: () => void }) {
  const [formError, setFormError] = useState<string | null>(null);
  const [needsNonce, setNeedsNonce] = useState(false);
  const [nonce, setNonce] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(setPasswordSchema),
    defaultValues: { password: "", confirm: "" },
    mode: "onTouched",
  });

  const onSubmit = handleSubmit(async ({ password }) => {
    setFormError(null);
    const result = await setUpgradePassword(password, needsNonce ? nonce.trim() : undefined);
    if (result.ok) {
      onDone();
      return;
    }
    if (result.code === NONCE_REQUIRED_CODE) setNeedsNonce(true);
    setFormError(result.message);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <p className="text-sm leading-relaxed text-muted-foreground">
        Email confirmed. Choose a password so you can sign in from any device.
      </p>
      <FormField
        id="upgrade-password"
        label="New password"
        error={errors.password?.message}
        hint="At least 8 characters, with a letter and a number."
      >
        <PasswordInput
          {...fieldA11y("upgrade-password", errors.password?.message)}
          autoComplete="new-password"
          {...register("password")}
        />
      </FormField>
      <FormField id="upgrade-confirm" label="Repeat password" error={errors.confirm?.message}>
        <PasswordInput
          {...fieldA11y("upgrade-confirm", errors.confirm?.message)}
          autoComplete="new-password"
          {...register("confirm")}
        />
      </FormField>
      {needsNonce ? (
        <FormField id="upgrade-nonce" label="Security code from your email">
          <Input
            id="upgrade-nonce"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={nonce}
            onChange={(event) => setNonce(event.target.value)}
            className="tabular h-10 tracking-[0.3em]"
          />
        </FormField>
      ) : null}
      <FormAlert message={formError} />
      <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting} className="h-10 w-full">
        {isSubmitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {isSubmitting ? "Saving…" : "Create my account"}
      </Button>
    </form>
  );
}
