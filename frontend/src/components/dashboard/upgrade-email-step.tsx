"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { fieldA11y, FormAlert, FormField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { upgradeEmailSchema } from "@/lib/supabase/auth-schemas";
import { requestUpgradeEmail } from "@/lib/supabase/upgrade";

export function UpgradeEmailStep({ onSent }: { onSent: (email: string) => void }) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(upgradeEmailSchema),
    defaultValues: { email: "" },
    mode: "onTouched",
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    setFormError(null);
    const result = await requestUpgradeEmail(email, window.location.origin);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    onSent(email);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <p className="text-sm leading-relaxed text-muted-foreground">
        Your projects stay exactly where they are. We&apos;ll email you a link to confirm the
        address, then you&apos;ll choose a password.
      </p>
      <FormField id="upgrade-email" label="Email" error={errors.email?.message}>
        <Input
          {...fieldA11y("upgrade-email", errors.email?.message)}
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          className="h-10"
          {...register("email")}
        />
      </FormField>
      <FormAlert message={formError} />
      <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting} className="h-10 w-full">
        {isSubmitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {isSubmitting ? "Sending link…" : "Send confirmation link"}
      </Button>
    </form>
  );
}
