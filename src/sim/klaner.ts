import { DAY, Person, State } from './typer';
import { balans } from './balans';
import { clamp, pick, pickViktat, rnd } from './slump';
import { ALDER, makeName } from './folk';
import { laggIKo } from './varldslag';

// ---------- grannbyarnas förbindelse med byn (steg 4.4.3; från steg 11.2.15 världens byar) ----------
// Byn är inte ensam i världen. Grannarna är världens byar i huvudbyns grannät (grannbyar.ts): varje sådan rad i världen bär
// byns förbindelse med den (raden.syn, en Klan här): namn, var den ligger, hur många de är, hur starka (de som kan slåss), hur
// mycket de har (ungefär arbetstimmar, som byns rikedom i varde.ts), hur de ser på byn (inställningen, −100 till 100: byns
// anseende hos dem), några namngivna personer och restiden dit till fots. De växer och krymper av sig själva en gång om dygnet
// (ett år i spelet) efter radens regler (rad.ts), och inställningen glöms långsamt mot det neutrala. Ju längre bort en by ligger, desto mer sällan kommer
// handlare, främlingar och räder därifrån (narhet). Handlarna kommer från dem (handel.ts): en klan som tycker illa om byn skickar ingen handlare, varje byte med
// klanens handlare gör den lite vänligare, och märker handlaren att byn lurat hen blir den mindre vänlig. Invandrarna kommer
// därifrån (steg 4.4.4.2), och de som bryter sig ut ur byn blir en av dem (steg 4.4.4.1).
//
// Ur den långa kodkartan (steg 16.1.47):
// `klanerOf(s)` är förbindelserna (`Klan`) som världens rader bär (`r.syn`), i radernas ordning; `klanById`. En `Klan`:
// namn (som raden och platsen), hem (marken och väderstrecket sett från huvudbyn), folk, styrka, resurser, inställningen
// `inst` −100 till 100 = byns anseende hos dem, namngivna personer med roller ur `KLAN_ROLLER`, priserna, `rad`, `dygn`
// (restiden till fots) och `sallsynt` (markens). `nyKlan` gör en förbindelse utan rad. `klanSteg` (steg.ts, en gång om
// dygnet): priserna driver; folket, styrkan och resurserna räknar raden (rad.ts) och inställningen glöms mot grundläget
// (`relGlom`, byrel.ts). `andraInst` ändrar inställningen, och huvudbyns handlingar går genom registret BYHANDELSER
// (`klanHandelse`, byrel.ts). Ett byte med handlaren gör grannbyn vänligare (`vidByte`) och märker hen att byn lurat
// (`vidLura` i byte.ts, anropas från `bytaMed`) blir den mindre vänlig. Egen slumpföljd `klan`. Främlingar (steg
// 4.4.4.2, `framling` i liv.ts): den som flyttat hit från en by i världen (flytten, byflytt.ts, steg 11.3.5;
// scenarierna: en från en klan med inst över `handelMin`), ofta med en teknik som ingen i byn kan men vars krav byn kan
// (och kraven under den); byn (ledaren, annars de vuxna) avgör om hen stannar efter tekniken, klanens inställning, seden
// Förnyelse, trängseln och maten (`KLAN.taEmot…`), och klanen minns det (`stannarInst`, `nejInst`). `p.fran` = klanen
// hen kom ifrån (personfliken). Fliken Grannar (ui/flikar/grannar.ts). Scenarierna `grannklaner`, `utbrytning`,
// `framling` och `klanbort`.
export const KLAN = balans('klan', {
  naraDygn: 1, // en grannby så här många dygns gång bort (ett år i spelet) eller närmare kommer man ifrån som förut; dubbelt så långt bort hälften så ofta
  folk: [12, 60], // så många är de från början
  styrka: [0.25, 0.5], // så stor del av dem kan slåss
  resurser: [15, 30], // så mycket har de per person från början, utom maten (ungefär arbetstimmar)
  inst: [-15, 35], // inställningen till byn från början
  handelMin: -30, // en klan som tycker sämre om byn än så skickar ingen handlare
  marka: 0.03, // chansen att hen märker det, per poäng i handlarens Handel
  handlarePer: 2, // så många handlare har en klan som mest (namngivna personer), sedan kommer samma igen
  utbrytFran: 30, // en familj som flyttar ur en by med så många invånare eller fler blir en ny grannklan (steg 4.4.4.1) ...
  utbrytInst: 50, // ... som tycker så här om byn från början
  // främlingar (steg 4.4.4.2, framling i liv.ts): de flesta i byn är barn till dem som redan bor där
  framlingNara: 1.6, // främlingen stannar och pratar så här nära ledaren (rutor, steg 9.2.115)
  framlingPrat: 40, // och pratar så här många minuter innan byn avgör
  framlingTek: 0.6, // chansen att främlingen kan en teknik som ingen i byn kan (men vars krav byn kan)
  taEmot: 0.45, // chansen att byn låter hen stanna, från början ...
  taEmotTek: 0.35, // ... plus så mycket om hen kan något nytt ...
  taEmotInst: 0.3, // ... plus så mycket gånger klanens inställning (−1 till 1) ...
  taEmotSed: 0.2, // ... plus så mycket gånger seden Förnyelse – Tradition (−1 till 1) ...
  taEmotTrang: 0.4, // ... minus så mycket när byn är trång (0 till 1) ...
  taEmotMat: 0.3, // ... och minus så mycket när maten är knapp (0 till 1)
});

