import { PX, mix, tr, type G } from "./core";

// The city's Bay Area map, baked small for the Address card (public/wrapped/bay-map.json):
// the land mask (bits), major roads, parks, and which land each spot is on.
// Map data © OpenStreetMap contributors (ODbL): the card always carries the credit.

export interface BayMap {
  bounds: [number, number, number, number];
  q: number;
  mask: { res: number; bits: string };
  regions: { res: number; codes: string };
  roads: number[][];
  parks: number[][];
  bitsU8?: Uint8Array;
}

let loading: Promise<BayMap> | null = null;
export function loadBayMap(): Promise<BayMap> {
  loading ??= fetch("/wrapped/bay-map.json")
    .then((r) => r.json() as Promise<BayMap>)
    .then((m) => {
      m.bitsU8 = Uint8Array.from(atob(m.mask.bits), (c) => c.charCodeAt(0));
      return m;
    });
  return loading;
}

// South edge of San Francisco county (lat 37.708), in metres south of downtown.
const SF_SOUTH_Z = 9618;
const REGION = () => [tr("The Bay", "A Baía"), "", tr("The East Bay", "East Bay"), "Marin", "Treasure Island", "Angel Island", tr("The Bay", "A Baía")];

/** Where a lot is, in words. */
export function placeName(m: BayMap, lot: { x: number; z: number; downtown: boolean }): string {
  const [x0, z0, x1, z1] = m.bounds;
  const r = m.regions.res;
  const i = Math.floor(((lot.x - x0) / (x1 - x0)) * r);
  const j = Math.floor(((lot.z - z0) / (z1 - z0)) * r);
  const code = i >= 0 && j >= 0 && i < r && j < r ? Number(m.regions.codes[j * r + i]) : 0;
  if (code === 1) return lot.downtown ? tr("Downtown SF", "Centro de SF") : lot.z < SF_SOUTH_Z ? tr("San Francisco", "São Francisco") : tr("The Peninsula", "A Península");
  return REGION()[code] || tr("The Bay", "A Baía");
}

const isLand = (m: BayMap, x: number, z: number) => {
  const [x0, z0, x1, z1] = m.bounds;
  const r = m.mask.res;
  const i = Math.floor(((x - x0) / (x1 - x0)) * r);
  const j = Math.floor(((z - z0) / (z1 - z0)) * r);
  if (i < 0 || j < 0 || i >= r || j >= r) return false;
  const k = j * r + i;
  return ((m.bitsU8![k >> 3] >> (k & 7)) & 1) === 1;
};

/** Draws a `w`-unit square of the map centred on the lot; returns where the lot lands. */
export function drawBayMap(g: G, m: BayMap, acc: string, x0: number, y0: number, w: number, lot: { x: number; z: number }, span = 12200): [number, number] {
  const S = PX.S;
  const [bx0, bz0, bx1, bz1] = m.bounds;
  // Centre on the lot, kept inside the map.
  const cx = Math.max(bx0 + span / 2, Math.min(bx1 - span / 2, lot.x));
  const cz = Math.max(bz0 + span / 2, Math.min(bz1 - span / 2, lot.z));
  const wx0 = cx - span / 2, wz0 = cz - span / 2, k = w / span, q = m.q;
  g.save();
  g.beginPath();
  g.rect(x0 * S, y0 * S, w * S, w * S);
  g.clip();
  // Land as chunky pixels.
  const CELL = 4;
  g.fillStyle = "#1f1f25";
  for (let py = 0; py < w; py += CELL)
    for (let px = 0; px < w; px += CELL)
      if (isLand(m, wx0 + (px + 2) / k, wz0 + (py + 2) / k)) g.fillRect((x0 + px) * S, (y0 + py) * S, (CELL - 1) * S, (CELL - 1) * S);
  const P = (x: number, z: number): [number, number] => [(x0 + (x * q - wx0) * k) * S, (y0 + (z * q - wz0) * k) * S];
  const poly = (pts: number[], fill: string | null, stroke: string | null) => {
    g.beginPath();
    for (let i = 0; i < pts.length; i += 2) {
      const [X, Y] = P(pts[i], pts[i + 1]);
      if (i) g.lineTo(X, Y);
      else g.moveTo(X, Y);
    }
    if (fill) {
      g.closePath();
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.stroke();
    }
  };
  m.parks.forEach((c) => poly(c, mix("#1a1a1e", acc, 0.12), null));
  g.lineCap = "round";
  m.roads.forEach((r) => {
    g.lineWidth = (r[0] === 0 ? 1.4 : 0.8) * S;
    poly(r.slice(1), null, r[0] === 0 ? "#4a4a52" : "#303036");
  });
  g.restore();
  return [x0 + (lot.x - wx0) * k, y0 + (lot.z - wz0) * k];
}
