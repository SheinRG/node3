import { Image, Page, Text, View } from "@react-pdf/renderer";
import type { ReportData, ReportImage } from "@/lib/report/types";
import { PageFooter, Wordmark } from "./page-frame";
import { C, CONTENT_WIDTH, PAGE, SERIF, fitImage, s } from "./theme";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={[s.small, { textTransform: "uppercase", letterSpacing: 0.8, fontSize: 6.5 }]}>{label}</Text>
      <Text style={{ fontSize: 10, marginTop: 3 }}>{value}</Text>
    </View>
  );
}

export function CoverPage({ data, hero }: { data: ReportData; hero: ReportImage }) {
  const { summary } = data;
  const size = fitImage(hero, CONTENT_WIDTH, 330);
  return (
    <Page size="A4" style={[s.page, { backgroundColor: C.paper, paddingTop: PAGE.top + 4 }]}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Wordmark size={18} />
        <Text style={s.small}>{data.dateLabel}</Text>
      </View>

      <View style={{ marginTop: 44 }}>
        <Text style={s.eyebrow}>Exterior renovation report</Text>
        <Text style={{ fontFamily: SERIF, fontSize: 38, lineHeight: 1.05, letterSpacing: -0.6, marginTop: 8 }}>
          {data.projectName}
        </Text>
        <Text style={[s.lead, { marginTop: 8 }]}>
          {data.designName ? `Design: ${data.designName}. ` : ""}Redesign preview, measured areas, material quantities and
          a transparent cost estimate to discuss with your contractor.
        </Text>
      </View>

      <View style={{ marginTop: 22, alignItems: "center" }}>
        <Image src={hero.dataUrl} style={{ width: size.width, height: size.height, borderRadius: 6 }} />
      </View>

      <View
        style={{
          marginTop: 22,
          backgroundColor: C.white,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 10,
          padding: 16,
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
          <View>
            <Text style={[s.small, { textTransform: "uppercase", letterSpacing: 0.8, fontSize: 6.5 }]}>
              Estimated total
            </Text>
            <Text style={{ fontFamily: SERIF, fontSize: 30, lineHeight: 1.1, marginTop: 4 }}>{summary.grandTotal}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ color: C.terracotta, fontWeight: 700, fontSize: 11 }}>{summary.band}</Text>
            <Text style={[s.small, { marginTop: 2 }]}>Likely range {summary.range}</Text>
          </View>
        </View>
        <View style={[s.rule, { marginVertical: 12 }]} />
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Stat label="Area covered" value={summary.coveredArea ?? "–"} />
          {summary.railingLength ? <Stat label="Railings" value={summary.railingLength} /> : null}
          <Stat label="Regions" value={String(summary.regionCount)} />
          <Stat label="Perspective" value={summary.perspectiveApplied ? "Corrected" : "Not corrected"} />
        </View>
      </View>
      <Text style={[s.small, { marginTop: 10 }]}>{data.disclaimer}</Text>
      <PageFooter info={{ projectName: data.projectName, dateLabel: data.dateLabel }} />
    </Page>
  );
}
