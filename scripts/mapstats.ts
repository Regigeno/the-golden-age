import { writeFileSync } from 'node:fs';
import { WORLD } from '../src/map/world';

const { provinces, regions } = WORLD;
console.log(`provinces: ${provinces.length}, regions: ${regions.length}, edges: ${WORLD.edges.length}`);
const areas = provinces.map((p) => p.area).sort((a, b) => a - b);
console.log(`area min ${areas[0].toFixed(1)} median ${areas[areas.length >> 1].toFixed(1)} max ${areas[areas.length - 1].toFixed(1)}`);
for (const r of regions) {
  console.log(`${r.key.padEnd(16)} ${String(r.provinces.length).padStart(3)} provinces, seat "${provinces[r.seat].name}"`);
}
const isolated = provinces.filter((p) => p.neighbors.length === 0);
console.log(`isolated: ${isolated.length}; moon link ${WORLD.moonLink.floor} <-> ${WORLD.moonLink.moon}`);

const colors = ['#e6194b', '#3cb44b', '#ffe119', '#4363d8', '#f58231', '#911eb4', '#46f0f0', '#f032e6', '#bcf60c', '#fabebe', '#008080', '#e6beff', '#9a6324', '#fffac8', '#800000', '#aaffc3', '#808000', '#ffd8b1', '#000075', '#808080'];
const svg = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-31 -25 62 50" width="1240" height="1000" style="background:#222">`];
for (const p of provinces) {
  const pts = p.poly.map(([x, z]) => `${x.toFixed(2)},${z.toFixed(2)}`).join(' ');
  svg.push(`<polygon points="${pts}" fill="${colors[p.region % colors.length]}" fill-opacity="${p.isSeat ? 1 : 0.6}" stroke="#111" stroke-width="0.08"/>`);
}
svg.push('</svg>');
writeFileSync('/tmp/shots/map.svg', svg.join('\n'));
