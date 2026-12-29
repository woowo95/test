import { gen, liten, personFalt } from './ord';
// Bönen, de heliga platserna, ritualerna, prästen och profeten (system 8.5). Fyra register: BONER (en rad per sorts bön), HELIGA_PLATSER (en rad
// per sort) RITUALER (en rad per ritual) och PROFETSYN (lägena där profetens syn kommer). Graven och kroppen står i kvarlevor.ts, tron i religion.ts. Bön och offer påverkar nästan bara
// humöret och tron, och går aldrig före maten eller veden.
import { troshusPlats, troshusRum } from './troshus';
import { personHand } from './personlogg';
import { DAY, HOUR, HOUR_S, MIN, Person, State, T, W, inMap } from './typer';
import { balans } from './balans';
import { chansTid, clamp, rnd } from './slump';
import { ALDER, KROPP, ageOf, alive, byId, count, gjort, isParent, livet, living, log, stat } from './folk';
import { kronikaBer } from './historik';
import { tatKrok, upplev } from './uppvaxt';
import { SKRIFT } from './skriftTal';
import { TRO, Tro, andlighet, grunda, tecken, skalaV, troNamn, troOf, troende } from './religion';
import { type Fonster, ageIndex, ageStart, dagNr, dygnStart } from './tid';
import { getMap } from './karta';
import { groundOf } from './mark';
import { myrOf } from './myr';
import { VAPEN } from './strid';
import { FOREST } from './vag';
import { freeNear, roomAt } from './byggnad';
import { iByn } from './omrade';
import { eldPlats } from './karta';
import { avFamiljen, farTaSjalv, tingNas, amountOf, bordanAv, iBordan, iRackhall, ownsAmount, ownsId, put, use } from './lager';
import { kyrkaId } from './egendom';
import { ata } from './naring';
import { budIn, foljer, gravolKan, gravolSlut, hogtidKrav, hogtidMat, hogtidOlKvade, kyrkansAv, sorgkvade } from './kyrka';
import { kvarById, nara } from './kvarlevor';
import { FOOD, SAKER } from './saker';
import { takeMaterial } from './behov';
import { PLAGG, kladAv, type PlaggRoll } from './klader';
import { BYTA, FEST, festKvall, svikKrok, tvivla, farorNu, heligtDjurAv, matAvstar, nyRitual, satEgendomVarde, satGravVarde, vanhelgaPlats } from './kultlatt';
import { tamdjurOf, tamArt } from './tamdjur';
import { ute } from './ute';
import { djurDodat } from './seder';
import { grundvarde, tingVarde, varuVarde } from './varde';
import { och, sakOrd, stor, tal } from './ord';
import { type Ting, tingOf } from './agande';
import { notis } from './notiser';
satGravVarde(t => (SAKER[t.k]?.gravgava ? GRAVGAVA_FORST : 0) + tingVarde(t)); // gravgåvan är den finaste saken (steg 10.3.5), och det som får följa en död (gravgava i SAKER: järnsakerna, steg 13.1.6) går före
const GRAVGAVA_FORST = 1e6;
satEgendomVarde(o => varuVarde(o) / grundvarde('ved')); // kyrkans egendom i trons tyngd (steg 10.3.8)
import { isSick } from './sjukdom';
import { harFeber } from './halsa';
import { vaken } from './handlingar';
import { prastMinns, handelse } from './rykten';

export { farorNu, satFaror } from './kultlatt'; // farorna över byn (steg 10.11.18: i kultlatt.ts, så att förrådet också kan läsa dem)
export const KULT = balans('kult', {
  rokelse: 0.2, // chansen att den som ber tänder rökelse, när byn har
  hogtidMer: 25, hogtidIngen: 75, // under hogtidMer i festens skala firar tron två högtider till, över hogtidIngen inga
  myrVarde: 10, myrTak: 2, // offret i myren (steg 12.1.5): tron växer gånger 1 + sakens värde / myrVarde, högst myrTak
  myrNara: 3, // den som bär offret sänker det när hen står så här många rutor från ritualens plats (steg 12.1.240)
  heligR: 15, // man ber vid den närmaste heliga platsen inom så här många rutor, och röstar för en plats så nära hemmet (steg 10.3.10)
  heligTak: 3, // en tro har högst så här många heliga platser
  heligKand: 5, // så många rutor där en bön i nöd fick svar minns tron
  ofta: 1.5, // bönens vikt på fritiden: andligheten delad med 100 gånger så här
  leddDygn: 2, // prästen leder en bön för tron med så här många dygns mellanrum (år i spelet, fynd 554)
  starkare: 1.5, // rökelse, trons tecken och prästens dräkt gör en bön så här mycket starkare
  nodAnde: 60, nodTro: 50, // bönen i nöd: den som har minst så här andlighet och tro
  svikTro: 3, // bönen som inte hjälpte sänker tron så här mycket gånger tvivlet (steg 15.1.125) ...
  offerSvekDygn: 2, // ... och den som offrat och får en motgång inom så här många dygn tvivlar (steg 15.1.125)
  hjalpDygn: 2, // går faran över inom så här många dygn (år i spelet) hjälpte bönen
  prastAnde: 55, // så andlig ska den som blir präst vara
  profetAnde: 88, profetKarisma: 13, profetChans: 0.0045, // profeten: andlighet, karisma och chansen per timme i dröm, feber eller svält att få en syn (steg 16.3.217: en vuxen är i ett sådant läge 4 till 5 timmar på klockan per dygn, mest i sömnen, sedan sömnbehovet kom, steg 16.1.140, så chansen är knappt 6 gånger den som räknades varje timme, 0,0008: ungefär en syn på 50 dygn)
  nyTro: 0.3, // chansen att profeten grundar en ny tro i stället för att ändra den
  profetSkala: 18, // så mycket en syn flyttar trons skalor
  vanhelgaChans: 0.01, // chansen per dygn att en sluten tro vanhelgar en annan tros plats
  slutenFran: 70, // Öppen – Sluten: så sluten ska tron vara
  fest: 50, forsakelse: 50, // Fest – Försakelse: över så här mycket på respektive sida (0 = Fest, 100 = Försakelse)
  tystTro: 1, // tron den tysta begravningen ger (steg 10.4.5)
  vuxenTro: 3, // den unga får så här mycket tro av sitt vuxenblivande, de andra ritualens vanliga (steg 10.3.4)
  fastaTro: 4, // fastan ger tron så här mycket i stället för högtidens 3 (steg 10.3.3)
  offerTro: 2, offerInget: -0.02, // offret vid högtiden: tron hos den som offrar, och humöret hos den som inget har
  // en bön i nöd som inte hjälpte (steg 15.1.161): tron tappar tilltro hos den som bad och, mindre, hos de andra troende som delade
  // nöden (hela byn i svälten och kylan, familjen när det gällde någon nära). Den vars tro blir svagare än lamna lämnar den
  bonTapp: 15, bonTvivel: 6, lamna: 12,
});

