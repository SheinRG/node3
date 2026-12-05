import { WorkedExample } from "../worked-example";
import { DocSection } from "./doc-primitives";

const RATES = [
  { material: "Exterior emulsion paint", unit: "litre / sqft", rate: "₹380 per L", labour: "₹14 per sqft", params: "2 coats, ~120 sqft/L/coat, primer ~150 sqft/L at ₹220/L, wastage 5%" },
  { material: "Texture finish", unit: "sqft", rate: "₹40 per sqft", labour: "₹22 per sqft", params: "wastage 8%" },
  { material: "Stone cladding", unit: "sqft", rate: "₹170 per sqft", labour: "₹65 per sqft", params: "wastage 10%" },
  { material: "Exterior wall tiles (1 × 2 ft)", unit: "piece / sqft", rate: "₹85 per sqft", labour: "₹45 per sqft", params: "wastage 8%, 5 pcs/box" },
  { material: "ACP panels (8 × 4 ft)", unit: "sheet / sqft", rate: "₹240 per sqft", labour: "₹75 per sqft", params: "wastage 10%" },
  { material: "HPL wood-look panels", unit: "sqft", rate: "₹320 per sqft", labour: "₹90 per sqft", params: "wastage 10%" },
  { material: "Glass railing", unit: "rft", rate: "₹2,200 per rft", labour: "₹350 per rft", params: "wastage 3%" },
  { material: "MS railing", unit: "rft", rate: "₹850 per rft", labour: "₹200 per rft", params: "wastage 5%" },
  { material: "SS railing", unit: "rft", rate: "₹1,600 per rft", labour: "₹250 per rft", params: "wastage 5%" },
] as const;

const LIMITATIONS = [
  ["Single viewpoint", "Sides and the back of the house are not visible; use the facade multiplier for similar sides."],
  ["Planar facade", "Projections such as balconies and pillars sit off the main plane and are slightly distorted."],
  ["Reference error", "A 5% error in the reference line becomes roughly 10% in area, because area scales with its square."],
  ["Occlusion", "Trees, cars and cables hide surface; masks can only measure what the camera saw."],
  ["Preview realism", "Lighting in the photo affects how materials look; the optional AI render may invent details."],
  ["Rates vary", "Sample rates differ by city, supplier and season. Labour rates vary even more."],
  ["No structural check", "Facade does not assess load, damp, cracks or the condition of the substrate."],
  ["Segmentation", "Low-contrast surfaces can confuse segmentation; check every mask before trusting its area."],
] as const;

export function RatesSection() {
  return (
    <DocSection id="rates" number="09" title="Default sample rates">
      <p>Sample rates, edit them to match your local quotes. They are a starting point, not a price list.</p>
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <table className="w-full min-w-[680px] border-separate border-spacing-0 overflow-hidden rounded-xl border border-border bg-card text-sm shadow-soft">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="border-b border-border px-4 py-2.5 font-medium">Material</th>
              <th scope="col" className="border-b border-border px-4 py-2.5 font-medium">Unit</th>
              <th scope="col" className="border-b border-border px-4 py-2.5 text-right font-medium">Material rate</th>
              <th scope="col" className="border-b border-border px-4 py-2.5 text-right font-medium">Labour rate</th>
              <th scope="col" className="border-b border-border px-4 py-2.5 font-medium">Key parameters</th>
            </tr>
          </thead>
          <tbody>
            {RATES.map((r) => (
              <tr key={r.material} className="align-top [&:not(:last-child)>td]:border-b [&>td]:border-border">
                <th scope="row" className="px-4 py-3 text-left font-medium">{r.material}</th>
                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{r.unit}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap tabular">{r.rate}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap tabular">{r.labour}</td>
                <td className="px-4 py-3 text-muted-foreground">{r.params}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DocSection>
  );
}

export function ExampleSection() {
  return (
    <DocSection id="example" number="10" title="Worked example">
      <p>
        One painted wall with a net area of 412 sqft after openings, two coats, sample rates. Contingency
        and GST are added once at project level, so they are not shown per wall.
      </p>
      <WorkedExample className="mt-6 max-w-xl" />
    </DocSection>
  );
}

export function LimitationsSection() {
  return (
    <DocSection id="limitations" number="11" title="Limitations">
      <p>What a single photo cannot tell us, and how Facade keeps that visible instead of hiding it.</p>
      <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
        {LIMITATIONS.map(([title, text]) => (
          <div key={title} className="border-l-2 border-primary/40 pl-4">
            <dt className="font-medium text-foreground">{title}</dt>
            <dd className="mt-1 text-sm text-muted-foreground">{text}</dd>
          </div>
        ))}
      </dl>
      <p className="pt-2 font-medium text-foreground">
        Estimates are advisory and not legally binding. Verify measurements on site before ordering
        materials.
      </p>
    </DocSection>
  );
}
