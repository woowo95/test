// Platsen för det spelaren har markerat (steg 16.3.389): kronorna runt en ruta utan träd blir genomskinliga medan dess ruta är
// öppen, som runt en person (ui/tona.ts). PLATS har en rad per flik som visar något på kartan. Ingen ritning här, så att testet
// (scenariot markeradkrona) frågar samma lista som bilden. Ett markerat träd har ingen plats här: det ritas helt (valtTrad)
import { Station, W, delarAv, eldById, eldXY, faltById, faltRuta, faltRutor, hageById, husById, husRutor, sjoarna, stationById, tornadoAndel, tornadoPos, zonesOf } from '../sim';
import { outPilesAt, s, sakVar, ui } from './lage';
import { valdFilt } from './flikar/filt';
import type { FlikId } from './panel';

type Punkt = { x: number; y: number }; // i rutor: rutans hörn, mitten av den är x + 0.5
const ytan = (r: Punkt & { w: number; h: number }) => { const ut: Punkt[] = []; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) ut.push({ x, y }); return ut; };
const rutor = (index: readonly number[]) => index.map(i => ({ x: i % W, y: Math.floor(i / W) }));
const mitt = (p: Punkt) => [{ x: p.x - 0.5, y: p.y - 0.5 }]; // det som har sin plats i mitten, inte i hörnet
const stationens = (t?: Station) => t ? delarAv(t).flatMap(ytan) : []; // varje del för sig

// rutan med det markerade trädet (steg 8.1.4), bara medan dess ruta är öppen
export const valtTrad = () => ui.tab === 'sak' && ui.sak.startsWith('r:') ? Number(ui.sak.slice(2)) : undefined;

function sakens(): Punkt[] {
  if (valtTrad() !== undefined) return [];
  const v = sakVar();
  if (v) return 'x' in v ? [v] : 'station' in v ? stationens(stationById(s, v.station)) : []; // den som bär saken har redan sin ring
  // det som sakVar inte känner: hagen och tornadon
  const hage = ui.sak.startsWith('H:') ? hageById(s, Number(ui.sak.slice(2))) : undefined;
  if (hage) return ytan(hage);
  return ui.sak === 'tornado' && s.tornado ? mitt(tornadoPos(s.tornado, tornadoAndel(s.tornado, ui.nu))) : [];
}
const PLATS: Partial<Record<FlikId, () => Punkt[]>> = {
  sak: sakens,
  station: () => stationens(stationById(s, ui.stationId)),
  hog: () => outPilesAt(ui.hogAt.x, ui.hogAt.y).length ? [ui.hogAt] : [],
  falt: () => { const f = faltById(s, ui.faltId); return f ? rutor(ui.faltRuta >= 0 ? [faltRuta(f, ui.faltRuta)] : faltRutor(f)) : []; },
  lager: () => { const z = zonesOf(s)[ui.lagerNr]; return z ? ytan(z) : []; },
  hus: () => { const h = husById(s, ui.husId); return h ? rutor(husRutor(h)) : []; },
  sjo: () => rutor(sjoarna(s.seed).rutor[ui.sjoNr] ?? []),
  eld: () => { const f = eldById(s, ui.eld) ?? s.fire; return f ? [eldXY(s, f)] : []; },
  filt: () => { const f = ui.byteNr < 0 ? valdFilt() : undefined; return f ? mitt(f) : []; },
};
export const markeradPlats = (): Punkt[] => (ui.tab && PLATS[ui.tab]?.()) ?? [];

// listan nara till tonaTrad (trad.ts): folket och gästerna, det markerade djuret (de rör sig, så bilden vet var de är) och
// platsen för det andra som är markerat
export const naraPlatser = (folk: readonly Punkt[], djur: readonly (Punkt & { id: number })[]): Punkt[] =>
  [...folk, ...ui.tab === 'djur' ? djur.filter(d => d.id === ui.djurId) : [], ...markeradPlats()];
