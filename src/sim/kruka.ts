import { han, hans } from './ord';
import { TIMMINNEN } from './timminne';
import { eldById, eldXY, eldarOf, narmasteEld } from './eld';
import { ELDARBETEN } from './eldarbeten';
// Lerkrukan (steg 9.4.11, Arbetsstationer och möbler: Leran och lerkrukan, Tre storlekar): ett ting med kvalitet, skick och
// ägare, inte en möbel, i tre storlekar som är rader i registret KRUKOR. Den byggs upp för hand av lera med sand i (1, 2 eller 4
// lera), torkar fortare i värme och torka och långsammare i kyla och regn, och bränns sedan vid en eld som brinner. Torkningen och
// bränningen är väntan och inget arbete. När den är torr bärs den till elden (krukaBranna, steg 16.3.294) och bränns där medan
// elden brinner (KRUKA.brannTim); en torr kruka långt från elden bränns inte. Om krukan spricker avgör kvaliteten, och oftare om
// elden slocknade under bränningen (KRUKA.slocknad); en sprucken kruka är borta.
// Den slits mest i elden (iElden, steg 16.3.208).
// Medan den torkar och bränns (t.ler: 0–1 torkar, 1–2 bränns) är den inte färdig och går inte att använda
import { balans } from './balans';
import { forstAv, tingLedigt, tingOf, tingPlats, Ting } from './agande';
import { REDSKAPMAL, arMaterial, villAv, villHaAv } from './forradsmal';
import { krukaHemma, pyntLust, pyntOf, sittAt, sovrum, stationAt } from './stationer';
import { temperature, vaderNu } from './vader';
import { ALDER, ageOf, count, forstaGang, living, log, ova, upptagen } from './folk';
import { clamp, rnd } from './slump';
import { PERFEKT, kvOf } from './kvalitet';
import { Act, Fire, HOUR, Person, State, Task, W, inMap, fragMinne } from './typer';
import { BYN } from './egendom';
import { SAKER, gruppOf, karRymmerAv } from './saker';

