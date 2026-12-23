// Porträtten (steg 5.2.3, "Porträttens byggsätt" under Gränssnitt i designdokumentet): varje person får sina delar och
// färger ur registret PORTRATT i bildstilen (src/portrattkarna.ts, genererad ur karaktärsskaparen). Delarna ges vid
// födseln: ett barn ärver dem från mamman och pappan (barnAv), och de första i byn, nykomlingarna och personerna i byar
// som sparats före porträtten får dem slumpade ur byns frö och personens nummer. Allt räknas ur numret och föräldrarna,
// så att samma person alltid ser likadan ut och simuleringen inte märker något. Bara utseende.
import { KROPPSDELAR, PROTESER, KVARLEVOR, FARGER, type FargId, gastTingOf, gastVapen, infStadium, blodSteg, ALDER, BERATT, BESK_ANSIKTE, KLADMATERIAL, KROPP, ageOf, blodSyns, byId, hash, isSick, kladAv, load, moodOf, utbrottNu, utrustning, tatDel } from '../sim';
import type { Kvarleva, Person, State } from '../sim';
import { KARNA } from '../portrattkarna';
import { stridAnsikte } from './stridansikte';
import { s as visad, uppgiftVid } from './lage';

// en person i karaktärsskaparens form (skapare.js): kön, ålder, en del per sort, färgerna, humöret och det man bär
export interface Skapad {
  kon: 'kvinna' | 'man'; alder: 'barn' | 'ung' | 'vuxen' | 'gammal'; del: Record<string, string | null>; hud: number; har: number; ogon: number;
  humor: string; skonhet: number; forband: string[]; ogonlapp: boolean; sjuk: boolean; kyla: boolean; blod: number; blodV?: number; // blodV: vilken version av blodet (steg 15.7.1)
  klader: { rock: string | null; skor: boolean; balte: boolean; axelrem?: boolean; ryggsack?: boolean; krokar?: number; byxor?: string; skjorta?: string; lager?: [string, string | null, boolean?][]; axel?: string }; lagen: Record<string, string>; lager: string[] | null; rynkor: number | null;
  spjala?: ('benV' | 'benH' | 'armV' | 'armH')[]; // spjälorna (steg B.36)
  anlag?: { skagg: string | null; frisyr: string | null };
}
// åldern i skaparen: barn tills man är vuxen i byn, ung till 30, vuxen till 55 och sedan gammal (registret aldrar)
export const PORTRATTALDER = { ung: 30, gammal: 55 };
export function alderAv(a: number): 'barn' | 'ung' | 'vuxen' | 'gammal' {
  return a < ALDER.vuxen ? 'barn' : a < PORTRATTALDER.ung ? 'ung' : a < PORTRATTALDER.gammal ? 'vuxen' : 'gammal';
}
// skönheten (steg 5.2.3.3): personens skönhet i byn (p.pot.skonhet, 1–20, 10 i mitten) som skaparens nivå −2 till 2. Den som
// beskrivningen kallar vacker eller ful (BERATT.skon från mitten) är vackrast eller fulast; lite från mitten är vacker eller ful
export const SKONNIVA = { lite: 3 };
export function skonNiva(p: Person) {
  const d = p.pot.skonhet - 10, a = Math.abs(d);
  return Math.sign(d) * (a >= BERATT.skon ? 2 : a >= SKONNIVA.lite ? 1 : 0);
}
const ANSIKTE = ['huvudform', 'ora', 'nasa', 'oga', 'ogonbryn', 'mun'];
const fro = (s: State, id: number) => (Math.imul(s.seed | 0, 0x9e3779b1) ^ Math.imul(id + 1, 0x85ebca6b)) | 0;
const ARV = new Map<string, Skapad>();
// glöm det som räknats (scenariot portratt prövar att samma person blir likadan igen)
export const glomArv = () => ARV.clear();
// arvet: personens delar och färger (det som inte ändras under livet). Ett barn får dem från föräldrarna; den som saknar
// föräldrar i byn får dem slumpade
export function drag(s: State, p: Person, djup = 0): Skapad {
  const k = s.seed + ':' + p.id;
  let d = ARV.get(k);
  if (!d) {
    let n: Skapad;
    const kon = p.sex === 'k' ? 'kvinna' : 'man', r = KARNA.slumpFran(fro(s, p.id));
    const mor = p.mother !== undefined ? byId(s, p.mother) : undefined, far = p.father !== undefined ? byId(s, p.father) : undefined;
    const skon = skonNiva(p);
    if (mor && far && djup < 40) {
      const a = drag(s, mor, djup + 1), b = drag(s, far, djup + 1);
      n = KARNA.barnAv(a, b, r); n.kon = kon;
      // de vanliga och vackra får aldrig en ful del (som i skaparen): då tas förälderns andra del, eller en ny
      if (skon >= 0) for (const del of ANSIKTE) if (KARNA.DEL[n.del[del] ?? '']?.ful) {
        const ann = n.del[del] === a.del[del] ? b.del[del] : a.del[del];
        n.del[del] = ann && !KARNA.DEL[ann]?.ful ? ann : KARNA.radAv(r, del, 'barn', kon, skon);
      }
    } else {
      n = KARNA.slumpPerson(r, { kon, alder: 'vuxen' });
      // skönheten är personens (p.pot.skonhet), och den väljer de fula delarna
      for (const del of [...ANSIKTE, 'frisyr']) n.del[del] = KARNA.radAv(r, del, KARNA.mallAv(n), kon, skon);
    }
    n.skonhet = skon;
    ARV.set(k, d = n);
  }
  return d;
}
// personen som skaparen ritar hen nu: arvet i rätt ålder (barnet får den vuxna frisyren och skägget när hen växer upp).
// Det som skaparen slumpar styr spelet: humöret, skadorna, sjukdomen, kylan och blodet (5.2.3.4, kropp) och kläderna och
// redskapet (5.2.3.5); huvudbonaden kommer när det finns huvudbonader i spelet och ärren när bestående skador finns
// humöret, skadorna, sjukdomen, kylan och blodet som i spelet (steg 5.2.3.4): den som sover blundar, den som har ett utbrott
// är arg, den som flyr eller gömmer sig är rädd, och annars humöret som orden i invånarlistan (moodWord). Ett sår i huvudet
// har förband när det är omlagt, ett blåmärke eller krossår i huvudet syns som blåmärke, och blodet syns när ett sår blöder
export const HUMORGRANS = { glad: 0.75, nojd: 0.55, lugn: 0.4 };
// delarna på figuren där en spjäla ritas (steg B.36): foten ritas på benet och handen på armen
const SPJALDELAR = ['benV', 'benH', 'armV', 'armH'] as const;
const SPJALPA: Record<string, string[]> = { ben: ['ben', 'fot'], arm: ['arm', 'hand'] };
function kropp(s: State, p: Person, del: Record<string, string | null>) {
  const t = p.task, gor = t?.act;
  const m = moodOf(p, s.now);
  const humor = gor === 'sova' && t?.phase === 'do' ? 'sover' : utbrottNu(s, p) ? 'arg' : stridAnsikte(s, p, gor) ?? (m > HUMORGRANS.glad ? 'glad' : m > HUMORGRANS.nojd ? 'nojd' : m > HUMORGRANS.lugn ? 'lugn' : 'ledsen'); // i striden argt eller allvarligt (steg 10.2.95)
  const huvud = (p.skador ?? []).filter(w => w.d === 'huvud');
  const forband = huvud.some(w => w.f) ? ['forband-huvud'] : [];
  if (huvud.some(w => !w.f && (w.k === 'blamarke' || w.k === 'krossar'))) del.blamarke = 'blamarke-1';
  const spjala = SPJALDELAR.filter(d => (p.skador ?? []).some(w => w.spala && w.d.endsWith(d.slice(-1)) && SPJALPA[d.slice(0, 3)].some(x => w.d.startsWith(x))));
  return { ...spjala.length ? { spjala } : {}, humor, forband, ogonlapp: !!p.saknas?.some(d => d === 'ogaV' || d === 'ogaH'), sjuk: isSick(p, s.now) || blodSteg(p) >= 1 || (p.skador ?? []).some(w => infStadium(w) >= 2) /* blek av blodförlusten (steg 9.5.17) och av feber i ett sår (steg 9.5.24) */, kyla: p.warm < KROPP.kallt, blod: blodSyns(p), ...blodSyns(p) ? { blodV: Math.floor(hash(p.id, 17, 3) * 997) } : {} };
}
// små barns porträtt (steg 10.2.54): barn upp till SMABARN.ar år har ett eget, enklare ansikte med få varianter (samma drag för
// alla små barn och en av SMABARN.frisyrer frisyrer), medan hårfärgen och hudfärgen är barnets egna och följer med när det växer
export const SMABARN = { ar: 5, frisyrer: 3 };
function smabarnet(p: Person, u: Skapad) {
  const kon = p.sex === 'k' ? 'kvinna' : 'man';
  for (const del of ANSIKTE) u.del[del] = KARNA.radAv(KARNA.slumpFran(7), del, 'barn', kon, 0);
  u.del.frisyr = KARNA.radAv(KARNA.slumpFran(11 + hash(p.id, 54, 1) * SMABARN.frisyrer | 0), 'frisyr', 'barn', kon, 0);
}
export function skapad(s: State, p: Person): Skapad {
  if (p.gast?.sort === 'rovare' || p.gast?.sort === 'fange') { const u = rovarSkapad(s, p, 'lugn'); return Object.assign(u, kropp(s, p, u.del)); } // rövaren ser ut som på kartan också i porträttet och som fånge (steg B.35)
  const d = drag(s, p), alder = alderAv(ageOf(p, s.now));
  const u: Skapad = alder !== 'barn' && d.anlag ? KARNA.somUng(d) : { ...d, del: { ...d.del } };
  u.alder = alder;
  if (ageOf(p, s.now) < SMABARN.ar) smabarnet(p, u);
  // ärren i ansiktet (steg 8.2.4): samma ärr hela livet, ur rader i PORTRATT; ögonlappen när ett öga är borta
  const arr = p.arr?.find(a => a.d === 'huvud' || a.d === 'kake' || a.d === 'ogaV' || a.d === 'ogaH');
  u.del = { ...u.del, huvudbonad: null, arr: arr ? `arr-${arr.n}` : null, blamarke: null, redskap: null, tatPanna: tatDel(p, 'panna'), tatKind: tatDel(p, 'kind'), tatHals: tatDel(p, 'hals') }; // tatueringarna (steg 10.7.5)
  Object.assign(u, kropp(s, p, u.del));
  utrustad(s, p, u);
  return u;
}
// kläderna och redskapet som i spelet (steg 5.2.3.5): plaggen personen har på sig (rocken med sitt material, skorna och
// bältet) och redskapet i handen eller i bältet, som delen i PORTRATT med samma sak. Huvudbonaden väntar på huvudbonader i
// spelet (Kläder)
const REDSKAP = new Map<string, string>(KARNA.PR.delar.filter((d: { sort: string; sak?: string }) => d.sort === 'redskap' && d.sak).map((d: { id: string; sak: string }) => [d.sak, d.id]));
const HALSSMYCKE: Partial<Record<string, string>> = { benband: 'smycke-2', tandband: 'smycke-3', fjaderband: 'smycke-9' };
// plaggen på figuren och i porträttet, för byborna och gästerna (kodgenomgången 189): plaggets slag → fältet i kläderna. Manteln
// och kappan syns som en rock tills Björn valt (steg 8.3.14); byxorna och skjortan syns på kartfiguren (steg 9.2.58)
type Klader = NonNullable<Skapad['klader']>;
type Mat = keyof typeof KLADMATERIAL;
// m = materialet i ritningen: materialets namn, eller färgens ramp (farg-<ramp>) när plagget är färgat (steg 13.3.2). Tunikan
// ritas med rockens bild tills den fått en egen. Ett plagg med en egen bild åt varje håll (raden i PORTRATT har fast, steg
// 16.3.413) läggs i lager med sitt material, och redskapet med en sådan bild likaså
const BURET: { id: string; plagg?: string; sak?: string; bara?: string; protes?: string; sida?: 'V' | 'H' }[] = KARNA.PR.delar.filter((d: { fast?: string }) => d.fast);
const BURET_SAK = new Map(BURET.flatMap(d => d.sak ? [[d.sak, d.id] as const] : []));
// raden för plagget av materialet: den som bara gäller materialet (bara) går före den som gäller alla
const egetLager = (plagg: string, mat: Mat) => BURET.find(d => d.plagg === plagg && d.bara === KLADMATERIAL[mat].namn) ?? BURET.find(d => d.plagg === plagg && !d.bara);
// proteserna personen har på sig och kryckan som stöd för ett brutet ben (steg 16.3.414), på rätt sida: raden är ritad för sin sida
// (sida) och speglas för den andra
function protesLager(p: Person): NonNullable<Klader['lager']> {
  const pa = new Map<string, [string, string | null, boolean]>();
  const lagg = (k: string, d: string) => { const r = BURET.find(q => q.protes === k), sida = d.slice(-1); if (r) pa.set(r.id + sida, [r.id, null, sida !== r.sida]); };
  for (const [d, k] of Object.entries(p.protes ?? {})) if (k) lagg(k, d);
  if (p.stod) for (const w of p.skador ?? []) if (PROTESER[p.stod].skador?.includes(w.k) && PROTESER[p.stod].delar.includes(w.d)) lagg(p.stod, w.d);
  return [...pa.values()];
}
const PLAGG_FALT: Partial<Record<string, (k: Klader, m: string) => void>> = {
  rock: (k, m) => { k.rock = m; }, mantel: (k, m) => { k.rock = m; }, kappa: (k, m) => { k.rock = m; }, tunika: (k, m) => { k.rock = m; },
  skor: k => { k.skor = true; }, byxor: (k, m) => { k.byxor = m; }, skjorta: (k, m) => { k.skjorta = m; },
  balte: k => { k.balte = true; }, axelrem: k => { k.axelrem = true; }, ryggsack: k => { k.ryggsack = true; },
};
function klada(k: Klader, a: { plagg: string; mat: Mat }, farg?: string) {
  const m = farg && FARGER[farg as FargId] ? `farg-${FARGER[farg as FargId].ramp}` : KLADMATERIAL[a.mat].namn, rad = egetLager(a.plagg, a.mat), falt = rad?.bara ? undefined : PLAGG_FALT[a.plagg];
  if (falt) falt(k, m); else if (rad) k.lager = [...k.lager ?? [], [rad.id, m]];
}
function utrustad(s: State, p: Person, u: Skapad) {
  const t = s === visad ? uppgiftVid(p) : p.task, r = utrustning(s, p, !!t && load(t, s) > 0); // vid tiden som visas, som kartan (steg 6.1.1); en by som inte visas (texterna i testerna): nu
  u.klader = { rock: null, skor: false, balte: false, axelrem: false, ryggsack: false, krokar: 0 };
  // halssmycket är det halsband eller trons tecken som bärs, med materialets bild (steg 10.7.7); det slumpas inte längre
  if (u.del.smycke && KARNA.DEL[u.del.smycke]?.plats === 'hals') u.del.smycke = null;
  for (const pl of Object.values(r)) {
    const a = pl.ting && kladAv(pl.ting.k);
    if (!a) continue;
    if ((a.plagg === 'halsband' || a.plagg === 'tecken') && HALSSMYCKE[a.mat]) u.del.smycke = HALSSMYCKE[a.mat]!;
    klada(u.klader, a, pl.ting!.farg);
  }
  const h = r.hoger.ting ?? r.axel.ting ?? (r.krok.ting?.hos === p.id ? r.krok.ting : undefined); // det i handen, också när det hänger i bältet medan hen bär
  u.del.redskap = (h && REDSKAP.get(h.k)) ?? null;
  if (h && h === r.axel.ting && u.del.redskap) u.klader.axel = u.del.redskap; // det hänger i axelremmen, på ryggen
  const buret = h && BURET_SAK.get(h.k); if (buret) u.klader.lager = [...u.klader.lager ?? [], [buret, null]];
  const pr = protesLager(p); if (pr.length) u.klader.lager = [...u.klader.lager ?? [], ...pr];
  u.klader.krokar = [r.krok.ting, r.krok2.ting].filter(t => t && t !== h).length; // redskapen som hänger i bältets krokar (steg 7.1.4)
}

