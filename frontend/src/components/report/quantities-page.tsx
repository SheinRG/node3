import { Text, View } from "@react-pdf/renderer";
import type { ReportData, ReportQuantityRow } from "@/lib/report/types";
import { type FrameInfo, SectionPage } from "./page-frame";
import { type Column, EmptyRow, TableHead, TableRow } from "./table";
import { C, s } from "./theme";

const COLUMNS: Column[] = [
  { label: "Item" },
  { label: "Measure", width: 58, align: "right" },
  { label: "Buy", width: 92 },
  { label: "Material", width: 56, align: "right" },
  { label: "Labour", width: 52, align: "right" },
  { label: "Total", width: 58, align: "right" },
];

function Formulas({ row }: { row: ReportQuantityRow }) {
  return (
    <View style={{ marginTop: 5, backgroundColor: C.paper, borderRadius: 4, paddingVertical: 4, paddingHorizontal: 6 }}>
      {row.formulas.map((f) => (
        <View key={f.label} style={{ flexDirection: "row", gap: 6, paddingVertical: 1 }}>
          <Text style={{ width: 46, fontSize: 6.5, fontWeight: 700, letterSpacing: 0.6, color: C.muted, textTransform: "uppercase", marginTop: 0.8 }}>
            {f.label}
          </Text>
          <Text style={{ flex: 1, fontSize: 7.5, lineHeight: 1.35 }}>{f.text}</Text>
        </View>
      ))}
    </View>
  );
}

export function QuantitiesPage({ data, info }: { data: ReportData; info: FrameInfo }) {
  return (
    <SectionPage
      info={info}
      eyebrow="06 · Quantities"
      title="Quantities and the math"
      lead="Regions that share a material are added up and rounded once, the way you would actually buy them. Each line shows its formula with the real numbers."
    >
      <View>
        <TableHead columns={COLUMNS} />
        {data.quantities.length === 0 ? <EmptyRow text="Nothing to buy yet: assign materials to measured regions." /> : null}
        {data.quantities.map((row) => (
          <TableRow
            key={row.materialName}
            columns={COLUMNS}
            cells={[
              <View key="m">
                <Text style={s.bold}>{row.materialName}</Text>
                <Text style={s.small}>
                  {row.categoryLabel} · {row.regions}
                </Text>
              </View>,
              row.measure,
              row.purchase,
              row.materialCost,
              row.laborCost,
              <Text key="t" style={[s.num, s.bold]}>
                {row.total}
              </Text>,
            ]}
            below={<Formulas row={row} />}
          />
        ))}
      </View>
      <Text style={[s.small, { marginTop: 10 }]}>
        Material cost is charged on what you buy (whole packs, boxes or sheets, wastage included); labour on the net
        measure itself.
      </Text>
    </SectionPage>
  );
}
