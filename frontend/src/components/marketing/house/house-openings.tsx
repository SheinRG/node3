import type { HousePalette, HouseVariant } from "./house-palette";

const INK = "#1A1A17";
const FRAME = 5;

interface OpeningProps {
  variant: HouseVariant;
  palette: HousePalette;
  url: (name: string) => string;
}

interface WindowProps extends OpeningProps {
  x: number;
  y: number;
  w: number;
  h: number;
  panes: number;
  curtain?: boolean;
}

function Pane({ x, y, w, h, variant, url }: { x: number; y: number; w: number; h: number } & Omit<OpeningProps, "palette">) {
  const after = variant === "after";
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={url("glass")} />
      <polygon
        points={`${x + w * 0.4},${y} ${x + w * 0.64},${y} ${x + w * 0.3},${y + h} ${x + w * 0.06},${y + h}`}
        fill="#FFFFFF"
        opacity={after ? 0.2 : 0.09}
      />
      {after ? <rect x={x} y={y} width={w} height={h} fill={url("warm")} /> : null}
      <rect x={x} y={y} width={w} height="4" fill={INK} opacity="0.22" />
    </g>
  );
}

/** Window with frame, panes, sill and chajja (sunshade). Before: MS grill; after: clean charcoal frame. */
export function Window({ x, y, w, h, panes, curtain = false, variant, palette, url }: WindowProps) {
  const paneW = (w - FRAME * (panes + 1)) / panes;
  const paneH = h - FRAME * 2;
  const paneXs = Array.from({ length: panes }, (_, i) => x + FRAME + i * (paneW + FRAME));
  const before = variant === "before";
  const grillXs = before ? Array.from({ length: Math.floor((w - 8) / 12) }, (_, i) => x + 8 + i * 12) : [];

  return (
    <g>
      <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} fill={INK} opacity="0.2" />
      <rect x={x} y={y} width={w} height={h} fill={palette.windowFrame} />
      {paneXs.map((px) => (
        <Pane key={px} x={px} y={y + FRAME} w={paneW} h={paneH} variant={variant} url={url} />
      ))}
      {before && curtain ? (
        <g>
          <rect x={paneXs[0]} y={y + FRAME} width={paneW * 0.6} height={paneH} fill="#D5C2B1" opacity="0.92" />
          {[0.15, 0.3, 0.45].map((k) => (
            <rect key={k} x={paneXs[0] + paneW * k} y={y + FRAME} width="1.2" height={paneH} fill="#B39E8A" />
          ))}
        </g>
      ) : null}
      {before ? (
        <g fill="#4A4C45">
          {grillXs.map((gx) => (
            <rect key={gx} x={gx} y={y + 2} width="1.8" height={h - 4} />
          ))}
          <rect x={x + 2} y={y + h / 3} width={w - 4} height="1.8" />
          <rect x={x + 2} y={y + (2 * h) / 3} width={w - 4} height="1.8" />
        </g>
      ) : null}
      <rect x={x - 6} y={y + h} width={w + 12} height="6" fill={palette.band} />
      <rect x={x - 6} y={y + h + 6} width={w + 12} height="6" fill={url("ao")} />
      <polygon
        points={`${x - 12},${y - 4} ${x + w + 12},${y - 4} ${x + w + 22},${y + 14} ${x - 2},${y + 14}`}
        fill={INK}
        opacity="0.15"
      />
      <rect x={x - 12} y={y - 14} width={w + 24} height="10" fill={palette.band} />
      <rect x={x - 12} y={y - 14} width={w + 24} height="1.5" fill="#FFFFFF" opacity="0.4" />
    </g>
  );
}

/** Main entrance: canopy, architrave, leaf and steps. */
export function EntranceDoor({ variant, palette }: Omit<OpeningProps, "url">) {
  const after = variant === "after";
  return (
    <g>
      <rect x="213" y="397" width="94" height="151" fill={INK} opacity="0.18" />
      <rect x="216" y="400" width="88" height="148" fill={palette.doorFrame} />
      <rect x="224" y="408" width="72" height="140" fill={palette.door} />
      {after ? (
        <g>
          <rect x="224" y="408" width="72" height="140" fill={INK} opacity="0.08" />
          <rect x="286" y="452" width="3.5" height="56" rx="1.5" fill="#C9A464" />
          <rect x="286" y="452" width="1.2" height="56" fill="#F3DFA8" opacity="0.8" />
        </g>
      ) : (
        <g>
          {[
            [232, 418, 52],
            [264, 418, 52],
            [232, 480, 58],
            [264, 480, 58],
          ].map(([px, py, ph]) => (
            <g key={`${px}-${py}`}>
              <rect x={px} y={py} width="24" height={ph} fill={INK} opacity="0.12" />
              <rect x={px} y={py + ph - 1.5} width="24" height="1.5" fill="#FFFFFF" opacity="0.16" />
            </g>
          ))}
          <circle cx="283" cy="482" r="2.6" fill="#A8925E" />
          <path d="M236 540c6-6 12-2 16-6s10-2 12 2" stroke="#A98F78" strokeWidth="3" fill="none" opacity="0.7" />
        </g>
      )}
      <rect x="224" y="408" width="72" height="5" fill={INK} opacity="0.25" />
      <polygon points="204,398 316,398 328,420 214,420" fill={INK} opacity="0.15" />
      <rect x="204" y="388" width="112" height="10" fill={palette.band} />
      <rect x="204" y="388" width="112" height="1.5" fill="#FFFFFF" opacity="0.4" />
      <rect x="210" y="548" width="100" height="8" fill={palette.step} />
      <rect x="202" y="556" width="116" height="8" fill={palette.step} />
      <rect x="210" y="548" width="100" height="1.5" fill="#FFFFFF" opacity="0.3" />
      <rect x="202" y="556" width="116" height="1.5" fill="#FFFFFF" opacity="0.3" />
      <rect x="202" y="562" width="116" height="2" fill={INK} opacity="0.12" />
    </g>
  );
}

/** Sliding glass door set into the balcony recess. */
export function BalconyDoor({ variant, palette, url }: OpeningProps) {
  const before = variant === "before";
  return (
    <g>
      <rect x="563" y="173" width="166" height="157" fill={INK} opacity="0.2" />
      <rect x="566" y="176" width="160" height="154" fill={palette.windowFrame} />
      <Pane x={572} y={182} w={71} h={148} variant={variant} url={url} />
      <Pane x={649} y={182} w={71} h={148} variant={variant} url={url} />
      {before ? (
        <g>
          <rect x="649" y="182" width="52" height="148" fill="#CDBBAA" opacity="0.92" />
          {[658, 670, 684].map((cx) => (
            <rect key={cx} x={cx} y="182" width="1.2" height="148" fill="#AE9984" />
          ))}
        </g>
      ) : null}
    </g>
  );
}