// det vackraste eller fulaste i ansiktet, med ord (steg 5.2.3.3): beskrivningen (3.9.7) säger det som syns i porträttet.
// Registret: delens id i PORTRATT och orden. De fula delarna går före lagren, och bland flera väljs en ur numret
export const ANSIKTSORD: Record<string, string> = {
  'ora-3': 'öron som står ut', 'nasa-7': 'en krokig näsa', 'nasa-8': 'en stor näsa', 'nasa-12': 'en näsa som varit bruten och står snett',
  'nasa-13': 'en stor, knölig näsa', 'bryn-6': 'ögonbryn som växer ihop över näsan', 'mun-7': 'en liten, trutande mun',
  'mun-8': 'en lucka där en framtand ska sitta', 'har-21': 'tunt, glest hår', 'har-23': 'en kalufs som står åt alla håll',
  'skon-sned': 'sneda drag i ansiktet', 'skon-varta': 'en vårta i ansiktet', 'skon-tander': 'tänder som spretar åt alla håll',
  'skon-fransar': 'långa, mörka ögonfransar', 'skon-kinder': 'rosiga kinder',
};
const OGONORD = ['klarblå ögon', 'grå ögon som ser allt', 'gröna ögon', 'mörka, djupa ögon'];
const HARORD = ['blankt, linblont hår', 'blankt, ljust hår', 'tjockt, ljusbrunt hår', 'tjockt, brunt hår', 'tjockt, mörkt hår', 'flammande rött hår', 'blankt, korpsvart hår', 'vitt hår som lyser i solen'];
export function ansiktsDel(s: State, p: Person): string | undefined {
  const q = skapad(s, p), ful = q.skonhet < 0, val = (l: string[]) => l.length ? l[Math.floor(hash(s.seed, p.id, 12) * l.length)] : undefined;
  if (ful) {
    const delar = [...ANSIKTE, 'frisyr'].map(k => q.del[k]).filter((id): id is string => !!id && !!ANSIKTSORD[id] && KARNA.DEL[id]?.ful);
    const lager = KARNA.PR.delar.filter((d: { sort: string; niva: number }) => d.sort === 'skonhet' && d.niva < 0 && q.skonhet <= d.niva).map((d: { id: string }) => d.id);
    return ANSIKTSORD[val(delar) ?? val(lager) ?? ''];
  }
  const lager = KARNA.PR.delar.filter((d: { sort: string; niva: number; kon?: string }) => d.sort === 'skonhet' && d.niva > 0 && q.skonhet >= d.niva && (!d.kon || d.kon === q.kon)).map((d: { id: string }) => ANSIKTSORD[d.id]);
  return val([...lager, OGONORD[q.ogon], HARORD[q.har]].filter(Boolean));
}
BESK_ANSIKTE.del = ansiktsDel;

