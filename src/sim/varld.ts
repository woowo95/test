import { lasVagnytta } from './vagnytta';
import { balans } from './balans';
import { rovarFlockar } from './rovare';
import { TROSHUS_DELAR, planRutor, vaggSorter, vuxnaTroende } from './troshus';
import { delarAv, delarIRad, rivStation, stationAt, stationDef, vaxStationer } from './stationer';
import { nyaGrannbyar } from './grannbyar';
import { gastBar, gastVapenSatt, gastAv, nyGast, nyttGastId } from './gast';
import { gastNyckel } from './gastliv';
import { stepDelning } from './delning';
import { ingetIElden, inZone, put, setStock, zonesOf } from './lager';
import { kyrkaId } from './egendom';
import { helaHangande } from './matlagning';
import { newTing } from './agande';
import { BYN } from './egendom';
import { SAKER, isTool } from './saker';
import { MATERIAL, isWall } from './byggnad';
import { utanBuskar } from './mark';
import { enOrd, stor } from './ord';
import { kladNyckel } from './klader';
import { KARTA, behoverStorreKarta, storreKarta } from './kartflytt';
import { VAR, iIstiden, kalender, nyKalender } from './tid';
import { ageOf, getRel, iMallen, log, newPerson, nodDod, relKey, startSkills } from './folk';
import { newSeder, sederTarget } from './seder';
import { rnd } from './slump';
import { DAY, HANT_SKILLS, MIN, Person, Rel, State, simulera, useMap, type Act, type Task } from './typer';
import { startSmak } from './rykten';
import { skrivStycken } from './trotext';
import { hogtidForm, hogtidVarde, hogtider } from './kult';
import { newFire } from './eld';
import { laggGruvor } from './gruva';
import { varldMark } from './varlden';
import { radKrok, type VarldRad } from './radtal';
import { tanke, tankeNyckel } from './tankar';
import { ACTS } from './handlingar';
import { grannarBada } from './grannat';
import { honsFranFlock } from './hons';
import type { Handlare } from './handel';
import { UTTAG_IDS, utanLager } from './fynd';

// ---------- skapa värld ----------
// storlek: kartans storlek, för testerna av äldre byar (en ny by får KARTA.bredd × KARTA.hojd, kartflytt.ts)
//
// Ur den långa kodkartan (steg 16.1.47):
// Ny by (`createState`) och `migrate()`, som lagar äldre sparfiler. Uppgraderingarna är numrerade i registret
// `UPPGRADERINGAR`; byn minns den senaste (`s.v`, en ny by får `SPARVERSION`), och bara de nyare körs. Den äldsta by som
// går att öppna har `s.v` = `ALDSTA_SPARNING` (24, v378); en äldre ger felet `ForGammalBy`, som `tolkaText` i
// ui/lagring.ts lägger i `lasFel.forGammal` så att spelet kan säga att byn är för gammal (steg 12.1.71). Registret
// börjar därför med nr 25
const START_KLADER = ['rock', 'byxor', 'skor'] as const;
// kläderna från början (steg 10.2.73): 1 = alla har dem på sig. Scenarierna, som prövar annat, börjar utan (storlek.ts)
export const START = balans('start', { klader: 1 });
export function createState(seed: number, now: number, storlek = { W: KARTA.bredd, H: KARTA.hojd }): State { return simulera(() => skapaBy(seed, now, storlek)); } // som simuleringen (typer.ts)
// grundarna kom som ett resande sällskap långt bortifrån, och så gör de som återgrundar en utdöd by: deras trasiga vagn står på
// startplatsen, i lagret där de första sakerna ligger (steg 11.6.13). Finns redan en vagn, eller något annat på rutan, står den kvar
export function stallVagn(s: State) {
  if (s.stationer?.some(t => t.k === 'vagn')) return;
  const z = zonesOf(s)[0], a = s.stackar?.find(q => z && inZone(z, q.x, q.y)), x = a?.x ?? z?.x, y = a?.y ?? z?.y;
  if (x === undefined || y === undefined || stationAt(s, x, y)) return;
  (s.stationer ??= []).push({ id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'vagn', x, y, kvar: 0 });
  s.byggV = (s.byggV ?? 0) + 1;
}
// en by utan folk och saker: grunden för en ny by och för en väckt by (vackt.ts, steg 11.13.2)
export function tomBy(seed: number, founded: number, now: number, storlek: { W: number; H: number }, mer: Partial<State> = {}): State {
  const s: State = { v: SPARVERSION, seed, founded, now, people: [], rels: {}, nextId: 1, log: [], lastAgeIdx: VAR, fire: newFire(), seder: newSeder(), W: storlek.W, H: storlek.H, kal: nyKalender(now), ...mer };
  useMap(s);
  return s;
}
function skapaBy(seed: number, now: number, storlek: { W: number; H: number }): State {
  // en liten koloni: två par och ett barn, utan eld och med lite mat och grenar
  const s = tomBy(seed, now, now, storlek);
  setStock(s, { bar: 30, grenar: 20 });
  stallVagn(s);
  utanBuskar(s); // de slog läger där det var fritt (steg 16.3.202)
  const adults: [string, number][] = [['m', 30], ['k', 27], ['m', 23], ['k', 21]];
  for (const [sex, age] of adults) s.people.push(newPerson(s, sex as 'm' | 'k', now - (age + rnd(s, 'folk')) * DAY));
  const [a, b, c, d] = s.people;
  for (const p of s.people) p.grundare = true;
  pair(s, a, b, true); pair(s, c, d, true);
  s.people.push(newPerson(s, rnd(s, 'folk') < 0.5 ? 'm' : 'k', now - (4 + rnd(s, 'folk') * 0.5) * DAY, b, a));
  // startfärdigheter efter ålder
  for (const p of s.people) { startSkills(s, p, ageOf(p, now)); startSmak(s, p); }
  // kläderna från början (steg 10.2.73): alla har enkla kläder och skor av harskinn som de haft med sig och har på sig, och de vuxna
  // kan sy nya (steg B.72); de slits som andra plagg. Sparade byar får inga nya kläder
  if (START.klader) for (const p of s.people) for (const pl of START_KLADER) newTing(s, kladNyckel(pl, 'kaninskinn'), 1, p.id).bar = p.id;
  s.seder.v = sederTarget(s);
  stepDelning(s); // en ny by är fattig och delar nästan allt
  nyaGrannbyar(s); // byn får sin värld, och grannarna är byarna i dess grannät (steg 4.4.3, 11.2.15)
  log(s, `${s.people.length} människor slog sig ner vid sjön. De har ingen eld ännu.`, 'world');
  return s;
}


