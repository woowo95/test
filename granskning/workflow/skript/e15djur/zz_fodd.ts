// varför föds inga ungar: varje riktig timme prövas villkoren i foda (boskap.ts:110) för varje hona
import './utc';
import * as SIM from '../sim';
import { lasBy } from './delby';
import { tamdjurOf, tamArt, tamAlder, arHona } from '../sim/tamdjur';
import { rymsEnTill, BOSKAP } from '../sim/boskap';
import { hagarOf, hageDygn, betesTal } from '../sim/hage';
import { hoAv, VINTER } from '../sim/slatter';
const [fil, tim] = process.argv.slice(2); const s = lasBy(fil);
const ut: Record<string, number> = {};
for (let h = 0; h < Number(tim); h++) {
  for (let m = 0; m < 60; m++) SIM.step(s, 60);
  const alla = tamdjurOf(s);
  for (const d of alla) { const a = tamArt(d.art); if (!a.bete || !a.unge || !arHona(d)) continue;
    const k = !(tamAlder(s, d) >= a.vuxen) ? 'ung' : d.hunger >= BOSKAP.hungrig ? 'hungrig' : !alla.some(q => q.art === d.art && !arHona(q) && tamAlder(s, q) >= tamArt(q.art).vuxen) ? 'ingen hane' : !rymsEnTill(s, d.art) ? (hagarOf(s).some(g => hageDygn(s, g, a.ater) >= BOSKAP.beteDygn) ? 'höet' : 'betet') : 'kan';
    ut[d.art + ':' + k] = (ut[d.art + ':' + k] ?? 0) + 1; }
  if (h % 24 === 23) console.log(h + 1, JSON.stringify(ut), 'hö', hoAv(s), 'behov', (betesTal(s) + 1) * VINTER.hoPerDjur, 'hagar', hagarOf(s).map(g => +hageDygn(s, g, 1).toFixed(1)));
}
