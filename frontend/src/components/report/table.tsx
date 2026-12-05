import { Text, View } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import { C, s } from "./theme";

export interface Column {
  label: string;
  /** fixed width in pt; omit to take the remaining space */
  width?: number;
  align?: "left" | "right";
}

function cellStyle(column: Column) {
  return column.width ? { width: column.width } : { flex: 1 };
}

/** Header row that repeats at the top of every page the table runs onto. */
export function TableHead({ columns }: { columns: readonly Column[] }) {
  return (
    <View
      fixed
      style={{
        flexDirection: "row",
        gap: 8,
        borderBottomWidth: 1,
        borderBottomColor: C.ink,
        paddingBottom: 4,
        marginBottom: 2,
      }}
    >
      {columns.map((column) => (
        <Text
          key={column.label}
          style={[
            cellStyle(column),
            { fontSize: 6.5, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase", color: C.muted },
            column.align === "right" ? s.num : {},
          ]}
        >
          {column.label}
        </Text>
      ))}
    </View>
  );
}

interface RowProps {
  columns: readonly Column[];
  cells: readonly ReactNode[];
  emphasis?: boolean;
  /** extra content under the cells (formulas), kept on the same page as the row */
  below?: ReactNode;
}

/** One table row; never split across pages. Plain strings render as text cells. */
export function TableRow({ columns, cells, emphasis = false, below }: RowProps) {
  return (
    <View
      wrap={false}
      style={{
        borderBottomWidth: 1,
        borderBottomColor: C.line,
        paddingVertical: 5,
      }}
    >
      <View style={{ flexDirection: "row", gap: 8 }}>
        {columns.map((column, i) => {
          const cell = cells[i];
          const style = [cellStyle(column), column.align === "right" ? s.num : {}, emphasis ? s.bold : {}];
          return typeof cell === "string" || typeof cell === "number" ? (
            <Text key={column.label} style={style}>
              {cell}
            </Text>
          ) : (
            <View key={column.label} style={cellStyle(column)}>
              {cell}
            </View>
          );
        })}
      </View>
      {below}
    </View>
  );
}

/** Coloured dot + region number and label, used in several tables. */
export function RegionCell({ number, label, sub, color }: { number: number; label: string; sub?: string; color: string }) {
  return (
    <View style={{ flexDirection: "row", gap: 5 }}>
      <View style={[s.dot, { backgroundColor: color, marginTop: 2.5 }]} />
      <View style={{ flex: 1 }}>
        <Text>
          <Text style={s.muted}>{number}. </Text>
          {label}
        </Text>
        {sub ? <Text style={s.small}>{sub}</Text> : null}
      </View>
    </View>
  );
}

export function EmptyRow({ text }: { text: string }) {
  return (
    <View style={{ paddingVertical: 10 }}>
      <Text style={s.muted}>{text}</Text>
    </View>
  );
}
