"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  createSignedUrls,
  deleteProject,
  duplicateProject,
  duplicateProjectName,
  listProjects,
  projectCoverPath,
  projectErrorMessage,
  projectSummarySchema,
  renameProject,
  type ProjectSummary,
} from "@/lib/projects";

export type ProjectListState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; projects: ProjectSummary[]; loadedAt: number };

const byUpdatedDesc = (a: ProjectSummary, b: ProjectSummary) =>
  Date.parse(b.updated_at) - Date.parse(a.updated_at);

/** Never throws: failures become an error state with a friendly message. */
async function loadProjectList(): Promise<ProjectListState> {
  try {
    return { status: "ready", projects: await listProjects(), loadedAt: Date.now() };
  } catch (error) {
    return { status: "error", message: projectErrorMessage(error) };
  }
}

/** Dashboard project list with optimistic rename / duplicate / delete. */
export function useProjectList() {
  const [state, setState] = useState<ProjectListState>({ status: "loading" });
  const [covers, setCovers] = useState<Record<string, string>>({});
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(() => new Set());
  const requestedCovers = useRef(new Set<string>());

  const [loadToken, setLoadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadProjectList().then((next) => {
      if (!cancelled) setState(next);
    });
    return () => {
      cancelled = true;
    };
  }, [loadToken]);

  // Sign any cover images we don't have a URL for yet, in one batch.
  useEffect(() => {
    if (state.status !== "ready") return;
    const missing = state.projects
      .map(projectCoverPath)
      .filter((path): path is string => path !== null && !requestedCovers.current.has(path));
    if (missing.length === 0) return;
    missing.forEach((path) => requestedCovers.current.add(path));
    createSignedUrls(missing)
      .then((urls) => setCovers((prev) => ({ ...prev, ...urls })))
      .catch(() => missing.forEach((path) => requestedCovers.current.delete(path)));
  }, [state]);

  const reload = useCallback(() => {
    setState({ status: "loading" });
    setLoadToken((token) => token + 1);
  }, []);

  const update = useCallback((change: (projects: ProjectSummary[]) => ProjectSummary[]) => {
    setState((s) => (s.status === "ready" ? { ...s, projects: change(s.projects) } : s));
  }, []);

  const setPending = useCallback((id: string, pending: boolean) => {
    setPendingIds((prev) => {
      const next = new Set(prev);
      if (pending) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  async function rename(project: ProjectSummary, name: string) {
    update((list) => list.map((p) => (p.id === project.id ? { ...p, name } : p)));
    try {
      const row = await renameProject(project.id, name);
      update((list) => list.map((p) => (p.id === row.id ? { ...p, name: row.name } : p)));
      toast.success("Project renamed");
    } catch (error) {
      update((list) => list.map((p) => (p.id === project.id ? { ...p, name: project.name } : p)));
      toast.error(projectErrorMessage(error), {
        action: { label: "Retry", onClick: () => void rename(project, name) },
      });
    }
  }

  async function duplicate(project: ProjectSummary) {
    const tempId = `pending-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const placeholder = { ...project, id: tempId, name: duplicateProjectName(project.name), updated_at: now };
    update((list) => [placeholder, ...list]);
    setPending(tempId, true);
    try {
      const row = projectSummarySchema.parse(await duplicateProject(project.id));
      update((list) => list.map((p) => (p.id === tempId ? row : p)));
      toast.success(`Duplicated as “${row.name}”`);
    } catch (error) {
      update((list) => list.filter((p) => p.id !== tempId));
      toast.error(projectErrorMessage(error), {
        action: { label: "Retry", onClick: () => void duplicate(project) },
      });
    } finally {
      setPending(tempId, false);
    }
  }

  async function remove(project: ProjectSummary) {
    update((list) => list.filter((p) => p.id !== project.id));
    try {
      await deleteProject(project.id);
      toast.success(`Deleted “${project.name}”`);
    } catch (error) {
      update((list) => [...list.filter((p) => p.id !== project.id), project].sort(byUpdatedDesc));
      toast.error(projectErrorMessage(error), {
        action: { label: "Retry", onClick: () => void remove(project) },
      });
    }
  }

  return { state, covers, pendingIds, reload, rename, duplicate, remove };
}
