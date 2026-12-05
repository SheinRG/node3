"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { Wordmark } from "./wordmark";

const LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/methodology", label: "Estimation method" },
] as const;

/** Sticky glass navigation for the marketing pages. */
export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/75 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-10">
          <Link
            href="/"
            aria-label="Facade home"
            className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Wordmark />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-7 md:flex">
            {LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={pathname === href ? "page" : undefined}
                className={cn(
                  "rounded-sm text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
                  "aria-[current=page]:text-foreground",
                )}
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" className="hidden h-9 px-3 md:inline-flex">
            <Link href="/dashboard">My projects</Link>
          </Button>
          <Button asChild className="h-9 px-3.5">
            <Link href="/dashboard">Start a project</Link>
          </Button>
          <MobileMenu pathname={pathname} />
        </div>
      </div>
    </header>
  );
}

function MobileMenu({ pathname }: { pathname: string }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-lg" className="md:hidden" aria-label="Open menu">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[min(20rem,85vw)] gap-0 p-0">
        <div className="border-b border-border px-5 py-4">
          <SheetTitle className="font-display text-2xl font-normal">Menu</SheetTitle>
          <SheetDescription className="sr-only">Site navigation</SheetDescription>
        </div>
        <nav aria-label="Mobile" className="flex flex-col px-2 py-3">
          {LINKS.map(({ href, label }) => (
            <SheetClose asChild key={href}>
              <Link
                href={href}
                aria-current={pathname === href ? "page" : undefined}
                className="rounded-lg px-3 py-3 text-base text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {label}
              </Link>
            </SheetClose>
          ))}
        </nav>
        <div className="mt-auto grid gap-2 border-t border-border p-5">
          <SheetClose asChild>
            <Button asChild variant="outline" className="h-10">
              <Link href="/dashboard">My projects</Link>
            </Button>
          </SheetClose>
          <SheetClose asChild>
            <Button asChild className="h-10">
              <Link href="/dashboard">Start a project</Link>
            </Button>
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  );
}
