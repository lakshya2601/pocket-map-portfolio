import { INDIA_RINGS } from "@/data/india-outline";

// Equirectangular projection with a cos(latitude) correction at India's centre,
// so the country keeps its familiar shape on a flat sheet of paper.
const LAT0 = 22;
const K = Math.cos((LAT0 * Math.PI) / 180);
const LON_MIN = 68;
const LAT_MAX = 37.2;

type LonLat = readonly [number, number];

function raw([lon, lat]: LonLat): [number, number] {
  return [(lon - LON_MIN) * K, LAT_MAX - lat];
}

const pts = INDIA_RINGS.flat().map(raw);
const WIDTH = Math.max(...pts.map((p) => p[0]));
const HEIGHT = Math.max(...pts.map((p) => p[1]));

/** Aspect ratio (width / height) of the projected outline. */
export const INDIA_ASPECT = WIDTH / HEIGHT;

/**
 * Projects a [lon, lat] into a box `w` wide (height = w / INDIA_ASPECT),
 * origin at the top-left corner, y pointing down.
 */
export function project(p: LonLat, w = 1000): [number, number] {
  const s = w / WIDTH;
  const [x, y] = raw(p);
  return [x * s, y * s];
}

/** SVG path data for the whole outline, sized to width `w`. */
export function indiaPath(w = 1000): string {
  return INDIA_RINGS.map(
    (ring) =>
      "M" +
      ring
        .map((c) => {
          const [x, y] = project(c, w);
          return `${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join("L") +
      "Z",
  ).join("");
}
