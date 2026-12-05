"use client";

import { ChevronDown, LogOut, UserRound, UserRoundPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/lib/supabase/auth";
import type { SessionUser } from "@/lib/supabase/user";

export function UserMenu({ user, onUpgrade }: { user: SessionUser; onUpgrade: () => void }) {
  const router = useRouter();
  const [confirmGuestSignOut, setConfirmGuestSignOut] = useState(false);
  const label = user.isAnonymous ? "Guest" : (user.email ?? user.displayName ?? "Account");
  const initial = user.isAnonymous ? null : (user.displayName ?? user.email ?? "?").charAt(0).toUpperCase();

  async function handleSignOut() {
    const toastId = toast.loading("Signing out…");
    const result = await signOut();
    if (!result.ok) {
      toast.error(result.message, { id: toastId, action: { label: "Retry", onClick: () => void handleSignOut() } });
      return;
    }
    toast.success("Signed out", { id: toastId });
    router.replace("/");
    router.refresh();
  }

  return (
    <>
      {/* modal={false} so the confirm dialog can open cleanly from a menu item */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-9 max-w-[220px] gap-2 px-1.5 sm:pr-2.5" aria-label={`Account menu, ${label}`}>
            <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border bg-card text-xs font-medium">
              {initial ?? <UserRound className="size-3.5" aria-hidden="true" />}
            </span>
            <span className="hidden truncate text-sm sm:inline">{label}</span>
            <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="grid gap-0.5 px-2 py-1.5">
            <span className="text-xs font-normal text-muted-foreground">
              {user.isAnonymous ? "Browsing as" : "Signed in as"}
            </span>
            <span className="truncate text-sm font-medium">{label}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {user.isAnonymous ? (
            <DropdownMenuItem onSelect={onUpgrade}>
              <UserRoundPlus aria-hidden="true" />
              Create an account
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            onSelect={() => (user.isAnonymous ? setConfirmGuestSignOut(true) : void handleSignOut())}
          >
            <LogOut aria-hidden="true" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmGuestSignOut} onOpenChange={setConfirmGuestSignOut}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl font-normal">Leave guest mode?</AlertDialogTitle>
            <AlertDialogDescription>
              Guest projects can&apos;t be recovered after you sign out. Create an account first to keep them.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-9" onClick={onUpgrade}>
              Create account
            </AlertDialogCancel>
            <AlertDialogAction variant="destructive" className="h-9" onClick={() => void handleSignOut()}>
              Sign out anyway
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
