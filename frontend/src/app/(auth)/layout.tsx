import { AuthVisual } from "@/components/auth/auth-visual";
import { Wordmark } from "@/components/brand/wordmark";
import { hasAuthHouseImage } from "@/lib/projects/samples";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh flex-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <AuthVisual hasPhoto={hasAuthHouseImage()} />
      <div className="flex min-w-0 flex-col px-4 py-6 sm:px-8 lg:px-12">
        <header className="lg:hidden">
          <Wordmark href="/" />
        </header>
        <main className="flex flex-1 items-center justify-center py-10 lg:py-16">
          <div className="w-full max-w-[400px]">{children}</div>
        </main>
        <footer className="text-center text-xs text-muted-foreground lg:text-left">
          Estimates are advisory and not legally binding.
        </footer>
      </div>
    </div>
  );
}