// rollerna hos klanernas namngivna personer, med sin symbol
export const KLAN_ROLLER: Record<string, { namn: string; ikon: string }> = { // ikon: rollens symbol i Omvärlden (steg 16.1.38)
  hovding: { namn: 'Hövding', ikon: 'ledarskap' },
  aldste: { namn: 'Den äldste', ikon: 'i_legend' },
  jagare: { namn: 'Jägare', ikon: 'i_vargdodare' },
  handlare: { namn: 'Handlare', ikon: 'handlare' },
  grundare: { namn: 'Grundare', ikon: 'i_rik' },
  barn: { namn: 'Barn', ikon: 's_barn' },
};

export interface KlanPerson { namn: string; sex: 'm' | 'k'; roll: string; id?: number; fodd?: number; rel?: Record<number, import('./gastrel').GastRel>; rels?: Record<number, import('./typer').Rel>; kropp?: Omit<Person, 'id' | 'x' | 'y' | 'task' | 'gast'>; borta?: number } // id = personens id i byn, för den som kom därifrån; fodd = när hen föddes (gästens liv, steg 4.5.7.7, gastliv.ts); rel = handlarens irritation och affärer med byborna (steg 4.5.7.11, gastrel.ts); rels = relationerna till byborna, efter bybons id, medan hen är hemma (steg 16.3.339, gast.ts); kropp = hela personen medan hen är hemma, borta = sedan när (steg 9.2.114, gast.ts)
export interface Klan {
  doda?: { namn: string; av: number; t: number }[]; krigisk?: number; radT?: number; // klanens döda, trons Fridsam – Krigisk och senaste räden (system 8.8)
  id: number; namn: string; hem: string;
  folk: number; styrka: number; resurser: number; // hur många, hur många som kan slåss och hur mycket de har (hela tal)
  inst: number; // inställningen till byn, −100 till 100 (byns anseende hos dem)
  fred?: number; // när byn slöt fred med klanen (talsmannens fråga, steg 15.4.8): en gång
  personer: KlanPerson[];
  utbrytare?: true; // klanen grundades av några som lämnade byn (steg 4.4.4.1)
  grundad?: number; // när, om den grundades efter byn
  pris?: Record<string, number>; // de slumpade priserna före v532 (steg 10.5.14); tas bort när byn laddas, priset finns i raden (priser.ts)
  rad?: number; dygn?: number; sallsynt?: string[]; // raden i världen, restiden dit till fots och det som är sällsynt på marken där (steg 11.2.15)
}
// En grannby har inte fler personer än sitt folk: när huvudbyn känner lika många därifrån som byn har är nästa gäst därifrån en
// av dem som kommer igen, inte en ny (steg 14.2.6, Flera samhällen: Grannbyns folk). Den som redan är i byn kommer inte en gång
// till; den som har sin kropp sparad och har samma roll väljs först. u är en slump 0–1 som den som frågar drar.
// Svaret är en som kommer igen, undefined (byn har fler än dem huvudbyn känner: gästen är en ny) eller null (alla är redan i
// huvudbyn eller på färd: ingen kan komma, steg 16.3.246)
export function kandIgen(s: State, k: Klan, roll: (q: KlanPerson) => boolean, u: number): KlanPerson | null | undefined {
  if (kandaFran(s, k) < Math.max(1, Math.round(k.folk))) return undefined;
  const hemma = kandaHemma(s, k).filter(q => q.fodd === undefined || s.now - q.fodd >= ALDER.vuxen * DAY); // barnen är kvar hemma (steg 16.3.430)
  const v = [hemma.filter(q => roll(q) && q.kropp), hemma.filter(roll), hemma.filter(q => q.kropp), hemma].find(x => x.length);
  return v ? v[Math.min(v.length - 1, Math.floor(u * v.length))] : null;
}
// vem som är död i byn vid tiden t, på ett ställe för de kända och radens fasta personer (steg 16.3.427): den som står bland byns
// döda (Klan.doda: död i huvudbyn, eller borta när byn krympte) eller är en fast person vars dödsdag passerat (FastPerson.dor:
// ålder, eller en färd). Ledarens dödsdag gäller inte medan byn är väckt (r.vaken): då avgör byn själv vem som lever och leder, och
// hen får en ny när byn somnar (nyDodsdag i radperson.ts, steg 16.3.434). Frågas av hemmaI, kandaKvar, fastaI (vacktfasta.ts) och kandaKrymper (rad.ts)
type Namnd = Pick<KlanPerson, 'namn' | 'sex'>;
export function dodI(k: Klan | undefined, r: Pick<import('./radtal').VarldRad, 'fasta' | 'ledare' | 'vaken'> | undefined, t: number): (q: Namnd) => boolean {
  const doda = new Set((k?.doda ?? []).map(d => d.namn)), fd = new Set((r?.fasta ?? []).flatMap((f, i) => !(r!.vaken && i === r!.ledare) && f.dor !== undefined && f.dor <= t ? [f.kon + f.namn] : []));
  return q => doda.has(q.namn) || fd.has(q.sex + q.namn);
}
const radMed = (s: State, nr: number | undefined) => s.varld?.rader?.find(x => x.nr === nr);
// de kända som lever: utom dem som inte längre finns i byn (steg 16.1.122)
export const kandaKvar = (s: State, k: Klan) => { const dod = dodI(k, radMed(s, k.rad), s.now); return k.personer.filter(q => !dod(q)); };
const sammaGast = (k: Klan, q: Namnd) => (p: Person) => p.gast?.klan === k.id && p.name === q.namn && p.sex === q.sex;
// så många från byn huvudbyn känner: de sparade, och gästerna som är här för första gången (de sparas när de går hem, gastHem)
const kandaFran = (s: State, k: Klan) => kandaKvar(s, k).length + s.people.filter(p => p.gast?.klan === k.id && p.died === undefined && !k.personer.some(q => sammaGast(k, q)(p))).length;
// namnen på dem från byn som är gäster i huvudbyn just nu (steg 16.3.425)
export const iHuvudbyn = (s: State, k: Klan): string[] => s.people.flatMap(p => p.gast?.klan === k.id ? [p.name] : []);
// den kända personen är på besök i huvudbyn just nu, som gäst på kartan
export const gastHos = (s: State, k: Klan, q: Namnd) => s.people.some(sammaGast(k, q));
// en från byn är död: hen skrivs in bland byns döda, en gång per person, med den som dödade hen (av = en bybos id, -1 = ingen).
// Det enda stället som skriver dem: gästen som dör i huvudbyn (dodHemma), den fasta som dör i den väckta byn (fastaBorta) och
// den som är borta när byn krymper (kandaKrymper)
export function skrivDod(k: Klan, namn: string, t: number, av?: number) {
  const d = k.doda?.find(q => q.namn === namn);
  if (!d) (k.doda ??= []).push({ namn, av: av ?? -1, t });
  else if (av !== undefined) { d.av = av; d.t = t; }
}
// vem som är hemma i byn med radnumret nr (förbindelsen k, om huvudbyn känner den): den som lever och varken är gäst i huvudbyn
// eller på färd (t = tiden, världens eller byns). Gäller de kända (kandaHemma, kandaKrymper) och radens fasta personer (byFlikar i ort.ts,
// byggFasta i vacktfasta.ts, steg 16.3.427 och 16.3.433)
export function hemmaI(s: State, nr: number | undefined, k?: Klan, t = s.now): (q: Namnd) => boolean {
  const ute = new Set((s.varld?.farder ?? []).flatMap(f => f.fran === nr ? f.folk ?? [] : [])), dod = dodI(k, radMed(s, nr), t);
  return q => !dod(q) && !ute.has(q.namn) && !(k && gastHos(s, k, q));
}
// de kända som är hemma i sin by
export const kandaHemma = (s: State, k: Klan): KlanPerson[] => k.personer.filter(hemmaI(s, k.rad, k));
// gästen p dog i huvudbyn och är död också i sin hemby (steg 16.3.426): hen skrivs in bland byns döda, en gång per person, med
// den som dödade hen (av = en bybos id), så att fastaI och kandIgen hoppar över hen. Är hen en av radens fasta personer är det
// dödsdagen där också, och ledde hen byn kommer bytet nu (KOHANDELSER.ledare i radperson.ts)
export function dodHemma(s: State, p: Person, av?: number) {
  const k = klanById(s, p.gast?.klan), vl = s.varld;
  if (!k) return;
  skrivDod(k, p.name, s.now, av);
  const r = vl?.rader?.find(x => x.nr === k.rad), f = r?.fasta.find(q => q.namn === p.name && q.kon === p.sex);
  if (!vl || !r || !f || f.dor !== undefined && f.dor <= s.now) return;
  f.dor = s.now;
  if (r.ledare !== undefined && r.fasta[r.ledare] === f && f.nyckel !== undefined) laggIKo(vl, s.now, 'ledare', { sak: r.nr, data: { nyckel: f.nyckel } });
}
// hämnden mot av är tagen: byn glömmer dem hen dödade, och de finns inte heller kvar bland de kända
export function glomDoda(k: Klan, av: number | undefined) {
  const bort = new Set((k.doda ?? []).filter(d => d.av === av).map(d => d.namn));
  if (!bort.size) return;
  k.doda = k.doda!.filter(d => d.av !== av);
  k.personer = k.personer.filter(q => !bort.has(q.namn));
}
// huvudbyns förbindelser med världens byar, i radernas ordning (räknas om när en rad läggs till eller går under); en ruin har ingen.
// En väckt by går i samma värld men har inga (steg 16.3.538): förbindelsen är huvudbyns, det världen skickar till en väckt by tas
// emot av raden, och grannarna så som byn själv ser dem är bynsGrannar (grannbyar.ts)
const lista = new WeakMap<object, { n: number; k: Klan[] }>();
export const klanerOf = (s: State): Klan[] => s.vackt !== undefined ? [] : allaKlaner(s);
function allaKlaner(s: State): Klan[] {
  const r = s.varld?.rader;
  if (!r) return [];
  let c = lista.get(r);
  if (!c || c.n !== r.length) lista.set(r, c = { n: r.length, k: r.flatMap(x => x.syn && x.sort !== 'ruin' ? [x.syn] : []) });
  return c.k;
}
// en by har gått under (byflytt.ts): listan räknas om
export const klanerAndrade = (s: State) => { if (s.varld?.rader) lista.delete(s.varld.rader); };
// klanen med numret, också för den i en väckt by som kommer från en annan by (numret är detsamma i hela världen)
export const klanById = (s: State, id: number | undefined) => id === undefined ? undefined : allaKlaner(s).find(k => k.id === id);
// gästen p:s hemby i världen (raden), om hen har en
export const gastRad = (s: State, p: Person) => { const nr = klanById(s, p.gast?.klan)?.rad; return s.varld?.rader?.find(r => r.nr === nr); };
// hur nära byn ligger: 1 inom KLAN.naraDygn, sedan i proportion mot restiden
export const narhet = (k: Pick<Klan, 'dygn'>) => k.dygn === undefined ? 1 : Math.min(1, KLAN.naraDygn / Math.max(1e-6, k.dygn));
export const klanMellan = (s: State, [a, b]: readonly number[]) => a + rnd(s, 'klan') * (b - a);
export const instText = (v: number) => v >= 50 ? 'vänner' : v >= 15 ? 'vänliga' : v > -15 ? 'neutrala' : v > -50 ? 'misstänksamma' : 'fientliga';