export interface KrukaDef { namn: string; lera: number; vikt: number; min: number } // hur mycket krukan rymmer står i fältet kar på dess rad i SAKER (steg 16.3.140)
export const KRUKOR = {
  liten: { namn: 'Liten lerkruka', lera: 1, vikt: 0.5, min: 3 },
  mellan: { namn: 'Mellanstor lerkruka', lera: 2, vikt: 1, min: 4 },
  stor: { namn: 'Stor lerkruka', lera: 4, vikt: 2, min: 4 },
} satisfies Record<string, KrukaDef>;
export const krukaAv = (sak: string): KrukaDef | undefined => (KRUKOR as Record<string, KrukaDef>)[sak.replace(/^lerkruka_/, '')] && sak.startsWith('lerkruka_') ? (KRUKOR as Record<string, KrukaDef>)[sak.replace(/^lerkruka_/, '')] : undefined;
export const KRUKA = balans('kruka', {
  torkTim: 24, // en kruka torkar på ungefär så här många timmar i vanligt väder ...
  varm: 0.05, // ... fortare för varje grad över 10 (så här mycket mer per grad) och långsammare under
  regn: 0.3, // ... och så här fort när det regnar eller snöar
  upp: 2, // minuter att ta upp krukan och göra den redo att bäras till rummet (steg 10.11.17)
  spricka: [0.6, 0.3, 0.1, 0.05, 0.02, 0], // chansen att den spricker i bränningen, per kvalitet (usel till ★) ...
  slocknad: 3, // ... gånger så här mycket om elden slocknade medan den brändes (steg 16.3.294)
  brannTim: 3, // bränningen tar så här många timmar medan elden brinner (en öppen bränning, steg 16.3.294)
  eldSlits: 10, // en kruka i en eld som brinner slits så här många gånger så mycket som det vanliga slitaget där den är (steg 16.3.208)
  nara: 1.5, // krukan bränns när den står inom så här många rutor från en eld som brinner
});
// lerkrukorna som passar när den minsta som gör det är av slaget k (steg 16.3.210): k och alla som är större (raderna i KRUKOR efter
// hur mycket de rymmer), den minsta först. En större kruka går när den mindre saknas, men den väger mer
export const krukorFran = (k: string) => Object.keys(KRUKOR).map(q => 'lerkruka_' + q).filter(q => karRymmerAv(q) >= karRymmerAv(k)).sort((a, b) => karRymmerAv(a) - karRymmerAv(b));
// det som formas av lera är rått och ska torka och brännas (lerkrukan och oljelampan)
export function formasAvLera(k: string) { return !!SAKER[k]?.skaffa?.av?.lera; }
// krukan är formad: den är rå och ska torka
export function krukaFormad(t: Ting) { t.ler = 0; }
// elden krukan t står vid (inom KRUKA.nara rutor), den närmaste, brinnande eller inte
const eldVid = (s: State, x: number, y: number) => eldarOf(s).map(f => { const e = eldXY(s, f); return { f, d: Math.hypot(x - e.x, y - e.y) }; }).filter(a => a.d <= KRUKA.nara).sort((a, b) => b.f.lit === a.f.lit ? a.d - b.d : a.f.lit ? -1 : 1)[0]?.f;
// tinget står på en ruta (inte i någons händer, på en kälke eller i en möbel)
const paRuta = (q: Ting) => q.hos === undefined && q.lass === undefined && q.vid === undefined && q.x !== undefined && q.y !== undefined;
// den torra krukan står vid en eld som brinner
export const vidBrinnande = (s: State, t: Ting) => paRuta(t) && !!eldVid(s, t.x!, t.y!)?.lit;
// den torra krukan bränns nu: den står kvar vid elden tills den är klar, och bärs inte in i förrådet (bärlistan i lager.ts, steg 16.3.294)
export const branns = (s: State, t: Ting) => t.ler !== undefined && t.ler >= 1 && vidBrinnande(s, t);
// en gång i timmen: de råa krukorna torkar, och de torra bränns vid en eld som brinner. Bränningen följer klockan medan elden
// brinner (KRUKA.brannTim); slocknar elden under den, eller krukan står utan eld, står den still och spricker sedan oftare
// dt: sekunderna sedan sist (steg 12.1.107)
export function stepKrukor(s: State, dt = 3600) {
  for (const t of tingOf(s)) if (t.eldT) { t.c -= Math.min(t.c, tingSlit(s, t, t.eldT / 3600 * (KRUKA.eldSlits - 1))); t.eldT = undefined; } // slitaget i elden sedan sist, utöver det vanliga (steg 16.3.208); den utslitna är borta i wearStore, som andra saker
  const torka = Math.max(0.1, 1 + KRUKA.varm * (temperature(s) - 10)) * (vaderNu(s).nb > 0 ? KRUKA.regn : 1) / KRUKA.torkTim * dt / 3600;
  for (const t of [...tingOf(s)]) {
    if (t.ler === undefined) continue;
    if (t.ler < 1) { t.ler = Math.min(1, t.ler + torka); continue; }
    if (!paRuta(t)) continue; // den bärs
    const f = eldVid(s, t.x!, t.y!);
    if (!f?.lit) { if (t.ler > 1) t.sl = 1; continue; } // elden slocknade (eller togs bort) medan den brändes
    t.ler = Math.min(2, t.ler + dt / 3600 / KRUKA.brannTim);
    if (t.ler < 2 - 1e-9) continue;
    // bränningen är klar: kvaliteten avgör om den spricker, och oftare om elden slocknade under den
    const sl = !!t.sl;
    if (rnd(s, 'kvalitet') < Math.min(1, KRUKA.spricka[kvOf(t)] * (sl ? KRUKA.slocknad : 1))) {
      s.ting = tingOf(s).filter(q => q !== t);
      count(s, 'krukaSprack'); if (sl) count(s, 'krukaSprackSlocknad');
      if (forstaGang(s, 'krukaSprackForsta')) log(s, `En lerkruka sprack när den brändes i elden${sl ? ', som hade slocknat,' : ''} och är borta.`, 'world');
      continue;
    }
    t.ler = undefined; t.sl = undefined;
    count(s, 'krukaBrand');
    if (forstaGang(s, 'krukaBrandForsta')) log(s, 'Den första lerkrukan brändes i elden och är färdig.', 'world');
  }
}
// ---------- krukan slits mest i elden (steg 16.3.208, En kruka till allt) ----------
// lerkrukan t står i en eld som brinner: med en rätt eller något annat som kokar i den eld kokningen valde (Ting.kok.eld), eller med
// en vätska som smälter där krukan står vid elden (vatskaVidEld, som vatskor.ts sätter ur fältet vidEld i VATSKOR: snön). tid: krukan
// har stått där i dt sekunder till (steg 16.3.211)
export const vatskaVidEld = { f: (_s: State, _t: Ting): boolean => false, tid: (_s: State, _t: Ting, _dt: number): void => undefined };
export function iElden(s: State, t: Ting) {
  if (!krukaAv(t.k)) return false;
  if (t.kok) return !t.kok.klar && !t.kok.syr && !!eldById(s, t.kok.eld)?.lit;
  return vatskaVidEld.f(s, t);
}
// tiden i elden mäts när kokningen räknas (stepKok, varje minut), eftersom en gryta kokar kortare tid än det går mellan gångerna
// krukorna räknas; stepKrukor tar slitaget för den tiden
export function eldTid(s: State, dt: number) { for (const t of tingOf(s)) if (iElden(s, t)) { t.eldT = (t.eldT ?? 0) + dt; vatskaVidEld.tid(s, t, dt); } }
// det som kokas medan någon arbetar vid elden (vattnet, teet, tjäran: fälten eld och kokas i TILLVERKA) får sin kruka först när det
// är klart (KLAR i steg.ts), och krukan har då stått i elden så länge arbetet tog, i minuter
export function kokadI(t: Ting, min: number) { if (krukaAv(t.k)) t.eldT = (t.eldT ?? 0) + min * 60; }
// ---------- krukan bärs till elden (steg 16.3.294) ----------
// Den torra krukan (och det andra som formats av lera, oljelampan) bärs av sin ägare, eller av vem som helst när den är byns,
// till den närmaste elden (ELDARBETEN: elden tänds eller får ved först, så att den brinner bränningen ut) och ställs på en fri
// ruta vid den. Det är sista ledet i projektet som formade den (sista i ProjektDef, projekt.ts, steg 16.3.496): det har projektets
// värde, och bristen räknar de färdiga och de som redan är på väg dit (krukaBrannBrist). En kruka byn inte saknar ligger kvar på raden krukaBranna i FORBATTRA (val.ts)
ELDARBETEN.krukaBranna = { eld: (s, p) => narmasteEld(s, p), tim: () => KRUKA.brannTim };
const barsTillEld = (s: State, p: Person | undefined, t: Ting) => upptagen(s, p, 'krukaBranna', t.id);
// krukan t täcker redan bristen för p, som ska välja vad hen gör: den är färdig, bränns nu eller bärs till elden av någon annan
// (steg 16.3.496, som paVagDel i projekt.ts räknar det de andra är på väg att göra)
export const brandEllerPaVag = (s: State, t: Ting, p?: Person) => t.ler === undefined || t.ler >= 1 && (branns(s, t) || barsTillEld(s, p, t));
// en fri ruta vid elden f, närmast (x, y)
export function rutaVidEld(s: State, f: Fire, x: number, y: number) {
  const e = eldXY(s, f), r = Math.floor(KRUKA.nara);
  let bast: { x: number; y: number } | undefined, bd = Infinity;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const rx = e.x + dx, ry = e.y + dy;
    if (Math.hypot(dx, dy) > KRUKA.nara || !inMap(rx, ry) || blocked(s, rx + 0.5, ry + 0.5) || !fri(s, rx, ry)) continue;
    const d = Math.hypot(rx - x, ry - y);
    if (d < bd) { bd = d; bast = { x: rx, y: ry }; }
  }
  return bast;
}
// den torra krukan p bär till elden (den byn saknar mest av, och sedan den närmaste), och rutan där den ställs. g: bara ur den gruppen
export function krukaBrannaVal(s: State, p: Person, g?: string) {
  if (ageOf(p, s.now) < ALDER.vuxen || !tingOf(s).some(t => t.ler !== undefined && t.ler >= 1)) return undefined;
  const f = ELDARBETEN.krukaBranna!.eld(s, p);
  if (!f) return undefined;
  const k = tingOf(s).filter(t => t.ler !== undefined && t.ler >= 1 && (g === undefined || gruppOf(t.k) === g) && (t.agare === p.id || t.agare === BYN) && paRuta(t) && tingNas(s, t) && !vidBrinnande(s, t) && !barsTillEld(s, p, t)).map(t => ({ t, b: krukaBrannBrist(s, t, p), d: Math.hypot(t.x! - p.x, t.y! - p.y) })).sort((a, b) => b.b - a.b || a.d - b.d)[0]?.t;
  const at = k && rutaVidEld(s, f, k.x!, k.y!);
  return k && at ? { t: k, at, f } : undefined;
}
// hur stor del byn saknar av slaget k till arbetena som väntar på en ledig kruka (steg 16.3.209), satt i vatskor.ts. raknas säger
// vilka krukor som täcker bristen (utan den: alla)
export const krukSlagKrok = { brist: (_s: State, _k: string, _raknas?: (t: Ting) => boolean) => 0 };
// hur mycket byn saknar av slaget k (0 till 1): av gruppen det hör till (1 − de som finns mot de byn vill ha, förrådsmålen, REDSKAPMAL)
// eller av slaget, det största (en stor kruka fattas när vinet väntar på den, hur många små byn än har). Den som formar en kruka räknar
// också dem som torkar och bränns, eftersom de är på väg (SLAGBRIST i redskap.ts, steg 16.3.445)
export function krukaBrist(s: State, k: string, raknas?: (t: Ting) => boolean) {
  const g = gruppOf(k), vill = REDSKAPMAL[g] ? villAv(s, g) : 0, slag = krukSlagKrok.brist(s, k, raknas);
  if (vill <= 0) return slag;
  const har = tingOf(s).reduce((n, q) => n + (gruppOf(q.k) === g && tingNas(s, q) && (!raknas || raknas(q)) ? 1 : 0), 0);
  return Math.max(clamp(1 - har / vill, 0, 1), slag);
}
// den som bränner den torra krukan t räknar de färdiga och de som är på väg till elden eller bränns (brandEllerPaVag, steg 16.3.496)
export const krukaBrannBrist = (s: State, t: Ting, p?: Person) => krukaBrist(s, t.k, q => q !== t && brandEllerPaVag(s, q, p));
// uppgiften: hen går till krukan och tar upp den
export const krukaBrannUppgift = (t: Ting) => ({ act: 'krukaBranna' as const, text: 'Bär en torr lerkruka till elden, där den ska brännas.', min: KRUKA.upp, spot: { x: t.x! + 0.5, y: t.y! + 0.5 }, ref: t.id });
// framme vid krukan: hen tar upp den och bär den mot elden
export function krukaBrannUpp(s: State, p: Person, tk: Task) {
  const k = tingOf(s).find(t => t.id === tk.ref);
  if (!k || k.ler === undefined || k.ler < 1 || !paRuta(k) || !tingNas(s, k)) return;
  krukaMotEld(s, p, tk, k, 'Bär en torr lerkruka till elden, där den ska brännas');
}
// p tar upp krukan k och bär den mot en fri ruta vid elden arbetet görs vid (ELDARBETEN): den torra som ska brännas, och den med snö
// som ska smälta (steg 16.3.211). false = det finns ingen eld eller ingen fri ruta vid den
export function krukaMotEld(s: State, p: Person, tk: Task, k: Ting, why: string) {
  const f = ELDARBETEN[tk.act]?.eld(s, p), at = f && rutaVidEld(s, f, k.x!, k.y!);
  if (!at) return false;
  k.hos = p.id; k.x = k.y = k.vid = undefined;
  tk.phase = 'back'; tk.tx = at.x + 0.5; tk.ty = at.y + 0.5; tk.why = why;
  return true;
}
// ägaren bär sin lediga lerkruka till rummet där hen sover, som pynt (steg 9.4.12), när hen inte har något pynt där (steg 10.11.17:
// krukan flyttar sig inte själv; den ägaren har kvar i handen efter ett arbete bär hen hem därifrån, steg 16.3.446). Efter arbetet ställs den tillbaka i förrådet som redskapen (placeTools), och sedan bärs den hit
// igen. Raden krukaHem i FORBATTRA (val.ts) väger det efter lusten till pynt mot det andra man gör för att göra byn bättre; hen går till krukan, tar upp den
// (KLAR i steg.ts), bär den till en fri ruta i rummet och ställer ner den där (LAMNA i steg.ts)
const fri = (s: State, x: number, y: number) => !stationAt(s, x, y) && !sittAt(s, x, y) && !tingOf(s).some(t => t.x === x && t.y === y) && !(s.stackar ?? []).some(a => a.x === x && a.y === y) && !eldRutor(s).has(y * W + x); // inte i husets härd (steg B.54)
const barsHem = (s: State, p: Person, t: Ting) => upptagen(s, p, 'krukaHem', t.id);
export function krukaHemVal(s: State, p: Person) {
  if (ageOf(p, s.now) < ALDER.vuxen || pyntOf(s, p)) return undefined;
  const rum = sovrum(s, p), k = rum && forstAv(p, tingOf(s).filter(t => t.k.startsWith('lerkruka_') && t.agare === p.id && t.ler === undefined && t.kok === undefined /* en rätt som lagas på elden flyttas inte */ && tingLedigt(s, t, p) && tingPlats(s, t) && !barsHem(s, p, t))), at = k && tingPlats(s, k);
  if (!rum || !k || !at) return undefined;
  const i = rum.tiles.find(j => fri(s, j % W, Math.floor(j / W)));
  return i === undefined ? undefined : { t: k, i, at }; // at = där krukan är, hos den som har den i handen eller på sin ruta
}
// framme vid krukan: hen tar upp den och bär den mot rummet
export function krukaUpp(s: State, p: Person, tk: Task) {
  const v = krukaHemVal(s, p);
  if (!v || v.t.id !== tk.ref) return;
  const k = v.t;
  k.hos = p.id; k.x = k.y = k.vid = undefined;
  tk.phase = 'back'; tk.tx = v.i % W + 0.5; tk.ty = Math.floor(v.i / W) + 0.5; tk.why = `Bär sin lerkruka till rummet där ${han(p)} sover`;
}
// framme i rummet: krukan ställs på rutan, eller där hen står om rutan blivit upptagen
export function krukaNer(s: State, p: Person, tk: Task) {
  slappKruka(s, tk, p, tk.tx, tk.ty);
  p.task = undefined;
}
// arbetena där en kruka bärs, en rad per arbete, och det som händer när den ställts ner på sin ruta
const KRUKA_BARS: Partial<Record<Act, (s: State, p: Person, k: Ting) => void>> = {
  krukaHem: (s, p, k) => { if (krukaHemma(s, p) === k) count(s, 'krukaHem'); }, // i rummet där ägaren sover (steg 10.11.17)
  smalta: s => { count(s, 'snoTillEld'); }, // krukan med snö vid elden (steg 16.3.211, snoFram i vatskor.ts)
  krukaBranna: (s, p) => { count(s, 'krukaTillEld'); if (forstaGang(s, 'krukaTillEldForsta')) log(s, `${p.name} bar en torr lerkruka till elden för att bränna den.`, 'world', [p.id]); }, // vid elden (steg 16.3.294)
};
// krukan som bärs ställs ner på (x, y) om rutan är fri, annars får den en plats i förrådet (placeTools): också när bäraren
// avbryts på vägen (avbryt i lager.ts)
export function slappKruka(s: State, tk: Task, p: Person, x: number, y: number) {
  const satt = KRUKA_BARS[tk.act];
  if (!satt || tk.phase !== 'back') return;
  const k = tingOf(s).find(t => t.id === tk.ref && t.hos === p.id);
  if (!k) return;
  k.hos = undefined;
  const fx = Math.floor(x), fy = Math.floor(y);
  if (fri(s, fx, fy)) { k.x = fx; k.y = fy; satt(s, p, k); }
}
// hur många lerkrukor byn vill ha (REDSKAPMAL i forradsmal.ts, steg 9.4.12)
export const krukaVill = (s: State) => villAv(s, 'lerkruka');

