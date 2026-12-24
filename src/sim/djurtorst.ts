import { gen } from './ord';
// Djurens törst (steg 10.10.31, Djuren i detalj: Djurens törst och vattenhon). Törsten växer per tid: på TAM.torstTim timmar
// vill djuret dricka igen, och det dricker en hel mängd vatten efter artens tal (dricker på raden i TAMDJUR). Var vattnet
// finns är rader i registret DJURVATTEN, prövade i ordning: snön när den ligger, stranden när hagen når vattnet (eller där
// djuret som går löst står), och vattenhon i hagen. Det lösa djuret (hunden, grisen, det som rymt) går till sjön eller ån som folk
// gör: det törstiga går till närmaste strandruta (strandMal) och dricker när det är framme (steg 16.3.117). Ett djur som inte får vatten ger ingen mjölk (boskap.ts) och dör efter
// TAM.torstDod timmar gånger sin tålighet. Att fylla hon är ett arbete bredvid fodringen (hoVal, raden fyllaHo i val.ts)
import { TAM, Tamdjur, tamArt, tamDor, tamEg, tamdjurOf } from './tamdjur';
import { Hage, hageById, halls, malHage, nedbetad } from './hage';
import { HO, hageVidVatten, hoFyll, hoI, hoarOf } from './vattenho';
import { snoPaMarken } from './vader';
import { TORST, drickPlats, hoKrok, vattenKarl } from './torst';
import { naVattnet } from './is';
import { kanGa } from './halsa';
import { ALDER, ageOf, byId, count, enTillDar } from './folk';
import { Station, isKlar, stationById, vidStation } from './stationer';
import { wearUsed } from './redskap';
import { toolsOf } from './agande';
import { karRymmer } from './vatskor';
import { notis } from './notiser';
import { Ting } from './agande';
import { H, HOUR_S, Person, State, W, inMap } from './typer';
import { strandNu } from './sjo';
import { blocked } from './byggnad';
import { tillVattnet } from './tamdjur';

