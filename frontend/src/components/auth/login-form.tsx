"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signInWithEmail } from "@/lib/supabase/auth";
import { loginSchema } from "@/lib/supabase/auth-schemas";
import { AuthOptions } from "./auth-options";
import { fieldA11y, FormAlert, FormField } from "./form-field";
import { PasswordInput } from "./password-input";

interface LoginFormProps {
  nextPath: string;
  googleEnabled: boolean;
  isGuest: boolean;
  initialError: string | null;
}

export function LoginForm({ nextPath, googleEnabled, isGuest, initialError }: LoginFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(initialError);
  const [redirecting, setRedirecting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  });

  const busy = isSubmitting || redirecting;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const result = await signInWithEmail(values);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    setRedirecting(true);
    router.replace(nextPath);
  });

  const signupHref = nextPath === "/dashboard" ? "/signup" : `/signup?next=${encodeURIComponent(nextPath)}`;

  return (
    <div>
      <AuthOptions nextPath={nextPath} googleEnabled={googleEnabled} isGuest={isGuest} />

      {isGuest ? (
        <p className="mb-5 rounded-lg border bg-card px-3 py-2.5 text-[13px] leading-relaxed text-muted-foreground">
          You&apos;re browsing as a guest. Signing in switches accounts; guest projects stay with the
          guest session. To keep them, create an account from your dashboard instead.
        </p>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="grid gap-5" aria-label="Sign in with email">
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

        <FormField id="password" label="Password" error={errors.password?.message}>
          <PasswordInput
            {...fieldA11y("password", errors.password?.message)}
            autoComplete="current-password"
            {...register("password")}
          />
        </FormField>

        <FormAlert message={formError} />

        <Button type="submit" disabled={busy} aria-busy={busy} className="h-11 w-full text-[15px]">
          {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {redirecting ? "Opening your studio…" : isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        New to Facade?{" "}
        <Link
          href={signupHref}
          className="rounded-sm font-medium text-foreground underline underline-offset-4 outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