// ---------- utseendet (steg 10.7.2) ----------
// Lerkrukan har två utseenden, rader i registret KRUKA_UTSEENDEN, så att husen inte ser likadana ut. Vilket en kruka har följer
// krukan själv (dess nummer) och ändrar varken glädjen, värdet eller smaken. En kruka med en växt i ritas med växten, högre ju mer
// den vuxit
export const KRUKA_UTSEENDEN = [
  { id: 'rundad', namn: 'Rundad' }, // den Björn valde i bildstilen (steg 4.5.2)
  { id: 'hog', namn: 'Hög och smal' }, // platshållare tills Björn valt
] as const;
export const krukaUtseende = (t: { id: number }) => KRUKA_UTSEENDEN[t.id % KRUKA_UTSEENDEN.length];
// det kartan ritar för krukan: bilden och växten i den (sorten och hur långt den vuxit)
export function krukaBild(t: Ting) {
  const u = krukaUtseende(t);
  return { ikon: u.id === 'rundad' ? t.k : `lerkruka_${u.id}`, ...(t.vaxt ? { vaxt: { g: t.vaxt.g, v: Math.min(1, t.vaxt.v), ...(krukaBlommar(t) ? { blommar: true } : {}) } } : {}) };
}


// ---------- örter i krukor (steg 9.7.16, Odlingen i detalj: Örter i krukor) ----------
// Örterna (raderna i GRODOR med plats kruka) odlas inte på fälten utan i lerkrukor vid husen. Den som kan odla och har en ledig
// kruka sätter en ört i den, helst i den minsta; den växer där (inne året om, ute när det är varmt) och ägaren plockar den när
// den är mogen, och den växer igen. Krukan är pynt som förut (pyntOf i stationer.ts)
export const ORTKRUKA = balans('ortkruka', {
  plock: 2, // så många örter ger en mogen kruka
  ater: 0.3, // så långt har örten vuxit igen efter plocket
  // vilken växt en ledig kruka får (steg 10.7.3): örten väger efter byns brist (förrådet mot ortMal), blomman efter ägarens lust
  // till pynt gånger blomVikt, och den högsta sätts
  ortMal: 10, // så många av varje ört vill byn ha i förrådet
  blomVikt: 0.6,
  plockMin: 2, // att plocka den mogna örten tar så här många minuter (en liten sak; steg 10.10.11) ...
  sattMin: 1, // ... och att sätta ett frö i en ledig kruka så här många
  ovning: 0.01, // odlingen växer så mycket för varje plock eller sådd
});
// blomman (steg 10.7.3): en växt i krukan med blom (GRODOR) blommar när den vuxit upp, och då är krukan ett kvalitetssteg finare pynt
export const krukaBlommar = (t: Ting) => !!t.vaxt && !!(GRODOR[t.vaxt.g as GrodaSlag] as GrodaDef).blom && t.vaxt.v >= 1;
export const krukaPyntQ = (t: Ting) => Math.min(PERFEKT, kvOf(t) + (krukaBlommar(t) ? 1 : 0));
// krukan står på en ruta (paRuta ovan): bara där sätts och plockas något (steg 10.10.11)
// någon annan arbetar redan vid krukan
const iArbete = (s: State, p: Person, t: Ting) => upptagen(s, p, ['ortPlocka', 'ortSatta'], t.id);
// p:s minsta lediga kruka, där en växt kan sättas: en liten räcker, och en större går när den saknas (steg 16.3.210)
const VAXTKRUKA = 'lerkruka_liten';
const ledigKruka = (s: State, p: Person) => {
  const lediga = tingOf(s).filter(q => q.agare === p.id && krukaAv(q.k) && q.ler === undefined && !q.inne && !q.vaxt && !q.kok && paRuta(q) && tingNas(s, q) && !iArbete(s, p, q));
  for (const k of krukorFran(VAXTKRUKA)) { const t = lediga.find(q => q.k === k); if (t) return t; }
  return undefined;
};
// poängen för växten g i p:s kruka
export function krukPoang(s: State, p: Person, g: GrodaSlag) {
  const d = GRODOR[g] as GrodaDef;
  if (d.blom) return pyntLust(s, p) * ORTKRUKA.blomVikt;
  const mal = arMaterial(d.sak) ? villHaAv(s, d.sak) : ORTKRUKA.ortMal; // en ört med ett förrådsmål (bolmörten, steg 15.6.2) väger efter det, de andra efter ORTKRUKA.ortMal
  return mal > 0 ? clamp(1 - amountOf(s, d.sak) / mal, 0, 1) : 0;
}
const krukVal = (s: State, p: Person, finns: (g: GrodaSlag) => boolean) => {
  let bast: GrodaSlag | undefined, bv = -1;
  for (const g of ortKrukor()) { if (!finns(g)) continue; const v = krukPoang(s, p, g); if (v > bv) { bv = v; bast = g; } }
  return bast;
};
// hur många blommor byn vill ha: en per ledig kruka vars ägare hellre vill ha en blomma än en ört. Räknas en gång i timmen
const villCache = fragMinne<{ h: number; n: number }>();
TIMMINNEN.blomVill = { ut: s => villCache.get(s), in: (s, v) => { villCache.set(s, v as { h: number; n: number }); } }; // (steg 12.1.248)
export function blommaVill(s: State) {
  const h = Math.floor(s.now / HOUR), c = villCache.get(s);
  if (c && c.h === h) return c.n;
  let n = 0;
  for (const p of living(s)) if (ageOf(p, s.now) >= ALDER.vuxen && knows(p, 'odling') && ledigKruka(s, p) && krukVal(s, p, () => true) === 'blomma') n++;
  villCache.set(s, { h, n });
  return n;
}
const ortKrukor = () => (Object.keys(GRODOR) as GrodaSlag[]).filter(g => (GRODOR[g] as GrodaDef).plats === 'kruka');
// växterna i krukorna växer med tiden sedan sist (inne året om, ute när det är varmt). Örten väntar mogen i krukan tills ägaren
// plockar den och vissnar inte; blomman blommar, vissnar ner och kommer igen
export function stepOrtKrukor(s: State, dt = 3600) {
  const temp = temperature(s), tim = dt / 3600;
  for (const t of tingOf(s)) {
    if (!t.vaxt) continue;
    const inne = t.x !== undefined && !!roomAt(s, t.x + 0.5, t.y! + 0.5);
    if (!inne && temp <= ODLING.vaxGrad) continue;
    const d = GRODOR[t.vaxt.g as GrodaSlag] as GrodaDef;
    if (d.blom) { t.vaxt.v += tim / (d.dygn * 24); if (t.vaxt.v >= 1 + d.blom / d.dygn) { t.vaxt.v = 0; count(s, 'blommaVissnar'); } continue; }
    t.vaxt.v = Math.min(1, t.vaxt.v + tim / (d.dygn * 24));
  }
}
// ---------- krukan som arbete (steg 10.10.11, Odlingen i detalj: Örtkrukan som arbete) ----------
// ägaren plockar den mogna örten (Försörjning i valet av aktivitet, bredvid mjölkningen) ...
export function ortPlockaVal(s: State, p: Person) {
  if (ageOf(p, s.now) < ALDER.vuxen) return undefined;
  return tingOf(s).find(t => t.agare === p.id && t.vaxt && !(GRODOR[t.vaxt.g as GrodaSlag] as GrodaDef).blom && t.vaxt.v >= 1 && paRuta(t) && tingNas(s, t) && !iArbete(s, p, t));
}
export function ortPlockaKlar(s: State, p: Person, ref?: number) {
  const t = tingOf(s).find(q => q.id === ref);
  if (!t || !t.vaxt || t.vaxt.v < 1 || !paRuta(t) || !tingNas(s, t)) return;
  const g = t.vaxt.g as GrodaSlag;
  put(s, GRODOR[g].sak, ORTKRUKA.plock, { [p.id]: ORTKRUKA.plock });
  t.vaxt.v = ORTKRUKA.ater; ova(s, p, 'odling', ORTKRUKA.ovning);
  if (forstaGang(s, 'ortKruka')) log(s, `${p.name} plockade ${(GRODOR[g] as GrodaDef).bf} som växer i ${hans(p)} lerkruka.`, 'world', [p.id]);
}
// ... och sätter ett frö i en ledig kruka (Förbättra, bredvid staketet): den växt som väger mest av dem hen har frö till (steg 10.7.3)
export function ortSattaVal(s: State, p: Person) {
  if (ageOf(p, s.now) < ALDER.vuxen || !knows(p, 'odling')) return undefined;
  const t = ledigKruka(s, p), g = t && krukVal(s, p, x => getable(s, p, GRODOR[x].fro) >= 1);
  return t && g ? { t, g } : undefined;
}
export function ortSattaKlar(s: State, p: Person, ref?: number) {
  const v = ortSattaVal(s, p);
  if (!v || v.t.id !== ref) return;
  const { t, g } = v;
  takeMaterial(s, p, GRODOR[g].fro, 1);
  t.vaxt = { g, v: 0 }; count(s, g === 'blomma' ? 'blommaSatt' : 'ortSatt'); ova(s, p, 'odling', ORTKRUKA.ovning);
  if (g === 'blomma' ? forstaGang(s, 'blommaSatt') : forstaGang(s, 'ortSatt')) log(s, `${p.name} satte ${g === 'blomma' ? 'en blomma' : 'en ' + GRODOR[g].namn.toLowerCase()} i en lerkruka vid huset.`, 'world', [p.id]);
}
import { GRODOR, GrodaDef, GrodaSlag, ODLING } from './odling';
import { blocked, roomAt } from './byggnad';
import { tingNas, eldRutor, amountOf, put, tingSlit } from './lager';
import { getable, takeMaterial } from './behov';
import { knows } from './teknik';