// ---------- bönen (steg 8.5.2–8.5.4) ----------
export interface BonDef { namn: string; min: number; ger: { humor: number; tro: number }; text(s: State, p: Person, o?: string): string }
export const BONER = {
  vardag: { namn: 'Vardagsbön', min: 15, ger: { humor: 0.04, tro: 1 }, text: () => 'Ber sin bön' },
  tack: { namn: 'Tacksägelse', min: 10, ger: { humor: 0.06, tro: 2 }, text: (_s, _p, o) => `Tackar för ${o ?? 'det som gick väl'}` },
  nod: { namn: 'Bön i nöd', min: 30, ger: { humor: 0.08, tro: 2 }, text: (_s, _p, o) => `Ber om hjälp mot ${o ?? 'faran'}` },
  for: { namn: 'Bön för någon', min: 30, ger: { humor: 0.08, tro: 2 }, text: (_s, _p, o) => `Ber för ${o ?? 'någon nära'}` },
  bikt: { namn: 'Bikt', min: 20, ger: { humor: 0.05, tro: 1 }, text: () => 'Biktar sig' }, // steg 8.6.9
} satisfies Record<string, BonDef>;
export type BonId = keyof typeof BONER;
const BDEF: Record<BonId, BonDef> = BONER;
// vikten på fritiden: den andlige ber ofta, den oandlige aldrig
export const bonVikt = (s: State, p: Person) => p.tro === undefined ? 0 : andlighet(s, p) / 100 * KULT.ofta;
const dygnNr = dagNr;
// var bönen bes: vid den närmaste heliga platsen, annars vid elden (steg 10.3.10)
const bonPlats = (s: State, tr: Tro, p: Person) => helig(s, tr, p) ?? vidElden(s);
// var bikten görs (steg 16.3.34): hos prästen när hen är inne i byn, annars där bönen bes. Platsen är i byn som bönens,
// också på natten, och ljuset där prövas som för bönen (FRITID i val.ts)
export function biktPlats(s: State, p: Person): { x: number; y: number } | undefined {
  const tr = troOf(s, p.tro);
  if (!tr) return undefined;
  const pr = prastOf(s, tr);
  if (pr && pr !== p && iByn(s, pr.x, pr.y)) return freeNear(s, Math.floor(pr.x) + 1.5, Math.floor(pr.y) + 0.5); // bredvid prästen
  return bonPlats(s, tr, p);
}
// fritidens bön: en gång om dagen. Tacksägelsen går före; helst vid den heliga platsen
export function bonFritid(s: State, p: Person): { id: BonId; o?: string; spot?: { x: number; y: number } } | undefined {
  const tr = troOf(s, p.tro);
  if (!tr) return undefined;
  const spot = bonPlats(s, tr, p);
  if (p.tack) { const o = p.tack; p.tack = undefined; return { id: 'tack', o, spot }; }
  if (p.bonD === dygnNr(s.now)) return undefined;
  return { id: 'vardag', spot };
}
// bönen i nöd: bara den som är andlig och troende nog, en gång per fara och dygn, när en fara är över byn eller någon nära lider
export function bonNod(s: State, p: Person): { id: BonId; o: string; vem?: number } | undefined {
  if (p.tro === undefined || andlighet(s, p) < KULT.nodAnde || (p.troStyrka ?? 0) < KULT.nodTro || p.bonNodD === dygnNr(s.now)) return undefined;
  const f = farorNu(s);
  if (f.svalt) return { id: 'nod', o: 'svälten' };
  if (f.kyla) return { id: 'nod', o: 'kylan' };
  const q = living(s).find(o => o !== p && (p.partner === o.id || isParent(p, o) || isParent(o, p)) && (o.skador?.some(w => w.g >= 0.5) || isSick(o, s.now)));
  return q ? { id: 'for', o: q.name, vem: q.id } : undefined;
}
// bönen i nöd som Tillfälle (steg 16.3.86): den bes en gång per dygn (bonNodD), så fönstret är dygnet. På spel står nöden:
// svälten och kylan hela (1), den nära som är sjuk (1) eller svårt skadad (den svåraste skadan, 0,5 till 1)
export function bonFonster(s: State, p: Person): Fonster | undefined {
  const b = bonNod(s, p);
  if (!b) return undefined;
  const q = b.vem !== undefined ? byId(s, b.vem) : undefined;
  const spel = !q || isSick(q, s.now) ? 1 : Math.max(0, ...(q.skador ?? []).map(w => w.g));
  const fran = dygnStart(s.now);
  return { spel, fran, till: fran + DAY };
}
// bönen är klar (KLAR i steg.ts): humör, tro, och en bön i nöd får svar inom några dygn (steg 8.5.4)
export function bonKlar(s: State, p: Person, t: { tool?: string; ref?: number; why?: string }) {
  const id = (t.tool ?? 'vardag') as BonId, d = BDEF[id], f = (rokelse(s, p) ? KULT.starkare : 1) * (barTecken(s, p) ? KULT.starkare : 1) * (vidHeligtTing(s, p) ? KULT.starkare : 1);
  if (d.namn === 'Vardagsbön') tanke(p, 'badBon', s.now, { v: d.ger.humor * f }); else tanke(p, 'kult', s.now, { text: d.namn, v: d.ger.humor * f }); handelse(s, p, 'bad'); gjort(s, p, 'tro'); // med i tron (steg 12.1.173)
  p.troStyrka = Math.min(100, (p.troStyrka ?? 0) + d.ger.tro * f);
  count(s, 'bon_' + id);
  if (id === 'vardag') p.bonD = dygnNr(s.now);
  if (id === 'nod' || id === 'for') { p.bonNodD = dygnNr(s.now); p.bonVan = { t: s.now, o: id === 'nod' ? (farorNu(s).svalt ? 'svalt' : 'kyla') : 'nara', ...(id === 'for' && t.ref !== undefined ? { vem: t.ref } : {}), x: Math.floor(p.x), y: Math.floor(p.y) }; }
  const h = heligVid(s, p.tro, p.x, p.y); if (h) h.boner = (h.boner ?? 0) + 1; // platsen räknar bönerna (steg 10.3.10)
  if (id === 'bikt') { p.skuld = 0; count(s, 'bikt'); }
}
// ber p i trons hus där ett heligt ting står på altaret (steg 10.3.20)?
const vidHeligtTing = (s: State, p: Person) => { const tr = troOf(s, p.tro); if (!tr || !(s.ting ?? []).some(t => t.helig === tr.id)) return false; const r = troshusRum(s, tr); return !!r && roomAt(s, Math.floor(p.x), Math.floor(p.y)) === r; };
const rokelse = (s: State, p: Person) => { if (amountOf(s, 'rokelse') < 1 || rnd(s, 'tro', p) > KULT.rokelse) return false; takeMaterial(s, p, 'rokelse', 1); return true; };
// bär p ett plagg med rollen r i tron (fältet roll i PLAGG, steg 16.3.155): dräkten prästen leder i (prästdräkten och masken,
// steg 10.3.11) och tecknet som gör bönen starkare (trons tecken och prästdräkten)
const barRoll = (s: State, p: Person, r: PlaggRoll) => (s.ting ?? []).some(t => t.bar === p.id && !!SAKER[t.k]?.klad?.roll?.includes(r));
export const barDrakt = (s: State, p: Person) => barRoll(s, p, 'drakt');
const barTecken = (s: State, p: Person) => barRoll(s, p, 'tecken');
// bönen i andligheten (steg 8.5.4): en bön i nöd som hjälpte eller inte hjälpte blir en upplevelse
function bonSvar(s: State, p: Person) {
  const b = p.bonVan;
  if (!b) return;
  // bönen för en nära hjälpte om hen blivit frisk från sjukdomen och de svåra skadorna; dog hen hjälpte den inte
  const q = b.vem !== undefined ? byId(s, b.vem) : undefined, frisk = !!q && alive(q) && !isSick(q, s.now) && !q.skador?.some(w => w.g >= 0.5);
  const f = farorNu(s), over = b.o === 'svalt' ? !f.svalt : b.o === 'kyla' ? !f.kyla : frisk;
  if (over || s.now - b.t >= KULT.hjalpDygn * DAY || b.o === 'nara' && (!q || !alive(q))) {
    p.bonVan = undefined;
    if (over) { upplev(s, p, 'bonHjalpte'); count(s, 'bon_hjalpte'); bonSvarPlats(s, p, b); tecken(s, p, 'bonSvar'); if (p.tvivel) p.tvivel = Math.max(0, p.tvivel - 1); }
    else {
      upplev(s, p, 'bonInte'); tvivla(p, 1); p.troStyrka = Math.max(0, (p.troStyrka ?? 0) - KULT.svikTro * (p.tvivel ?? 0)); count(s, 'bon_inte'); // tron sviktar hos den som bad (steg 15.1.125)
      const tr = p.tro, nara = (x: Person, y?: Person) => !!y && (x === y || x.partner === y.id || isParent(x, y) || isParent(y, x));
      for (const o of living(s)) if (o.tro === tr && o !== p && (b.o !== 'nara' || nara(o, q))) tilltro(s, o, KULT.bonTvivel); // och mindre hos dem som delade nöden (steg 15.1.161)
    }
  }
}
// tron tappar tilltro hos p (steg 15.1.161): blir den svagare än KULT.lamna lämnar p tron
function tilltro(s: State, p: Person, v: number) {
  const tr = troOf(s, p.tro);
  if (!tr) return;
  p.troStyrka = Math.max(0, (p.troStyrka ?? 0) - v);
  if (p.troStyrka >= KULT.lamna) return;
  p.tro = undefined; p.troStyrka = undefined; p.tvivel = undefined;
  count(s, 'tro_lamnade');
  log(s, `${p.name} slutade tro på ${troNamn(tr, s).toLowerCase()}: bönerna hjälpte inte.`, 'rel', [p.id]);
}
// rutan där bönen i nöd hölls och fick svar blir en kandidat till en helig plats, också utan präst (steg 10.3.10)
const bonSvarPlats = (s: State, p: Person, v: NonNullable<Person['bonVan']>) => { const tr = troOf(s, p.tro); if (!tr) return; heligKandidat(tr, { x: v.x ?? Math.floor(p.x), y: v.y ?? Math.floor(p.y), t: s.now, om: `där ${gen(p.name)} bön fick svar` }); };
export function heligKandidat(tr: Tro, k: { x: number; y: number; t: number; om: string }) {
  const l = (tr.heligKand ??= []);
  if (l.some(q => q.x === k.x && q.y === k.y)) return;
  l.push(k); if (l.length > KULT.heligKand) l.splice(0, l.length - KULT.heligKand);
}

