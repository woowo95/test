// Träden skymmer inte (steg 5.1.4.6): samlar det som ska synas genom kronorna, folk, djur, saker på marken, stationer,
// husen och det man valt, och låter trad.ts tona kronorna framför dem
import { H, W, alive, housesOf, husRutor, living, stationerOf } from '../sim';
import { piles, s } from './lage';
import { naraPlatser, valtTrad } from './markerat';
import { posOf } from './manniskor';
import { gaster } from './gaster';
import { djurSynliga } from './vaxter';
import { tonaTrad } from './trad';

export function drawTona() {
  const pt: { x: number; y: number }[] = [], nara: { x: number; y: number }[] = [];
  for (const p of living(s)) if (alive(p)) { const q = posOf(p); pt.push(q); nara.push(q); } // en ring runt folket (steg 6.8.14)
  for (const g of gaster()) { pt.push({ x: g.x, y: g.y }); nara.push({ x: g.x, y: g.y }); } // och runt gästerna: rövarna, handlaren, främlingen (steg 10.2.99)
  for (const d of djurSynliga()) pt.push({ x: d.x, y: d.y });
  for (const p of piles()) if (!p.stored) pt.push({ x: p.x, y: p.y }); // (en hög, ingen person)
  for (const st of stationerOf(s)) pt.push({ x: st.x, y: st.y });
  for (const h of housesOf(s)) for (const i of husRutor(h)) pt.push({ x: i % W, y: Math.floor(i / W) });
  // en ring också runt det markerade, utom ett träd (steg 16.3.389, markerat.ts): det markerade trädet ritas helt, och bara
  // kronorna framför det tonas (steg 9.2.138)
  tonaTrad(pt, naraPlatser(nara, djurSynliga()), W, H, valtTrad());
}
