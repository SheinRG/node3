import { Page, Path, Rect, Svg, Text, View } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import { C, PAGE, SANS, SERIF, s } from "./theme";

/** The facade elevation glyph from the app's wordmark, as PDF vectors. */
export function FacadeMark({ size = 14, color = C.ink }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 21h18" stroke={color} strokeWidth={1.5} fill="none" />
      <Path d="M5 21V7.5h14V21" stroke={color} strokeWidth={1.5} fill="none" />
      <Path d="M4 7.5h16V5H4z" stroke={color} strokeWidth={1.5} fill="none" />
      <Rect x={7.5} y={10} width={3.5} height={3.5} stroke={color} strokeWidth={1.5} fill="none" />
      <Rect x={13} y={10} width={3.5} height={3.5} stroke={color} strokeWidth={1.5} fill="none" />
      <Path d="M10.5 21v-4.5h3V21" stroke={C.terracotta} strokeWidth={1.5} fill="none" />
    </Svg>
  );
}

export function Wordmark({ size = 13 }: { size?: number }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: size * 0.35 }}>
      <FacadeMark size={size * 1.15} />
      <Text style={{ fontFamily: SERIF, fontSize: size, lineHeight: 1 }}>Facade</Text>
    </View>
  );
}

export interface FrameInfo {
  projectName: string;
  dateLabel: string;
}

/** Footer on every page: project + date on the left, "Page X of Y" on the right. */
export function PageFooter({ info }: { info: FrameInfo }) {
  return (
    <View
      fixed
      style={{
        position: "absolute",
        left: PAGE.marginX,
        right: PAGE.marginX,
        bottom: 24,
        flexDirection: "row",
        justifyContent: "space-between",
        borderTopWidth: 1,
        borderTopColor: C.line,
        paddingTop: 6,
        fontFamily: SANS,
        fontSize: 7,
        color: C.muted,
      }}
    >
      <Text>
        Facade · {info.projectName} · {info.dateLabel} · Advisory estimate
      </Text>
      <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
    </View>
  );
}

function PageHeader({ info, section }: { info: FrameInfo; section: string }) {
  return (
    <View
      fixed
      style={{
        position: "absolute",
        top: PAGE.top - 8,
        left: PAGE.marginX,
        right: PAGE.marginX,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <Wordmark size={11} />
      <Text style={{ fontSize: 7, color: C.muted }}>
        {info.projectName} · {section}
      </Text>
    </View>
  );
}

interface SectionPageProps {
  info: FrameInfo;
  eyebrow: string;
  title: string;
  lead?: string;
  children: ReactNode;
}

/** A report section: running header and footer, eyebrow, serif title, then content that may wrap. */
export function SectionPage({ info, eyebrow, title, lead, children }: SectionPageProps) {
  return (
    <Page size="A4" style={s.page} wrap>
      <PageHeader info={info} section={title} />
      <View style={s.body}>
        <View style={{ marginBottom: 16 }}>
          <Text style={s.eyebrow}>{eyebrow}</Text>
          <Text style={s.h1}>{title}</Text>
          {lead ? <Text style={s.lead}>{lead}</Text> : null}
        </View>
        {children}
      </View>
      <PageFooter info={info} />
    </Page>
  );
}
