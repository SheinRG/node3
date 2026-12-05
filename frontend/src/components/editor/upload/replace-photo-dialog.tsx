"use client";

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

interface ReplacePhotoDialogProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Replacing the photo invalidates every mask and measurement drawn on the old one. */
export function ReplacePhotoDialog({ open, onConfirm, onCancel }: ReplacePhotoDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Replace the photo?</AlertDialogTitle>
          <AlertDialogDescription>
            Regions, perspective and the reference scale are drawn on the current photo, so they
            will be cleared once the new photo is saved. Material choices on those regions go too.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep current photo</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            Replace photo
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
