import { Text, View } from "@react-pdf/renderer";
import type { ReportData } from "@/lib/report/types";
import { type FrameInfo, SectionPage } from "./page-frame";
import { type Column, EmptyRow, RegionCell, TableHead, TableRow } from "./table";
import { s } from "./theme";

const COLUMNS: Column[] = [
  { label: "Region", width: 92 },
  { label: "Gross", width: 54, align: "right" },
  { label: "Openings", width: 50, align: "right" },
  { label: "Net", width: 78, align: "right" },
  { label: "Method" },
  { label: "Band", width: 28, align: "right" },
];

export function MeasurementsPage({ data, info }: { data: ReportData; info: FrameInfo }) {
  return (
    <SectionPage
      info={info}
      eyebrow="05 · Measurements"
      title="Measured areas"
      lead="Gross area of each region, the openings that overlap it, and the net area that gets a material. Railings are measured by running length."
    >
      <View>
        <TableHead columns={COLUMNS} />
        {data.measurements.length === 0 ? (
          <EmptyRow text="No measurements yet: set a reference line in the Scale step." />
        ) : null}
        {data.measurements.map((row) => (
          <TableRow
            key={row.regionNumber}
            columns={COLUMNS}
            cells={[
              <RegionCell key="r" number={row.regionNumber} label={row.regionLabel} sub={row.typeLabel} color={row.color} />,
              row.gross,
              row.openings,
              row.net,
              <Text key="m" style={s.small}>
                {row.method}
              </Text>,
              row.band,
            ]}
          />
        ))}
      </View>
      <Text style={[s.small, { marginTop: 10 }]}>
        Openings are subtracted only where they overlap a surface, using the union of all openings so nothing is
        subtracted twice. Every value carries the accuracy band shown on the right.
      </Text>
    </SectionPage>
  );
}