// en ny förbindelse med en by (grannbyar.ts ger den en rad i världen): en hövding och en äldste med namn
export function nyKlan(s: State, folk: number, inst: number, namn: string, hem: string, personer?: KlanPerson[]): Klan {
  const id = (s.klanNr = (s.klanNr ?? 0) + 1);
  const per = (r: string): KlanPerson => { const sex = rnd(s, 'klan') < 0.5 ? 'm' : 'k'; return { namn: makeName(s, sex, 'klan'), sex, roll: r }; };
  const k: Klan = {
    krigisk: Math.round(rnd(s, 'klan') * 100), // klanens tro får sina skalor när den grundas (steg 8.8.6)
    id, namn, hem, folk: Math.round(folk), styrka: 0, resurser: 0, inst: Math.round(inst),
    personer: personer ?? [per('hovding'), per('aldste'), ...(rnd(s, 'klan') < 0.5 ? [per('jagare')] : [])],
  };
  k.styrka = Math.round(k.folk * klanMellan(s, KLAN.styrka));
  k.resurser = Math.round(k.folk * klanMellan(s, KLAN.resurser));
  return k;
}

// inställningen ändras (handel, utbrytning, invandring): hela tal mellan −100 och 100
export function andraInst(k: Klan, d: number) { k.inst = clamp(Math.round(k.inst + d), -100, 100); }

