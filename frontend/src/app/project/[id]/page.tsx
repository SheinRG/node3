import type { Metadata } from "next";
import { EditorRoot } from "@/components/editor/editor-root";
import { isSampleId } from "@/lib/editor/samples";

export const metadata: Metadata = {
  title: "Editor",
};

export default async function ProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const sample = isSampleId(query.sample) ? query.sample : null;
  return <EditorRoot projectId={id} sample={sample} />;
}