// ---------- de heliga platserna (steg 8.5.5) ----------
export interface HeligDef { namn: string; ikon: string; passar(s: State, x: number, y: number): boolean }
export const HELIGA_PLATSER = {
  vatten: { namn: 'Det heliga vattnet', ikon: 'helig_vatten', passar: (s, x, y) => narVatten(s, x, y, 2) },
  lund: { namn: 'Den heliga lunden', ikon: 'helig_lund', passar: (s, x, y) => skogNara(s, x, y) >= 4 },
  trad: { namn: 'Det heliga trädet', ikon: 'helig_trad', passar: (s, x, y) => skogNara(s, x, y) >= 1 },
  sten: { namn: 'Den heliga stenen', ikon: 'helig_sten', passar: () => true },
} satisfies Record<string, HeligDef>;
export type HeligSlag = keyof typeof HELIGA_PLATSER;
export interface HeligPlats { x: number; y: number; k: HeligSlag; tro: number; t: number; om: string; skandad?: number; boner?: number; ritualer?: number } // boner och ritualer: hur många som hållits där (steg 10.3.10)
const narVatten = (s: State, x: number, y: number, r: number) => { const m = getMap(s.seed); for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (inMap(x + dx, y + dy) && m.tiles[(y + dy) * W + x + dx] === T.Vatten) return true; return false; };
const skogNara = (s: State, x: number, y: number) => { const g = groundOf(s); let n = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (inMap(x + dx, y + dy) && g.trees[(y + dy) * W + x + dx] >= FOREST) n++; return n; };
export const heligaOf = (s: State) => (s.heliga ??= []);
export const heligAt = (s: State, x: number, y: number) => s.heliga?.find(h => h.x === x && h.y === y);
// trons heliga platser som gäller (inte vanhelgade)
export const heligaFor = (s: State, tr: Tro) => (s.heliga ?? []).filter(q => q.tro === tr.id && !q.skandad);
// platsen där man står vid den heliga platsen: den första, eller den närmaste inom KULT.heligR från `nara`
export const helig = (s: State, tr: Tro, nara?: { x: number; y: number }) => {
  const l = heligaFor(s, tr);
  const h = nara ? l.filter(q => Math.hypot(q.x - nara.x, q.y - nara.y) <= KULT.heligR).sort((a, b) => Math.hypot(a.x - nara.x, a.y - nara.y) - Math.hypot(b.x - nara.x, b.y - nara.y))[0] : l[0];
  return h && { x: h.x + 0.5, y: h.y + 1.5 };
};
// den heliga plats som någon som står vid (x, y) är vid
const heligVid = (s: State, tro: number | undefined, x: number, y: number) => tro === undefined ? undefined : s.heliga?.find(h => h.tro === tro && !h.skandad && Math.abs(h.x + 0.5 - x) <= 1.5 && Math.abs(h.y + 1.5 - y) <= 1.5);
// kandidaterna till budet En helig plats (steg 10.3.10): platsen där tron föddes, trons helgons gravar och rutorna där en bön i nöd
// fick svar; den som hände först föreslås. När tron har KULT.heligTak platser är en ny ett byte mot den minst använda (steg 10.3.13)
export function heligaKandidater(s: State, tr: Tro) {
  const k: { x: number; y: number; t: number; om: string }[] = [];
  if (tr.x !== undefined) k.push({ x: tr.x, y: tr.y!, t: tr.t, om: 'där tron föddes' });
  for (const h of tr.helgon ?? []) { const g = s.gravar?.find(q => q.vem === h.id); if (g) k.push({ x: g.x, y: g.y, t: h.t, om: `där ${h.namn} ligger begravd` }); }
  k.push(...tr.heligKand ?? []);
  return k.filter(q => !s.heliga?.some(h => h.x === q.x && h.y === q.y)).sort((a, b) => a.t - b.t);
}
export function helga(s: State, tr: Tro, x: number, y: number, om: string) {
  if (heligaOf(s).some(h => h.tro === tr.id && h.x === x && h.y === y)) return;
  const k = (Object.keys(HELIGA_PLATSER) as HeligSlag[]).find(q => (HELIGA_PLATSER[q] as HeligDef).passar(s, x, y))!;
  heligaOf(s).push({ x, y, k, tro: tr.id, t: s.now, om }); count(s, 'helig');
  const t = `${HELIGA_PLATSER[k].namn}: platsen ${om} är nu helig för ${troNamn(tr, s).toLowerCase()}.`;
  log(s, t, 'rel', []); kronikaBer(s, 'k_heligPlats', tr.id, { plats: liten(HELIGA_PLATSER[k].namn), om, tro: liten(troNamn(tr, s)) });
}

// ---------- prästen (steg 8.5.9) ----------
// sorten följer Var och en – Präster; vem som får bli präst följer buden Bara kvinnor och Bara män (steg 10.3.11), och regeln gäller när en präst utses
export const prastSort = (tr: Tro, k: 'k' | 'm') => { const v = skalaV(tr, 'prast') ?? 0; return v < 34 ? (k === 'k' ? 'Völva' : 'Schaman') : v < 67 ? (k === 'k' ? 'Gydja' : 'Gode') : 'Präst'; };
// får q bli präst i tron? Buden Bara kvinnor och Bara män stänger ute det andra könet (steg 10.3.11)
export const farBliPrast = (tr: Tro, q: Person): boolean => !(budInK(tr, 'prastKvinna') && q.sex !== 'k') && !(budInK(tr, 'prastMan') && q.sex !== 'm');
const budInK = (tr: Tro, id: string): boolean => !!tr.bud?.some(b => b.id === id);
export const prastOf = (s: State, tr: Tro) => { const q = byId(s, tr.prast); return q && alive(q) && q.tro === tr.id ? q : undefined; };
// hur väl någon passar som präst: andligheten och karisman
export const prastRang = (s: State, p: Person) => andlighet(s, p) + stat(p, 'karisma', s.now) * 3;
function prastSteg(s: State, tr: Tro, folk: Person[]) {
  if (!budInK(tr, 'prast') || prastOf(s, tr)) return; // en präst utses när tron har budet Tron ska ha en präst, och en ny när prästen dör eller lämnar tron (steg 10.3.12)
  const kand = folk.filter(q => ageOf(q, s.now) >= ALDER.vuxen && andlighet(s, q) >= KULT.prastAnde && farBliPrast(tr, q));
  if (!kand.length) return;
  const p = kand.sort((a, b) => prastRang(s, b) - prastRang(s, a))[0];
  tr.prast = p.id; count(s, 'prast');
  const t = `${p.name} blev ${prastSort(tr, p.sex).toLowerCase()} i ${troNamn(tr, s).toLowerCase()}.`;
  log(s, t, 'rel', [p.id]); kronikaBer(s, 'k_prast', p.id, { namn: p.name, sort: prastSort(tr, p.sex).toLowerCase(), tro: liten(troNamn(tr, s)) }); p.fame.push(`Blev ${prastSort(tr, p.sex).toLowerCase()}`); personHand(s, p, 'titel', `Blev ${prastSort(tr, p.sex).toLowerCase()}.`);
}