// klanen en handlare kommer ifrån (handel.ts): bland dem som inte tycker illa om byn, oftare ur de som ligger nära, och vem av klanens handlare
// alla = testläget (steg 4.5.4.4): vilken klan som helst, också en som inte tycker om byn
export function handlarKlan(s: State, alla?: boolean): { klan: Klan; person: KlanPerson } | undefined {
  const kan = klanerOf(s).filter(k => alla || k.inst > KLAN.handelMin);
  if (!kan.length) return undefined;
  return klanHandlare(s, pickViktat(s, kan, kan.map(narhet), 'klan'));
}
// handlaren i byn bakom förbindelsen: en av de kända, eller en ny (steg 11.6.8: byn som skickar hen är given)
// ingen när alla i byn redan är här eller på färd (kandIgen)
export function klanHandlare(s: State, klan: Klan): { klan: Klan; person: KlanPerson } | undefined {
  const har = kandaHemma(s, klan).filter(p => p.roll === 'handlare');
  if (har.length >= KLAN.handlarePer || (har.length && rnd(s, 'klan') < 0.5)) return { klan, person: pick(s, har, 'klan') };
  const kand = kandIgen(s, klan, q => q.roll === 'handlare', rnd(s, 'klan'));
  if (kand === null) return undefined;
  if (kand) return { klan, person: kand };
  const sex = rnd(s, 'klan') < 0.5 ? 'm' : 'k', person = { namn: makeName(s, sex, 'klan'), sex, roll: 'handlare' } as KlanPerson;
  klan.personer.push(person);
  return { klan, person };
}


