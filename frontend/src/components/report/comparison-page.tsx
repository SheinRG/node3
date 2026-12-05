import { Image as PdfImage, Text, View } from "@react-pdf/renderer";
import type { ReportData, ReportImage, ReportImages } from "@/lib/report/types";
import { type FrameInfo, SectionPage } from "./page-frame";
import { C, CONTENT_WIDTH, fitImage, s } from "./theme";

const GAP = 12;
const HALF = (CONTENT_WIDTH - GAP) / 2;

function Figure({ image, caption, width, maxHeight, note }: { image: ReportImage; caption: string; width: number; maxHeight: number; note?: string }) {
  const size = fitImage(image, width, maxHeight);
  return (
    <View style={{ width }} wrap={false}>
      <View style={{ width, alignItems: "center", backgroundColor: C.paper, borderRadius: 6 }}>
        <PdfImage src={image.dataUrl} style={{ width: size.width, height: size.height, borderRadius: 6 }} />
      </View>
      <Text style={{ fontWeight: 700, fontSize: 8, marginTop: 6 }}>{caption}</Text>
      {note ? <Text style={[s.small, { color: C.terracotta }]}>{note}</Text> : null}
    </View>
  );
}

function ChangeList({ data }: { data: ReportData }) {
  if (data.materials.length === 0) {
    return <Text style={s.muted}>No materials are assigned in this design yet.</Text>;
  }
  return (
    <View style={{ marginTop: 4 }}>
      {data.materials.map((row) => (
        <View
          key={row.regionNumber}
          wrap={false}
          style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: C.line }}
        >
          <View style={{ width: 16, height: 16, borderRadius: 4, backgroundColor: row.swatch, borderWidth: 1, borderColor: C.line }} />
          <Text style={{ width: 130 }}>
            <Text style={s.muted}>{row.regionNumber}. </Text>
            {row.regionLabel}
          </Text>
          <Text style={{ flex: 1 }}>
            {row.materialName}
            {row.variantName ? <Text style={s.muted}> · {row.variantName}</Text> : null}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function ComparisonPage({ data, images, info }: { data: ReportData; images: ReportImages; info: FrameInfo }) {
  const ai = images.aiRender;
  return (
    <SectionPage
      info={info}
      eyebrow="02 · Before and after"
      title="Original vs redesigned"
      lead="The redesign is a deterministic preview: each material is drawn onto its measured region and relit with the photo's own light."
    >
      <View style={{ flexDirection: "row", gap: GAP }}>
        <Figure image={images.original} caption="Original photo" width={HALF} maxHeight={ai ? 250 : 320} />
        <Figure
          image={images.redesigned}
          caption={data.designName ? `Redesigned: ${data.designName}` : "Redesigned"}
          width={HALF}
          maxHeight={ai ? 250 : 320}
        />
      </View>
      {ai ? (
        <View style={{ marginTop: 18 }}>
          <Figure
            image={ai}
            caption="AI render"
            note="AI render: details may differ from your actual structure."
            width={CONTENT_WIDTH}
            maxHeight={300}
          />
        </View>
      ) : (
        <View style={{ marginTop: 22 }}>
          <Text style={s.h2}>What changes</Text>
          <ChangeList data={data} />
        </View>
      )}
    </SectionPage>
  );
}
