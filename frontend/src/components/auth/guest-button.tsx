"use client";

import { ArrowRight, Loader2, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { continueAsGuest } from "@/lib/supabase/auth";

interface GuestButtonProps {
  nextPath: string;
  /** Already browsing as a guest: link back instead of creating a second guest. */
  isGuest?: boolean;
  disabled?: boolean;
}

export function GuestButton({ nextPath, isGuest = false, disabled = false }: GuestButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  if (isGuest) {
    return (
      <Button asChild variant="outline" className="h-11 w-full justify-between bg-card px-4 text-[15px]">
        <Link href="/dashboard">
          <span className="inline-flex items-center gap-2.5">
            <UserRound aria-hidden="true" />
            Back to your guest studio
          </span>
          <ArrowRight aria-hidden="true" />
        </Link>
      </Button>
    );
  }

  async function handleClick() {
    setPending(true);
    const result = await continueAsGuest();
    if (!result.ok) {
      setPending(false);
      toast.error(result.message, {
        action: { label: "Retry", onClick: () => void handleClick() },
      });
      return;
    }
    router.replace(nextPath);
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={handleClick}
      disabled={pending || disabled}
      aria-busy={pending}
      className="h-11 w-full justify-between bg-card px-4 text-[15px] shadow-soft"
    >
      <span className="inline-flex items-center gap-2.5">
        {pending ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <UserRound aria-hidden="true" />
        )}
        {pending ? "Opening your studio…" : "Continue as guest"}
      </span>
      <span className="inline-flex items-center gap-2 text-xs font-normal text-muted-foreground">
        No sign-up
        <ArrowRight className="text-foreground" aria-hidden="true" />
      </span>
    </Button>
  );
}
