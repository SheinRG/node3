import { Text, View } from "@react-pdf/renderer";
import type { ReportChartBar } from "@/lib/report/types";
import { C, s } from "./theme";

const LABEL_WIDTH = 92;
const BAR_HEIGHT = 12;

function Swatch({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
      <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: color }} />
      <Text style={s.small}>{label}</Text>
    </View>
  );
}

const pct = (value: number, max: number) => `${max > 0 ? (value / max) * 100 : 0}%`;

/** Horizontal stacked bars (material vs labour per category), scaled to the largest category. */
export function CostChart({ bars }: { bars: readonly ReportChartBar[] }) {
  if (bars.length === 0) return null;
  const max = Math.max(...bars.map((b) => b.material + b.labor), 0);
  return (
    <View wrap={false}>
      <View style={{ flexDirection: "row", gap: 12, marginBottom: 8 }}>
        <Swatch color={C.sage} label="Material" />
        <Swatch color={C.terracotta} label="Labour" />
      </View>
      {bars.map((bar) => (
        <View key={bar.label} style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 7 }}>
          <Text style={{ width: LABEL_WIDTH }}>{bar.label}</Text>
          <View style={{ flex: 1, height: BAR_HEIGHT, backgroundColor: C.paper, borderRadius: 2 }}>
            <View style={{ width: pct(bar.material + bar.labor, max), height: BAR_HEIGHT, flexDirection: "row" }}>
              <View style={{ flex: Math.max(bar.material, 0.0001), backgroundColor: C.sage, borderTopLeftRadius: 2, borderBottomLeftRadius: 2 }} />
              <View style={{ flex: Math.max(bar.labor, 0.0001), backgroundColor: C.terracotta, borderTopRightRadius: 2, borderBottomRightRadius: 2 }} />
            </View>
          </View>
          <Text style={[s.num, { width: 70 }]}>{bar.total}</Text>
        </View>
      ))}
    </View>
  );
}
