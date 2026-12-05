import { Text, View } from "@react-pdf/renderer";
import type { Durability } from "@/types/material";
import type { ReportData, ReportMaterialNote } from "@/lib/report/types";
import { type FrameInfo, SectionPage } from "./page-frame";
import { type Column, EmptyRow, RegionCell, TableHead, TableRow } from "./table";
import { C, s } from "./theme";

const COLUMNS: Column[] = [
  { label: "Region", width: 104 },
  { label: "Material" },
  { label: "Durability", width: 52 },
  { label: "Lifespan", width: 52 },
  { label: "Maintenance", width: 150 },
];

const DURABILITY_COLOR: Record<Durability, string> = { High: C.sage, Medium: C.ink, Low: C.terracotta };

function MaterialCell({ name, variant, swatch, category }: { name: string; variant: string | null; swatch: string; category: string }) {
  return (
    <View style={{ flexDirection: "row", gap: 6 }}>
      <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: swatch, borderWidth: 1, borderColor: C.line, marginTop: 1 }} />
      <View style={{ flex: 1 }}>
        <Text>{name}</Text>
        <Text style={s.small}>{variant ? `${variant} · ${category}` : category}</Text>
      </View>
    </View>
  );
}

function NoteCard({ note }: { note: ReportMaterialNote }) {
  return (
    <View style={[s.card, { marginBottom: 8 }]} wrap={false}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={s.bold}>{note.materialName}</Text>
        <View style={{ flexDirection: "row", gap: 3 }}>
          {note.variants.map((v) => (
            <View key={v.name} style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: v.color, borderWidth: 1, borderColor: C.line }} />
          ))}
        </View>
      </View>
      <Text style={[s.small, { marginBottom: 4 }]}>
        {note.categoryLabel} · used on {note.regionLabels.join(", ")}
      </Text>
      <Text>{note.description}</Text>
      <Text style={{ marginTop: 4, color: C.sage }}>{note.suitability}</Text>
    </View>
  );
}

export function MaterialsPage({ data, info }: { data: ReportData; info: FrameInfo }) {
  return (
    <SectionPage
      info={info}
      eyebrow="04 · Materials"
      title="Selected materials"
      lead="What goes where, how long it lasts and what it needs. Lifespans are typical values with good workmanship."
    >
      <View>
        <TableHead columns={COLUMNS} />
        {data.materials.length === 0 ? <EmptyRow text="No materials are assigned in this design yet." /> : null}
        {data.materials.map((row) => (
          <TableRow
            key={row.regionNumber}
            columns={COLUMNS}
            cells={[
              <RegionCell key="r" number={row.regionNumber} label={row.regionLabel} color={row.regionColor} />,
              <MaterialCell key="m" name={row.materialName} variant={row.variantName} swatch={row.swatch} category={row.categoryLabel} />,
              <Text key="d" style={{ color: DURABILITY_COLOR[row.durability], fontWeight: 700 }}>
                {row.durability}
              </Text>,
              row.lifespan,
              row.maintenance,
            ]}
          />
        ))}
      </View>
      {data.unchangedRegions.length > 0 ? (
        <Text style={[s.small, { marginTop: 8 }]}>Left as they are: {data.unchangedRegions.join(", ")}.</Text>
      ) : null}

      {data.materialNotes.length > 0 ? (
        <View style={{ marginTop: 18 }}>
          <Text style={s.h2} minPresenceAhead={60}>
            About these materials
          </Text>
          {data.materialNotes.map((note) => (
            <NoteCard key={note.materialName} note={note} />
          ))}
        </View>
      ) : null}
    </SectionPage>
  );
}
