/**
 * Earthquake depth cross-sections: the earthquakes near a line across Earth's surface, seen from
 * the side. Unlike the summary feeds, the USGS ComCat event catalog (public domain, no key) reaches
 * back years, which a sinking plate needs before its band of earthquakes shows clearly.
 */
import { msg, translate } from "./i18n.ts";
import { QuakeError, unit } from "./quakes.ts";

const R = 6371;
type Vec = [number, number, number];
export type LatLon = { lat: number; lon: number };

export type Section = {
  id: string;
  name: string;
  from: LatLon;
  to: LatLon;
  /** What lies at each end; the chart calls the ends A and B. */
  fromLabel: string;
  toLabel: string;
  about: string;
  /** The smallest magnitude shown at first, where a dense network records smaller events well. */
  magnitude?: number;
};

/** Earthquakes up to this distance either side of the line are drawn. */
export const HALF_WIDTH_KM = 150;
export const SECTION_YEARS = 10;
export const MIN_MAGNITUDE = 4.5;
/**
 * Smallest magnitudes a reader can choose. Below about 4.5 the global catalog is complete only
 * where seismometers are dense, as in much of the United States.
 */
export const MAGNITUDES = [2.5, 3.5, 4.5] as const;
/** The deepest earthquakes recorded are close to 700 km down. */
export const MAX_DEPTH_KM = 700;
/** Lines drawn by hand: long enough to show a pattern, short enough for one catalog request. */
export const MIN_LENGTH_KM = 300;
export const MAX_LENGTH_KM = 3000;
/** The most events one request asks for; the catalog sends the strongest first. */
export const EVENT_LIMIT = 8000;

/**
 * Lines across subduction zones, each starting on the ocean side, so that in every section the
 * sinking plate enters from the left.
 */
export const SECTIONS: Section[] = [
  {
    id: "alaska",
    name: msg("Southern Alaska"),
    from: { lat: 54.5, lon: -146.5 },
    to: { lat: 65.5, lon: -152 },
    fromLabel: msg("Gulf of Alaska"),
    toLabel: msg("Interior Alaska"),
    about: msg(
      "The Pacific Plate sinks northwestward beneath southern Alaska. The line crosses the Aleutian Trench, passes Anchorage and ends beyond the Alaska Range.",
    ),
    magnitude: 3.5,
  },
  {
    id: "japan",
    name: msg("Northern Japan"),
    from: { lat: 38.6, lon: 146 },
    to: { lat: 44, lon: 129.5 },
    fromLabel: msg("Pacific Ocean"),
    toLabel: msg("Northeast China"),
    about: msg(
      "The Pacific Plate sinks westward beneath Japan. The line crosses the Japan Trench and northern Honshu, then the Sea of Japan, and ends in northeast China.",
    ),
  },
  {
    id: "tonga",
    name: msg("Tonga and Fiji"),
    from: { lat: -21.8, lon: -170.5 },
    to: { lat: -16.8, lon: 177 },
    fromLabel: msg("Pacific Ocean"),
    toLabel: msg("Fiji"),
    about: msg(
      "The Pacific Plate sinks westward beneath the Tonga Islands, where more deep earthquakes happen than anywhere else. The line crosses the Tonga Trench and ends near Fiji.",
    ),
  },
  {
    id: "andes",
    name: msg("Chile and Argentina"),
    from: { lat: -24.5, lon: -75 },
    to: { lat: -26, lon: -61.5 },
    fromLabel: msg("Pacific Ocean"),
    toLabel: msg("Northern Argentina"),
    about: msg(
      "The Nazca Plate sinks eastward beneath South America. The line crosses the Peru–Chile Trench and the Andes and ends on the plains of northern Argentina.",
    ),
  },
  {
    id: "java",
    name: msg("Java, Indonesia"),
    from: { lat: -12.5, lon: 109.5 },
    to: { lat: -1.5, lon: 112 },
    fromLabel: msg("Indian Ocean"),
    toLabel: msg("Borneo"),
    about: msg(
      "The Australian Plate sinks northward beneath Indonesia. The line crosses the Java Trench and central Java, then the Java Sea, and ends on Borneo.",
    ),
  },
];

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const mix = (a: Vec, b: Vec, wa: number, wb: number): Vec => [
  a[0] * wa + b[0] * wb,
  a[1] * wa + b[1] * wb,
  a[2] * wa + b[2] * wb,
];
const clamp1 = (v: number) => Math.min(1, Math.max(-1, v));
function normalize(a: Vec): Vec {
  const length = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
}
function toLatLon(v: Vec): LatLon {
  const n = normalize(v);
  return {
    lat: (Math.asin(clamp1(n[2])) * 180) / Math.PI,
    lon: (Math.atan2(n[1], n[0]) * 180) / Math.PI,
  };
}

/** A line on the sphere: where it starts, the direction it sets off in, and its length. */
export type Frame = { a: Vec; ahead: Vec; pole: Vec; lengthKm: number };