// ---------- profeten (steg 8.5.10) ----------
// chansen att profetens syn grundar en ny tro och hur mycket den annars flyttar en skala
export const profetTal = (tr: Tro) => ({ nyTro: KULT.nyTro * (tr.skrift ? SKRIFT.heligNyTro : 1), skala: KULT.profetSkala * (tr.skrift ? SKRIFT.heligTrog : 1) });
// vart synen förde tron, för skalans låga och höga sida (krönikans rad)
const PROFET_MOT = { natur: ['naturen', 'människan'], manga: ['tron på många gudar', 'tron på en enda gud'] } as const;
// synen kommer i ett läge där kroppen eller sömnen släpper taget (steg 16.3.217): en rad per läge, med när det gäller och hur
// krönikan säger det. Gäller flera står den första, så att den som ligger med feber och sover fick synen i febern
export const PROFETSYN = {
  feber: { nar: p => harFeber(p), i: 'i febern' },
  svalt: { nar: p => p.hunger <= 0, i: 'i svälten' }, // hungern är slut och tär på hälsan (halsaLage i steg.ts)
  drom: { nar: p => !vaken(p), i: 'i en dröm' },
} satisfies Record<string, { nar: (p: Person) => boolean; i: string }>;
export const profetLage = (p: Person): { i: string } | undefined => Object.values(PROFETSYN).find(l => l.nar(p));
// chansen KULT.profetChans räknas bara för tiden i ett sådant läge, med dtSec sekunder sedan sist (behoven i steg.ts), som drömmen i dromTecken
export function profetSteg(s: State, p: Person, dtSec: number) {
  if (p.profet || p.tro === undefined || andlighet(s, p) < KULT.profetAnde || stat(p, 'karisma', s.now) < KULT.profetKarisma) return;
  const lage = profetLage(p);
  if (!lage || rnd(s, 'tro', p) >= chansTid(KULT.profetChans, HOUR_S, dtSec)) return;
  const tr = troOf(s, p.tro);
  if (!tr) return;
  p.profet = true; count(s, 'profet'); p.fame.push('Fick en syn');
  // en tro med en helig skrift (steg 10.6.3): profeten grundar oftare en ny tro, på en ny tolkning av kvädena, och synen flyttar skalorna mindre
  if (rnd(s, 'tro', p) < profetTal(tr).nyTro) { // inget tak för antalet troslärer (steg 16.1.10)
    const t = `${p.name} fick en syn ${lage.i} och lämnade ${troNamn(tr, s).toLowerCase()} för något nytt.`;
    log(s, t, 'rel', [p.id]); kronikaBer(s, 'k_profet', p.id, { ...personFalt(p), lage: lage.i, tro: liten(troNamn(tr, s)), ny: true });
    p.tro = undefined; if (tr.skrift) grunda(s, p, 'tolkning'); else grunda(s, p, 'drom', lage.i);
    return;
  }
  const skala = (['natur', 'manga'] as const)[Math.floor(rnd(s, 'tro', p) * 2)], d = (rnd(s, 'tro', p) < 0.5 ? -1 : 1) * profetTal(tr).skala;
  const fore = tr[skala];
  tr[skala] = clamp(fore + d, 0, 100);
  const t = `${p.name} fick en syn ${lage.i}, och ${troNamn(tr, s).toLowerCase()} blev inte sig lik.`;
  log(s, t, 'rel', [p.id]); kronikaBer(s, 'k_profet', p.id, { ...personFalt(p), lage: lage.i, tro: liten(troNamn(tr, s)), mot: tr[skala] === fore ? undefined : PROFET_MOT[skala][d < 0 ? 0 : 1] });
  (tr.profeter ??= []).push(p.id);
}
const levande = (s: State) => (s.tron ?? []).filter(t => t.slut === undefined);

// ---------- flera religioner och tolerans (steg 8.5.11) ----------
// raden vanhelgandet i TAKTER (steg 16.3.385). h: timmarna sedan sist (steg 16.3.384)
export function vanhelga(s: State, h: number) {
  for (const tr of levande(s)) {
    if ((skalaV(tr, 'oppen') ?? 0) < KULT.slutenFran) continue;
    const annan = s.heliga?.find(h => h.tro !== tr.id && !h.skandad);
    if (!annan || rnd(s, 'tro') >= chansTid(KULT.vanhelgaChans, 24, h)) continue;
    vanhelgaPlats(s, annan); count(s, 'vanhelgad');
    const t = `Några från ${troNamn(tr, s).toLowerCase()} vanhelgade ${HELIGA_PLATSER[annan.k].namn.toLowerCase()}.`;
    log(s, t, 'rel', []); kronikaBer(s, 'k_vanhelgad', tr.id, { tro: liten(troNamn(tr, s)), plats: liten(HELIGA_PLATSER[annan.k].namn) });
    for (const q of living(s)) if (q.tro === annan.tro) { q.troStyrka = Math.max(0, (q.troStyrka ?? 0) - 3); tanke(q, 'vanhelgad', s.now); }
  }
}

