import { Camera, ImagePlus, ShieldCheck, Sun } from "lucide-react";
import type { ReactNode } from "react";

const TIPS: { icon: ReactNode; title: string; body: string }[] = [
  {
    icon: <Camera className="size-4" />,
    title: "Face the facade straight on",
    body: "Stand across the street and keep the whole front in frame, from the ground to the roof line.",
  },
  {
    icon: <Sun className="size-4" />,
    title: "Shoot in soft daylight",
    body: "Overcast or morning light shows surfaces best. Avoid the sun right behind the house.",
  },
  {
    icon: <ImagePlus className="size-4" />,
    title: "Use the original photo",
    body: "Upload straight from your camera roll, not a screenshot or a chat-app copy.",
  },
];

/** Step 1 panel: how to take a photo that measures well. */
export function UploadTips() {
  return (
    <div className="grid gap-6 px-5 py-5">
      <ul className="grid gap-4">
        {TIPS.map((tip) => (
          <li key={tip.title} className="flex gap-3">
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-terracotta-soft text-primary"
            >
              {tip.icon}
            </span>
            <div>
              <p className="text-sm font-medium">{tip.title}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{tip.body}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="rounded-lg border bg-background p-3 text-xs leading-relaxed text-muted-foreground">
        <p>
          <span className="font-medium text-foreground">JPG, PNG or WEBP</span> up to 15 MB (HEIC works
          where your browser can open it). Large photos are resized to 1600 px for fast in-browser
          processing.
        </p>
        <p className="mt-2 flex items-start gap-1.5">
          <ShieldCheck className="mt-px size-3.5 shrink-0 text-sage" aria-hidden="true" />
          Your photo is stored privately in your account and shown through expiring links.
        </p>
      </div>
    </div>
  );
}
