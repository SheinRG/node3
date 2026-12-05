import { GoogleButton } from "./google-button";
import { GuestButton } from "./guest-button";

interface AuthOptionsProps {
  nextPath: string;
  googleEnabled: boolean;
  isGuest?: boolean;
}

/** Guest + optional Google buttons, followed by an "or use email" divider. */
export function AuthOptions({ nextPath, googleEnabled, isGuest = false }: AuthOptionsProps) {
  return (
    <div className="grid gap-3">
      <GuestButton nextPath={nextPath} isGuest={isGuest} />
      {googleEnabled ? <GoogleButton nextPath={nextPath} /> : null}
      <div className="my-3 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
        or use your email
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
      </div>
    </div>
  );
}

/** Shared heading block for the login and signup pages. */
export function AuthHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: React.ReactNode;
}) {
  return (
    <div className="mb-8">
      <p className="text-xs font-medium tracking-[0.16em] text-primary uppercase">{eyebrow}</p>
      <h1 className="mt-3 font-display text-4xl leading-[1.05] sm:text-[44px]">{title}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{description}</p>
    </div>
  );
}
