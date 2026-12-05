# How the estimation works

All of this lives in `frontend/src/lib/estimation/` as pure TypeScript (no React, no DOM) and is unit tested. The UI, the PDF report and the `/methodology` page all use the same functions.

## Pipeline

```
photo ─▶ regions (masks) ─▶ perspective (homography H) ─▶ reference scale (ft / px)
      ─▶ area per region (Jacobian integration) ─▶ subtract openings by overlap
      ─▶ quantities per material (wastage, packs) ─▶ costs (material + labour)
      ─▶ contingency + GST ─▶ grand total with an accuracy band
```

### 1. Perspective correction

The user drags four handles onto the corners of the main facade wall, which is a rectangle in the real world. We solve for the 3×3 homography `H` that maps those four image points onto an axis-aligned rectangle (direct linear transform: an 8×8 linear system solved with Gaussian elimination, `h₈ = 1`). Degenerate input (collinear or repeated points) throws a typed `HomographyError`.

The rectangle's aspect ratio is estimated from the vanishing geometry of the quad (Zhang & He method) when the edges converge enough, otherwise from the averaged opposite edge lengths. If the user skips this step, `H = identity`.

### 2. Reference scale

The user draws a line along something of known size and picks a preset (door 7 ft, floor-to-floor 10 ft, window 4 ft) or types a custom length. Both endpoints are mapped through `H`:

```
ftPerPx = realLengthFt / |H(p₂) − H(p₁)|
```

If a known facade width is also entered, `rectWidth × ftPerPx` is compared with it; a difference over 15% shows a warning.

### 3. Area of a region

Regions are binary masks in image pixels. After `H` a pixel no longer covers one unit of area, so each pixel is weighted by the local area scale of the projective map, the absolute determinant of its Jacobian:

```
area_rect_px² = Σ over mask pixels |det J_H(x, y)|,   |det J_H| = |det H| / |w|³,   w = h₆x + h₇y + h₈
area_sqft     = area_rect_px² × ftPerPx²
```

For `H = identity` this is exactly the pixel count.

### 4. Openings, pillars, railings

- **Net wall area** = gross area − area of the *overlap* between the wall and the union of all openings (windows, doors, gates). Openings outside the wall are not subtracted, and overlapping openings are not counted twice.
- **Pillars**: visible face area × number of faces (default 4, editable per pillar).
- **Railings**: running length = rectified horizontal extent × ftPerPx; area = length × railing height (default 3.5 ft).
- **Balconies**: visible front face only.
- **Similar sides**: the user can apply the design to N similar sides; quantities are multiplied by N and the report says so.

### 5. Quantities (defaults from the material catalog, all editable)

| Material | Formula |
|---|---|
| Paint (litres) | `area × coats ÷ coverage × (1 + wastage)`, rounded up to packs of 1, 4, 10, 20 L (fewest litres, then fewest packs). Primer: `area ÷ 150`, same packs |
| Texture finish | `area × (1 + wastage)` sqft |
| Stone cladding | `area × (1 + wastage)` sqft |
| Tiles | `pieces = ⌈area ÷ tile area × (1 + wastage)⌉`, `boxes = ⌈pieces ÷ 5⌉` |
| ACP / HPL panels | `sheets = ⌈area × (1 + wastage) ÷ 32 sqft⌉` (8 × 4 ft) |
| Railings | `length × (1 + wastage)` rft |

### 6. Costs

- Material cost = purchased quantity × material rate (you pay for whole packs, boxes and sheets).
- Labour cost = net area (or rft) × labour rate (no wastage on labour).
- Category subtotals → contingency (default 5% of subtotal) → GST (default 18% of subtotal + contingency, toggleable) → grand total.
- Money is rounded to whole rupees so the shown parts add up.

### 7. Accuracy band

| Situation | Band |
|---|---|
| Perspective corners + reference line | ±10% |
| Perspective skipped | ±20% |
| Facade width cross-check disagrees by > 15% | +5% |

Totals are shown as `₹1,84,000 (±10%)` together with the low–high range.

## Default sample rates

| Material | Material rate | Labour rate | Wastage |
|---|---|---|---|
| Exterior emulsion paint | ₹380 / L (primer ₹220 / L) | ₹14 / sqft | 5% |
| Texture finish | ₹40 / sqft | ₹22 / sqft | 8% |
| Stone cladding | ₹170 / sqft | ₹65 / sqft | 10% |
| Exterior wall tiles 1×2 ft | ₹85 / sqft | ₹45 / sqft | 8% |
| ACP panels 8×4 ft | ₹240 / sqft | ₹75 / sqft | 10% |
| HPL wood-look panels | ₹320 / sqft | ₹90 / sqft | 10% |
| Glass railing | ₹2,200 / rft | ₹350 / rft | 3% |
| MS railing | ₹850 / rft | ₹200 / rft | 5% |
| SS railing | ₹1,600 / rft | ₹250 / rft | 5% |

These are sample rates; the editor lets the user override them per project.

## Worked example: from pixels to rupees

1. The user drags the corners onto the facade and draws a reference line along the front door: 140 px on the straightened facade = 7 ft, so `ftPerPx = 7 ÷ 140 = 0.05` and one rectified px² = 0.0025 sqft.
2. The ground-floor wall mask integrates to 192,000 rectified px² → **480 sqft gross**.
3. A window and the door overlap the wall by 27,200 px² → **68 sqft openings**. Net wall = **412 sqft**.
4. Exterior emulsion paint, 2 coats: `412 × 2 ÷ 120 × 1.05 = 7.21 L` → **2 × 4 L = 8 L** × ₹380 = **₹3,040**.
5. Primer: `412 ÷ 150 = 2.75 L` → **3 × 1 L** × ₹220 = **₹660**.
6. Labour: `412 sqft × ₹14` = **₹5,768**.
7. Subtotal ₹9,468 → contingency 5% ₹473 → GST 18% of ₹9,941 = ₹1,789 → **grand total ₹11,730 (±10%)**, range ₹10,557 – ₹12,903.