/** The shortest path (a great-circle arc) from one point to another. */
export function sectionFrame(from: LatLon, to: LatLon): Frame {
  const a = unit(from.lat, from.lon),
    b = unit(to.lat, to.lon);
  const pole = normalize(cross(a, b));
  return { a, ahead: cross(pole, a), pole, lengthKm: Math.acos(clamp1(dot(a, b))) * R };
}

/** A point a distance along the line from A, and to one side of it (positive: left, facing B). */
export function pointOnSection(frame: Frame, alongKm: number, acrossKm = 0): LatLon {
  const s = alongKm / R,
    d = acrossKm / R;
  const onLine = mix(frame.a, frame.ahead, Math.cos(s), Math.sin(s));
  return toLatLon(mix(onLine, frame.pole, Math.cos(d), Math.sin(d)));
}

function locate(frame: Frame, p: Vec) {
  return {
    alongKm: Math.atan2(dot(p, frame.ahead), dot(p, frame.a)) * R,
    acrossKm: Math.asin(clamp1(dot(normalize(p), frame.pole))) * R,
  };
}

/** Distance along the line from A (negative before A) and distance to its side (left positive). */
export function placeOnSection(frame: Frame, lat: number, lon: number) {
  return locate(frame, unit(lat, lon));
}

/** The catalog request: a circle around the line's middle that reaches the band's corners. */
export function catalogUrl(frame: Frame, now: number, magnitude = MIN_MAGNITUDE): string {
  const middle = pointOnSection(frame, frame.lengthKm / 2);
  // In a right spherical triangle, cos(hypotenuse) = cos(one side) · cos(the other).
  const reach = Math.acos(Math.cos(frame.lengthKm / 2 / R) * Math.cos(HALF_WIDTH_KM / R)) * R;
  const start = new Date(now);
  start.setUTCFullYear(start.getUTCFullYear() - SECTION_YEARS);
  const query = new URLSearchParams({
    format: "csv",
    eventtype: "earthquake",
    // A day's resolution, so readers on the same day make the same request.
    starttime: start.toISOString().slice(0, 10),
    minmagnitude: String(magnitude),
    latitude: middle.lat.toFixed(3),
    longitude: middle.lon.toFixed(3),
    maxradiuskm: String(Math.ceil(reach + 5)),
    orderby: "magnitude",
    limit: String(EVENT_LIMIT),
  });
  return `https://earthquake.usgs.gov/fdsnws/event/1/query?${query}`;
}

/** Rows of CSV text. Fields may be quoted, and place names inside quotes contain commas. */
export function csvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [],
    field = "",
    quoted = false;
  const endRow = () => {
    row.push(field);
    if (row.length > 1 || row[0] !== "") rows.push(row);
    row = [];
    field = "";
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") endRow();
    else if (c !== "\r") field += c;
  }
  if (field !== "" || row.length) endRow();
  return rows;
}

export type CatalogQuake = {
  id: string;
  time: number;
  lat: number;
  lon: number;
  depthKm: number;
  mag: number;
  place: string;
};

/** Events from the catalog's CSV, found by column name; rows missing a number are skipped. */
export function parseCatalog(text: string): CatalogQuake[] {
  const [head = [], ...rows] = csvRows(text);
  const names = head.map((name) => name.trim());
  const [time, lat, lon, depth, mag, id, place] = [
    "time",
    "latitude",
    "longitude",
    "depth",
    "mag",
    "id",
    "place",
  ].map((name) => names.indexOf(name));
  if ([time, lat, lon, depth, mag].some((i) => i < 0))
    throw new QuakeError(msg("The earthquake catalog returned unexpected data."));
  const out: CatalogQuake[] = [];
  for (const row of rows) {
    const number = (i: number) => (row[i]?.trim() ? Number(row[i]) : NaN);
    const values = [Date.parse(row[time] ?? ""), number(lat), number(lon), number(depth)];
    const magnitude = number(mag);
    if (![...values, magnitude].every(Number.isFinite)) continue;
    out.push({
      id: (id >= 0 && row[id]) || `${row[lat]},${row[lon]},${row[time]}`,
      time: values[0],
      lat: values[1],
      lon: values[2],
      depthKm: values[3],
      mag: magnitude,
      place: (place >= 0 && row[place]) || "",
    });
  }
  return out;
}

export type SectionQuake = CatalogQuake & { alongKm: number; acrossKm: number };

/** The events inside the band, with where each lies along the line and how far to one side. */
export function inSection(frame: Frame, quakes: CatalogQuake[]): SectionQuake[] {
  const out: SectionQuake[] = [];
  for (const q of quakes) {
    const { alongKm, acrossKm } = placeOnSection(frame, q.lat, q.lon);
    if (alongKm >= 0 && alongKm <= frame.lengthKm && Math.abs(acrossKm) <= HALF_WIDTH_KM)
      out.push({ ...q, alongKm, acrossKm });
  }
  return out;
}

export type Crossing = { alongKm: number; trench: boolean };
type Boundaries = {
  features: { properties?: { class?: string }; geometry: { type: string; coordinates: unknown } }[];
};

