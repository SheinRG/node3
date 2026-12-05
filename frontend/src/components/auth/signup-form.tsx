"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signUpWithEmail } from "@/lib/supabase/auth";
import { signupSchema } from "@/lib/supabase/auth-schemas";
import { AuthHeading, AuthOptions } from "./auth-options";
import { CheckEmail } from "./check-email";
import { fieldA11y, FormAlert, FormField } from "./form-field";
import { PasswordInput } from "./password-input";

interface SignupFormProps {
  nextPath: string;
  googleEnabled: boolean;
}

export function SignupForm({ nextPath, googleEnabled }: SignupFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: "", email: "", password: "" },
    mode: "onTouched",
  });

  const busy = isSubmitting || redirecting;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const result = await signUpWithEmail(values, window.location.origin);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    if (result.data.needsConfirmation) {
      setConfirmEmail(values.email);
      return;
    }
    setRedirecting(true);
    router.replace(nextPath);
  });

  if (confirmEmail) {
    return <CheckEmail email={confirmEmail} onUseDifferentEmail={() => setConfirmEmail(null)} />;
  }

  const loginHref = nextPath === "/dashboard" ? "/login" : `/login?next=${encodeURIComponent(nextPath)}`;

  return (
    <div>
      <AuthHeading
        eyebrow="Start free"
        title="Create your studio"
        description="Save every facade study, design variant and estimate to your account."
      />
      <AuthOptions nextPath={nextPath} googleEnabled={googleEnabled} />

      <form onSubmit={onSubmit} noValidate className="grid gap-5" aria-label="Create an account with email">
        <FormField
          id="name"
          label="Your name"
          error={errors.name?.message}
          action={<span className="text-xs text-muted-foreground">Optional</span>}
        >
          <Input
            {...fieldA11y("name", errors.name?.message)}
            autoComplete="name"
            placeholder="Asha Menon"
            className="h-11"
            {...register("name")}
          />
        </FormField>

        <FormField id="email" label="Email" error={errors.email?.message}>
          <Input
            {...fieldA11y("email", errors.email?.message)}
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            className="h-11"
            {...register("email")}
          />
        </FormField>

        <FormField
          id="password"
          label="Password"
          error={errors.password?.message}
          hint="At least 8 characters, with a letter and a number."
        >
          <PasswordInput
            {...fieldA11y("password", errors.password?.message)}
            autoComplete="new-password"
            {...register("password")}
          />
        </FormField>

        <FormAlert message={formError} />

        <Button type="submit" disabled={busy} aria-busy={busy} className="h-11 w-full text-[15px]">
          {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {redirecting ? "Opening your studio…" : isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={loginHref}
          className="rounded-sm font-medium text-foreground underline underline-offset-4 outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
