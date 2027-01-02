import * as PIXI from 'pixi.js';
import { BYTE, SEC, byId, clamp, filtMot, radByte } from '../sim';
import { ritaSlagen } from './stridkarta';
import { gaster } from './gaster';
import { s, ui } from './lage';
import { Ikoner, TS, lagerEfter, peopleG, pileLayer } from './scen';
import { posOf } from './manniskor';
import { skakarHand, symbolOver, symbolRuta } from './symbolplats';
import { FILT_SKALA, filtYta, iLuften, overlamnas, paFilten } from './sakbild';
import { filtBild, filtHorn, markenKring, synligaFiltar } from './filtmark';
import { valdFilt } from './flikar/filt';

// bytena på kartan (steg 4.4.1.1): filtarna med det som byts, och saken som går från hand till hand i ett litet byte eller en gåva
const filtLayer = new PIXI.Container(), handLayer = new PIXI.Container();
lagerEfter(filtLayer, pileLayer);
lagerEfter(handLayer, peopleG);
const filtIkoner = new Ikoner(filtLayer), handIkoner = new Ikoner(handLayer);
// en markerad filt får en vit kant, som en vald person en vit ring (steg 4.5.7.2); två filtar mitt emot varandra visas
// tillsammans (flikar/filt.ts), så båda får kanten
const kantG = new PIXI.Graphics();
lagerEfter(kantG, filtLayer);
// striden med rövarna ritas ovanpå folket
const framlingG = new PIXI.Graphics();
handLayer.addChild(framlingG);
// var en part i ett byte står: en bybo (posOf) eller en gäst, som handlaren (gaster.ts)
function platsAvPart(id: number) {
  const p = id > 0 ? byId(s, id) : undefined;
  return p ? posOf(p) : gaster().find(g => g.id === id);
}
const punkt = (q: { x: number; y: number }) => ({ x: q.x * TS, y: q.y * TS }); // en plats i rutor i världens punkter
// ett godkänt byte (steg 4.5.4.17): handslaget över båda medan BYTE.handslagSek går, sedan sakerna som går från den enas filt
// till den andras (BYTE.flyttSek). Bytena läses ur loggen, där raden har bytet med sig
function drawGodkant() {
  const H = BYTE.handslagSek * SEC, F = BYTE.flyttSek * SEC;
  // handslaget står ovanför huvudet på båda, som varje annan symbol (ui/symbolplats.ts, steg 16.3.392)
  for (const id of skakarHand(s, ui.nu)) { const o = symbolOver(id), q = o && symbolRuta('handslag', o); if (q) handIkoner.add('handslag', Math.round(q.x), Math.round(q.y), 1); }
  for (let i = s.log.length - 1; i >= 0; i--) {
    const e = s.log[i], d = ui.nu - e.t;
    if (d > H + F) break;
    const b = radByte(s, e);
    if (!b || d < H || !b.fa || !b.fb) continue;
    const k = clamp((d - H) / F, 0, 1);
    for (const [varor, a, c] of [[b.ag, b.fa, b.fb], [b.bg, b.fb, b.fa]] as const) iLuften(handIkoner, varor.map(v => v.k), punkt(a), punkt(c), k);
  }
}
export function drawHandel() {
  filtIkoner.start(); handIkoner.start(); framlingG.clear(); kantG.clear();
  const vf = ui.tab === 'filt' ? valdFilt() : undefined, markerad = vf ? [vf, filtMot(s, vf)] : [];
  drawGodkant();
  ritaSlagen(framlingG, ui.nu, TS); // striden med rövarna: vem som slår vem (steg 6.6.10)
  const mark = markenKring(s, ui.nu); // där det som är större än filten får ligga (steg 16.3.546)
  for (const f of synligaFiltar(s, ui.nu)) {
    // handlarens filt och bybornas (Björn valde efter v245: den förra för handlaren och version 1 för byborna, steg 4.5.2)
    const fk = filtBild(f), { x: x0, y: y0 } = filtHorn(f);
    filtIkoner.add(fk, x0, y0, FILT_SKALA);
    if (markerad.includes(f)) { const Y = filtYta(fk); kantG.lineStyle(1.5, 0xffffff, 1).drawRect(x0 + Y.x - 1, y0 + Y.y - 1, Y.w + 2, Y.h + 2).lineStyle(0); }
    // sakerna på filten, i full storlek och inom filtens sidor (steg 16.3.488), och de för stora bredvid den (ui/sakbild.ts)
    // ett godkänt byte (steg 4.5.4.17): sakerna ligger kvar under handslaget, är i luften medan de går över (drawGodkant) och
    // ligger sedan på den andra filten tills filtarna plockas ihop
    const d = f.byt === undefined ? 0 : ui.nu - f.byt, H = BYTE.handslagSek * SEC;
    const varor = d < H ? f.varor : d < H + BYTE.flyttSek * SEC ? [] : filtMot(s, f)?.varor ?? [];
    paFilten(filtIkoner, varor.map(v => v.k), fk, x0, y0, mark);
  }
  for (const o of s.overl ?? []) {
    const f = (ui.nu - o.t) / (BYTE.overlSek * SEC);
    if (f < 0 || f > 1) continue;
    const a = platsAvPart(o.a), b = platsAvPart(o.b);
    if (!a || !b) continue;
    overlamnas(handIkoner, o.k, punkt(a), punkt(b), clamp(f, 0, 1));
  }
  filtIkoner.end(); handIkoner.end();
}