// ---------- uppgradering av sparade byar ----------
// Varje ändring av hur en by sparas får en rad här, med nästa nummer. s.v är numret på den senaste uppgraderingen
// byn fått; migrate kör de som är nyare, i nummerordning. En ny by får det senaste numret och behöver inga.
// En by sparad före v378 (s.v under ALDSTA_SPARNING) går inte att öppna (steg 12.1.71): migrate kastar ForGammalBy, och
// spelet säger att byn är för gammal. Uppgraderingarna före den är borttagna.
export const ALDSTA_SPARNING = 24; // uppgraderingen i v378
export class ForGammalBy extends Error {
  constructor(public v: number) { super(`Byn är sparad i en för gammal version av spelet (sparversion ${v}, före v378) och går inte att öppna.`); this.name = 'ForGammalBy'; }
}
const SVAMP_V = 104; // uppgraderingen som gör två sorters svamp av tre (steg 16.3.466)
const RIK_FORR = 200; // målet för husen och varorna per person i världens rader (RAD.rikPer) före uppgradering 107
export const UPPGRADERINGAR: [number, string, (s: State) => void][] = [
  [25, 'v510: de nya vågskålarna (steg 8.3.4 och 8.3.5) börjar på noll', s => { s.seder.v.fortjanst ??= 0; s.seder.v.fejd ??= 0; s.seder.v.krig ??= 0; s.seder.v.natur ??= 0; s.seder.v.andlig ??= 0; }],
  [26, 'v513: färdigheten Läkekonst (steg 9.5.7) börjar på noll', s => { for (const p of s.people) p.skill.lakekonst ??= 0; }],
  [27, 'v518: handlaren är en person bland folket (steg 9.2.111, gast.ts): namnet, hemmet, klanen, platsen och färdigheten flyttar till personen', s => {
    const h = s.handlare as (import('./handel').Handlare & { namn?: string; hem?: string; klan?: number; sex?: 'm' | 'k'; x?: number; y?: number; handel?: number; fodd?: number; smitta?: import('./sjukdom').SjukId }) | undefined;
    if (!h || h.namn === undefined || gastAv(s, h.id)) return;
    const p = nyGast(s, { id: h.id, namn: h.namn, sex: h.sex ?? 'm', fodd: h.fodd ?? s.now - 35 * DAY, rad: { sort: 'handlare', klan: h.klan, hem: h.hem }, x: h.x ?? h.mx, y: h.y ?? h.my, nyckel: gastNyckel(h.klan, h.namn), skill: { handel: h.handel ?? 0 } });
    if (h.smitta) p.smitta = h.smitta;
    s.people.push(p);
    for (const k of ['namn', 'hem', 'klan', 'sex', 'x', 'y', 'handel', 'fodd', 'smitta'] as const) delete h[k];
  }],
  [28, 'v518: rövarna är personer bland folket (steg 9.2.112, rovare.ts): flocken minns bara deras id', s => {
    type Gammal = { namn: string; sex: 'm' | 'k'; st: { styrka: number; uthallighet: number; mod: number; smidighet: number; skicklighet: number }; vapen: import('./strid').Vapen; blod: number; fodd?: number; x?: number; y?: number; spar?: number[]; bar?: Record<string, number>; anhorig?: string };
    for (const f of rovarFlockar(s)) {
      if (!f || !f.folk.some(r => typeof r !== 'number')) continue;
      f.folk = (f.folk as unknown as Gammal[]).map(r => {
        const ov = Math.max(0, (r.st.skicklighet - 5) * 2);
        const p = nyGast(s, { id: nyttGastId(s), namn: r.namn, sex: r.sex, fodd: r.fodd ?? s.now - 30 * DAY, rad: { sort: 'rovare', klan: f.klan, ...(r.spar ? { spar: r.spar } : {}), ...(r.bar ? { bar: r.bar } : {}), ...(r.anhorig ? { anhorig: r.anhorig } : {}) }, x: r.x ?? f.x, y: r.y ?? f.y, nyckel: gastNyckel(f.klan, r.namn), pot: { styrka: r.st.styrka, uthallighet: r.st.uthallighet, mod: r.st.mod, smidighet: r.st.smidighet }, skill: { narstrid: ov, traff: ov } });
        gastVapenSatt(s, p, r.vapen); // vapnet hen hade är en sak hen bär (steg 10.1.8)
        p.blod = r.blod;
        s.people.push(p);
        return p.id;
      });
    }
  }],
  [29, 'v521: örtköket står i tre delar (steg 9.4.3): härden, torkstället och bänken i en rad där örtköket stod', s => {
    for (const t of s.stationer ?? []) if (t.k === 'ortkok' && !t.delar?.length) { const d = delarIRad(t.k, t.x, t.y, t.rot); if (d) t.delar = d; }
  }],
  [30, 'v521: pyntet lerkruka (steg 4.3.4) är inte längre en möbel: varje lerkruka blir en stor lerkruka (steg 9.4.11) på samma plats, med samma ägare och kvalitet', s => {
    for (const t of (s.stationer ?? []).filter(q => q.k === 'kruka')) {
      if (t.kvar <= 0) (s.ting ??= []).push({ id: s.nextTing = (s.nextTing ?? 0) + 1, k: 'lerkruka_stor', c: 1, agare: t.ag ?? 0, x: t.x, y: t.y, ...(t.q !== undefined ? { q: t.q } : {}) }); // ägaren, eller byn (0)
    }
    s.stationer = (s.stationer ?? []).filter(q => q.k !== 'kruka');
  }],
  [31, 'v521: vätskorna i behållare (steg 9.4.14): en fylld vattensäck har vatten i sig, tjäran läggs i stora lerkrukor och salvan och benlimmet i näveraskar som är byns', s => {
    const ting = (s.ting ??= []);
    for (const t of ting) if (t.fylld) { t.inne = { v: 'vatten', n: 1 }; delete t.fylld; }
    const ny = (k: string, x: number, y: number, v: 'tjara' | 'salva' | 'benlim', n: number) => ting.push({ id: s.nextTing = (s.nextTing ?? 0) + 1, k, c: 1, agare: 0, x, y, inne: { v, n } });
    for (const a of s.stackar ?? []) {
      if (a.k !== 'tjara' && a.k !== 'salva' && a.k !== 'benlim') continue;
      let n = Math.floor(a.n + 1e-9);
      while (n > 0) { const d = a.k === 'tjara' ? Math.min(10, n) : 1; ny(a.k === 'tjara' ? 'lerkruka_stor' : 'naverask', a.x, a.y, a.k, d); n -= d; }
      a.n = 0;
    }
    s.stackar = (s.stackar ?? []).filter(a => a.n > 1e-9 || (a.k !== 'tjara' && a.k !== 'salva' && a.k !== 'benlim'));
  }],
  [32, 'v522: färdigheten Odling (steg 9.7.7) börjar på noll', s => { for (const p of s.people) p.skill.odling ??= 0; }],
  [33, 'v523: rättens hållbarhet är medelvärdet av ingrediensernas (steg 9.6.7): en rätt som höll länge (_l) håller tio dygn', s => {
    const nytt = (k: string) => /^r_\w+_l$/.test(k) ? k.slice(0, -2) + '_h10' : k;
    const gå = (o: unknown): unknown => {
      if (typeof o === 'string') return nytt(o);
      if (ArrayBuffer.isView(o)) return o;
      if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) o[i] = gå(o[i]); return o; }
      if (o && typeof o === 'object') { const r = o as Record<string, unknown>; for (const k of Object.keys(r)) { const v = gå(r[k]), n = nytt(k); if (n !== k) delete r[k]; r[n] = v; } }
      return o;
    };
    gå(s);
  }],
  [34, 'v523: färdigheten Djurskötsel (steg 9.8.1) börjar på noll', s => { for (const p of s.people) p.skill.skotsel ??= 0; }],
  [35, 'v524: stolpen och skjulen tas bort (steg 9.2.137): skjulen och stolparna rivs, veden i stolparna kommer tillbaka, och Byggplanen planerar torkhuset och vedboden på nytt som vanliga hus', s => {
    const skjul = new Set((s.hus ?? []).filter(h => (h as { skjul?: 1 }).skjul).map(h => h.id));
    let ved = 0;
    for (const b of s.byggen ?? []) if (b.m === 'stolpe' || (b.hus !== undefined && skjul.has(b.hus))) ved += b.mat ?? 0;
    s.byggen = (s.byggen ?? []).filter(b => b.m !== 'stolpe' && !(b.hus !== undefined && skjul.has(b.hus)));
    s.hus = (s.hus ?? []).filter(h => !skjul.has(h.id));
    s.byggV = (s.byggV ?? 0) + 1; s.byggBehov = undefined;
    if (ved >= 1) put(s, 'ved', Math.floor(ved));
  }],
  [36, 'v525: striderna sker på kartan (system 10.1). Strider som pågick på det gamla sättet (uppspelade vid sidan av kartan) avbryts, de sparade striderna för arenan tas bort, och ett rövargäng på kartan fortsätter efter det nya förloppet', s => {
    const o = s as unknown as Record<string, unknown>;
    delete o.strider; delete o.djurStrider;
    for (const f of rovarFlockar(s)) if (f) delete (f as unknown as Record<string, unknown>).strid;
    for (const p of s.people) { p.framme = undefined; if (p.task?.act === 'strid' && !s.kartStrider?.length) p.task.until = Math.min(p.task.until, s.now); }
  }],
  [37, 'v527: timret är virke (steg 10.2.70): väggarna står kvar, och det som burits till en timmervägg räknas om från ved till virke (5 ved är 1 virke)', s => {
    for (const b of s.byggen ?? []) if (b.m === 'timmer') { b.mat = Math.min(MATERIAL.timmer!.n, Math.round(b.mat / 5)); if (b.lm !== undefined) b.lm = Math.round(b.lm / 5); }
  }],  [38, 'v527: örtköket, bakugnen och rökeriet har egna eldar (steg 10.2.85): en deg som står i ugnen och det som hänger i rökeriet får en eld som brinner, så att de blir klara som förut', s => {
    for (const t of s.stationer ?? []) {
      if (t.deg) t.eld = { ved: 1, lit: 1 };
      if (t.k === 'rokeri' && t.tork?.length) { for (const q of t.tork) q.rok = s.now - q.t; t.eld = { ved: 2, lit: 1 }; }
    }
  }],  [39, 'v527: trägolvet läggs av plankor (steg 10.2.90): det som burits till ett trägolv räknas om från ved till plankor (2 ved är 1 planka), och ett trägolv som inte är lagt än blir jordgolv när ingen kan göra plankor', s => {
    const kan = (s.people ?? []).some(p => (p.tek?.klyvplats ?? 0) >= 1);
    for (const b of s.byggen ?? []) if (b.m === 'tra') {
      if (b.b < 1 && !kan) { b.m = 'jord'; b.mat = 0; b.lm = undefined; continue; }
      b.mat = Math.min(1, Math.round(b.mat / 2)); if (b.lm !== undefined) b.lm = Math.min(1, Math.round(b.lm / 2));
    }
  }],
  [40, 'v528: buden bär ett värde (steg 10.3.1): varje antaget bud blir raden, utan värde, och tiden tron grundades som tiden det antogs', s => {
    for (const tr of s.tron ?? []) if (tr.bud) tr.bud = (tr.bud as unknown[]).map(b => typeof b === 'string' ? { id: b as import('./kyrka').BudId, t: tr.t } : b as import('./kyrka').AntagetBud);
  }],
  [41, 'v528: ritualerna är bud (steg 10.3.3): trons högtider blir bud som redan antagits, med formen efter skalan Fest – Försakelse', s => {
    for (const tr of s.tron ?? []) {
      if (tr.slut !== undefined || ((tr as { niva?: number }).niva ?? 0) < 2 || tr.bud?.some(b => b.id === 'hogtid')) continue;
      const n = hogtider(tr);
      for (let ai = 0; ai < 4; ai++) if ((tr.id + ai) % 4 < n) (tr.bud ??= []).push({ id: 'hogtid', v: hogtidVarde(ai, hogtidForm(tr)), t: tr.t });
    }
  }],
  [42, 'v528: den dödes saker är bud (steg 10.3.5): en tro långt åt Livet efter, som redan gav gravgåvor, får budet Gravgåvor', s => {
    for (const tr of s.tron ?? []) if (tr.slut === undefined && (tr.sk?.livet ?? 0) >= 60 && !tr.bud?.some(b => b.id === 'gravgava')) (tr.bud ??= []).push({ id: 'gravgava', t: tr.t });
  }],
  [43, 'v528: trons tyngd (steg 10.3.8): den sparade nivån tas bort, tyngden räknas när någon frågar', s => {
    for (const tr of s.tron ?? []) delete (tr as { niva?: number }).niva;
  }],
  [44, 'v528: den heliga platsen är ett bud (steg 10.3.10): trons platser blir antagna bud oavsett tyngd', s => {
    for (const h of s.heliga ?? []) {
      const tr = s.tron?.find(q => q.id === h.tro), v = `${h.x},${h.y}`;
      if (tr && !h.skandad && !tr.bud?.some(b => b.id === 'helig' && b.v === v)) (tr.bud ??= []).push({ id: 'helig', v, t: h.t });
    }
  }],
  [45, 'v528: prästens bud (steg 10.3.11): den slumpade regeln om vem som får bli präst blir ett antaget bud, och en tro med präst har budet om dräkten', s => {
    for (const tr of s.tron ?? []) {
      const r = (tr as { prastRegel?: string }).prastRegel; delete (tr as { prastRegel?: string }).prastRegel;
      if (tr.slut !== undefined) continue;
      if (r === 'k' || r === 'm') (tr.bud ??= []).push({ id: r === 'k' ? 'prastKvinna' : 'prastMan', t: tr.t });
      if (tr.prast !== undefined && !tr.bud?.some(b => b.id === 'drakt')) (tr.bud ??= []).push({ id: 'drakt', t: tr.t });
    }
  }],
  [46, 'v528: prästen är ett bud (steg 10.3.12): en tro med levande präst har budet Tron ska ha en präst', s => {
    for (const tr of s.tron ?? []) {
      const pr = tr.prast !== undefined ? s.people.find(p => p.id === tr.prast) : undefined;
      if (tr.slut === undefined && pr && pr.died === undefined && pr.tro === tr.id && !tr.bud?.some(b => b.id === 'prast')) (tr.bud ??= []).push({ id: 'prast', t: tr.t });
    }
  }],
  [47, 'v528: Inget kött på heliga dagar förbjuder inte längre slakten (steg 10.3.16), så lagen ur budet finns inte', s => {
    if (s.styre?.lagar) s.styre.lagar = s.styre.lagar.filter(l => l.id !== 'bud_kottHelg');
  }],
  [48, 'v528: kyrkans förråd är saker i lagret som tron äger (steg 10.3.17); talen läggs ut som hela saker, och en död tros blir byns', s => {
    for (const tr of s.tron ?? []) {
      for (const [k, v] of Object.entries(tr.forrad ?? {})) { const n = Math.floor(v + 1e-9); if (n >= 1) put(s, k, n, tr.slut === undefined ? { [kyrkaId(tr.id)]: n } : undefined); }
      delete tr.forrad;
    }
  }],
  [49, 'v528: trons hus byggs (steg 10.3.19): ett gammalt hov eller tempel blir en klar plan som byggs från början, och ingen bygger längre hovet', s => {
    for (const tr of s.tron ?? []) {
      if ((tr.hov || tr.tempel) && tr.slut === undefined) {
        const pl = (tr.plan ??= {});
        pl.storlek ??= 'lagom'; pl.form ??= 'kvadrat'; pl.altare ??= 'ja'; pl.gudabild ??= tr.gudabild ? 'ja' : 'nej'; pl.bank ??= 'nej';
        if (TROSHUS_DELAR.vagg.fragas?.(s, tr)) pl.vagg ??= vaggSorter(s)[0];
        tr.planRutor ??= planRutor(s, tr, pl.storlek); tr.planVuxna ??= vuxnaTroende(s, tr).length;
        for (const d of ['gudabild', 'bank'] as const) if (pl[d] === 'nej') (tr.planNej ??= {})[d] ??= { pa: Math.sign(TROSHUS_DELAR[d].passar(s, tr, 'ja')), golv: 0 }; // tas upp igen när huset står (steg 10.3.21)
      }
      delete tr.hov; delete tr.tempel; delete tr.gudabild;
    }
    for (const p of s.people) if ((p.task?.act as string | undefined) === 'hovbygge') p.task = undefined;
  }],
  [50, 'v529: gravarna blir jordhögar som får sin vård av den som minns den döda (steg 10.4.2), ledaren nu har varit ledare, och trons gravplats blir ett bud (steg 10.4.6)', s => {
    for (const g of s.gravar ?? []) if ((g.stil as string) === 'hog') g.stil = 'jord';
    const l = s.styre?.ledare !== undefined ? s.people.find(p => p.id === s.styre!.ledare) : undefined; if (l) l.ledde = true;
    // trons gravplats blir ett bud (steg 10.4.6), och platsen den redan har behåller sina gravar
    const BUDET = { helig: ['gravHelig', 'helig'], vatten: ['gravSjo', 'sjo'], bryn: ['gravBryn', 'bryn'], by: ['gravNara', 'nara'] } as const;
    for (const tr of s.tron ?? []) {
      if (!tr.gravSlag) continue;
      const [bud, k] = BUDET[tr.gravSlag];
      if (!tr.bud?.some(b => b.id === bud)) (tr.bud ??= []).push({ id: bud, t: s.now });
      const pl = s.gravplatser, gl = pl?.[`t${tr.id}`];
      if (pl && gl) { if (k !== 'nara') pl[`t${tr.id}${k}`] ??= gl; delete pl[`t${tr.id}`]; }
      delete tr.gravSlag;
    }
  }],
  [51, 'v530: seden Delning – Ägande tas bort; Sammanhållning flyttar delningen (steg 10.5.1)', s => {
    delete (s.seder.v as Record<string, number>).delning;
    if (s.styre) s.styre.oppna = s.styre.oppna.filter(k => (k as string) !== 'delning');
  }],
  [52, 'v531: skattelagen blir en skatt på rikedomen, och skatten till ledaren och gästabudet tas bort (steg 10.5.3)', s => {
    delete (s as State & { skattLedare?: number }).skattLedare;
    if (s.delning) s.delning = { andel: s.delning.andel };
  }],
  [53, 'v532: minnet av vad handlarna köpt och flaggan handel tas bort; handelsmålet räknas en gång i timmen (steg 10.5.13)', s => {
    delete (s as State & { handlarKopt?: unknown }).handlarKopt;
    if (s.handlare) delete (s.handlare as { kopt?: unknown }).kopt;
    for (const p of s.people) if (p.task) delete (p.task as { handel?: unknown }).handel;
  }],
  [54, 'v530: bonaden tas bort; de som hänger tas ner och skinnet och repet läggs i förrådet (steg 10.2.110)', s => {
    for (const t of s.stationer ?? []) if (t.k === 'bonad' && t.kvar <= 0) { put(s, 'skinn', 1); put(s, 'rep', 1); }
    if (s.stationer) s.stationer = s.stationer.filter(t => t.k !== 'bonad');
    for (const p of s.people) { if (p.tek) delete p.tek.bonad; if (p.task?.act === 'station' && p.task.tool === 'bonad') p.task = undefined; }
  }],
  [55, 'v530: en station ute som ett hus byggts ut över rivs, som när huset byggs ut nu (steg 10.2.77)', s => {
    for (const t of [...(s.stationer ?? [])]) if (!t.inne && delarAv(t).some(q => { for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) if (isWall(s, x + 0.5, y + 0.5)) return true; return false; }))
      rivStation(s, t, `${stor(enOrd(stationDef(t.k)!))} ${stationDef(t.k)!.namn.toLowerCase()} revs, eftersom ett hus byggts ut över den.`);
  }],
  [56, 'v531: grannklanerna blir byar i världen (steg 11.2.15)', s => {
    const fore = new Set(s.varld?.rader?.map(r => r.nr));
    nyaGrannbyar(s, s.klaner, false); delete s.klaner;
    for (const r of s.varld?.rader ?? []) if (!fore.has(r.nr) && r.nr !== s.varld!.huvud) radKrok.sattTek(r, r.tek); // en rad görs i dagens mått, och delarna fylls i så att det syns (uppgradering 107)
  }],
  [57, 'v532: priserna finns i raden, de slumpade priserna hos grannbyarna tas bort (steg 11.6.3)', s => { for (const r of s.varld?.rader ?? []) if (r.syn) delete r.syn.pris; }],
  [58, 'v532: prislärdomarna gäller en by i världen, inte en klan (steg 11.6.4)', s => {
    const rad = new Map((s.varld?.rader ?? []).flatMap(r => r.syn ? [[r.syn.id, r.nr] as const] : []));
    const om = (ls: import('./typer').Person['lardomar']) => ls?.filter(l => l.k !== 'pris' || rad.has(l.a)).map(l => l.k === 'pris' ? { ...l, a: rad.get(l.a)! } : l);
    for (const p of s.people) if (p.lardomar) p.lardomar = om(p.lardomar);
    for (const r of s.varld?.rader ?? []) for (const k of r.syn?.personer ?? []) if (k.kropp?.lardomar) k.kropp.lardomar = om(k.kropp.lardomar);
  }],
  [59, 'v533: världen får sina silvergruvor (steg 11.10.1)', s => { const v = varldMark(s); if (s.varld && v) laggGruvor(s.varld, v); }], // gruvan har alltid funnits där
  [60, 'v534: örtkökets delar byggs var för sig (steg 12.1.17): ett halvbyggt örtkök har tagit allt material, och arbetet kvar ligger på de sista delarna', s => {
    for (const t of s.stationer ?? []) {
      const dl = stationDef(t.k)?.delar;
      if (!dl || !t.delar?.length || t.kvar <= 0 || t.delar.some(q => q.kvar)) continue;
      let kvar = t.kvar;
      for (let i = t.delar.length - 1; i >= 0 && kvar > 0; i--) { const n = Math.min(kvar, (dl[i]?.min ?? 1) * MIN); t.delar[i].kvar = n; t.delar[i].mat = 1; kvar -= n; }
    }
  }],
  [61, 'v535: påbuden görs om (steg 12.1.27): Skriv ner lagarna och Fängelse finns inte längre, och frågorna om påbud som väntar har det gamla formatet (de tas upp igen)', s => {
    const st = s.styre;
    if (!st) return;
    if (st.pabud) { const pb = st.pabud as Record<string, number>; delete pb.lagskrift; delete pb.fangelse; }
    if (st.fragor) st.fragor = st.fragor.filter(f => f.f !== 'pabud');
  }],
  [62, 'rensningarna som förr gjordes vid varje inläsning görs en gång (steg 12.1.163): tabun (steg 10.2.41), väggbrädet (steg 10.2.47), den gamla sjukklockan (steg 12.1.91) och hötuvorna (steg 10.10.9)', s => {
    { const g = s as State & { tabun?: unknown; tabuAkt?: unknown }; delete g.tabun; delete g.tabuAkt; }
    if (s.stationer?.some(t => (t.k as string) === 'vaggbrade')) s.stationer = s.stationer.filter(t => (t.k as string) !== 'vaggbrade');
    for (const p of s.people) { if (p.tek?.vaggbrade !== undefined) delete p.tek.vaggbrade; delete (p as { sickUntil?: number }).sickUntil; }
    if (s.plockat) for (const k in s.plockat) if (k.startsWith('ho:')) delete s.plockat[k];
  }],
  [63, 'en person minns ett larm per sort (steg 12.1.211): det senaste larmet blir larmet av sin sort', s => {
    const om = (p: { larm?: unknown }) => { const l = p.larm as { vad?: unknown } | undefined; if (l && typeof l.vad === 'string') p.larm = { [l.vad]: l }; };
    for (const p of s.people) om(p);
    for (const r of s.varld?.rader ?? []) for (const k of r.syn?.personer ?? []) if (k.kropp) om(k.kropp as { larm?: unknown });
  }],
  [64, 'en uppgift vars handling inte längre finns (flyttLager, steg 12.1.78) töms hos alla, också gästerna (steg 12.1.231); de väckta byarna uppgraderas var för sig när de läses', s => {
    for (const p of s.people) if (p.task && !(p.task.act in ACTS)) p.task = undefined;
  }],
  [65, 'varje tanke bär nyckeln till sin rad i TANKAR (steg 12.1.234): en sparad tanke utan nyckel får raden vars mönster passar bäst, och en tanke utan rad tas bort', s => {
    for (const p of s.people) p.thoughts = p.thoughts.flatMap(t => { if (t.k !== undefined) return [t]; const k = tankeNyckel(t); return k ? [{ ...t, k }] : []; });
  }],
  [66, 'en by som har eller har haft tamdjur har fått sitt första (steg 12.1.254): räknaren forstaTamdjur sätts, så att notisen om det första inte kommer', s => {
    const haft = (s.tamdjur?.length ?? 0) > 0 || Object.keys(s.stat ?? {}).some(k => k.startsWith('tam_') && (s.stat![k] ?? 0) > 0);
    if (haft && !s.stat?.forstaTamdjur) (s.stat ??= {}).forstaTamdjur = 1;
  }],
  [67, 'det som en äldre version lagt på en eldruta (en ny station på en släckt lägereld, nödplatsen bredvid lagret) flyttas ut ur elden (steg 12.1.229)', s => ingetIElden(s)],
  [68, 'sjukbädden tas bort, och sjukstugan är ett rum (steg 13.1.14): en sjukbädd blir en halmbädd på samma plats', s => {
    for (const t of s.stationer ?? []) if (t.k === 'sjukbadd') (t as { k: string }).k = 'halmbadd';
    for (const p of s.people) if (p.task?.act === 'station' && p.task.tool === 'sjukbadd') p.task = undefined;
  }],
  [69, 'hantverkets egna färdigheter (steg 13.9.7): smide, krukmakeri, vävning och sömnad börjar på det värde personen har i hantverket', s => { for (const p of s.people) for (const k of HANT_SKILLS) p.skill[k] ??= p.skill.hantverk ?? 0; }],
  [70, 'fälten som ingen läser tas bort (steg 15.1.54): företagens intäkt, anställningarnas timmar och räkningen av omdömena i grannbyarna', s => {
    for (const f of (s.foretag ?? []) as (import('./foretag').Foretag & { intakt?: number })[]) { delete f.intakt; for (const nr in f.byar ?? {}) delete (f.byar![+nr] as { n?: number }).n; }
    for (const a of (s.anst ?? []) as (import('./dagsarbete').Anst & { tim?: number })[]) delete a.tim;
  }],
  [71, 'stenarna i handen (Person.stenar, steg 15.1.69) blir ett slag bland det man har att kasta och skjuta (Person.ammo), som pilarna', s => {
    for (const p of s.people) { const q = p as Person & { stenar?: { n: number; ag: Record<number, number> } }; if (q.stenar) { (p.ammo ??= {}).sten = q.stenar; delete q.stenar; } }
  }],
  [72, 'grannätet åt båda hållen (steg 15.1.142): en sparad värld får vägen tillbaka till varje granne (steg 15.1.202)', s => { if (s.varld) grannarBada(s.varld); }],
  [73, 'avvikaren minns varje sed hen talat för (steg 16.1.64): den enda posten blir en post under sin sed', s => {
    for (const p of s.people) { const a = p.avvik as unknown as { k?: keyof State['seder']['v']; d: 1 | -1; n: number; v0: number; rad?: 1 } | undefined; if (a?.k) { const { k, ...e } = a; p.avvik = { [k]: e }; } }
  }],
  [74, 'fångstbänken står i tre delar (steg 16.1.162): bänken, stubben och korgen i en rad där fångstbänken stod', s => {
    for (const t of s.stationer ?? []) if (t.k === 'fangstbank' && !t.delar?.length) { const d = delarIRad(t.k, t.x, t.y, t.rot); if (d) t.delar = d; }
  }],
  [75, 'mattan är rummets och ingens egen (steg 16.3.3)', s => { for (const t of s.stationer ?? []) if (t.k.startsWith('matta_')) delete t.ag; }],
  [76, 'huset sparas som sina rektanglar (steg 16.3.4): en sparad by får en rektangel per hus, och en utbyggnad som pågår husets rektangel efter den', husRek],
  [77, 'hönsen blir individer (steg 16.3.60): en sparad flock blir lika många vuxna hönor med flockens ägare, utspridda runt flockens punkt', honsFranFlock],
  [78, 'kryckan är en rad i PROTESER (steg 16.3.111): den som bar en krycka till sitt brutna ben (Person.krycka) bär den som sitt stöd (Person.stod)', s => {
    for (const p of s.people) { const q = p as Person & { krycka?: 1 }; if (q.krycka) { p.stod = 'krycka'; delete q.krycka; } }
  }],
  [79, 'försvaret vid larmet är en handling mot alla hot (steg 16.3.128): forsvarRovare, hjalpaRovare och budRovare blir forsvar, larmhjalp och larmbud med hotet på uppgiften, och vanorna läggs ihop', s => {
    // hjälparen hade inget hot förut (mot både vargarna och rövarna): det hen senast fick en roll mot
    const NYTT: Record<string, { act: Act; hot?: 'rovare' | 'varg' }> = { forsvarRovare: { act: 'forsvar', hot: 'rovare' }, forsvar: { act: 'forsvar', hot: 'varg' }, hjalpaRovare: { act: 'larmhjalp' }, budRovare: { act: 'larmbud', hot: 'rovare' } };
    for (const p of s.people) {
      const t = p.task as (Omit<Task, 'act'> & { act: string }) | undefined, n = t && NYTT[t.act];
      if (t && n) { t.act = n.act; t.hot ??= n.hot ?? (p.larmRoll?.hot as Task['hot']) ?? 'rovare'; }
      for (const [gl, { act }] of Object.entries(NYTT)) if (gl !== act && p.habit?.[gl] !== undefined) { p.habit[act] = (p.habit[act] ?? 0) + p.habit[gl]; delete p.habit[gl]; }
    }
  }],
  [80, 'remsorna skärs i ett recept av skinn eller lintyg (steg 16.3.163): den som skar remsor av lin (skara_lin) skär remsor (skara_remsor), och vanorna läggs ihop', s => {
    for (const p of s.people) {
      const t = p.task as (Omit<Task, 'act'> & { act: string }) | undefined;
      if (t?.act === 'skara_lin') t.act = 'skara_remsor';
      if (p.habit?.skara_lin !== undefined) { p.habit.skara_remsor = (p.habit.skara_remsor ?? 0) + p.habit.skara_lin; delete p.habit.skara_lin; }
    }
  }],
  [81, 'handlarens, marknadsgästens och företagsgästens silver ligger bland deras varor (steg 16.3.121): silvret i den gamla kassan (Handlare.silver, gast.silver) flyttas till varorna', s => {
    const h = s.handlare as (Handlare & { silver?: number }) | undefined;
    if (h) { const n = Math.floor(h.silver ?? 0); delete h.silver; if (n >= 1) h.varor.push({ k: 'silver', n }); } // silvret låg aldrig bland varorna förut
    for (const p of s.people) {
      const g = p.gast as (Person['gast'] & { silver?: number }) | undefined;
      if (!g || g.silver === undefined) continue;
      if (g.silver >= 1) (g.varor ??= {}).silver = (g.varor?.silver ?? 0) + g.silver;
      delete g.silver;
    }
  }],
  [82, 'nattvakten är ett jobb (steg 16.3.317): ingen utses till nattens vakt, så dygnet personen valdes (guardDay), vakten hen tog posten efter (vaktFor) och byns senaste vaktdygn (lastGuardDay) tas bort', s => {
    for (const p of s.people) { const q = p as Person & { guardDay?: number; vaktFor?: number }; delete q.guardDay; delete q.vaktFor; }
    delete (s as State & { lastGuardDay?: number }).lastGuardDay;
  }],
  [83, 'kroppen har ett sömnbehov vid sidan av vilan (steg 16.1.140): alla i en sparad by börjar utsövda, som i en ny by', s => {
    for (const p of s.people) p.somn ??= 1;
  }],
  [84, 'det man hört att någon längtar efter har bristens grad (steg 16.3.403): det en sparad by minns räknas som en full brist, som förut. Maten som burits hem den senaste timmen har sitt slag: det arbetet är till för', s => {
    const hem = s.matHem as Record<string, number | Record<string, number>> | undefined;
    if (hem) for (const k in hem) { const n = hem[k], ger = ACTS[k.split(':')[0] as Act]?.ger; if (typeof n === 'number') hem[k] = ger ? { [ger]: n } : {}; }
    for (const p of s.people) { const l = p.langtan as Record<string, number | { t: number; g: number }> | undefined; if (l) for (const k in l) { const v = l[k]; if (typeof v === 'number') l[k] = { t: v, g: 1 }; } }
  }],
  [85, 'sakerna på marken ligger på hela rutor: ett baner som föll i en strid låg kvar på kämpens plats med decimaler (steg 16.1.79), och den som skulle bära in det hittade inget där', s => {
    for (const q of [...s.ting ?? [], ...s.gastTing ?? []]) if (q.x !== undefined && q.y !== undefined) { q.x = Math.floor(q.x); q.y = Math.floor(q.y); }
  }],
  [86, 'vintern där ingen dog räknas i varje by (steg 16.3.214): en by mitt i istiden får talet från när den började, alltså de som svultit och frusit ihjäl utom de som gjort det den här istiden', s => {
    const k = kalender(s);
    if (iIstiden(k.ai)) s.vinterDog = nodDod(s) - s.people.filter(p => p.died !== undefined && p.died >= k.start && /^av (svält|kyla)/.test(p.cause ?? '')).length;
  }],
  [87, 'gästernas relationer (steg 16.3.339): kemin och tycket hos personerna i grannbyarna (KlanPerson.rel) blir vanliga relationer, hos den som är hemma i KlanPerson.rels och hos den som är i byn i s.rels; handlaren behåller irritationen, affärerna och luringarna', s => {
    for (const r of s.varld?.rader ?? []) for (const q of r.syn?.personer ?? []) {
      const g = s.people.find(p => p.gast?.klan === r.syn!.id && p.name === q.namn && p.sex === q.sex), handlare = q.roll === 'handlare';
      for (const [id, a] of Object.entries(q.rel ?? {}) as [string, { chem?: number; op?: number; n: number }][]) {
        if (a.chem === undefined) continue;
        const har: Record<string, Rel | undefined> = g ? s.rels : q.rels ??= {}, k = g ? relKey(g.id, +id) : id;
        har[k] = { rom: 0, talks: handlare ? 0 : a.n, flags: 0, ...har[k], chem: a.chem, op: a.op ?? 0 }; // de fasta personernas n var samtalen (vacktfasta.ts)
        delete a.chem; delete a.op;
      }
      if (!handlare) delete q.rel;
    }
  }],
  [88, 'trons berättelse sparas (steg 16.3.325): varje tro får styckena skrivna en gång ur det den har nu, och sedan står de kvar', s => {
    for (const tr of s.tron ?? []) skrivStycken(s, tr);
  }],
  [89, 'det sändebudet bär är dess ting (steg 16.3.243): gåvan i gästraden (gast.gava) blir ting i budets börda', s => {
    for (const p of s.people) {
      const g = p.gast as (NonNullable<Person['gast']> & { gava?: import('./handel').HVara[] }) | undefined;
      if (g?.gava && p.died === undefined) gastBar(s, p, g.gava);
      delete g?.gava;
    }
  }],
  [90, 'fällorna som går att bära är ting (steg 16.3.195): högarna av dem på marken och i förrådet, i bördorna och hos handlaren blir en sak var, med skicket och ägaren', s => {
    const ny = (k: string, c: number, n: number, ag: Record<number, number> | undefined, at?: { x: number; y: number }) => {
      const agare = Object.entries(ag ?? {}).flatMap(([o, m]) => Array<number>(Math.floor(m + 1e-9)).fill(+o));
      for (let i = 0; i < Math.floor(n + 1e-9); i++) { const t = newTing(s, k, c, agare[i] ?? BYN); if (at && !i) { t.x = Math.floor(at.x); t.y = Math.floor(at.y); } } // de andra får en egen ruta i förrådet
    };
    s.stackar = s.stackar?.filter(a => { if (!isTool(a.k)) return true; ny(a.k, a.c, a.n, a.ag, a); return false; });
    for (const p of s.people) { const t = p.task; for (const k of Object.keys(t?.items ?? {})) if (isTool(k)) { ny(k, t!.cond?.[k] ?? 1, t!.items![k], t!.ag?.[k], p); delete t!.items![k]; delete t!.cond?.[k]; delete t!.ag?.[k]; } }
    const h = s.handlare; if (h) h.varor = h.varor.flatMap(w => isTool(w.k) && w.n > 1 ? Array.from({ length: Math.floor(w.n) }, () => ({ ...w, n: 1 })) : [w]);
  }],
  [91, 'buskarna röjs (steg 16.3.202): de som stod kvar under stationerna och lägereldarna i en äldre by är borta', s => utanBuskar(s)],
  [92, 'jaktens kast avgörs på kartan (steg 16.3.401): ett försök som pågick börjar om', s => { for (const p of s.people) if (p.task) delete (p.task as { jf?: unknown }).jf; }],
  [93, 'björnjakten har sin egen rad i TAKTER (steg 16.3.385): timmen då byn senast tog beslutet (bjornJakt.timme) tas bort', s => { delete (s.bjornJakt as { timme?: number } | undefined)?.timme; }],
  [94, 'stenhuggarplatsen är 4 × 3 rutor (steg 16.3.467): en i en sparad by (3 × 2) växer där den står om det finns plats, och flyttas annars som det som står i vägen', s => {
    vaxStationer(s, 'stenhuggarplats', { w: 3, h: 2 });
  }],
  [95, 'lagrens namn står i obestämd form (steg 16.3.473): Vedlagret 2 heter Vedlager 2, i byn och i det världens byar minns från förra besöket', s => {
    const NYTT: Record<string, string> = { Matförrådet: 'Matförråd', Vedlagret: 'Vedlager', Materiallagret: 'Materiallager', Redskapsförrådet: 'Redskapsförråd', Utlagret: 'Utlager' };
    for (const z of [...s.lagren ?? [], ...(s.varld?.rader ?? []).flatMap(r => r.minne?.lager ?? [])]) { const [ord, nr] = (z.namn ?? '').split(' '); if (z.slag && NYTT[ord!]) z.namn = nr ? `${NYTT[ord!]} ${nr}` : NYTT[ord!]; }
  }],
  [96, 'ämbetets plagg är byns (steg 16.3.512): en mantel som den som sydde den ägde i en äldre by lämnas till byn', s => { for (const t of s.ting ?? []) if (t.agare > BYN && SAKER[t.k]?.klad?.ambete) t.agare = BYN; }],
  [102, 'texterna skriver spelets tid (steg 16.3.533): det som redan står i loggen, notiserna, krönikan och skälen säger år i stället för dygn', s => {
    const ar = (t: string) => t.replace(/\bdygn\b/g, 'år');
    for (const l of s.log) l.text = ar(l.text);
    for (const n of s.notiser?.lista ?? []) n.rader = n.rader.map(ar);
    for (const k of s.hist?.kronika ?? []) k[1] = ar(k[1]);
    for (const p of s.people) if (p.task?.why) p.task.why = ar(p.task.why);
  }],
  [103, 'det som hänger och torkar eller röks är hela saker (steg 16.3.534): delarna av samma sak i samma station läggs ihop, och resten blir påbörjad hos ägarna som i förrådet', s => helaHangande(s)],
  [SVAMP_V, 'spelet har två sorters svamp (steg 16.3.466): flugsvampen blir giftsvamp överallt i byn, lika många och med samma ägare, och kunskapen om den blir den om giftsvampen. Giftsvampen som låg gömd bland svampen i bördorna heter svampgift. Platserna i skogen tas bort före uppgraderingarna (utanLager)', s => {
    const gomd = (o: Record<string, unknown> | undefined) => { if (o && 'giftsvamp' in o) { o.svampgift = o.giftsvamp; delete o.giftsvamp; } };
    for (const o of [s.forbruk, ...Object.values(s.actForbruk ?? {}), ...Object.values(s.delar ?? {}), ...s.people.flatMap(p => [p.task?.items, p.task?.cond, p.task?.ag])]) gomd(o as Record<string, unknown> | undefined);
    bytOrd(s, new Set());
  }],
  [105, 'tingen på marken ligger på hela rutor: ett baner som föll i striden låg förut på en plats med decimaler, och den som skulle bära in det hittade det aldrig', s => {
    for (const t of [...s.ting ?? [], ...s.gastTing ?? []]) if (t.x !== undefined && t.y !== undefined) { t.x = Math.floor(t.x); t.y = Math.floor(t.y); }
  }],
  [106, 'en väckt bys minnesbild säger hur mycket mer än raden byn var värd (steg 16.3.482), i stället för vad byn var värd', s => {
    for (const r of s.varld?.rader ?? []) { const m = r.minne as (NonNullable<typeof r.minne> & { varde?: number }) | undefined; if (m?.varde !== undefined && m.tal) m.over = m.varde - m.tal.rikedom; delete m?.varde; }
  }],
  [107, 'rikedomen i världens rader räknar med maten (steg 16.3.455): husen och varorna får det nya måttet, och radens rikedom, det byarna vet om den och en väckt bys minnesbild får matens värde tillagt en gång', s => {
    // rikedomen var husen och varorna, mot målet RIK_FORR per person. Målet är nu ett annat, och husen och varorna följer
    // med, så att byn står lika långt från det: annars hade alla varor i en sparad värld blivit billigast möjliga
    const del = radKrok.rikPer() / RIK_FORR, skala = (v: number) => Math.round(v * del), summa = (v: object) => Object.values(v).reduce<number>((a, n) => a + Number(n ?? 0), 0);
    // en rad i det gamla måttet har rikedomen husen och varorna. Räknar den redan maten är den i dagens mått, och varorna, priserna
    // och minnesbilden står som de ska: så är en rad som gjordes i uppgradering 56
    const dagens = (r: VarldRad) => !!r.varor && r.hus !== undefined && radKrok.matVarde(r) > 0 && r.tal.rikedom === r.hus + summa(r.varor) + radKrok.matVarde(r);
    const klara = new Set((s.varld?.rader ?? []).filter(dagens).map(r => r.nr)), vackKlar = !!s.vackRad && dagens(s.vackRad);
    const skalaVaror = (v: Partial<Record<string, number>>) => { for (const g in v) v[g] = skala(v[g] ?? 0); };
    const tal = (tek: string[], t: VarldRad['tal']) => { t.rikedom = skala(t.rikedom) + radKrok.matVarde({ tek, tal: t }); };
    const rad = (r: VarldRad) => {
      if (r.varor && r.hus !== undefined) { r.hus = skala(r.hus); skalaVaror(r.varor); r.tal.rikedom = r.hus + summa(r.varor) + radKrok.matVarde(r); } else tal(r.tek, r.tal);
      if (r.syn) r.syn.resurser = r.tal.rikedom;
      for (const b of r.hist ?? []) tal(r.tek, b.tal);
      const m = r.minne;
      if (!m?.tal) return;
      // byn var värd raden och det däröver (over): summan är densamma, men raden är nu husen och varorna i det nya måttet och maten
      const da = m.tal.rikedom;
      if (m.varor) { skalaVaror(m.varor); m.husV = skala(da) - summa(m.varor); }
      tal(r.tek, m.tal);
      if (m.over !== undefined) m.over += da - m.tal.rikedom;
    };
    for (const r of s.varld?.rader ?? []) if (r.nr !== s.varld!.huvud && !klara.has(r.nr)) rad(r); // huvudbyns rad läses ur byn, som redan räknar maten
    // varorna på väg hem från ett läger eller en utpost som brutits upp (utpost.ts); maten är portioner och silvret silver
    for (const q of s.varld?.ko ?? []) if (q.typ === 'hemTill' && !klara.has(q.sak!)) for (const k in q.data) if (k.startsWith('v_') && k !== 'v_mat') (q.data as Record<string, number>)[k] = skala(Number(q.data[k]));
    if (s.vackRad && !vackKlar) rad(s.vackRad); // en by som väcks eller är väckt
    const f = s.vackFore?.rad;
    if (f && !vackKlar) { tal(s.vackFore!.tek ?? [], f.tal); if (f.varor) skalaVaror(f.varor); }
  }],
  [108, 'marknaden är borttagen ur spelet tills den byggs om (steg 16.3.634): den öppna marknaden och allt som pekar på en rad som inte finns mer tas bort, och gästerna som kom för den går hem som andra som handlat i byn', s => {
    const g0 = s as State & { marknad?: unknown; marknadGaster?: unknown };
    delete g0.marknad; delete g0.marknadGaster;
    for (const p of s.people) {
      const g = p.gast as (Omit<NonNullable<Person['gast']>, 'sort'> & { sort: string; fri?: unknown }) | undefined;
      if (g?.sort !== 'torg') continue;
      g.sort = 'kund'; g.fas = 'gar'; g.rang ??= 'vanlig';
      for (const k of ['fri', 'gor', 'till', 'path', 'pk'] as const) delete g[k];
      p.task = undefined;
    }
    for (const k of s.klaner ?? []) for (const q of k.personer) if (q.roll === 'torg') q.roll = 'kund';
    for (const r of s.varld?.rader ?? []) for (const q of r.syn?.personer ?? []) if (q.roll === 'torg') q.roll = 'kund';
    for (const p of s.people) for (const a of MARKNAD_BORTA.act) delete (p.habit as Record<string, unknown> | undefined)?.[a];
    if (s.notiser) s.notiser.lista = s.notiser.lista.filter(n => n.id !== 'marknad');
    for (const r of s.runstenar ?? []) if ((r.motiv as string | undefined) === 'marknad') delete r.motiv; // stenen och dess text står kvar
    utanPekare(s, MARKNAD_BORTA, new Set());
  }],
];
// raderna marknaden hade i registren, efter fältet som pekar på dem: uppgifterna (act), intrycken (k), bevisen (h) och bildernas motiv
const MARKNAD_BORTA: Record<string, readonly string[]> = { act: ['marknad', 'gastMarknad', 'gastSamtal', 'gastPromenad', 'gastVila', 'gastTitta'], k: ['marknadsvard'], h: ['marknad'], motiv: ['marknad'] };
// tar bort allt i det sparade som pekar på en rad som inte finns mer: posten i en lista, eller fältet den står i
function utanPekare(o: object, borta: Record<string, readonly string[]>, sett: Set<object>) {
  if (sett.has(o) || ArrayBuffer.isView(o)) return;
  sett.add(o);
  const bort = (v: unknown) => typeof v === 'string' ? borta.k.includes(v) : !!v && typeof v === 'object' && Object.keys(borta).some(f => borta[f].includes((v as Record<string, unknown>)[f] as string));
  if (Array.isArray(o)) { for (let i = o.length - 1; i >= 0; i--) if (bort(o[i])) o.splice(i, 1); else if (o[i] && typeof o[i] === 'object') utanPekare(o[i] as object, borta, sett); return; }
  const r = o as Record<string, unknown>;
  for (const k of Object.keys(r)) if (borta.k.includes(k) || bort(r[k])) delete r[k]; else if (r[k] && typeof r[k] === 'object') utanPekare(r[k] as object, borta, sett);
}
const SVAMP_ORD = (t: string) => t.replace(/flugsvamp/g, 'giftsvamp').replace(/Flugsvamp/g, 'Giftsvamp');
// ordet byts i alla nycklar och texter i det sparade; finns den nya nyckeln redan läggs talen ihop
function bytOrd(o: object, sett: Set<object>) {
  if (sett.has(o) || ArrayBuffer.isView(o)) return;
  sett.add(o);
  const r = o as Record<string, unknown>;
  for (const k of Object.keys(r)) {
    let v = r[k];
    if (typeof v === 'string') { const ny = SVAMP_ORD(v); if (ny !== v) r[k] = v = ny; }
    else if (v && typeof v === 'object') bytOrd(v, sett);
    const nk = SVAMP_ORD(k);
    if (nk !== k) { delete r[k]; r[nk] = typeof v === 'number' && typeof r[nk] === 'number' ? (r[nk] as number) + v : r[nk] ?? v; }
  }
}
// huset som sina rektanglar (steg 16.3.4). Görs också före uppgraderingarna, eftersom de äldre räknar med dagens kod
// (lagrets ordning läser husens rektanglar)
function husRek(s: State) { for (const h of s.hus ?? []) { h.rek ??= [{ x: h.x, y: h.y, w: h.w, h: h.h }]; if (h.ut) h.ut.rek ??= [{ x: h.ut.x, y: h.ut.y, w: h.ut.w, h: h.ut.h }]; } }
export const SPARVERSION = UPPGRADERINGAR[UPPGRADERINGAR.length - 1][0];
// numren i ordning (scenariot sparning): två uppgraderingar med samma nummer, eller ett lägre efter ett högre, gör att en sparad by hoppar över en
export const UPPGRADERING_NR: readonly number[] = UPPGRADERINGAR.map(([n]) => n);
export function migrate(s: State) { return simulera(() => uppgradera(s)); }
function uppgradera(s: State) {
  if ((s.v ?? 1) < ALDSTA_SPARNING) throw new ForGammalBy(s.v ?? 1);
  useMap(s);
  if (typeof s.vagnytta === 'string') s.vagnytta = lasVagnytta(s.vagnytta); // sparat som en text (packaVagnytta i vagnytta.ts, steg 16.3.575)
  // en sparad by som saknar händelseloggen eller notiserna (steg B.76) får tomma, så att den går att öppna och räkna ikapp
  if (!Array.isArray(s.log)) s.log = [];
  if (s.notiser && !Array.isArray(s.notiser.lista)) s.notiser = { nr: s.notiser.nr ?? 0, lista: [] };
  if ((s.v ?? 1) < SVAMP_V) utanLager(s, UTTAG_IDS.indexOf('bolmort')); // flugsvampens lager låg där bolmörtens ligger nu (steg 16.3.466), före allt som läser platserna
  if (behoverStorreKarta(s)) storreKarta(s); // först av allt, innan något räknats på den gamla kartan (steg 2.10.9, kartflytt.ts)
  husRek(s);
  for (const [n, , gor] of UPPGRADERINGAR) if ((s.v ?? 1) < n) { gor(s); s.v = n; }
  s.people = s.people.map(iMallen); // alla i mallens form (prestanda, nr 781, folk.ts MALL)
  return s;
}
export function pair(s: State, a: Person, b: Person, silent = false) {
  a.partner = b.id; b.partner = a.id;
  const r = getRel(s, a, b); r.op = Math.max(r.op, 55); r.rom = Math.max(r.rom, 75);
  r.par = s.now; r.gift = silent ? s.now : undefined; // de som kommer som par (de första och de som vandrar in) är redan gifta (steg 3.1.1)
  if (!silent) {
    log(s, `${a.name} och ${b.name} blev ett par.`, 'rel', [a.id, b.id]);
    tanke(a, 'tillsammans', s.now, { namn: b.name });
    tanke(b, 'tillsammans', s.now, { namn: a.name });
  }
}
