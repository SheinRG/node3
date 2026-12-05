"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { createProject, projectErrorMessage } from "@/lib/projects";

/** Creates a blank project and opens it in the editor. */
export function useCreateProject() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);

  async function create() {
    setCreating(true);
    try {
      const project = await createProject();
      // Stay in the "creating" state until the editor route takes over.
      router.push(`/project/${project.id}`);
    } catch (error) {
      setCreating(false);
      toast.error(projectErrorMessage(error), {
        action: { label: "Retry", onClick: () => void create() },
      });
    }
  }

  return { creating, create };
}
