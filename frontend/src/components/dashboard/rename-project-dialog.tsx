"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { fieldA11y, FormField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PROJECT_NAME_MAX, projectNameSchema, type ProjectSummary } from "@/lib/projects";

const renameSchema = z.object({ name: projectNameSchema });

interface RenameProjectDialogProps {
  /** Kept after closing so the content doesn't vanish during the exit animation. */
  project: ProjectSummary | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRename: (project: ProjectSummary, name: string) => void;
}

function RenameForm({ project, onRename, onDone }: {
  project: ProjectSummary;
  onRename: RenameProjectDialogProps["onRename"];
  onDone: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(renameSchema),
    defaultValues: { name: project.name },
    mode: "onChange",
  });

  const onSubmit = handleSubmit(({ name }) => {
    if (name !== project.name) onRename(project, name);
    onDone();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <FormField id="project-name" label="Project name" error={errors.name?.message}>
        <Input
          {...fieldA11y("project-name", errors.name?.message)}
          onFocus={(event) => event.currentTarget.select()}
          maxLength={PROJECT_NAME_MAX + 20}
          className="h-10"
          {...register("name")}
        />
      </FormField>
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" className="h-9">
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" className="h-9">
          Save name
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Rename with inline validation. Saving is optimistic; failures toast with retry. */
export function RenameProjectDialog({ project, open, onOpenChange, onRename }: RenameProjectDialogProps) {
  return (
    <Dialog open={open && project !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-normal">Rename project</DialogTitle>
          <DialogDescription>Give it a name you&apos;ll recognise, like the street or the client.</DialogDescription>
        </DialogHeader>
        {project ? (
          <RenameForm key={project.id} project={project} onRename={onRename} onDone={() => onOpenChange(false)} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
