import { DocSection, Formula, Note, Term } from "./doc-primitives";

export function OpeningsSection() {
  return (
    <DocSection id="openings" number="05" title="Openings, pillars and railings">
      <p>
        Windows, doors and gates are openings. They are subtracted from a wall only where their masks
        actually overlap it, so a window that sits half outside a wall removes only the overlapping half,
        and no opening is ever subtracted twice.
      </p>
      <Formula
        caption="Special cases"
        lines={[
          { expr: "net wall   = wall − Σ area(opening ∩ wall)" },
          { expr: "pillar     = visible front face × sides", note: "default 4, editable" },
          { expr: "railing    = rectified horizontal extent × ftPerPx", note: "running feet" },
          { expr: "rail area  = rft × railing height", note: "default 3.5 ft" },
          { expr: "balcony    = visible front face" },
          { expr: "facade     = area × N similar sides", note: "default 1, shown in the report" },
        ]}
      />
    </DocSection>
  );
}

export function QuantitiesSection() {
  return (
    <DocSection id="quantities" number="06" title="Quantities by material">
      <p>
        Each material type has its own rule. Every parameter (coats, coverage, wastage, tile size, sheet
        size, pieces per box) comes from the catalog and can be edited per project.
      </p>
      <Formula
        caption="Quantity rules"
        lines={[
          { expr: "paint L     = area × coats ÷ coverage × (1 + wastage)", note: "then pack rounding" },
          { expr: "primer L    = area ÷ primerCoverage", note: "then pack rounding" },
          { expr: "texture     = area × (1 + wastage)" },
          { expr: "tiles pcs   = ⌈area ÷ tileArea × (1 + wastage)⌉" },
          { expr: "tile boxes  = ⌈pieces ÷ piecesPerBox⌉" },
          { expr: "stone sqft  = area × (1 + wastage)" },
          { expr: "panels      = ⌈area × (1 + wastage) ÷ sheetArea⌉" },
          { expr: "railing rft = length × (1 + wastage)" },
        ]}
      />
      <p>
        Paint and primer are sold in 1, 4, 10 and 20 litre packs. Facade picks the combination with the
        smallest total volume that covers the need, and among those, the fewest packs. For 7.21 L that is
        8 L as <Term>2 × 4 L</Term>, not a 10 L tin.
      </p>
    </DocSection>
  );
}

export function CostSection() {
  return (
    <DocSection id="cost" number="07" title="Costs">
      <p>
        Material cost uses the material&apos;s own unit (litre, sqft or rft); labour is charged on the area
        or running length worked. Category subtotals roll up into a project subtotal, then contingency and
        GST are applied once.
      </p>
      <Formula
        caption="Cost roll-up"
        lines={[
          { expr: "material    = quantity × material rate" },
          { expr: "labour      = area (or rft) × labour rate" },
          { expr: "subtotal    = Σ (material + labour)" },
          { expr: "contingency = subtotal × 5%", note: "editable" },
          { expr: "GST         = (subtotal + contingency) × 18%", note: "toggleable" },
          { expr: "grand total = subtotal + contingency + GST" },
        ]}
      />
      <p>
        Amounts are shown in INR with Indian digit grouping, for example <Term>₹1,84,000</Term>. Any rate
        you edit is saved with the project and marked as edited.
      </p>
    </DocSection>
  );
}

export function AccuracySection() {
  return (
    <DocSection id="accuracy" number="08" title="Accuracy band">
      <p>
        A single photo can never give survey-grade numbers, so every area and the grand total carry a
        band that reflects how the measurement was set up.
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { value: "±10%", text: "Perspective corrected and a reference set" },
          { value: "±20%", text: "No perspective correction" },
          { value: "+5%", text: "Cross-check width disagrees by more than 15%" },
        ].map(({ value, text }) => (
          <div key={value} className="rounded-xl border border-border bg-card p-4 shadow-soft">
            <p className="font-display text-3xl leading-none tabular">{value}</p>
            <p className="mt-2 text-sm text-muted-foreground">{text}</p>
          </div>
        ))}
      </div>
      <Note>
        A total of <Term>₹1,84,000 (±10%)</Term> means the work most likely falls between ₹1,65,600 and
        ₹2,02,400. Treat it as a budget range for comparing quotes, not as a quote.
      </Note>
    </DocSection>
  );
}
