import { cn } from "@/lib/utils";

interface StaggerWordsProps {
  text: string;
  /** Words (exact match, punctuation included) rendered in the italic accent style. */
  emphasize?: string[];
  emphasisClassName?: string;
  /** Milliseconds between words. 30ms keeps a 9-word headline under 300ms. */
  stagger?: number;
  delay?: number;
  className?: string;
}

/**
 * Word-by-word rise-in for headlines. CSS keyframes (tw-animate-css) rather than JS, so it
 * plays on first paint without waiting for hydration; reduced motion shows the text at once.
 */
export function StaggerWords({
  text,
  emphasize = [],
  emphasisClassName = "italic text-primary",
  stagger = 30,
  delay = 0,
  className,
}: StaggerWordsProps) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, i) => (
          <span key={`${word}-${i}`}>
            <span
              className={cn(
                "inline-block animate-in fill-mode-both fade-in slide-in-from-bottom-[0.35em] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:animate-none",
                emphasize.includes(word) && emphasisClassName,
              )}
              style={{ animationDelay: `${delay + i * stagger}ms` }}
            >
              {word}
            </span>
            {i < words.length - 1 ? " " : null}
          </span>
        ))}
      </span>
    </span>
  );
}