/**
 * Where the line crosses a plate boundary in Bird's PB2002 model, nearest A first. Subduction
 * boundaries (class SUB) follow the trenches.
 */
export function boundaryCrossings(frame: Frame, geo: Boundaries): Crossing[] {
  const found: Crossing[] = [];
  for (const f of geo.features) {
    const lines =
      f.geometry.type === "LineString"
        ? [f.geometry.coordinates as number[][]]
        : f.geometry.type === "MultiLineString"
          ? (f.geometry.coordinates as number[][][])
          : [];
    const trench = f.properties?.class === "SUB";
    for (const line of lines)
      for (let i = 1; i < line.length; i++) {
        const c = unit(line[i - 1][1], line[i - 1][0]),
          d = unit(line[i][1], line[i][0]);
        const sc = dot(c, frame.pole),
          sd = dot(d, frame.pole);
        // Both ends on one side of the line's great circle: no crossing.
        if (sc === sd || sc < 0 === sd < 0) continue;
        const k = sc / (sc - sd);
        const { alongKm } = locate(frame, mix(c, d, 1 - k, k));
        if (alongKm >= 0 && alongKm <= frame.lengthKm) found.push({ alongKm, trench });
      }
  }
  // A boundary drawn as touching pieces is crossed once.
  found.sort((p, q) => p.alongKm - q.alongKm);
  const merged: Crossing[] = [];
  for (const c of found) {
    const last = merged.at(-1);
    if (last && c.alongKm - last.alongKm < 25) last.trench ||= c.trench;
    else merged.push({ ...c });
  }
  return merged;
}

/** Tick spacing for the distance axis: a round number giving no more than eight ticks. */
export function distanceStep(lengthKm: number): number {
  return [100, 200, 250, 500, 1000].find((step) => lengthKm / step <= 8) ?? 1000;
}

/** How many times larger depth is drawn than distance (1 means drawn to scale). */
export function depthStretch(plotWidth: number, plotHeight: number, lengthKm: number): number {
  return plotHeight / MAX_DEPTH_KM / (plotWidth / lengthKm);
}

export async function fetchCatalog(
  url: string,
  signal?: AbortSignal,
): Promise<{ quakes: CatalogQuake[]; complete: boolean }> {
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch {
    throw new QuakeError(
      msg("The USGS earthquake catalog could not be reached. Check the connection and try again."),
    );
  }
  // The catalog answers 204 No Content when no event matches.
  if (response.status === 204) return { quakes: [], complete: true };
  if (!response.ok)
    throw new QuakeError(msg("The USGS earthquake catalog is unavailable ({status})."), {
      status: response.status,
    });
  const quakes = parseCatalog(await response.text());
  return { quakes, complete: quakes.length < EVENT_LIMIT };
}

type Translate = (text: string) => string;
const english: Translate = (text) => translate("en", text);
// A spreadsheet runs a cell that starts with = + - or @ as a formula.
const safeText = (text: string) => (/^[=+\-@\t\r]/.test(text) ? `'${text}` : text);

/** The section's events as CSV, nearest A first, for a spreadsheet or a graph. */
export function sectionCsv(quakes: SectionQuake[], tr: Translate = english): string {
  const head = [
    tr("time (UTC)"),
    tr("magnitude"),
    tr("depth (km)"),
    tr("distance from A (km)"),
    tr("distance from the line (km)"),
    tr("latitude"),
    tr("longitude"),
    tr("place"),
    tr("USGS event id"),
  ];
  const rows = [...quakes]
    .sort((p, q) => p.alongKm - q.alongKm)
    .map((q) => [
      new Date(q.time).toISOString().replace(".000Z", "Z"),
      q.mag.toFixed(1),
      q.depthKm.toFixed(1),
      q.alongKm.toFixed(0),
      Math.abs(q.acrossKm).toFixed(0),
      q.lat.toFixed(3),
      q.lon.toFixed(3),
      safeText(q.place),
      safeText(q.id),
    ]);
  return [head, ...rows]
    .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
    .join("\n");
}

/** A line given in a link as "lat,lon,lat,lon", or null if the text is not one. */
export function parseLine(text: string | null): { from: LatLon; to: LatLon } | null {
  const v = (text ?? "").split(",").map((part) => (part.trim() ? Number(part) : NaN));
  if (v.length !== 4 || !v.every(Number.isFinite)) return null;
  const [lat1, lon1, lat2, lon2] = v;
  if ([lat1, lat2].some((lat) => Math.abs(lat) > 90)) return null;
  if ([lon1, lon2].some((lon) => Math.abs(lon) > 180)) return null;
  return { from: { lat: lat1, lon: lon1 }, to: { lat: lat2, lon: lon2 } };
}

export const lineParam = (from: LatLon, to: LatLon) =>
  [from.lat, from.lon, to.lat, to.lon].map((v) => Number(v.toFixed(2))).join(",");

/** Whether two picked points make a line the section can show. */
export function lineFits(from: LatLon, to: LatLon): boolean {
  const length = sectionFrame(from, to).lengthKm;
  return length >= MIN_LENGTH_KM && length <= MAX_LENGTH_KM;
}
