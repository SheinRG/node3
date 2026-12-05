"use client";

import { ArrowLeft, FileQuestionMark, RotateCw, TriangleExclamationPoint } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand/wordmark";
import { Button } from "@/components/ui/button";

function StateLayout({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-blueprint">
      <header className="flex h-14 items-center border-b bg-card/80 px-4 backdrop-blur">
        <Wordmark href="/dashboard" />
      </header>
      <main className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border bg-card p-8 text-center shadow-lifted">
          <span
            aria-hidden="true"
            className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-terracotta-soft text-primary"
          >
            {icon}
          </span>
          <h1 className="mt-4 font-display text-3xl">{title}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}

function BackToProjects({ variant = "outline" }: { variant?: "outline" | "default" }) {
  return (
    <Button asChild variant={variant} size="lg">
      <Link href="/dashboard">
        <ArrowLeft aria-hidden="true" /> Back to projects
      </Link>
    </Button>
  );
}

export function EditorNotFound() {
  return (
    <StateLayout icon={<FileQuestionMark className="size-6" />} title="Project not found">
      <p className="mt-2 text-sm text-muted-foreground">
        It may have been deleted, or it belongs to another account.
      </p>
      <div className="mt-6 flex justify-center">
        <BackToProjects variant="default" />
      </div>
    </StateLayout>
  );
}

export function EditorLoadError({
  message,
  signedOut,
  projectId,
  onRetry,
}: {
  message: string;
  signedOut: boolean;
  projectId: string;
  onRetry: () => void;
}) {
  return (
    <StateLayout icon={<TriangleExclamationPoint className="size-6" />} title="We couldn't open this project">
      <p role="alert" className="mt-2 text-sm text-muted-foreground">
        {message}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {signedOut ? (
          <Button asChild size="lg">
            <Link href={`/login?next=${encodeURIComponent(`/project/${projectId}`)}`}>
              Sign in again
            </Link>
          </Button>
        ) : (
          <Button size="lg" onClick={onRetry}>
            <RotateCw aria-hidden="true" /> Try again
          </Button>
        )}
        <BackToProjects />
      </div>
    </StateLayout>
  );
}
