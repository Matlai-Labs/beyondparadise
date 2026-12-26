#!/usr/bin/env node
// Clips Natural Earth 10m land (public domain) to the excursion map's box and writes small SVG paths.
// Usage: node scripts/make-excursion-map-outline.mjs <ne_10m_land.json> [<ne_10m_minor_islands.json>]
// Sources: https://www.naturalearthdata.com/downloads/10m-physical-vectors/ (GeoJSON).
import fs from 'node:fs';

const BOX = { west: 38.6, east: 40.1, south: -8.3, north: -5.6 };
const WIDTH = 360;
const kx = WIDTH / (BOX.east - BOX.west);
const ky = kx / Math.cos((7 * Math.PI) / 180); // equirectangular, true to scale at 7° south
const HEIGHT = Math.round((BOX.north - BOX.south) * ky);

// Sutherland-Hodgman: keep the part of a ring on the inside of one box edge.
function clip(ring, inside, cross) {
  const out = [];
  ring.forEach((b, i) => {
    const a = ring[(i + ring.length - 1) % ring.length];
    if (inside(b)) { if (!inside(a)) out.push(cross(a, b)); out.push(b); }
    else if (inside(a)) out.push(cross(a, b));
  });
  return out;
}
const atX = (x) => (a, b) => [x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])];
const atY = (y) => (a, b) => [a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]), y];
const EDGES = [
  [(p) => p[0] >= BOX.west, atX(BOX.west)],
  [(p) => p[0] <= BOX.east, atX(BOX.east)],
  [(p) => p[1] >= BOX.south, atY(BOX.south)],
  [(p) => p[1] <= BOX.north, atY(BOX.north)],
];

const files = process.argv.slice(2);
if (!files.length) { console.error('usage: make-excursion-map-outline.mjs <geojson>...'); process.exit(1); }
const paths = [];
for (const file of files) {
  for (const { geometry: g } of JSON.parse(fs.readFileSync(file, 'utf8')).features) {
    for (const [outer] of g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates]) {
      const ring = EDGES.reduce((r, [inside, cross]) => (r.length ? clip(r, inside, cross) : r), outer);
      const pts = [];
      for (const [lon, lat] of ring) {
        const p = `${+((lon - BOX.west) * kx).toFixed(1)} ${+((BOX.north - lat) * ky).toFixed(1)}`;
        if (p !== pts[pts.length - 1]) pts.push(p);
      }
      if (pts.length > 2) paths.push(`M${pts.join('L')}Z`);
    }
  }
}
const out = {
  source: 'Natural Earth 10m land, public domain',
  box: BOX, width: WIDTH, height: HEIGHT, path: paths.join(''),
};
fs.writeFileSync(new URL('../src/data/excursion-map-outline.json', import.meta.url), JSON.stringify(out) + '\n');
console.log(`${paths.length} rings, ${out.path.length} bytes of path, viewBox ${WIDTH}x${HEIGHT}`);
