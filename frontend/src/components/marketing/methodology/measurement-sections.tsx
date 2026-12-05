import { ArrowRight } from "lucide-react";
import { DocSection, Formula, Note, Term } from "./doc-primitives";

const PIPELINE = [
  "Photo",
  "Perspective",
  "Scale",
  "Area",
  "Openings",
  "Quantities",
  "Cost",
  "Accuracy band",
] as const;

const PRESETS = [
  { name: "Standard door height", value: "7 ft" },
  { name: "Floor-to-floor height", value: "10 ft" },
  { name: "Standard window height", value: "4 ft" },
  { name: "Custom", value: "any length you measured" },
] as const;

export function OverviewSection() {
  return (
    <DocSection id="pipeline" number="01" title="The pipeline">
      <p>
        A photo is a projection: it loses real-world size and squeezes the far side of a wall into fewer
        pixels. Facade undoes that in two moves, a perspective correction and a scale, then measures each
        region you marked and converts it into material quantities and rupees. Every step is a pure,
        unit-tested function, and the editor shows each formula with your numbers plugged in.
      </p>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-3 pt-2" aria-label="Estimation steps">
        {PIPELINE.map((step, i) => (
          <li key={step} className="flex items-center gap-2">
            <span className="rounded-full border border-border bg-card px-3 py-1.5 text-sm shadow-soft">
              <span className="mr-1.5 font-mono text-xs text-muted-foreground tabular">{i + 1}</span>
              {step}
            </span>
            {i < PIPELINE.length - 1 ? (
              <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden="true" />
            ) : null}
          </li>
        ))}
      </ol>
    </DocSection>
  );
}

export function PerspectiveSection() {
  return (
    <DocSection id="perspective" number="02" title="Perspective correction">
      <p>
        You drag four handles onto the corners of the main facade plane, which is a rectangle in the real
        world. Facade solves for the homography <Term>H</Term>, the 3 × 3 projective map that sends those
        four image points to a rectangle. Each corner gives two linear equations, so the eight unknowns
        come from an 8 × 8 linear solve (the direct linear transform).
      </p>
      <Formula
        caption="Homography"
        lines={[
          { expr: "[x′ y′ w′]ᵀ = H · [x y 1]ᵀ" },
          { expr: "(u, v)     = (x′ ÷ w′, y′ ÷ w′)", note: "rectified coordinates" },
          { expr: "h₃₃        = 1", note: "fixes the scale, leaves 8 unknowns" },
        ]}
      />
      <p>
        A live, straightened preview confirms the corners. If you skip this step, <Term>H</Term> is the
        identity, the photo is measured as-is, and the accuracy band widens from ±10% to ±20%.
      </p>
    </DocSection>
  );
}

export function ScaleSection() {
  return (
    <DocSection id="scale" number="03" title="Reference scale">
      <p>
        Pixels need a ruler. You draw a line along something of known length and pick a preset or type
        the real length. Both endpoints go through <Term>H</Term> first, so the ruler is measured in the
        same rectified space as the walls.
      </p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {PRESETS.map(({ name, value }) => (
          <li key={name} className="flex items-baseline justify-between gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm">
            <span>{name}</span>
            <span className="text-right font-medium tabular">{value}</span>
          </li>
        ))}
      </ul>
      <Formula
        caption="Scale"
        lines={[
          { expr: "ftPerPx = realLengthFt ÷ ‖H(p₂) − H(p₁)‖", note: "rectified pixel length" },
        ]}
      />
      <p>
        Optionally, enter the total facade width as a second reference. If the two disagree by more than
        15%, Facade warns you and adds five points to the accuracy band.
      </p>
    </DocSection>
  );
}

export function AreaSection() {
  return (
    <DocSection id="area" number="04" title="Area by Jacobian integration">
      <p>
        A homography does not stretch the image evenly: pixels on the far side of a wall cover more real
        surface than pixels close to the camera. So instead of counting mask pixels, Facade weights each
        one by how much <Term>H</Term> stretches it at that spot. That local stretch factor is the
        absolute determinant of the Jacobian, <Term>|det J_H(x, y)|</Term>: the area a 1 × 1 pixel
        becomes after rectification.
      </p>
      <Formula
        caption="Area of a region mask M"
        lines={[
          { expr: "A_px²   = Σ over (x, y) ∈ M of |det J_H(x, y)|" },
          { expr: "|det J_H| = |det H| ÷ |w(x, y)|³", note: "w = h₃₁x + h₃₂y + h₃₃" },
          { expr: "A_sqft  = A_px² × ftPerPx²" },
        ]}
      />
      <Note>
        For a straight-on photo, <Term>H</Term> is the identity, every pixel has weight 1, and the area is
        simply the pixel count times the scale squared. Large masks are integrated in a Web Worker so the
        editor stays responsive.
      </Note>
    </DocSection>
  );
}