// ---------- priset hos en grannby (steg 10.5.14; från steg 11.6.3 radens pris, priser.ts) ----------
// Priset hos en grannby är priset i dess rad: gruppens påslag ur bristen gånger sakens eget (radPaslag). En förbindelse utan rad
// får alltid sin rad (nyRad i grannbyar.ts). Det handlaren köper sänker priset och det hen säljer
// höjer det (radPrisAndras). priser.ts sätter krokarna när den laddas
type R = import('./radtal').VarldRad;
export const prisKrok = {
  pris: (_s: State, _r: R, _slag: string) => 1, andras: (_s: State, _r: R, _slag: string, _varde: number, _upp: 1 | -1) => {},
  satt: (_s: State, _r: R, _slag: string, _v: number) => {},
  nytta: (_s: State, _r: R | undefined, _k: string): import('./byte').StyckVarde => ({ id: '', per: 1, en: () => 1 }), // vad en sak är värd för byn (radNytta)
  radPris: (_s: State, _nr: number, _sl: string) => 1, // priset på en sak, eller en grupp ("grupp:mat"), i byn med numret nr (prisminnet, minne.ts)
  grupp: (_k: string): string | undefined => undefined, gruppNamn: (_id: string) => '',
};
const radAv = (s: State, k: Klan) => k.rad === undefined ? undefined : s.varld?.rader?.find(r => r.nr === k.rad);
export const klanPris = (s: State, k: Klan | undefined, slag: string) => {
  if (!k) return 1;
  const r = radAv(s, k);
  return r ? prisKrok.pris(s, r, slag) : 1;
};
// för scenarierna: priserna hos förbindelsen k blir de här
export function sattKlanPris(s: State, k: Klan, p: Record<string, number>) { const r = radAv(s, k); if (r) for (const [sl, v] of Object.entries(p)) prisKrok.satt(s, r, sl, v); }
export function prisAndras(s: State, k: Klan, slag: string, varde: number, upp: 1 | -1) { const r = radAv(s, k); if (r) prisKrok.andras(s, r, slag, varde, upp); }
