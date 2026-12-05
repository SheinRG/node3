import { Text, View } from "@react-pdf/renderer";
import type { ReportData } from "@/lib/report/types";
import { type FrameInfo, SectionPage } from "./page-frame";
import { C, SERIF, s } from "./theme";

export function NotesPage({ data, info }: { data: ReportData; info: FrameInfo }) {
  return (
    <SectionPage
      info={info}
      eyebrow="08 · Read before you build"
      title="Assumptions and limitations"
      lead="What the numbers rest on, and what a single photo cannot tell us."
    >
      <Text style={s.h2}>Assumptions</Text>
      {data.assumptions.map((text) => (
        <View key={text} style={{ flexDirection: "row", gap: 6, marginBottom: 3 }} wrap={false}>
          <Text style={{ color: C.terracotta }}>•</Text>
          <Text style={{ flex: 1 }}>{text}</Text>
        </View>
      ))}

      <Text style={[s.h2, { marginTop: 16 }]} minPresenceAhead={60}>
        Limitations
      </Text>
      {data.limitations.map((note, i) => (
        <View key={note.title} style={{ flexDirection: "row", gap: 8, marginBottom: 6 }} wrap={false}>
          <Text style={{ width: 14, color: C.muted, fontFamily: SERIF, fontSize: 11 }}>{i + 1}</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.bold}>{note.title}</Text>
            <Text style={s.muted}>{note.detail}</Text>
          </View>
        </View>
      ))}

      <View
        wrap={false}
        style={{
          marginTop: 14,
          borderLeftWidth: 3,
          borderLeftColor: C.terracotta,
          backgroundColor: C.terracottaSoft,
          paddingVertical: 10,
          paddingHorizontal: 12,
        }}
      >
        <Text style={{ fontFamily: SERIF, fontSize: 13 }}>{data.disclaimer}</Text>
        <Text style={[s.small, { marginTop: 3 }]}>
          Prepared with Facade on {data.dateLabel}. Share it with your contractor as a starting point for quotes.
        </Text>
      </View>
    </SectionPage>
  );
}
