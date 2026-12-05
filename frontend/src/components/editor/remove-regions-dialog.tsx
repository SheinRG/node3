"use client";

import { useState } from "react";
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
import { useEditorStore } from "@/stores/editor-store";

/** Confirms removing several regions at once (store.requestRemoveRegions). */
export function RemoveRegionsDialog() {
  const pending = useEditorStore((s) => s.pendingRegionRemoval);
  const confirm = useEditorStore((s) => s.confirmRegionRemoval);
  const cancel = useEditorStore((s) => s.cancelRegionRemoval);
  // Remember the count so the title doesn't change while the dialog animates out.
  const [count, setCount] = useState(0);
  if (pending && pending.length !== count) setCount(pending.length);

  return (
    <AlertDialog open={pending !== null} onOpenChange={(open) => !open && cancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {count} regions?</AlertDialogTitle>
          <AlertDialogDescription>
            Their materials are removed from every design too. You can undo this afterwards.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep them</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={confirm}>
            Remove regions
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