const dricker = (d: Tamdjur) => tamArt(d.art).dricker ?? 1;
// djuret står på stranden (land intill vattnet, där folk dricker)
const paStranden = (s: State, d: Tamdjur) => { const x = Math.floor(d.x), y = Math.floor(d.y); return inMap(x, y) && !!strandNu(s)[y * W + x]; };
// närmaste strandruta från djuret, ring för ring, där det kan stå
function strandMal(s: State, d: Tamdjur) {
  const sh = strandNu(s), cx = Math.floor(d.x), cy = Math.floor(d.y);
  for (let r = 0; r < Math.max(W, H); r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = cx + dx, y = cy + dy;
    if (inMap(x, y) && sh[y * W + x] && !blocked(s, x + 0.5, y + 0.5)) return { x: x + 0.5, y: y + 0.5 };
  }
  return undefined;
}
// var djuret dricker: namnet och om det fick vatten (dricka tar det ur hon)
export const DJURVATTEN: { namn: string; dricka: (s: State, d: Tamdjur, h: Hage | undefined) => boolean }[] = [
  { namn: 'sno', dricka: s => snoPaMarken(s) > 0 }, // när snön ligger äter djuren snö
  { namn: 'stranden', dricka: (s, d, h) => h ? hageVidVatten(s, h) : d.fahus === undefined && paStranden(s, d) }, // hagen når vattnet, eller djuret går löst och står vid sjön eller ån
  { namn: 'vattenhon', dricka: (s, d, h) => { const t = h && hoI(s, h); if (!t || !isKlar(t) || (t.vatten ?? 0) < dricker(d)) return false; t.vatten! -= dricker(d); return true; } },
];
export function djurTorstSteg(s: State, dt: number) {
  for (const d of tamdjurOf(s)) {
    if (!dricker(d)) continue; // det djur som dricker så lite att det inte räknas blir inte törstigt (hönan, steg 16.3.60)
    d.torst = Math.min(1, (d.torst ?? 0) + dt / HOUR_S / TAM.torstTim);
    if (d.torst < 1) continue;
    const h = hageById(s, d.hage), still = halls(s, d); // det djur någon arbetar med dricker först efteråt (steg 16.3.449)
    const rad = still ? undefined : DJURVATTEN.find(r => r.dricka(s, d, h));
    if (rad) { d.torst = 0; d.torstTim = undefined; if (h === undefined && !d.mal?.slag) d.mal = undefined; count(s, 'djurDrack_' + rad.namn); continue; }
    if (!still && tillVattnet(d) && !d.mal) d.mal = strandMal(s, d); // det lösa djuret går till vattnet (betesdjurSteg flyttar det)
    d.torstTim = (d.torstTim ?? 0) + dt / HOUR_S;
    if (d.torstTim >= TAM.torstDod * tamEg(d).talighet) {
      const q = d.agare !== undefined ? byId(s, d.agare) : undefined;
      tamDor(s, d, 'torst');
      notis(s, 'djurtorst', `${q ? `${gen(q.name)}` : 'Byns'} ${tamArt(d.art).ord[1]} dog av törst.`, q ? [q.id] : [], { x: d.x, y: d.y });
    }
  }
}
// hur många djur som ska dricka ur hon: djuren i hagen, och de djur som flyttas dit från en nedbetad hage (malHage, steg 15.1.198).
// w: vad varje djur räknas som (1 för antalet, dricker för vattnet)
function drickerUr(s: State, t: Station, w: (d: Tamdjur) => number = () => 1) {
  let n = 0;
  const per = new Map<Hage, Tamdjur[]>();
  for (const d of tamdjurOf(s)) { const h = hageById(s, d.hage); if (!h) continue; if (hoI(s, h) === t) n += w(d); const l = per.get(h) ?? []; l.push(d); per.set(h, l); }
  for (const [h, l] of per) if (hoI(s, h) !== t && nedbetad(s, h)) { const dit = malHage(s, l.length, h); if (dit && hoI(s, dit) === t) for (const d of l) n += w(d); }
  return n;
}
// timmarna tills vattenhon är tom med det djuren som dricker ur den dricker (dricker var TAM.torstTim timme, djurTorstSteg),
// raden fyllaHo i val.ts (steg 16.3.87)
export const hoKvar = (s: State, t: Station) => { const per = drickerUr(s, t, dricker) / TAM.torstTim; return per > 0 ? (t.vatten ?? 0) / per : Infinity; };
// vattenhon som p fyller (raden fyllaHo i val.ts): den med störst poäng, TORST.hamtaDjur gånger hur tom hon är och hur många
// djur som dricker ur den, där det kärl p bär får plats och ingen annan redan bär vatten dit. Och vattnet att fylla kärlet vid
export function hoVal(s: State, p: Person): { spot: { x: number; y: number }; ref: number; karl: string; tim: number } | undefined {
  if (ageOf(p, s.now) < ALDER.vuxen || !kanGa(p)) return undefined;
  const karl = vattenKarl(s, p);
  if (!karl) return undefined;
  const ryms = karRymmer({ k: karl } as Ting);
  let best: Station | undefined, bs = 0;
  for (const t of hoarOf(s)) {
    if (!isKlar(t) || HO.rymmer - (t.vatten ?? 0) < ryms || !enTillDar(s, 'vatten', p, q => !!q.ho && q.ref === t.id, t.id)) continue; // två kan hjälpas åt (steg 10.11.8)
    const sc = TORST.hamtaDjur * (1 - (t.vatten ?? 0) / HO.rymmer) * drickerUr(s, t);
    if (sc > bs) { bs = sc; best = t; }
  }
  const spot = best && naVattnet(s, p) && drickPlats(s, p);
  return best && spot ? { spot, ref: best.id, karl, tim: hoKvar(s, best) } : undefined;
}
// framme vid vattnet: krukan eller säcken fylls och bärs till hon; framme vid hon hälls vattnet i, och kärlet blir kvar hos
// den som bar det (torst.ts anropar)
const karlHos = (s: State, p: Person, t: import('./typer').Task) => t.tool ? toolsOf(s, t.tool).find(q => q.hos === p.id) : undefined;
hoKrok.fylld = (s, p, t) => {
  const ho = stationById(s, t.ref), k = karlHos(s, p, t);
  if (!ho || !k) { p.task = undefined; return; }
  k.inne = { v: 'vatten', n: karRymmer(k) };
  const at = vidStation(ho); t.phase = 'back'; t.tx = at.x; t.ty = at.y; t.why = 'Bär vatten till vattenhon';
};
hoKrok.fram = (s, p, t) => { const ho = stationById(s, t.ref), k = karlHos(s, p, t); if (ho && k && hoFyll(s, ho, k, p) > 0) wearUsed(s, p, 1); };
