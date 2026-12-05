import { Image, Text, View } from "@react-pdf/renderer";
import type { ReportImage, ReportRegionRef } from "@/lib/report/types";
import { type FrameInfo, SectionPage } from "./page-frame";
import { C, CONTENT_WIDTH, fitImage, s } from "./theme";

const COLUMNS = 3;
const GAP = 10;
const ITEM_WIDTH = (CONTENT_WIDTH - GAP * (COLUMNS - 1)) / COLUMNS;

function LegendItem({ region }: { region: ReportRegionRef }) {
  return (
    <View style={{ width: ITEM_WIDTH, flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 3 }} wrap={false}>
      <View
        style={{
          width: 14,
          height: 14,
          borderRadius: 7,
          backgroundColor: region.color,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ fontSize: 6.5, fontWeight: 700, color: C.ink }}>{region.number}</Text>
      </View>
      <Text style={{ flex: 1 }}>
        {region.label}
        <Text style={s.muted}> · {region.typeLabel}</Text>
      </Text>
    </View>
  );
}

export function RegionMapPage({ map, legend, info }: { map: ReportImage; legend: readonly ReportRegionRef[]; info: FrameInfo }) {
  const size = fitImage(map, CONTENT_WIDTH, 440);
  return (
    <SectionPage
      info={info}
      eyebrow="03 · Regions"
      title="Region map"
      lead="Every surface that was measured, outlined in its type colour. The numbers match the tables on the following pages."
    >
      <View style={{ alignItems: "center", backgroundColor: C.paper, borderRadius: 6 }}>
        <Image src={map.dataUrl} style={{ width: size.width, height: size.height, borderRadius: 6 }} />
      </View>
      <Text style={[s.h2, { marginTop: 16 }]}>Legend</Text>
      {legend.length === 0 ? (
        <Text style={s.muted}>No regions have been marked yet.</Text>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: GAP }}>
          {legend.map((region) => (
            <LegendItem key={region.id} region={region} />
          ))}
        </View>
      )}
      <Text style={[s.small, { marginTop: 10 }]}>
        Windows, doors and gates are openings: they are measured so they can be subtracted from the surfaces around them,
        and never receive a material.
      </Text>
    </SectionPage>
  );
}
