"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { ErrorState } from "./error-state";

/** Supabase couldn't be reached while loading the dashboard. Retry re-runs the server render. */
export function DashboardUnavailable({
  message = "We couldn't reach the server to load your account. Check your connection and try again.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <ErrorState
      title="Your studio is temporarily out of reach"
      message={message}
      retrying={pending}
      onRetry={() => startTransition(() => (onRetry ? onRetry() : router.refresh()))}
    />
  );
}