// ---------- ritualerna (steg 8.5.6, 8.5.13, 8.5.14) ----------
export interface RitualDef { namn: string; tim: number; humor: number; tro: number; huvud?: number; mat?(r: Ritual): boolean; /* ritualen har en måltid: festmåltiden ur kokgropen lagas inför den (steg 10.7.28) */ vem(s: State, r: Ritual): Person[]; plats(s: State, r: Ritual): { x: number; y: number }; kan?(s: State, r: Ritual): boolean; vantar?(s: State, r: Ritual): boolean; slut?(s: State, r: Ritual, med: Person[]): void } // kan: hålls bara när det som går åt finns och de den gäller kan vara med; vantar: skjuts upp till nästa festkväll så länge det är sant; slut: det som händer när den är slut, med dem som var med
export interface Ritual { k: RitualId; start: number; slut: number; x: number; y: number; tro?: number; namn?: string; om?: number[]; gick?: number; form?: HogtidForm; tyst?: true; fran?: number; kropp?: number; offer?: { k: string; ting?: number }; barare?: number } // fran = ritualen börjar tidigast då (vakan), kropp = den döda vakan sitter hos
const overSmabarn = (s: State) => living(s).filter(p => ageOf(p, s.now) >= ALDER.smabarn); // alla utom de minsta barnen
// p har en annan tro än tro, och den är sluten (Öppen – Sluten)
const slutenAnnan = (s: State, p: Person, tro?: number) => { const t = p.tro !== tro ? troOf(s, p.tro) : undefined; return !!t && (skalaV(t, 'oppen') ?? 0) >= KULT.slutenFran; };
const vidElden = (s: State) => { const f = eldPlats(s), q = freeNear(s, f.x + 0.5, f.y + 2); return q; };
// var ritualen hålls (fynd 244): vid trons heliga plats, annars vid elden; eller i trons hus, annars den heliga platsen eller elden
const vidHelig = (s: State, r: { tro?: number }) => { const tr = troOf(s, r.tro); return (tr && helig(s, tr)) ?? vidElden(s); };
const vidTroshus = (s: State, r: { tro?: number }) => { const tr = troOf(s, r.tro); return (tr && (troshusPlats(s, tr) ?? helig(s, tr))) ?? vidElden(s); };
const paret = (s: State, r: Ritual) => (r.om ?? []).map(id => byId(s, id)); // de två bröllopet gäller
export const RITUALER = {
  begravning: { namn: 'Begravning', tim: 1, humor: 0.05, tro: 2, vem: (s, r) => living(s).filter(p => (!r.tyst && p.tro === r.tro) || r.om?.some(id => { const d = byId(s, id); return d && (isParent(p, d) || isParent(d, p) || p.partner === id || d.partner === p.id); })), /* den tysta: bara familjen (steg 10.4.5) */ plats: (_s, r) => ({ x: r.x, y: r.y }) },
  brollop: { namn: 'Bröllop', tim: 2, humor: 0.08, huvud: 0.15, tro: 1, mat: () => true, vem: overSmabarn, plats: vidHelig, // välsignat (tron har budet, steg 10.3.3) vid trons heliga plats
    kan: (s, r) => { const [a, b] = paret(s, r); return !!a && !!b && alive(a) && alive(b) && a.partner === b.id && b.partner === a.id; }, // båda lever, bor i byn och är ihop (steg 16.3.421)
    vantar: (s, r) => paret(s, r).some(p => !!p && ute(p)), // tills båda är hemma från resan
    slut: (s, r, med) => { festMat(s, med); const [a, b] = paret(s, r); if (a && b) familjerNarmare(s, a, b); } }, // de som är med äter (steg 10.11.10), och parets familjer kommer varandra närmare
  // gillet är en fest för hela byn (steg 10.7.19): alla kommer utom de vars egen tro är en annan och sluten; fastan håller bara de troende
  hogtid: { namn: 'Högtid', tim: 3, humor: 0.1, tro: 3, mat: r => r.form !== 'fasta', vem: (s, r) => living(s).filter(p => p.tro === r.tro || r.form !== 'fasta' && !p.gast && !slutenAnnan(s, p, r.tro)), plats: vidTroshus },
  dop: { namn: 'Dop', tim: 1, humor: 0.05, huvud: 0.1, tro: 1, vem: overSmabarn, plats: vidHelig }, // steg 10.3.4: huvud = föräldrarna
  vuxen: { namn: 'Vuxenblivande', tim: 1, humor: 0.05, huvud: 0.15, tro: 1, vem: overSmabarn, plats: vidHelig }, // huvud = den unga
  // vakan och gravölet (steg 10.4.12): de nära sitter hos kroppen (eller vid graven, om den redan begravts) kvällen efter dödsfallet,
  // och byns vuxna dricker gravöl vid elden efter begravningen
  vaka: { namn: 'Vaka', tim: 4, humor: 0.05, tro: 1, vem: (s, r) => living(s).filter(p => r.om?.some(id => nara(s, p, id))),
    plats: (s, r) => { const q = r.kropp !== undefined ? kvarById(s, r.kropp) : undefined, g = q ? undefined : (s.gravar ?? []).find(h => r.om?.includes(h.vem)); return q ?? g ?? { x: r.x, y: r.y }; } },
  gravol: { namn: 'Gravöl', tim: 2, humor: 0.08, tro: 1, vem: s => living(s).filter(p => ageOf(p, s.now) >= ALDER.vuxen), plats: s => vidElden(s), kan: (s, r) => gravolKan(s, troOf(s, r.tro)) },
  leddBon: { namn: 'Ledd bön', tim: 1, humor: 0.06, tro: 1.5, vem: (s, r) => living(s).filter(p => p.tro === r.tro), plats: vidTroshus },
  // offret i myren (steg 12.1.5): de troende vid myrens kant närmast byn, när kyrkan äger något att sänka
  myrOffer: { namn: 'Offer i myren', tim: 1, humor: 0.06, tro: 2, vem: (s, r) => living(s).filter(p => p.tro === r.tro), plats: s => myrKant(s) ?? vidElden(s), kan: (s, r) => { const tr = troOf(s, r.tro); return !!tr && !!myrOffret(s, tr); } },
  // synriten (steg 15.6.4, syner.ts): de troende vid den heliga platsen, när byn har ett rusmedel
  synrit: { namn: 'Synrit', tim: 2, humor: 0.06, tro: 2, vem: (s, r) => living(s).filter(p => p.tro === r.tro), plats: vidHelig, kan: s => RUSMEDEL_IDS.some(id => harRusmedelBy(s, id)) },
} satisfies Record<string, RitualDef>;
export type RitualId = keyof typeof RITUALER;
const RDEF: Record<RitualId, RitualDef> = RITUALER;
const kanHallas = (s: State, r: Ritual) => RDEF[r.k].kan?.(s, r) ?? true, skjutsUpp = (s: State, r: Ritual) => kanHallas(s, r) && !!RDEF[r.k].vantar?.(s, r);
// tiden tills en ritual med mat börjar: 0 när en pågår, annars den första i kön (steg 10.7.28): högtidens tid och bröllopets
// är kända i förväg. Infinity när ingen väntar. Den som inte kan hållas eller som skjuts upp räknas inte (steg 16.3.421)
festKrok.om = s => {
  if (s.ritual && RDEF[s.ritual.k].mat?.(s.ritual)) return 0;
  let t = Infinity;
  for (const r of s.ritualKo ?? []) if (RDEF[r.k].mat?.(r) && kanHallas(s, r) && !skjutsUpp(s, r)) t = Math.min(t, Math.max(0, (r.fran ?? s.now) - s.now));
  return t;
};
// en ritual med mat pågår, eller väntar i kön och börjar inom inom ms
festKrok.vantar = (s, inom = Infinity) => { const t = festKrok.om(s); return t < Infinity && t <= inom; };
// en rad i arbetsordningen (Tillfälle): den som ska vara med går dit medan ritualen pågår
// ritualen som Tillfälle (steg 16.3.86): fönstret är ritualen, från start till slut, och på spel står festens storlek: de
// som är med i den mot byn (alla utom de minsta barnen); för den ritualen gäller (om) står allt på spel (1)
export function ritualFonster(s: State, p: Person): Fonster | undefined {
  const r = s.ritual, vem = r && RDEF[r.k].vem(s, r);
  if (!r || !vem?.includes(p)) return undefined;
  return { spel: r.om?.includes(p.id) ? 1 : Math.min(1, vem.length / Math.max(1, overSmabarn(s).length)), fran: r.start, till: r.slut };
}
export function ritualVal(s: State, p: Person) {
  const r = s.ritual;
  if (!r || !RDEF[r.k].vem(s, r).includes(p)) return undefined;
  return { spot: { x: r.x + (p.id % 5 - 2) * 0.6, y: r.y + 1 + (p.id % 3) * 0.6 }, dur: Math.max(MIN, r.slut - s.now), why: r.namn ?? RDEF[r.k].namn };
}
// varje timme: ritualen tar slut och ger det den ger, nästa i kön börjar på kvällen eller dagen
export function ritualTimme(s: State) {
  const r = s.ritual;
  if (r && s.now >= r.slut) {
    const d = RDEF[r.k], med = living(s).filter(p => p.task?.act === 'ritual');
    const tr = r.tro !== undefined ? troOf(s, r.tro) : undefined, prast = tr && prastOf(s, tr);
    // prästen leder den ritual hen är med på (steg 16.3.224); annars hålls den som utan präst. Dräkten (steg 10.3.11): med budet om dräkten ger ritualen mer när prästen bär den och hälften så mycket tro och inget extra humör när den saknas
    const pr = prast && med.includes(prast) ? prast : undefined, drakt = !!tr && budInK(tr, 'drakt'), bar = !!pr && barDrakt(s, pr);
    const offerF = r.k === 'myrOffer' && tr ? myrOffra(s, tr, r, med) : 1; // det mer värda offret ger mer tro (steg 12.1.5)
    const ledd = pr && (!drakt || bar) ? KULT.starkare : 1, troF = (!pr || !drakt ? 1 : bar ? KULT.starkare : 0.5) * offerF;
    for (const p of med) {
      tanke(p, 'ritual', s.now, { text: r.namn ?? d.namn, v: (r.om?.includes(p.id) ? d.huvud ?? d.humor : d.humor) * ledd }); gjort(s, p, 'tro'); // (steg 12.1.173)
      // en ritual ger tro bara till dem som har ritualens tro (steg 10.3.3); fastan ger mer
      if (r.tro !== undefined && p.tro === r.tro) p.troStyrka = Math.min(100, (p.troStyrka ?? 0) + (r.form === 'fasta' ? KULT.fastaTro : r.k === 'vuxen' && r.om?.includes(p.id) ? KULT.vuxenTro : r.tyst ? KULT.tystTro : d.tro) * troF);
      p.task!.until = s.now;
    }
    if (r.k === 'vuxen') for (const id of r.om ?? []) { const q = med.find(o => o.id === id); if (q) tatKrok.vuxen(s, q); } // vuxenblivandet kan märkas i huden (steg 10.7.5)
    if (r.k === 'hogtid' && tr) hogtidSlut(s, tr, r, med);
    if ((r.k === 'hogtid' || r.k === 'leddBon') && pr) prastMinns(s, pr, med); // prästen berättar om en död (steg 10.6.14)
    if (r.k === 'begravning' && tr && r.om?.length) sorgkvade(s, tr, r.om[0]!, med);
    if (r.k === 'gravol' && tr) gravolSlut(s, tr, med);
    if (r.k === 'synrit' && tr) synritSlut(s, tr, med, pr); // prästen tar rusmedlet och ser det som kommer (steg 15.6.4)
    d.slut?.(s, r, med);
    count(s, 'ritual_' + r.k);
    s.ritual = undefined;
  }
  if (s.ritual || !s.ritualKo?.length) return;
  // den första i kön vars tid har kommit (vakan väntar till kvällen efter dödsfallet); en ritual utan det som går åt hålls inte
  // och en som måste vänta flyttas till nästa festkväll, så att måltiden hinner lagas (steg 16.3.421)
  for (const r of s.ritualKo) if ((r.fran ?? 0) <= s.now && skjutsUpp(s, r)) r.fran = festKvall(s.now, FEST.brollopFore);
  const i = s.ritualKo.findIndex(r => (r.fran ?? 0) <= s.now);
  if (i < 0) return;
  const n = s.ritualKo.splice(i, 1)[0]!, d = RDEF[n.k];
  if (!kanHallas(s, n)) { count(s, 'ritual_inte_' + n.k); return; }
  if (n.k === 'brollop') valsigna(s, n);
  const at = d.plats(s, n);
  s.ritual = { ...n, start: s.now, slut: s.now + d.tim * HOUR, x: at.x, y: at.y };
  if (n.k === 'myrOffer') myrBar(s, s.ritual); // en troende bär offret till myren (steg 12.1.240)
  const hp = heligVid(s, n.tro, at.x, at.y); if (hp) hp.ritualer = (hp.ritualer ?? 0) + 1; // platsen räknar ritualerna (steg 10.3.10)
  log(s, `${n.namn ?? d.namn} samlar byn.`, 'rel', []);
  if (n.k === 'begravning' && !s.stat?.ritual_begravning) count(s, 'ritual_forsta_begravning');
}
// det den som går till ritualen tar med sig (HAMTAS.ritual i hamtning.ts, steg 11.1.77): en portion till måltiden, vid högtiden
// ur kyrkans egendom (fran) eller den egna, och den mat hen offrar
export function ritualMat(s: State, p: Person): { av: Record<string, number>; fran?: Record<string, [number, number]> } | undefined {
  const r = s.ritual;
  if (!r) return undefined;
  const mat = !!RDEF[r.k].mat?.(r), av: Record<string, number> = {};
  let fran: Record<string, [number, number]> | undefined;
  if (r.k === 'hogtid') {
    const tr = troOf(s, r.tro);
    if (!tr) return undefined;
    // måltiden ur kyrkans egendom först, annars den egna; offret alltid ur den egna
    const ord = hogtidMat(tr).filter(q => !matAvstar(s, p, q)), k = mat ? ord.find(q => kyrkansAv(s, tr, q) >= 1) : undefined;
    const m = mat && !k ? ord.filter(q => ownsAmount(s, p, q) >= 1).sort((a, b) => (hogtidKrav(tr, b) ? 1 : 0) - (hogtidKrav(tr, a) ? 1 : 0) || ownsAmount(s, p, b) - ownsAmount(s, p, a))[0] : undefined;
    if (k) { av[k] = 1; fran = { [k]: [kyrkaId(tr.id), 1] }; }
    if (m) { av[m] = 1; fran = { [m]: [p.id, 1] }; }
    if (p.tro === tr.id && budIn(tr, 'offer') && foljer(p, 'offer')) { const o = FOOD.filter(q => ownsAmount(s, p, q) >= 1 + (q === k ? 0 : av[q] ?? 0)).sort((a, b) => ownsAmount(s, p, b) - ownsAmount(s, p, a))[0]; if (o) av[o] = (av[o] ?? 0) + 1; }
  } else if (mat) { const k = FOOD.filter(q => farTaSjalv(s, p, q) >= 1).sort((a, b) => amountOf(s, b) - amountOf(s, a))[0]; if (k) av[k] = 1; }
  return Object.keys(av).length ? { av, fran } : undefined;
}
// bröllopets fest (steg 8.5.13, 10.11.10): när den är slut äter var och en som var med en portion ur förrådet, av det byn har mest av, som vid gillet (ata);
// när maten tar slut äter resten inte
function festMat(s: State, med: Person[]) {
  if (festKrok.servera(s, med).size) return; // festmåltiden ur kokgropen (steg 10.7.28)
  let n = 0;
  // var och en äter det hen har med sig eller når där hen står (steg 11.1.77; ritualMat ger det hen tar med)
  for (const p of med) iRackhall(p.x, p.y, () => {
    const k = FOOD.filter(q => farTaSjalv(s, p, q) + iBordan(p, q) >= 1).sort((a, b) => amountOf(s, b) - amountOf(s, a))[0];
    if (!k) return;
    avFamiljen(s, p, k, use(s, p, k, 1)); ata(p, { [k]: KROPP.mattar }); count(s, 'atit', 1); n++;
  });
  if (n) count(s, 'festmat');
}
// bröllopet (steg 10.3.3): byns fest hålls alltid. Har båda i paret samma tro och den har budet Bröllopet välsignas, hålls det vid trons
// heliga plats och de troende får tro. Ett bröllop bland de troende lyfter fram budet bland trons förslag (tr.brollop)
function valsigna(s: State, n: Ritual) {
  const [a, b] = (n.om ?? []).map(id => byId(s, id)), tr = a && b && a.tro !== undefined && a.tro === b.tro ? troOf(s, a.tro) : undefined;
  if (!tr) return;
  tr.brollop = s.now;
  if (budIn(tr, 'valsigna')) { n.tro = tr.id; count(s, 'brollop_valsignat'); }
}
// dopet och vuxenblivandet (steg 10.3.4): ett barn som fötts eller en ung som fyllt 14 under den senaste timmen. Tron är den första av
// den ungas egen (vid vuxenblivandet), moderns och faderns som har budet. Tvillingar välsignas tillsammans. Ingen tas upp i tron av ritualen
const troMedBud = (s: State, id: 'dop' | 'vuxen', ...vem: (Person | undefined)[]) => vem.map(q => troOf(s, q?.tro)).find(tr => budIn(tr, id));
function livsRiter(s: State) {
  const ny = living(s).filter(p => p.born > s.now - HOUR && p.born <= s.now), modrar = new Set<number>();
  for (const b of ny) {
    const m = byId(s, b.mother), f = byId(s, b.father);
    for (const q of [m, f]) { const tr = troOf(s, q?.tro); if (tr) tr.fodd = s.now; } // födseln bland de troende lyfter fram budet
    if (!m || modrar.has(m.id)) continue;
    modrar.add(m.id);
    const tr = troMedBud(s, 'dop', m, f);
    if (!tr) continue;
    const barn = ny.filter(q => q.mother === m.id);
    nyRitual(s, 'dop', { tro: tr.id, om: [m.id, ...(f ? [f.id] : [])], namn: `Dopet av ${barn.map(q => q.name).join(' och ')}` });
  }
  for (const p of living(s)) {
    if (ageOf(p, s.now) < ALDER.vuxen || ageOf(p, s.now - HOUR) >= ALDER.vuxen) continue;
    const m = byId(s, p.mother), f = byId(s, p.father);
    for (const q of [p, m, f]) { const tr = troOf(s, q?.tro); if (tr) tr.vuxen = s.now; }
    const tr = troMedBud(s, 'vuxen', p, m, f);
    if (tr) nyRitual(s, 'vuxen', { tro: tr.id, om: [p.id], namn: `${p.name} blir vuxen` });
  }
}
// högtiderna (steg 8.5.14 och 10.3.3): en tro har 0–4, var och en ett bud knutet till en tidsålder. Skalan Fest – Försakelse avgör bara hur
// många som föreslås; formen (gille eller fasta) sparas i budet när det antas och står kvar när skalan flyttar sig
export const hogtider = (tr: Tro) => { const f = skalaV(tr, 'fest') ?? 50; return f < KULT.fest ? 2 + (f < KULT.hogtidMer ? 2 : 0) : f > KULT.hogtidIngen ? 0 : 1; };
export type HogtidForm = 'gille' | 'fasta';
const HOGTIDSNAMN = ['Isblotet', 'Vårfesten', 'Midsommarnatten', 'Skördenatten'];
const TIDSALDER = ['istiden', 'vårtiden', 'sommartiden', 'hösttiden'];
// budets värde: tidsålderns nummer och formen, t.ex. "2:gille"
export const hogtidVarde = (ai: number, form: HogtidForm) => `${ai}:${form}`;
export const hogtidAv = (v: unknown) => { const [a, f] = String(v).split(':'); return { ai: Number(a), form: (f === 'fasta' ? 'fasta' : 'gille') as HogtidForm }; };
export const hogtidNamn = (v: unknown) => { const { ai, form } = hogtidAv(v); return form === 'fasta' ? `Fastan i ${TIDSALDER[ai]}` : HOGTIDSNAMN[ai]; };
export const hogtidForm = (tr: Tro): HogtidForm => (skalaV(tr, 'fest') ?? 0) > KULT.forsakelse ? 'fasta' : 'gille';
// den högtid tron kan rösta in nu: tidsålderns, så länge tron har färre än skalan ger och inte redan har en i den här tidsåldern
export function hogtidNu(s: State, tr: Tro): string[] {
  const har = (tr.bud ?? []).filter(b => b.id === 'hogtid'), ai = ageIndex(s);
  return har.length >= hogtider(tr) || har.some(b => hogtidAv(b.v).ai === ai) ? [] : [hogtidVarde(ai, hogtidForm(tr))];
}
// högtiden firas en gång i sin tidsålder, första gången i samma tidsålder som den antogs
function hogtidSteg(s: State, tr: Tro) {
  const ai = ageIndex(s), st = ageStart(s, ai);
  if (tr.hogtid === st) return;
  const b = tr.bud?.find(x => x.id === 'hogtid' && hogtidAv(x.v).ai === ai);
  if (!b) return;
  tr.hogtid = st; tr.hogtidDag = dagNr(s.now); // dygnet är heligt (steg 10.3.16)
  const form = hogtidAv(b.v).form, namn = hogtidNamn(b.v);
  if (form === 'fasta') { nyRitual(s, 'hogtid', { tro: tr.id, namn, form }); return; }
  const fran = festKvall(s.now); // gillet börjar på kvällen (steg 10.7.19), och den dagen är festdagen
  const r = { tro: tr.id, namn, form, fran };
  nyRitual(s, 'hogtid', r);
  const at = RDEF.hogtid.plats(s, { k: 'hogtid', start: s.now, slut: 0, x: 0, y: 0, ...r });
  if (s.fest && dagNr(s.now) > s.fest.dag) festSlut(s);
  s.fest = { tro: tr.id, namn, dag: dagNr(fran), x: at.x, y: at.y, at: 0, fram: [], vann: {} };
}
// när högtiden slutar: gillets mat eller fastans dygn, och offret av dem som följer budet
export function hogtidSlut(s: State, tr: Tro, r: Ritual, med: Person[]) {
  // djuroffret vid högtiden (steg 10.3.15): har tron ett heligt djur som är ett tamdjur offras ett av dem, och det är borta.
  // Ett vilt heligt djur offras inte
  if (r.form !== 'fasta' && budIn(tr, 'djuroffer')) for (const b of tr.bud ?? []) {
    if (b.id !== 'heligtDjur') continue;
    const d = tamdjurOf(s).find(q => q.art === heligtDjurAv(b.v).art);
    if (d) { d.dog = s.now; s.tamdjur = (s.tamdjur ?? []).filter(q => q !== d); djurDodat(s, med, tamArt(d.art).slaktas, { ord: tamArt(d.art).ord }); count(s, 'heligtOffer'); for (const p of med) if (p.tro === tr.id) p.troStyrka = Math.min(100, (p.troStyrka ?? 0) + KULT.offerTro); }
  }
  const grop = r.form === 'fasta' ? new Set<number>() : festKrok.servera(s, med.filter(p => !(p.tro === tr.id && budIn(tr, 'matKrav') && foljer(p, 'matKrav')))); // festmåltiden ur kokgropen (steg 10.7.28); den som följer budet om högtidens mat äter den
  // var och en äter och offrar det hen har med sig eller når där hen står (steg 11.1.77; ritualMat ger det hen tar med)
  const kid = kyrkaId(tr.id), kyrkans = (p: Person, q: string) => Math.floor(ownsId(s, kid, q) + bordanAv(p, kid, q) + 1e-9);
  const egen = (p: Person, q: string) => ownsAmount(s, p, q) + bordanAv(p, p.id, q);
  for (const p of med) iRackhall(p.x, p.y, () => {
    if (r.form === 'fasta') { if (p.tro === tr.id) p.fasta = s.now + DAY; }
    else if (grop.has(p.id)) { count(s, 'gille_mat'); if (s.fest?.tro === tr.id) s.fest.at++; }
    else { // gillet: en hel mat, ur kyrkans egendom först och annars ur den egna maten; den som inget har äter inte. Med budet
      // Högtidens mat tas budets ingrediens först, och ingen äter det tron förbjuder hen (steg 10.3.16)
      const ord = hogtidMat(tr).filter(q => !matAvstar(s, p, q)), k = ord.find(q => kyrkans(p, q) >= 1);
      // kyrkans mat först, annars den egna; en måltid som andra (atit, steg 10.7.19)
      const at = k ?? ord.filter(q => egen(p, q) >= 1).sort((a, b) => (hogtidKrav(tr, b) ? 1 : 0) - (hogtidKrav(tr, a) ? 1 : 0) || egen(p, b) - egen(p, a))[0];
      if (at) { if (k) use(s, p, k, 1, true, kid); else use(s, p, at, 1); ata(p, { [at]: KROPP.mattar }); count(s, 'gille_mat'); count(s, 'atit', 1); if (s.fest?.tro === tr.id) s.fest.at++; }
      if (p.tro === tr.id && budIn(tr, 'matKrav') && foljer(p, 'matKrav') && !(at && hogtidKrav(tr, at))) tanke(p, 'hogtidMat', s.now, { v: KULT.offerInget });
      else if (at && hogtidKrav(tr, at)) count(s, 'hogtid_ratt');
    }
    // offret: den som följer budet lägger en hel mat, den hen äger mest av, på den heliga platsen, och den är borta
    if (p.tro !== tr.id || !budIn(tr, 'offer') || !foljer(p, 'offer')) return;
    const m = FOOD.filter(q => egen(p, q) >= 1).sort((a, b) => egen(p, b) - egen(p, a))[0];
    if (m) { use(s, p, m, 1); p.troStyrka = Math.min(100, (p.troStyrka ?? 0) + KULT.offerTro); p.offrade = s.now; count(s, 'offer'); }
    else tanke(p, 'ingetOffra', s.now, { v: KULT.offerInget });
  });
  if (r.form !== 'fasta') hogtidOlKvade(s, tr, med); // ölet och kvädet (steg 10.3.23)
  for (const p of med) upplev(s, p, 'hogtid', r.namn ?? 'högtiden'); // ett livsminne för en del av dem (steg 16.3.265)
}
// de som vann flest matcher under festen, högst tre
function vinnare(v: Record<string, number>) {
  const l = Object.entries(v).sort((a, b) => b[1] - a[1]), max = l[0]?.[1] ?? 0;
  if (!l.length) return [];
  const bast = l.filter(x => x[1] === max).slice(0, 3).map(x => x[0]);
  return [l.length === 1 ? `${bast[0]} vann` : `${och(bast)} vann flest matcher`];
}
// festen är slut (steg 10.7.19): notisen och krönikan säger hur många som åt, vem som uppträdde och vem som vann
function festSlut(s: State) {
  const f = s.fest!; s.fest = undefined;
  const delar = [f.at ? `${tal(f.at)} åt vid gillet` : 'ingen åt vid gillet', ...(f.fram.length ? [`${och(f.fram)} uppträdde`] : []), ...vinnare(f.vann)];
  const text = `${f.namn} firades. ${stor(och(delar))}.`; // en berättande mening, inte ett formulär (steg 15.1.119)
  log(s, text, 'rel', []); notis(s, 'fest', text, [], { x: f.x, y: f.y }); kronikaBer(s, 'k_fest', f.tro, { fest: liten(f.namn), delar: `${stor(och(delar))}.` });
  count(s, 'fest');
}
// ---------- offret i myren (steg 12.1.5, Landskapet och järnet: Myrar: Offret) ----------
// platsen: rutan intill myren, på fast mark, som ligger närmast elden. Räknas när ritualen börjar, en gång om dygnet
export function myrKant(s: State): { x: number; y: number } | undefined {
  const a = myrOf(s.seed);
  if (!a) return undefined;
  const m = getMap(s.seed), f = eldPlats(s);
  let bast: { x: number; y: number } | undefined, bd = Infinity;
  for (let i = 0; i < a.length; i++) {
    if (!a[i]) continue;
    const x = i % W, y = (i - x) / W;
    for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      const nx = x + dx, ny = y + dy, j = ny * W + nx;
      if (!inMap(nx, ny) || a[j] || m.tiles[j] === T.Vatten) continue;
      const d = Math.hypot(nx - f.x, ny - f.y);
      if (d < bd) { bd = d; bast = { x: nx + 0.5, y: ny + 0.5 }; }
    }
  }
  return bast;
}
// det kyrkan sänker: det mest värda vapnet, smycket eller maten den äger
export function myrOffret(s: State, tr: Tro): { ting?: Ting; k: string; v: number } | undefined {
  const id = kyrkaId(tr.id);
  let bast: { ting?: Ting; k: string; v: number } | undefined;
  for (const t of tingOf(s)) {
    if (t.agare !== id || !tingNas(s, t) || !(t.k in VAPEN || (t => !!t && PLAGG[t.plagg].plats === 'smycke')(kladAv(t.k)))) continue;
    const v = tingVarde(t);
    if (!bast || v > bast.v) bast = { ting: t, k: t.k, v };
  }
  for (const k of FOOD) { if (kyrkansAv(s, tr, k) < 1) continue; const v = grundvarde(k); if (!bast || v > bast.v) bast = { k, v }; }
  return bast;
}
// när ritualen börjar tar en troende offret (steg 12.1.240): prästen om hen är med, annars den första av de troende. Saken
// bärs i handen, och maten tas ur kyrkans förråd och bärs med
function myrBar(s: State, r: Ritual) {
  const tr = troOf(s, r.tro), o = tr && myrOffret(s, tr);
  if (!tr || !o) return;
  const folk = RDEF.myrOffer.vem(s, r).filter(p => alive(p)), pr = prastOf(s, tr), b = pr && folk.includes(pr) ? pr : folk.sort((a, c) => a.id - c.id)[0];
  if (!b) return;
  if (o.ting) { for (const t of tingOf(s)) if (t.hos === b.id) t.hos = undefined; o.ting.krok = undefined; o.ting.hos = b.id; o.ting.x = o.ting.y = o.ting.lass = undefined; }
  else use(s, undefined, o.k, 1, true, kyrkaId(tr.id));
  r.offer = { k: o.k, ...o.ting ? { ting: o.ting.id } : {} }; r.barare = b.id;
}
// när ritualen slutar sänks det som bäraren har med sig vid myrkanten, och är borta för gott; ger hur mycket mer tro de troende
// får. Är bäraren inte där, eller har saken lämnat hens hand, sänks inget och kyrkan har kvar det
function myrOffra(s: State, tr: Tro, r: Ritual, med: Person[]): number {
  const o = r.offer, b = med.find(p => p.id === r.barare);
  if (!o) return 1;
  const ting = o.ting !== undefined ? tingOf(s).find(t => t.id === o.ting) : undefined;
  const framme = !!b && b.task?.phase === 'do' && Math.hypot(b.x - r.x, b.y - r.y) <= KULT.myrNara && (o.ting === undefined || ting?.hos === b.id);
  if (!framme) { if (ting && ting.hos === r.barare) ting.hos = undefined; if (o.ting === undefined) put(s, o.k, 1, { [kyrkaId(tr.id)]: 1 }); count(s, 'myrofferInte'); return 1; }
  if (ting) s.ting = tingOf(s).filter(t => t !== ting);
  const v = ting ? tingVarde(ting) : grundvarde(o.k);
  count(s, 'myroffer');
  const namn = ting?.ber?.namn, ord = sakOrd(o.k);
  const text = `${troNamn(tr, s)} sänkte ${namn ? `mästerverket ${namn}` : `${ord[0]} ${ord[1]}`} i myren.`;
  log(s, text, 'rel', []); tr.myrSankt = namn ? `mästerverket ${namn}` : `${ord[0]} ${ord[1]}`; kronikaBer(s, 'k_myroffer', tr.id, { tro: liten(troNamn(tr, s)), sak: tr.myrSankt }); // det byn sänkt, som de som var med talar om (steg 15.2.1)
  for (const q of med) livet(s, q, 'myroffer', true);
  return Math.min(KULT.myrTak, 1 + v / KULT.myrVarde);
}
// ---------- varje timme ----------
// tvivlet bleknar med tiden, och den vars tro blivit svagare än TRO.lamna lämnar den (steg 15.1.125). h: timmarna sedan sist (TAKTER)
export function tvivelTimme(s: State, h: number) {
  const f = Math.exp(-h / (BYTA.tvivelDygn * 24));
  for (const p of living(s)) {
    if (p.tvivel) { p.tvivel *= f; if (p.tvivel < 1e-3) p.tvivel = undefined; }
    if (p.tro !== undefined && (p.troStyrka ?? 0) < TRO.lamna) lamnaTron(s, p);
  }
}
function lamnaTron(s: State, p: Person) {
  const tr = troOf(s, p.tro);
  p.tro = undefined; p.troStyrka = undefined; p.tvivel = undefined; p.offrade = undefined;
  count(s, 'lamnade_tron');
  if (tr) log(s, `${p.name} har slutat tro på ${troNamn(tr, s).toLowerCase()}.`, 'rel', [p.id]);
}
// en motgång börjar: de troende som offrat de senaste dygnen tvivlar (steg 15.1.125)
svikKrok.motgang = s => { for (const p of living(s)) if (p.tro !== undefined && p.offrade !== undefined && s.now - p.offrade < KULT.offerSvekDygn * DAY) tvivla(p, 1); };
export function kultTimme(s: State) {
  for (const p of living(s)) bonSvar(s, p);
  livsRiter(s);
  for (const tr of levande(s)) {
    const folk = troende(s, tr);
    if (!folk.length) continue;
    prastSteg(s, tr, folk);
    hogtidSteg(s, tr);
    const pr = prastOf(s, tr);
    if (budIn(tr, 'synrit') && !s.ritualKo?.some(r => r.k === 'synrit' && r.tro === tr.id) && (tr.synrit ?? -Infinity) + SYN.ritDygn * DAY <= s.now) { tr.synrit = s.now; nyRitual(s, 'synrit', { tro: tr.id }); } // synriten (steg 15.6.4)
    if (budIn(tr, 'myrOffer') && !s.ritualKo?.some(r => r.k === 'myrOffer' && r.tro === tr.id) && (tr.myrOffer ?? -Infinity) + DAY <= s.now) { tr.myrOffer = s.now; nyRitual(s, 'myrOffer', { tro: tr.id }); } // en gång om dygnet (steg 12.1.5)
    if (pr && !s.ritual && !s.ritualKo?.some(r => r.k === 'leddBon' && r.tro === tr.id) && (tr.leddBon ?? 0) + KULT.leddDygn * DAY <= s.now) { tr.leddBon = s.now; nyRitual(s, 'leddBon', { tro: tr.id }); } // vid den heliga platsen, eller vid elden innan tron har en (steg 10.3.10)
  }
  if (s.fest && dagNr(s.now) > s.fest.dag) festSlut(s); // festdagen är slut
  ritualTimme(s);
}
import { festKrok } from './ratter';
import { tanke } from './tankar';
import { familjerNarmare } from './relationer';
import { RUSMEDEL_IDS, SYN, harRusmedelBy, synritSlut } from './syner';