// rövarna (steg 6.6.12): en figur ur skaparen som byborna, slumpad ur byns frö och rövarens namn, så att samma rövare alltid
// ser likadan ut. Rövarens delar (märkta rövare i skaparen: luvan, duken och rocken av mörkt, slitet skinn) bärs bara av
// rövarna, var och en med sin chans, och vargskinnsrocken likaså; byborna kan inte tillverka dem. Vapnet i handen när det
// finns som del, humöret arg i striden och rädd på flykten
// handlaren (steg 8.1.8): en person som kolonisterna, slumpad en gång ur namnet och byns frö
// det gästen bär, på figuren och i porträttet (steg 10.1.8): plaggen och vapnet är saker (s.gastTing), ärren är personens, och
// luvan, duken och den mörka skinnrocken är rövarnas dräkt (GASTUTRUSTNING i sim/gast.ts)
function buren(s: State, r: Person, d: Skapad): Skapad {
  const klader = { ...d.klader } as NonNullable<Skapad['klader']>, dr = r.gast?.drakt;
  for (const t of gastTingOf(s, r)) {
    if (t.bar !== r.id) continue;
    const a = kladAv(t.k); if (!a) continue;
    if (a.plagg !== 'axelrem' && a.plagg !== 'ryggsack') klada(klader, a, t.farg); // gästerna har ingen axelrem eller ryggsäck på figuren
  }
  if (dr?.rovarskinn) klader.rock = 'rovarskinn';
  const arr = r.arr?.find(a => a.d === 'huvud');
  return { ...d, klader, del: { ...d.del, huvudbonad: dr?.bonad === 'luva' ? 'bonad-9' : dr?.bonad === 'duk' ? 'bonad-10' : d.del.huvudbonad ?? null, arr: arr ? `arr-${arr.n}` : null, redskap: REDSKAP.get(gastVapen(s, r) ?? '') ?? null } };
}
// en gäst slumpad en gång ur byns frö, namnet och könet. Rövaren bär inget eget på huvudet eller halsen och inga egna kläder,
// bara det hen har (buren); handlaren behåller det slumpade. Slaget står i minnets nyckel, inte i slumpen
const GARV = new Map<string, Skapad>();
function gastSkapad(s: State, slag: 'handlare' | 'rovare', namn: string, sex: 'm' | 'k'): Skapad {
  const k = s.seed + ':' + namn + ':' + sex, nyckel = slag + ':' + k;
  let d = GARV.get(nyckel);
  if (!d) {
    let h = s.seed | 0;
    for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 0x01000193);
    d = KARNA.slumpPerson(KARNA.slumpFran(h), { kon: sex === 'k' ? 'kvinna' : 'man', alder: 'vuxen' }) as Skapad;
    d.sjuk = false; d.kyla = false; d.blod = 0; d.forband = [];
    if (slag === 'rovare') { d.del.huvudbonad = null; d.del.smycke = null; d.klader = { rock: null, skor: false, balte: false }; }
    if (GARV.size > 400) GARV.clear();
    GARV.set(nyckel, d);
  }
  return d;
}
export function handlarSkapad(s: State, namn: string, sex: 'm' | 'k', p?: Person): Skapad { // p = handlaren som person: då syns det hen bär
  const d = gastSkapad(s, 'handlare', namn, sex);
  return p ? buren(s, p, d) : d;
}
// bilden av det som blivit kvar: den förlorade delen efter vad den används till (Björns val f8_kroppsdel): handen och armen, benet och
// foten, och de andra
export const kvarIkon = (q: Kvarleva) => { const d: { namn: string; handighet?: number; rorlighet?: number } | undefined = q.del && KROPPSDELAR[q.del]; return d?.handighet ? 'kroppsdel_hand' : d?.rorlighet ? 'kroppsdel_ben' : KVARLEVOR[q.k].ikon; };
// den döda som den såg ut (steg 16.3.413): personen i de kläder hen hade på sig när hen dog (q.klader), också när de ärvts.
// undefined när personen inte finns kvar i byn, då ritas bilden i registret
const KROPPAR = new WeakMap<Kvarleva, Skapad>();
export function dodSkapad(s: State, q: Kvarleva): Skapad | undefined {
  let d = KROPPAR.get(q);
  if (!d) {
    const p = byId(s, q.vem); if (!p) return;
    const u = p.gast?.sort === 'handlare' ? handlarSkapad(s, p.name, p.sex, p) : skapad(s, p), klader = { ...u.klader };
    for (const [k, farg] of q.klader ?? []) { const a = kladAv(k); if (a) klada(klader, a, farg); }
    KROPPAR.set(q, d = { ...u, klader });
  }
  return d;
}
export function rovarSkapad(s: State, r: Person, humor: string): Skapad {
  return { ...buren(s, r, gastSkapad(s, 'rovare', r.name, r.sex)), humor, blod: blodSyns(r), ...blodSyns(r) ? { blodV: Math.floor(hash(r.id, 17, 3) * 997) } : {} };
}
