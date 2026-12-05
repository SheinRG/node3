import { Text, View } from "@react-pdf/renderer";
import type { ReportData } from "@/lib/report/types";
import { CostChart } from "./cost-chart";
import { type FrameInfo, SectionPage } from "./page-frame";
import { type Column, EmptyRow, TableHead, TableRow } from "./table";
import { C, SERIF, s } from "./theme";

const COLUMNS: Column[] = [
  { label: "Category" },
  { label: "Material", width: 90, align: "right" },
  { label: "Labour", width: 90, align: "right" },
  { label: "Subtotal", width: 96, align: "right" },
];

function AdjustmentRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: C.line }}>
      <Text style={s.muted}>{label}</Text>
      <Text style={s.num}>{value}</Text>
    </View>
  );
}

export function CostPage({ data, info }: { data: ReportData; info: FrameInfo }) {
  const { costs } = data;
  return (
    <SectionPage
      info={info}
      eyebrow="07 · Cost"
      title="Cost breakdown"
      lead="Material and labour per category, then contingency and GST. Sample rates: replace them with your local quotes."
    >
      <View>
        <TableHead columns={COLUMNS} />
        {costs.rows.length === 0 ? <EmptyRow text="No costs yet: assign materials to measured regions." /> : null}
        {costs.rows.map((row) => (
          <TableRow key={row.label} columns={COLUMNS} cells={[row.label, row.material, row.labor, row.subtotal]} />
        ))}
        <TableRow
          emphasis
          columns={COLUMNS}
          cells={[costs.subtotal.label, costs.subtotal.material, costs.subtotal.labor, costs.subtotal.subtotal]}
        />
      </View>

      <View style={{ marginLeft: "auto", width: 276, marginTop: 4 }} wrap={false}>
        {costs.adjustments.map((a) => (
          <AdjustmentRow key={a.label} label={a.label} value={a.value} />
        ))}
        <View style={{ marginTop: 8, backgroundColor: C.ink, borderRadius: 8, padding: 12 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
            <Text style={{ color: C.paper, fontSize: 8, textTransform: "uppercase", letterSpacing: 0.8 }}>Grand total</Text>
            <Text style={{ color: C.white, fontFamily: SERIF, fontSize: 20, lineHeight: 1 }}>{costs.grandTotal}</Text>
          </View>
          <Text style={{ color: "#D9D4C9", fontSize: 7.5, textAlign: "right", marginTop: 4 }}>
            {costs.band} · likely range {costs.range}
          </Text>
        </View>
      </View>

      {costs.chart.length > 0 ? (
        <View style={{ marginTop: 26 }} wrap={false}>
          <Text style={s.h2}>Material vs labour by category</Text>
          <CostChart bars={costs.chart} />
        </View>
      ) : null}
    </SectionPage>
  );
}
