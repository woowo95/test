import { readdirSync, readFileSync } from 'node:fs';
import { hasIcon } from '../../ikoner';
// Scenarier. Ägande och ekonomi: ägande, gåvor, byte, egendom, delning, arv och värde.
import { isDeepStrictEqual } from 'node:util';
import { Person, Act, Task, createState, ownedBy, tidyTools, addTool, toolsOf, heldBy, take, usesTool, wearTool, freeSpear, getRel, isTool, BYN, makeTool, step, living, pilesOf, amountOf, capacity, handOrkar, ryms, isLight, isStored, spears, HOUR, State, migrate, die, bitsOf, KANIN, DJUR, askForTool, askForGift, gain, takeFood, takeFuel, ownsAmount, ownedStock, ownedSum, sumOf, addTo, setAmount, foodOf, STACK_ORDER, needLadder, takeMaterial, stepDelning, rikedom, rikedomDelar, grundvarde, nivaOf, DELNING, packUp, releaseOwner, willing, tingOf, placeTools, SAK_LIST, ownedAll, leave, chooseTask, stackOf, birth, SAKER, viktOf, handerFor, bordPlats, utrustning, bordaIHander, PLATS_LIST, cloneState, pickUp, load, byId } from '../../sim';
import * as SIM from '../../sim';
import { BEAT, START, STEG_DYGN, STEG_TIM } from '../kor';
import { lasBy } from '../delby';
import { testBy, naraGranne, rovarGang, korTills, korHogst, medHus, setItems, setMat, setFood, kor, klockan, tandEld, tomtForrad, treVuxna, SCENARIER, rikBy, medBank, utanWebblasare, nyInvanare, tandOchFlinta, utanStartKlader, bearbetaVid, vidForradet, vidStack, valjIProvet } from './hjalp';
import { setByn, ui } from '../../ui/lage';
import { notisHtml, notisKlick, notisKnapp, notisVal } from '../../ui/notiser';
import { bortaBerattelse, bortaHtml, forloppText, ikappHtml, spolaText } from '../../ui/borta';
import { person } from '../../ui/flikar/person';
import { grannar as grannarFlik } from '../../ui/flikar/grannar';
import { gaster } from '../../ui/gaster';
import { filt as filtFlik } from '../../ui/flikar/filt';
import { hjalpKlick, kvRubrik, linkify } from '../../ui/hjalp';
import { taBortITest, testBortaIByn } from '../../ui/testborta';
import { station as stationFlik } from '../../ui/flikar/station';
import { lager as lagerFlik } from '../../ui/flikar/lager';
import { kronika as kronikaFlik, val as kronikaVal } from '../../ui/flikar/kronika';
import { tal as talFlik, talVal } from '../../ui/flikar/tal';
import { rikVal } from '../../ui/graf';
// handlaren väntar på kvällen innan filten läggs ut (steg 4.5.4.11): testerna som handlar på dagen hoppar över väntan
// handlaren lägger ut filten i slutet av nästa anrop av step, så att byn inte hinner handla innan scenariot ställt i ordning
export const utanVantan = (s: State) => { if (s.handlare?.fas === 'vantar') s.handlare.kvall = s.now + (BEAT - 2) * SIM.SEC; };
// p gör hela sin affär med handlaren (steg 4.5.7.4): hen får uppgiften handlaVal ger, står på platsen och gör klart den, steg för
// steg tills affären är över. forByn = hen handlar för byn, vem som än skulle ha gjort det. Ger den första uppgiften och alla
// tills = stanna (med uppgiften kvar) när affären kommit till den fasen och p står på sin plats.
// handlarens by har det den vill ha av allt och marken gör inget dyrare där, så att priserna där är grundvärdet (en ny by i
// världen är fattig och har allt dyrt, men en sådan by skickar ingen handlare i spelet, steg 11.6.8)
export const vanligBy = (s: State, rad: number) => {
  const r = s.varld?.rader?.find(x => x.nr === rad);
  if (!r) return rad;
  const v = SIM.radVaror(r), m = SIM.rikMal(r);
  for (const g of SIM.VARUGRUPP_IDS) if (g !== 'mat') v[g] = Math.round(SIM.radVill(r, g, m));
  r.tal.mat = Math.round(SIM.radVill(r, 'mat', m));
  r.hus = Math.round(m * SIM.RADPRIS.husAndel); r.egen = Object.fromEntries(SIM.sakerMedPris().map(k => [k, 1])); r.tal.rikedom = SIM.radRikedomUr(r);
  return rad;
};
export const helAffar = (s: State, p: Person, forByn = false, tills?: SIM.Affar['fas']) => {
  const h = s.handlare, steg: string[] = [];
  if (!h) return { steg };
  if (forByn) h.affar = { vem: p.id, namn: p.name, byn: true, fas: 'fraga', kop: [], bud: [], hamta: [], framme: [], nej: 0, f: SIM.HANDEL.forstaBud, t: s.now };
  let forsta: ReturnType<typeof SIM.handlaVal>;
  for (let i = 0; i < 40; i++) {
    const v = SIM.handlaVal(s, p);
    if (!v) break;
    forsta ??= v; steg.push(v.why);
    handlaUppgift(s, p, v);
    if (v.why.startsWith('Står i kö')) break;
    if (tills && h.affar?.vem === p.id && h.affar.fas === tills) { SIM.visaFiltar(s, h); return { forsta, steg }; }
    SIM.handlaKlar(s, p, p.task!);
    if (h.affar?.vem !== p.id) break;
  }
  p.task = undefined;
  return { forsta, steg };
};

// uppgiften att handla som valet v säger, och personen på platsen om stall är satt
type Handla = NonNullable<ReturnType<typeof SIM.handlaVal>>;
const handlaUppgift = (s: State, p: Person, v: Handla, stall = true) => {
  if (stall) { p.x = v.spot.x; p.y = v.spot.y; }
  p.task = { act: 'handla', phase: 'do', tx: v.spot.x, ty: v.spot.y, until: s.now + v.dur, carry: 0, ref: v.ref, dark: false, why: v.why } as Task;
};
// bytet mellan tre vuxna i en rik by med tomt förråd, utan vänner: a och b vid förrådet, där bytet görs (steg 11.1.77), c långt bort
const bytesBy = () => {
  const s = createState(6, START);
  rikBy(s); tomtForrad(s); s.ting = [];
  const [a, b, c] = treVuxna(s, 1, q => { q.warm = 1; q.pot.empati = 10; q.habit = {}; });
  for (const q of [a, b, c]) for (const r of [a, b, c]) if (q !== r) getRel(s, q, r).op = 0;
  s.people = [a, b, c]; vidForradet(s, a, b); c.x = 90;
  return { s, a, b, c };
};
// a samlar och saknar korg, b har två korgar och a har 20 bär
const korgbyte = (s: State, a: Person, b: Person) => { a.habit = { samla: 10 }; addTool(s, 'korg', b); addTool(s, 'korg', b); gain(s, a, 'bar', 20); };
SCENARIER.agande = {
  lang: true,
  text: 'Varje redskap är ett ting med ägare och skick. Den som gör det äger det, det gamla och det en död lämnar är byns. Man har redskapet man arbetar med i handen, tar sitt eget först, behåller det egna i handen och lägger tillbaka byns. Man lånar av släkt och vänner, inte av ovänner',
  kor: () => {
    const s = createState(4, START);
    setItems(s, { grenar: 20, flinta: 2, yxa: 1 });
    tandEld(s);
    for (const q of s.people) q.tek = { fiskespjut: 1 };
    const [a, b, c] = living(s);
    tidyTools(s);
    const yxaByns = toolsOf(s, 'yxa')[0]?.agare === BYN;
    setAmount(s, 'fiskespjut', 1); tidyTools(s); // ett spjut som är byns
    makeTool(s, a, 'spjut');
    const gjorda = ownedBy(s, a).length === 1 && spears(s) === 2;
    const task = (p: Person, act: Act, tool?: string) => { p.task = { act, phase: 'do', tx: p.x, ty: p.y, until: s.now + HOUR, carry: 0, tool }; if (usesTool(p.task)) take(s, p, tool!); };
    task(a, 'fiske', freeSpear(s, a));
    const egetForst = heldBy(s, a)?.agare === a.id;
    task(c, 'fiske', freeSpear(s, c));
    const bynsTill = heldBy(s, c)?.agare === BYN;
    a.task = undefined; c.task = undefined; tidyTools(s);
    const behaller = heldBy(s, a)?.agare === a.id && !heldBy(s, c);
    setAmount(s, 'fiskespjut', 1); tidyTools(s); // byns spjut går förlorat; bara a:s finns kvar, i a:s hand
    getRel(s, a, b).op = 10;
    const lanar = freeSpear(s, b) === 'fiskespjut';
    task(b, 'fiske', 'fiskespjut');
    const lant = heldBy(s, b)?.agare === a.id && !heldBy(s, a);
    b.task = undefined; tidyTools(s);
    const tillbaka = !heldBy(s, b);
    getRel(s, a, c).op = -40; for (const q of [a, c]) { q.mother = q.father = undefined; } a.partner = c.partner = undefined;
    const ovan = !freeSpear(s, c);
    task(b, 'fiske', 'fiskespjut');
    const sonder = wearTool(s, b, 'fiskespjut', 2) && spears(s) === 0 && !heldBy(s, b);
    makeTool(s, a, 'spjut'); task(a, 'fiske', 'fiskespjut');
    a.died = s.now; a.cause = 'av ålder'; tidyTools(s);
    const arv = toolsOf(s, 'fiskespjut').length === 1 && toolsOf(s, 'fiskespjut').every(t => t.agare === BYN && t.hos === undefined);
    const v = createState(5, START);
    for (const q of v.people) q.tek = { fiskespjut: 1, korg: 1 };
    setItems(v, { grenar: 20, flinta: 2, torrgras: 30 }); v.stat = { ...(v.stat ?? {}), fiskeForsok: 1 };
    makeTool(v, living(v)[1], 'spjut'); // ett eget spjut från början, så att provet inte hänger på vem som gör det (den som blir nattvakt lägger ner det hen bär)
    let ihand = 0;
    kor(v, 3 * 24, q => { if (living(q).some(p => heldBy(q, p) && !usesTool(p.task))) ihand++; });
    const ts = v.ting ?? [], egna = ts.filter(t => t.agare !== BYN).length;
    const summa = (v.ting ?? []).every(t => [t.hos, t.lass, t.x].filter(q => q !== undefined).length <= 1) && !(v.stackar ?? []).some(a => isTool(a.k));
    // i förrådet ligger det som ingen har i handen, i bältet, på sig eller i en börda och som inte hör till en station. Rutorna räknas
    // en gång var; bara i ett ställ står flera redskap på samma ruta
    const stackar = new Set(pilesOf(v).filter(p => isTool(p.k) && p.stored).map(p => SIM.forvarAt(v, p.x, p.y)?.redskap ? `ting ${p.id}` : `${p.x},${p.y}`)).size;
    const iforradet = ts.filter(t => [t.hos, t.krok, t.bar, t.lass, t.vid].every(q => q === undefined) && (t.x === undefined || isStored(v, t.x, t.y!))).length;
    return [
      ['yxan som fanns före ägandet är byns', yxaByns],
      ['den som gör spjutet äger det', gjorda],
      ['man tar sitt eget redskap först', egetForst],
      ['den som inte har något eget tar byns', bynsTill],
      ['det egna behålls i handen, byns läggs tillbaka', behaller],
      ['man lånar av en vän som inte använder sitt', lanar && lant],
      ['det lånade läggs i förrådet efteråt', tillbaka],
      ['en ovän lånar inte ut', ovan],
      ['det som går sönder är det man har i handen', sonder],
      ['en dödsfalls redskap blir byns och läggs i förrådet', arv],
      [`i en vanlig by äger folk det de gjort (${egna} av ${ts.length} redskap har en ägare)`, egna > 0],
      [`folk bär sina egna redskap mellan arbetena (${ihand} av ${3 * 24 * STEG_TIM} steg)`, ihand > 0],
      ['redskapen finns bara som ting, och varje ting på ett ställe (i handen, i en börda eller på en ruta)', summa],
      [`en ruta i förrådet för varje redskap där (${stackar} rutor, ${iforradet} redskap)`, stackar === iforradet],
    ];
  },
};

SCENARIER.gava = {
  text: 'Den som saknar ett redskap hen arbetar med frågar efter det i samtal. Den som har ett över ger det: en förälder nästan alltid till sitt barn, släkt och vänner ofta, ovänner inte. Har den som frågar något över som är värt nog blir det ett byte.',
  kor: () => {
    const s = createState(6, START);
    setItems(s, { grenar: 20 });
    const [a, b, c, d] = living(s);
    for (const q of [a, b, c, d]) { q.mother = q.father = q.partner = undefined; q.habit = { fiske: 10, samla: 10 }; }
    tidyTools(s);
    const ge = (g: Person, k: string, n: number) => { for (let i = 0; i < n; i++) { addTool(s, k, g); } };
    const har = (p: Person, k: string) => ownedBy(s, p).filter(t => t.k === k).length;
    // förälder och barn: a har två spjut, b (barnet) inget
    ge(a, 'fiskespjut', 2); b.mother = a.id; const bFodd = b.born; b.born = s.now - 10 * SIM.DAY; // ett barn som a försörjer (steg 10.5.10)
    let barn = 0;
    for (let i = 0; i < 20; i++) { if (askForTool(s, a, b) === 'gåva') barn++; if (har(b, 'fiskespjut')) ownedBy(s, b).forEach(t => { if (t.k === 'fiskespjut') t.agare = a.id; }); }
    // tankarna efter gåvan finns kvar efter en timme (12 och 6 timmar)
    const tanke = (p: Person, t: string) => p.thoughts.some(q => q.text.startsWith(t) && q.until > s.now + HOUR);
    const tankar = barn > 0 && tanke(b, 'Fick ett träspjut') && tanke(a, 'Gav ett träspjut');
    // ovän: c och a är osams
    b.mother = undefined; b.born = bFodd; getRel(s, a, c).op = -40;
    let ovan = 0; for (let i = 0; i < 20; i++) if (askForTool(s, a, c)) ovan++;
    // en vän ger
    getRel(s, a, d).op = 40;
    let forsok = 0; while (!har(d, 'fiskespjut') && forsok++ < 200) askForTool(s, a, d);
    const van = har(d, 'fiskespjut') === 1 && har(a, 'fiskespjut') === 1;
    // byte: c har två yxor och saknar kniv, b har två knivar och saknar yxa (ungefär lika mycket värda)
    getRel(s, b, c).op = 30;
    ge(c, 'yxa', 2); ge(b, 'kniv', 2); b.habit = { hugga: 10 }; c.habit = { slakta: 10 };
    let byte: string | undefined, bytesForsok = 0; while (!byte && bytesForsok++ < 200) byte = askForTool(s, b, c);
    const bytt = byte === 'byte' && har(b, 'yxa') === 1 && har(c, 'kniv') === 1;
    // vanliga byar: en by i taget, tills den första gåvan eller det första bytet (högst 20 dygn i var och en av fyra byar)
    let vanlig = '';
    for (let i = 0; i < 4 && !vanlig; i++) {
      const v = createState(40 + i, START);
      for (let k = 0; k < 20 * STEG_DYGN && !vanlig; k++) {
        step(v, BEAT);
        const g = v.stat?.gavor ?? 0, n = v.stat?.byten ?? 0;
        if (g + n) vanlig = `${g ? 'en gåva' : 'ett byte'} i by ${40 + i} efter ${((k + 1) / STEG_DYGN).toFixed(1)} dygn`;
      }
    }
    return [
      [`en förälder ger sitt barn det hen har över (${barn} av 20)`, barn >= 17],
      ['den som fick och den som gav tänker på gåvan i mer än en timme', tankar],
      ['en ovän ger inget', ovan === 0],
      [`en vän ger det hen har över (efter ${forsok} samtal)`, van],
      [`två som har något över som den andra saknar byter (${byte} efter ${bytesForsok} samtal)`, bytt],
      [`i vanliga byar ges och byts redskap (${vanlig || 'inget i 4 byar på 20 dygn'})`, vanlig !== ''],
    ];
  },
};

SCENARIER.byte = {
  text: 'Byten i behovsstegen, mellan sitt eget och byns förråd: den som saknar något byter till sig det mot något hen har över, när båda tjänar på det (grundvärdet gånger var och ens behov). Ojämna byten går när skillnaden är liten, när den ena håller på att dö eller när de står varandra nära. Mat, material och redskap kan bytas. I samtal, mest på kvällar och nätter, byter folk också utan akut behov när båda tjänar på det (steg 1.4.3).',
  lang: true,
  kor: () => {
    const ny = bytesBy;
    const byns = (s: State, k: string) => amountOf(s, k) - living(s).reduce((n, q) => n + ownsAmount(s, q, k), 0);
    const nara = (x: number, y: number) => Math.abs(x - y) < 1e-6;
    // a är hungrig och har trä över, b har mat över: a byter till sig mat före byns. b värderar sin mat över till hälften
    // och trä hen inte har fullt lika högt, så en portion kostar hälften av matens grundvärde räknat i trä
    let { s, a, b } = ny();
    a.hunger = 0.3; addTo(s, 'bar', 5); gain(s, b, 'bar', 6); gain(s, a, 'ved', 6);
    needLadder(s, a, 1);
    const fore = a.hunger > 0.3 && nara(byns(s, 'bar'), 5) && nara(ownsAmount(s, b, 'bar'), 5), pris = ownsAmount(s, b, 'ved');
    // a har nästan inget över (ett trä utöver det hen behöver): ingen byter med hen en portion, utom en nära vän
    ({ s, a, b } = ny());
    a.hunger = 0.3; addTo(s, 'bar', 5); gain(s, b, 'bar', 6); gain(s, a, 'ved', 4);
    needLadder(s, a, 1); const okand = nara(ownsAmount(s, b, 'bar'), 6) && a.hunger > 0.3;
    ({ s, a, b } = ny());
    a.hunger = 0.3; addTo(s, 'bar', 5); gain(s, b, 'bar', 6); gain(s, a, 'ved', 4); getRel(s, b, a).op = 70; getRel(s, a, b).op = 70; b.pot.empati = 20;
    needLadder(s, a, 1); const van = nara(ownsAmount(s, b, 'bar'), 5) && ownsAmount(s, b, 'ved') <= 1 + 1e-9;
    // ... eller när hen håller på att dö av svält
    ({ s, a, b } = ny());
    a.hunger = 0; a.health = 0.5; addTo(s, 'bar', 5); gain(s, b, 'bar', 6); gain(s, a, 'ved', 4);
    needLadder(s, a, 1); const dor = nara(ownsAmount(s, b, 'bar'), 5);
    // en ovän byter inte
    ({ s, a, b } = ny());
    a.hunger = 0.3; addTo(s, 'bar', 5); gain(s, b, 'bar', 6); gain(s, a, 'ved', 6); getRel(s, b, a).op = -40;
    needLadder(s, a, 1); const ovan = nara(ownsAmount(s, b, 'bar'), 6) && nara(byns(s, 'bar'), 4);
    // material till ett eget arbete: a saknar flinta och betalar med mat hen har över; byns flinta tas inte
    ({ s, a, b } = ny());
    addTo(s, 'flinta', 3); gain(s, b, 'flinta', 2); gain(s, a, 'bar', 20);
    takeMaterial(s, a, 'flinta', 1);
    const material = nara(byns(s, 'flinta'), 3) && nara(ownsAmount(s, b, 'flinta'), 1) && ownsAmount(s, b, 'bar') > 1;
    // grenar räknas i styck, inte i vedens behovsenheter: a saknar 75 och köper alla b har över i ett byte (motor-4). De som då fattas är
    // värda mindre än den minsta hela sak man kan betala med (steg 6.1.5), så dem köper hen inte av c; räknades köpet i behovsenheter hade
    // så många fattats att hen köpt av c också. a har vanlig empati och stjäl inte resten (steg 16.3.543)
    let c: Person; ({ s, a, b, c } = ny()); c.x = a.x; c.y = a.y;
    gain(s, b, 'grenar', 60); gain(s, c, 'grenar', 60); gain(s, a, 'bar', 20);
    const overB = SIM.materialOver(s, b, 'grenar'), kom: Record<string, number> = {}; takeMaterial(s, a, 'grenar', 75, false, kom);
    const grenStold = (b.stulet?.length ?? 0) + (c.stulet?.length ?? 0) + Object.keys(kom).filter(k => k.startsWith('stold')).length;
    const grenar = ownsAmount(s, b, 'grenar') + ownsAmount(s, c, 'grenar'), grenOver = ownsAmount(s, a, 'grenar'), grenByten = s.stat?.byten;
    // ett redskap mot mat: a samlar och saknar korg, b har två
    ({ s, a, b } = ny());
    korgbyte(s, a, b);
    const korg = askForTool(s, a, b) === 'byte' && ownedBy(s, a).some(t => t.k === 'korg') && ownsAmount(s, b, 'bar') > 0;
    // kvällens byten (1.4.3): a har mat men mindre än hen vill ha kvar (MAT.kvar, det kroppen äter på ett dygn) och trä över, b tvärtom. Ingen saknar något
    ({ s, a, b } = ny());
    gain(s, a, 'bar', 0.5); gain(s, a, 'ved', 6); gain(s, b, 'bar', 6); gain(s, b, 'ved', 1);
    askForGift(s, a, b);
    // i hela saker (steg 2.10.7): a har tre trä över och får en hel portion för två av dem
    const kvall = ownsAmount(s, a, 'bar') >= 1 - 1e-9 && ownsAmount(s, a, 'bar') <= SIM.MAT.kvar(s, a)
      && ownsAmount(s, a, 'ved') >= 3 - 1e-9 && ownsAmount(s, b, 'ved') > 1 + 1e-9 && s.stat?.kvallsbyten === 1;
    // har båda det de vill ha kvar byter de inte, och inte heller med en ovän
    ({ s, a, b } = ny());
    gain(s, a, 'bar', Math.ceil(Math.max(SIM.MAT.kvar(s, a), SIM.egenGrans(s, a)))); gain(s, a, 'ved', 6); gain(s, b, 'bar', 6); gain(s, b, 'ved', 3); // maten upp till den egna gränsen (steg 13.9.6)
    askForGift(s, a, b); const nog = !s.stat?.byten && nara(ownsAmount(s, a, 'ved'), 6);
    ({ s, a, b } = ny());
    gain(s, a, 'bar', 0.5); gain(s, a, 'ved', 6); gain(s, b, 'bar', 6); gain(s, b, 'ved', 1); getRel(s, b, a).op = -40;
    askForGift(s, a, b); const kvallOvan = !s.stat?.byten;
    // vanliga byar
    let byten = 0, mat = 0, mtrl = 0;
    for (const seed of [1, 42]) {
      const v = createState(seed, START);
      korHogst(v, 8 * 24, b => (b.stat?.byten ?? 0) > 0); // tills byn har bytt, högst 8 dygn (steg 16.3.667)
      byten += v.stat?.byten ?? 0; mat += v.stat?.byte_mat ?? 0; mtrl += v.stat?.byte_material ?? 0;
    }
    // när på dygnet kvällens byten blir av: i en vanlig by är de få, och vem som har något över beror på dagens arbete. Därför får folk i
    // vanliga byar varje timme, dag som natt, samma skäl att byta: varannan har mat över och lite trä, varannan tvärtom. Bara när de talar med
    // varandra avgör då. Det handlaren byter räknas inte
    let natt = 0, dag = 0, ljusa = 0, morka = 0; // ljusa, morka: steg i dagsljus och i mörker
    for (const seed of [1, 42, 2, 3, 4, 5]) {
      if (natt + dag >= 60) break; // två dygn i taget, tills sextio byten räknats, högst sex byar (steg 16.3.667)
      const v = createState(seed, START), kv = () => v.stat?.kvallsbyten ?? 0, gast = () => v.stat?.byte_handel ?? 0;
      for (let i = 0; i < 2 * STEG_DYGN; i++) {
        if (i % STEG_TIM === 0) {
          tomtForrad(v); addTo(v, 'bar', 20);
          const delning = v.delning; rikBy(v); // det de får är deras eget, inget går till byn
          living(v).filter(p => !p.gast && SIM.ansvarar(v, p)).forEach((p, j) => { const mat = (j + i / STEG_TIM) % 2 === 1; gain(v, p, 'bar', mat ? 6 : 1); gain(v, p, 'ved', mat ? 1 : 6); });
          v.delning = delning;
        }
        const f = kv(), g = gast(), ljust = isLight(v.now);
        step(v, BEAT);
        const n = gast() === g ? kv() - f : 0;
        if (ljust) { dag += n; ljusa++; } else { natt += n; morka++; }
      }
    }
    const iTimmen = (n: number, steg: number) => n / Math.max(1, steg) * STEG_TIM;
    return [
      [`tio likadana ting blir en post i bytets text (${SIM.varorText(Array.from({ length: 10 }, (_, i) => ({ k: 'balte_rep', n: 1, t: { id: i } }) as never))}; ${SIM.varorText([{ k: 'barnklader_kaninskinn', n: 2 }, { k: 'balte_lader', n: 3 }] as never)}; steg 16.1.18)`, SIM.varorText(Array.from({ length: 10 }, (_, i) => ({ k: 'balte_rep', n: 1, t: { id: i } }) as never)) === 'tio bälten av rep' && SIM.varorText([{ k: 'barnklader_kaninskinn', n: 2 }, { k: 'balte_lader', n: 3 }] as never) === 'två barndräkter av harskinn och tre bälten av läder'],
      [`den hungrige byter till sig mat mot trä hen har över, före byns mat (en portion för ${pris.toFixed(2)} trä)`, fore && pris === Math.ceil(grundvarde('bar') * 0.5 / grundvarde('ved'))], // i hela trä, avrundat uppåt (steg 2.10.7)
      ['den som har för lite att ge får inget byte av någon hen inte står nära', okand],
      ['en nära vän går med på ett ojämnt byte', van],
      ['den som håller på att dö får ett ojämnt byte', dor],
      ['en ovän byter inte', ovan],
      ['material till ett eget arbete byts till sig före byns', material],
      [`den som saknar 75 grenar köper alla ${overB} som grannen har över i ett byte, och stjäl inte resten (grannarna har ${grenar.toFixed(2)} av 120 kvar, ${grenOver.toFixed(2)} över, ${grenByten} byten, ${grenStold} stölder)`, overB > 50 && nara(grenar, 120 - overB) && nara(grenOver, 0) && grenByten === 1 && grenStold === 0],
      ['ett redskap byts mot mat', korg],
      ['i samtal byter den som har mindre mat än hen vill ha kvar till sig mat mot trä, och båda tjänar på det', kvall],
      ['har båda det de vill ha kvar blir det inget byte', nog],
      ['en ovän byter inte i samtal heller', kvallOvan],
      [`i vanliga byar byter folk (${byten} byten på högst 8 dygn i 2 byar: ${mat.toFixed(1)} portioner mat, ${mtrl.toFixed(1)} material)`, byten > 0],
      // per timme, eftersom hur många timmar som är mörka beror på årstiden. Minst en och en halv gång så vanliga i mörkret: hörde de inte
      // till kvällen vore de ungefär lika vanliga dag och natt
      [`kvällens byten blir mest av på kvällar och nätter (${natt} i mörker, ${dag} i dagsljus; ${iTimmen(natt, morka).toFixed(2)} och ${iTimmen(dag, ljusa).toFixed(2)} i timmen)`, natt >= 20 && iTimmen(natt, morka) > 1.5 * iTimmen(dag, ljusa)],
    ];
  },
};


SCENARIER.egendom = {
  lang: true,
  text: 'Det någon samlar, hugger, jagar och gör är hens, också i byns förråd. Det som redan var byns förblir byns. Till sig själv tar man sitt eget först, till elden byns. Det som ruttnar minskar allas delar, slaktat kött är dens som ägde viltet, och den som dör lämnar sin del till byn.',
  kor: () => {
    const s = createState(6, START);
    const fore = STACK_ORDER.reduce((n, k) => n + ownedSum(s, k), 0);
    rikBy(s); setItems(s, { grenar: 20 }); setAmount(s, 'ved', 2); setMat(s, { bar: 20 });
    const [a, b, c] = living(s);
    for (const q of s.people) q.mother = q.father = q.partner = undefined; // ingen i byn är släkt, så att a:s del går till byn (som i arv)
    gain(s, a, 'bar', 5);
    const fick = ownsAmount(s, a, 'bar');
    takeFood(s, 2, a); const atEget = ownsAmount(s, a, 'bar');
    takeFood(s, 2, b); const annanAt = ownsAmount(s, a, 'bar');
    gain(s, a, 'ved', 4); takeFuel(s, 3, a); const elden = ownsAmount(s, a, 'ved');
    addTo(s, 'bar', -foodOf(s) / 2); const rutten = ownsAmount(s, a, 'bar');
    // slakt: a äger två kaniner, c slaktar dem med en kniv
    gain(s, a, 'vilt', KANIN * 2); setAmount(s, 'kniv', 1); tidyTools(s); medBank(s); c.tek = { ...(c.tek ?? {}), kniv: 1 };
    bearbetaVid(s, c, DJUR.kanin, 1);
    const kott = ownsAmount(s, a, 'kott'), slaktarens = ownsAmount(s, c, 'kott');
    const andra = living(s).filter(q => q !== a), deras = andra.map(q => ownedStock(s, q));
    die(s, a, 'sjukdom'); const arv = !Object.keys(ownedStock(s, a)).length && andra.every((q, i) => isDeepStrictEqual(ownedStock(s, q), deras[i]));
    // vanliga byar: delarna går aldrig över det som finns i förrådet
    let fel = 0, agt = 0;
    for (const [seed, h, live] of [[41, 10 * 24, false], [3, 6, true]] as const) {
      const v = createState(seed, START);
      // live: steg på 0,5 s, som spelet inte tar (ARKITEKTUR.md regel 2), så att delarna prövas också mitt i fasbytena
      for (let i = 0; i < h * 3600 / (live ? 0.5 : BEAT); i++) { step(v, live ? 0.5 : BEAT); if (i % 200 === 0) for (const a of v.stackar ?? []) if (sumOf(a.ag) > a.n + 1e-6) fel++; }
      agt += living(v).filter(p => Object.keys(ownedStock(v, p)).length).length;
    }
    return [
      ['det som fanns från början är byns', fore === 0],
      [`det man samlar är ens eget (${fick})`, Math.abs(fick - 5) < 1e-9],
      [`man äter sitt eget först (${atEget} kvar av 5 efter 2)`, Math.abs(atEget - 3) < 1e-9],
      ['en annan äter byns mat före ens egen', Math.abs(annanAt - 3) < 1e-9],
      [`till elden tas byns ved först (${elden} av 4 kvar)`, Math.abs(elden - 3) < 1e-9],
      [`det som ruttnar minskar allas delar (${rutten} av 3 kvar)`, Math.abs(rutten - 1.5) <= 0.5 + 1e-9], // hälften i hela saker: en eller två (steg 2.10.7)
      [`slaktat kött är dens som ägde viltet (${kott.toFixed(1)}), inte slaktarens`, kott > 0 && slaktarens === 0],
      ['den som dör utan släkt lämnar sin del till byn, inte till någon annan', arv],
      [`i vanliga byar äger folk det de skaffat (${agt} personer), och delarna går aldrig över förrådet`, agt > 0 && fel === 0],
    ];
  },
};

SCENARIER.delning = {
  text: 'Delning: ju fattigare byn är, desto mer av det folk skaffar ger de till byn, och seden Sammanhållning – Självförsörjning flyttar andelen åt var sitt håll från byns första dag (steg 10.5.1)',
  kor: () => {
    const s = createState(5, START), p = living(s)[0]; utanStartKlader(s); s.seder.v.gemenskap = 0; stepDelning(s); // (seden flyttar andelen, steg 10.5.1) // (kläderna från början gör byn rikare, steg 10.2.73)
    const egetAv = (n: number) => { const f = ownsAmount(s, p, 'bar'); gain(s, p, 'bar', n); return ownsAmount(s, p, 'bar') - f; };
    const ny = s.delning!, nyRik = rikedom(s), nyEgen = egetAv(10);
    // halvrik: hälften av gränsen
    setAmount(s, 'flinta', 0); setAmount(s, 'flinta', (DELNING.rik / 2 - rikedom(s)) / grundvarde('flinta')); stepDelning(s); // flinta: ved är för lite värd sedan steg 6.1.6 och ryms inte i förrådet
    const halv = s.delning!, halvEgen = egetAv(10);
    // Sammanhållning – Självförsörjning flyttar andelen åt var sitt håll (steg 10.5.1)
    s.seder.v.gemenskap = 1; stepDelning(s); const samman = s.delning!.andel;
    s.seder.v.gemenskap = -1; stepDelning(s); const sjalv = s.delning!.andel;
    s.seder.v.gemenskap = 0; stepDelning(s); const mitt = s.delning!.andel; // (det som skaffades ovan gjorde byn lite rikare)
    // en sparad by med den gamla seden Delning – Ägande laddas utan den
    const g = createState(5, START); (g.seder.v as Record<string, number>).delning = 0.5; g.styre = { ...(g.styre ?? {}), oppna: [...(g.styre?.oppna ?? []), 'delning' as SIM.Sed] } as typeof g.styre; g.v = 50; SIM.migrate(g);
    const gammal = !('delning' in g.seder.v) && !g.styre!.oppna.includes('delning' as SIM.Sed) && g.v === SIM.SPARVERSION;
    // rik
    setAmount(s, 'flinta', amountOf(s, 'flinta') + DELNING.rik / grundvarde('flinta')); stepDelning(s);
    const rik = s.delning!, rikRik = rikedom(s), rikEgen = egetAv(10);
    // fattig igen
    setAmount(s, 'flinta', 0); setFood(s, 0); stepDelning(s);
    const igen = s.delning!;
    // bufferten per jag (steg 6.2.20): i en rik by har byn ingen buffert för maten, utan familjen sin för det den äger. Den
    // fattiga familjen (äger ingen mat) samlar åt sig, den rika (äger mat för många dygn) gör det inte, fast byns förråd är fullt
    // lagret rymmer maten, veden och det familjerna äger, så att det de äger ligger i förrådet och räknas
    const j = createState(5, START), jz = SIM.zoneOf(j); j.lagren = [{ ...jz, w: 6, h: 6 }]; SIM.touch(j); klockan(j); tandEld(j); setFood(j, 300); tandOchFlinta(j); setAmount(j, 'ved', 80); rikBy(j);
    // den fattiga är den som bryr sig mest om sig själv och familjen (den med minst omtanke om byn, projekt.ts)
    const vx = living(j).filter(q => SIM.ageOf(q, j.now) >= 18).sort((a, b) => SIM.omtanke(j, a) - SIM.omtanke(j, b)), fattig = vx[0], rikP = vx.find(q => !SIM.familjOf(j, fattig.id).includes(q))!;
    for (const q of SIM.familjOf(j, rikP.id)) gain(j, q, 'bar', 120);
    // var och en äger sin del av vedens buffert (bufferten per jag för veden, steg 16.3.91), så att det är maten som prövas
    const vedDel = Math.ceil(SIM.vedPerDygn(j) * SIM.buffert(j, 'ved') * 2 / living(j).length);
    for (const q of living(j)) SIM.put(j, 'ved', vedDel, { [q.id]: vedDel });
    SIM.touch(j);
    const egenMat = (q: Person) => { let n = 0; for (let i = 0; i < 40; i++) { q.task = undefined; chooseTask(j, q); if ((q.task as Task | undefined)?.why?.startsWith('Behöver egen mat')) n++; } return n; };
    const fDygn = SIM.familjMatDygn(j, SIM.familjOf(j, fattig.id)), rDygn = SIM.familjMatDygn(j, SIM.familjOf(j, rikP.id));
    const fattigSamlar = egenMat(fattig), rikSamlar = egenMat(rikP);
    return [
      [`en ny by är fattig (rikedom ${nyRik.toFixed(0)}) och ger det mesta till byn (${nyEgen.toFixed(1)} av 10 eget)`, ny.andel > 0.75 && Math.abs(nyEgen - 10 * (1 - ny.andel)) < 1], // i hela saker (steg 2.10.7)
      [`halvvägs till gränsen ${DELNING.rik} ges hälften (andel ${halv.andel.toFixed(2)}, ${halvEgen.toFixed(1)} av 10 eget)`, Math.abs(halv.andel - 0.5) < 0.02 && Math.abs(halvEgen - 5) < 0.3],
      [`Sammanhållning flyttar andelen ${DELNING.sed} åt var sitt håll (${samman.toFixed(2)} och ${sjalv.toFixed(2)} mot ${mitt.toFixed(2)})`, Math.abs(samman - mitt - DELNING.sed) < 0.01 && Math.abs(mitt - sjalv - DELNING.sed) < 0.01],
      ['en sparad by med den gamla seden Delning – Ägande laddas utan den', gammal],
      [`en rik by (rikedom ${rikRik.toFixed(0)}) ger inget (${rikEgen.toFixed(1)} av 10 eget)`, rik.andel === 0 && Math.abs(rikEgen - 10) < 0.01],
      [`blir byn fattig igen ger folk igen (andel ${igen.andel.toFixed(2)})`, igen.andel > 0.8],
      [`i en rik by samlar den fattiga familjen mat åt sig (${fattigSamlar} av 40, äger för ${fDygn.toFixed(1)} dygn) men inte den rika (${rikSamlar} av 40, äger för ${rDygn.toFixed(1)} dygn)`, fattigSamlar >= 5 && rikSamlar === 0],
    ];
  },
};

SCENARIER.arv = {
  text: 'Arv och flytt: den dödas saker går till partnern, annars jämnt efter värde på barnen, annars föräldrarna, annars syskonen, annars byn, och det syns vem som ärvde vad. Den som flyttar tar med sig det hen orkar bära. Den som har mycket över ger lättare, Gemenskap gör folk givmildare, och i en rik by ger man mindre, utom till barn och partner.',
  kor: () => {
    // fem vuxna utan släkt; d äger en yxa, 30 trä och 10 bär
    const ny = () => {
      const s = createState(6, START);
      tomtForrad(s); s.ting = [];
      const [d, a, b, c, e] = living(s);
      for (const q of s.people) q.mother = q.father = q.partner = undefined;
      rikBy(s); // d får behålla allt hen skaffar
      addTool(s, 'yxa', d); gain(s, d, 'ved', 30); gain(s, d, 'bar', 10);
      return { s, d, a, b, c, e };
    };
    const yxor = (s: State, q: Person) => tingOf(s).filter(t => t.k === 'yxa' && t.agare === q.id).length;
    const varde = (s: State, q: Person) => yxor(s, q) * grundvarde('yxa') + ownsAmount(s, q, 'ved') * grundvarde('ved') + ownsAmount(s, q, 'bar') * grundvarde('bar');
    // partnern får allt, också i en fattig by
    let { s, d, a, b, c, e } = ny();
    const dVarde = varde(s, d);
    d.partner = a.id; a.partner = d.id; b.mother = d.id;
    die(s, d, 'sjukdom');
    const partner = Math.abs(varde(s, a) - dVarde) < 1e-6 && varde(s, b) === 0 && yxor(s, a) === 1;
    const syns = s.log.some(l => l.text.startsWith(`${a.name} ärvde`) && l.text.includes('flintyxa') && l.text.includes(d.name));
    // krönikan (steg 9.2.127): det värdefullaste och resten som ett värde; loggen hela listan
    const kr = (s.hist?.kronika ?? []).filter(r => r[2] === 'k_arv').map(r => r[1]).find(x => x.includes(a.name) && x.includes(d.name)) ?? '', helaRaden = s.log.find(l => l.text.startsWith(`${a.name} ärvde`))?.text ?? '';
    const kort = / och saker värda .+ silver /.test(kr) && (helaRaden.match(/,/g) ?? []).length >= 1 && !kr.includes(',');
    const arv1 = s.stat?.arv ?? 0;
    // den som inte äger något lämnar inget arv, också när hen har en partner (samhalle-123)
    ({ s, d, a, b, c, e } = ny());
    c.partner = e.id; e.partner = c.id;
    const cTom = !Object.keys(ownedAll(s, c.id)).length && !tingOf(s).some(t => t.agare === c.id);
    die(s, c, 'sjukdom');
    const arv0 = s.stat?.arv ?? 0;
    // inget partner: barnen delar jämnt efter värde (yxan till den ena, maten och träet till den andra)
    ({ s, d, a, b, c, e } = ny());
    a.mother = d.id; b.father = d.id;
    die(s, d, 'sjukdom');
    const va = varde(s, a), vb = varde(s, b), barnen = Math.abs(va - vb) <= grundvarde('bar') + 1e-6 && // i hela saker (steg 2.10.7): högst en saks värde skiljer
       yxor(s, a) + yxor(s, b) === 1 && varde(s, c) === 0;
    // husen delas ut först, det mest värda först, även till en arvinge som redan har ett hus (steg 2.12.5)
    ({ s, d, a, b, c, e } = ny());
    a.mother = d.id; b.father = d.id;
    const nyttHus = (q: Person, x: number) => {
      const id = (s.nextBit ??= 1), h: SIM.Hus = { id, namn: SIM.husNamn(q.name), rek: [{ x, y: 2, w: 3, h: 3 }], x, y: 2, w: 3, h: 3, fn: 'familjehus', ag: q.id, klar: s.now };
      s.nextBit++; SIM.housesOf(s).push(h);
      bitsOf(s).push({ id: s.nextBit++, x, y: 2, k: SIM.MATERIAL.timmer.k, m: 'timmer', b: 1, mat: SIM.MATERIAL.timmer.n, c: 1, hus: id });
      return h;
    };
    nyttHus(a, 2); const dHus = nyttHus(d, 8), husV = SIM.husVarde(s, dHus);
    die(s, d, 'sjukdom');
    const husForst = husV > 0 && dHus.ag === a.id && dHus.namn === SIM.husNamn(a.name) && yxor(s, b) === 1;
    // föräldrarna, sedan syskonen, sedan byn
    ({ s, d, a, b, c, e } = ny());
    d.mother = a.id; b.mother = a.id; die(s, d, 'sjukdom');
    const foraldrar = varde(s, a) > 0 && varde(s, b) === 0;
    ({ s, d, a, b, c, e } = ny());
    d.mother = 999; b.mother = 999; die(s, d, 'sjukdom');
    const syskon = Math.abs(varde(s, b) - dVarde) < 1e-6;
    ({ s, d, a, b, c, e } = ny());
    die(s, d, 'sjukdom');
    tidyTools(s); // som i varje steg: den dödas redskap blir byns
    const byn = [a, b, c, e].every(q => varde(s, q) === 0) && tingOf(s).filter(t => t.k === 'yxa' && t.agare === BYN).length === 1 && amountOf(s, 'ved') > 29;
    // den som flyttar tar med sig det hen orkar bära, det mest värda för vikten först; resten blir byns
    ({ s, d, a, b, c, e } = ny());
    const bar = capacity(s, d), fore = amountOf(s, 'ved') + amountOf(s, 'bar');
    d.left = s.now; packUp(s, d); releaseOwner(s, d.id);
    const tog = fore - amountOf(s, 'ved') - amountOf(s, 'bar') + (tingOf(s).some(t => t.k === 'yxa') ? 0 : 1);
    const flytt = tog > 0 && tog <= bar * 25 + 1 && amountOf(s, 'ved') + amountOf(s, 'bar') > 0 && ownedSum(s, 'ved') === 0;
    // ordningen när två saker är lika mycket värda beror inte på webbläsarens språk (samhalle-141): två lika yxor
    ({ s, d, a, b, c, e } = ny()); addTool(s, 'yxa', d);
    const lc = String.prototype.localeCompare; let sprak = 0;
    String.prototype.localeCompare = function (this: string, ...x: Parameters<typeof lc>) { sprak++; return lc.apply(this, x); };
    try { packUp(s, d); } finally { String.prototype.localeCompare = lc; }
    // den som dör, flyttar eller blir nattens vakt lägger ner det hen bär där hen står: det finns kvar i byn (och ärvs)
    const allt = (s: State, k: string) => (s.stackar ?? []).reduce((n, x) => n + (x.k === k ? x.n : 0), 0);
    const bordan = (s: State, q: Person, k: string, n: number) => { q.task = { act: 'samla', phase: 'do', tx: q.x, ty: q.y, until: s.now + HOUR, carry: 0, items: { [k]: n } }; };
    ({ s, d, a, b, c, e } = ny()); setAmount(s, 'skinn', 0);
    d.partner = a.id; a.partner = d.id; bordan(s, d, 'skinn', 4); die(s, d, 'sjukdom');
    const dogBar = Math.abs(allt(s, 'skinn') - 4) < 1e-6 && Math.abs((ownedAll(s, a.id).skinn ?? 0) - 4) < 1e-6;
    ({ s, d, a, b, c, e } = ny()); setAmount(s, 'sten', 0);
    const orkar = capacity(s, d) * stackOf('sten');
    bordan(s, d, 'sten', 30); leave(s, d);
    const flyttBar = allt(s, 'sten') > 0 && allt(s, 'sten') >= 30 - orkar - 1e-6 && !ownedAll(s, d.id).sten;
    ({ s, d, a, b, c, e } = ny()); setAmount(s, 'skinn', 0);
    s.now = new Date(s.now).setHours(23, 0, 0, 0); Object.assign(s.fire, { lit: true, fuel: 5 });
    for (const q of living(s)) Object.assign(q, { hunger: 1, rest: 1, warm: 1, toa: 1, torst: 1, health: 1 });
    d.pot.mod = 100; bordan(s, d, 'skinn', 4); d.task!.act = 'vila'; // nattvakten är ett jobb (steg 16.3.317): d vilar med bördan och väljer vakten
    chooseTask(s, d);
    const dt = d.task as SIM.Task | undefined, vaktBar = dt?.act === 'vakt' && !dt.items?.skinn && Math.abs(allt(s, 'skinn') - 4) < 1e-6;
    // barnets far är den hon blev gravid med, också om hon fått en ny partner sedan
    ({ s, d, a, b, c, e } = ny());
    c.pregnantSince = s.now; c.pregnantBy = d.id; c.partner = b.id; b.partner = c.id;
    birth(s, c);
    const far = s.people[s.people.length - 1].father === d.id;
    // viljan att ge
    ({ s, d, a, b, c, e } = ny());
    getRel(s, a, b).op = 60; d.mother = a.id; d.partner = undefined; d.born = s.now - 10 * SIM.DAY; a.partner = c.id; c.partner = a.id; // d är ett barn a försörjer (steg 10.5.10)
    s.delning = { andel: 1 };
    const lite = willing(s, a, b, 1), mycket = willing(s, a, b, 3);
    s.seder.v.gemenskap = 1; const gem = willing(s, a, b, 1); s.seder.v.gemenskap = -1; const egen = willing(s, a, b, 1); s.seder.v.gemenskap = 0;
    s.delning = { andel: 0 }; const rikVan = willing(s, a, b, 1), rikBarn = willing(s, a, d, 1), rikPartner = willing(s, a, c, 1);
    s.delning = { andel: 1 }; const fattigBarn = willing(s, a, d, 1), fattigPartner = willing(s, a, c, 1);
    return [
      ['partnern ärver allt', partner],
      ['det syns i loggen vem som ärvde vad', syns],
      [`krönikan nämner det värdefullaste och resten som ett värde ("${kr}"), loggen hela listan ("${helaRaden}")`, kort],
      [`ett arv räknas när något ärvs (${arv1}), inte när den döda inte ägde något (${arv0})`, arv1 === 1 && cTom && arv0 === 0],
      [`utan partner delar barnen jämnt efter värde (${va.toFixed(0)} och ${vb.toFixed(0)})`, barnen],
      [`huset delas ut först (värt ${husV.toFixed(1)}), även till ett barn som redan har ett hus, och får hens namn; yxan går till det andra barnet`, husForst],
      ['utan partner och barn ärver föräldrarna', foraldrar],
      ['sedan syskonen', syskon],
      ['utan släkt blir allt byns', byn],
      [`den som flyttar tar med sig det hen orkar bära (${tog.toFixed(1)}), resten blir byns`, flytt],
      [`packningen jämför inte namnen efter språket (${sprak} gånger)`, sprak === 0],
      ['den som dör lägger ner det hen bär, och arvingen får det', dogBar],
      ['den som flyttar packar ur bördan det hen orkar bära, resten blir kvar i byn', flyttBar],
      ['den som blir nattens vakt lägger ner det hen bär', vaktBar],
      ['barnets far är den hon blev gravid med, inte en ny partner', far],
      [`den som har mycket över ger lättare (${lite.toFixed(2)} mot ${mycket.toFixed(2)})`, mycket > lite],
      [`Sammanhållning gör folk givmildare (${egen.toFixed(2)} → ${gem.toFixed(2)})`, gem > lite && lite > egen],
      [`i en rik by ger man mindre till vänner (${rikVan.toFixed(2)}) men lika till barn och partner`, rikVan < lite && rikBarn === fattigBarn && rikPartner === fattigPartner],
    ];
  },
};

SCENARIER.varde = {
  text: 'Värde: varje sak har ett grundvärde ur registren. Det man gör är värt mer än det det görs av, en senare teknik mer än de enkla råvarorna av samma slag, och byns rikedom är förrådet, redskapen och husen gånger skicket',
  kor: () => {
    const v = grundvarde, s = createState(5, START);
    tomtForrad(s); s.ting = [];
    // registret: det som har ett sätt att skaffas (skaffa i saker.ts) har ett värde, det andra (svampgift, paborjat) inget
    const utanVarde = SAK_LIST.filter(k => SAKER[k]!.skaffa && !(v(k) > 0 && isFinite(v(k)))), medVarde = SAK_LIST.filter(k => !SAKER[k]!.skaffa && SAKER[k]!.varde === undefined && !SIM.DJURARTER.some(d => d.kniv && d.sak === k) && !SIM.harVardeUr(k) && !SIM.LEVANDE[k] && !SIM.FANGADE[k] && v(k) !== 0); // ett slaktat tamdjur är värt sina delar (steg 15.1.31), en rätt det den lagas av (steg 15.1.33), ett levande djur det som slaktas ur arten (steg 16.3.94)
    const tom = rikedom(s);
    setAmount(s, 'ved', 10); const tra = rikedom(s) - tom;
    addTool(s, 'yxa', living(s)[0]!); const yxa = rikedomDelar(s).redskap;
    tingOf(s)[0]!.c = 0.5; const halv = rikedomDelar(s).redskap;
    const fore = rikedomDelar(s).hus;
    bitsOf(s).push({ id: 9999, x: 1, y: 1, k: 'vagg', m: 'timmer', b: 1, mat: 2, c: 1, hus: 1 });
    const hus = rikedomDelar(s).hus - fore;
    return [
      [`kött (${v('kott').toFixed(1)}) är värt mer än bär (${v('bar').toFixed(1)}), fast det går fortare att jaga`, v('kott') > v('bar') && nivaOf('kott') > nivaOf('bar')],
      [`det man gör är värt mer än det det görs av: yxa ${v('yxa').toFixed(0)} > flinta ${v('flinta').toFixed(0)} + grenar ${v('grenar').toFixed(1)}, flintspjut ${v('flintspjut').toFixed(0)} > träspjut ${v('fiskespjut').toFixed(1)}`, v('yxa') > v('flinta') + v('grenar') && v('flintspjut') > v('fiskespjut') && v('rep') > 2 * v('torrgras')],
      [`flintan är sällsynt och värd mer än sten (${v('flinta').toFixed(0)} mot ${v('sten').toFixed(1)})`, v('flinta') > 5 * v('sten')],
      [`allt som går att skaffa har ett värde, och det andra har inget${utanVarde.length ? ` (utan värde: ${utanVarde.join(', ')})` : ''}${medVarde.length ? ` (med värde: ${medVarde.join(', ')})` : ''}`, !utanVarde.length && !medVarde.length],
      [`tio trä i förrådet gör byn ${tra.toFixed(1)} rikare`, Math.abs(tra - 10 * v('ved')) < 1e-6],
      [`en yxa räknas efter sitt skick (${yxa.toFixed(0)} ny, ${halv.toFixed(0)} halvsliten)`, Math.abs(yxa - v('yxa')) < 1e-6 && Math.abs(halv - v('yxa') / 2) < 1e-6],
      [`en timmervägg räknas efter material och arbete (${hus.toFixed(1)})`, Math.abs(hus - (SIM.MATERIAL.timmer.n * v(SIM.MATERIAL.timmer.item!) + SIM.MATERIAL.timmer.tim)) < 1e-6], // timret är virke (steg 10.2.70)
    ];
  },
};

SCENARIER.utrustning = {
  text: 'Steg 2.3.1: var och en har platser för utrustning (två händer, kroppen i två lager, huvud, ben och fötter). Varje sak väger något, och hur många händer den tar räknas fram ur vikten och styrkan. Bördan bärs i de fria händerna: den som håller yxan bär mindre, och korgen tar en hand men rymmer så mycket att en vuxen med korg bär minst lika mycket som utan redskap',
  kor: () => {
    const s = createState(4, START);
    setItems(s, { grenar: 200, flinta: 2, sten: 30 });
    const p = living(s).sort((a, b) => capacity(s, b) - capacity(s, a))[0]!; // den starkaste
    // vikten: varje sak har sin egen vikt i kilo på raden (steg 16.3.295), och varje redskap väger något
    const redskap = SAK_LIST.filter(k => SAKER[k]?.redskap);
    const vikt = redskap.every(k => SAKER[k]!.vikt > 0) && STACK_ORDER.every(k => typeof SAKER[k]?.vikt === 'number' && viktOf(k) === SAKER[k]!.vikt);
    const kniv1 = handerFor(s, p, 'kniv') === 1, vilt2 = handerFor(s, p, 'varg') === (viktOf('varg') <= handOrkar(s, p) ? 1 : viktOf('varg') <= 2 * handOrkar(s, p) ? 2 : 0);
    // händerna och bördan
    const fri = bordPlats(s, p);
    const yxa = addTool(s, 'yxa', p); take(s, p, 'yxa');
    const medYxa = bordPlats(s, p);
    const u = utrustning(s, p, true);
    const platser = u.hoger.ting === yxa && u.vanster.borda === true && !u.inre.ting && (['hoger', 'vanster', 'inre', 'yttre', 'huvud', 'ben', 'fotter'] as const).every(k => PLATS_LIST.includes(k));
    const korg = addTool(s, 'korg', p); take(s, p, 'korg');
    const medKorg = bordPlats(s, p);
    // att plocka upp grenar med och utan yxan i handen (stenarna i stacken ryms i en hand sedan steg 6.1.8)
    const g = (s.stackar ?? []).find(x => x.k === 'grenar')!;
    const plocka = (hall?: string) => {
      const c = cloneState(s), q = c.people.find(x => x.id === p.id)!;
      for (const t of tingOf(c)) if (t.hos === q.id) t.hos = undefined;
      if (hall) take(c, q, hall);
      const t: Task = { act: 'bara', phase: 'go', tx: g.x + 0.5, ty: g.y + 0.5, until: c.now + HOUR, carry: 0, why: 'test', dark: false };
      pickUp(c, q, t, ryms(c, q));
      return t.items?.grenar ?? 0;
    };
    const utan = plocka(), med = plocka('yxa');
    // ett redskap i en börda väger det det väger, inte en hel famn som förut
    const lass: Task = { act: 'bara', phase: 'back', tx: 0, ty: 0, until: s.now, carry: 0, ting: [korg.id] };
    const korgVikt = Math.abs(load(lass, s) - viktOf('korg')) < 1e-9;
    // varje hand visar sitt eget (steg 6.1.2): två slag i var sin hand, lite av ett slag i en hand, mycket i båda, och med
    // yxan i en hand allt i den andra
    const tom = cloneState(s), q = tom.people.find(x => x.id === p.id)!;
    for (const t of tingOf(tom)) if (t.hos === q.id) t.hos = undefined;
    const ut = utrustning(tom, q, true), ih = (items: Record<string, number>) => bordaIHander(tom, q, { act: 'bara', phase: 'back', tx: 0, ty: 0, until: tom.now, carry: 0, items }, ut);
    const tva = ih({ sten: 2, flinta: 1 }), lite = ih({ flinta: 1 }), mycket = ih({ grenar: Math.floor(capacity(tom, q) / viktOf('grenar')) });
    // giftsvampen ligger gömd bland svampen (fältet i): båda händerna är fria, och två slag skulle hamna i var sin
    const gomd = ih({ svamp: 3, svampgift: 1 }), gomdV = Object.values(gomd).reduce((n, x) => n + x!.v, 0), gomt = Object.values(gomd).every(x => x!.k === 'svamp') && Math.abs(gomdV - 3 * viktOf('svamp') - viktOf('svampgift')) < 1e-9;
    const iYxa = (() => { take(tom, q, 'yxa'); return bordaIHander(tom, q, { act: 'bara', phase: 'back', tx: 0, ty: 0, until: tom.now, carry: 0, items: { sten: 2, flinta: 1 } }, utrustning(tom, q, true)); })();
    const hander = tva.hoger?.k === 'sten' && tva.vanster?.k === 'flinta' && lite.hoger?.k === 'flinta' && !lite.vanster
      && mycket.hoger?.k === 'grenar' && mycket.vanster?.k === 'grenar' && !iYxa.hoger && iYxa.vanster?.k === 'sten';
    return [
      ['varje sak har sin vikt i kilo på raden, och varje redskap väger något (steg 6.1.8 och 16.3.295)', vikt],
      [`kniven tar en hand, och en fälld varg (${viktOf('varg')} kg) tar båda händerna om den väger mer än en hand orkar, och går inte att hålla om den väger mer än båda orkar`, kniv1 && vilt2],
      [`med yxan i handen ryms mindre i händerna (${medYxa.toFixed(1)} mot ${fri.toFixed(1)} vikt)`, medYxa < fri - 1e-6],
      [`med korgen bär man minst lika mycket som med fria händer (${medKorg.toFixed(1)} vikt)`, medKorg >= fri - 1e-6],
      ['yxan sitter i höger hand och bördan i den vänstra; kroppens platser är tomma', platser],
      [`den som håller yxan plockar upp färre grenar (${med.toFixed(1)} mot ${utan.toFixed(1)})`, med > 0 && med < utan - 1e-6],
      ['en korg i bördan väger som en korg', korgVikt],
      ['varje hand visar sitt eget: två slag i var sin hand, lite i en hand, mycket i båda, och bredvid yxan i den andra (steg 6.1.2)', hander],
      [`giftsvampen som ligger gömd bland svampen syns som svamp i handen (${Object.values(gomd).map(x => x!.k).join(', ')})`, gomt],
    ];
  },
};

SCENARIER.klader = {
  env: { BALANS: 'karta.bredd=120,karta.hojd=120,start.klader=1' }, // kläderna från början (steg 10.2.73) prövas här
  text: 'Steg 2.3.2: bensylen slipas av ett ben mot en sten och läggs vid slöjdbänken. Med den sys rockar och skor av skinn och rep vid bänken (steg 3.10.12: plagg av ett material), och bensylen slits av vattensäcken. Rocken och skorna sys också för hand, men fortare vid bänken (steg B.72). Den som saknar ett plagg tar på sig ett, kläderna skyddar mot kylan, väger något och slits ut, och den dödes kläder kan någon annan ta på sig',
  kor: () => {
    const s = createState(2, START); tandEld(s);
    const st = medBank(s, 'flatarbank');
    for (const r of s.people) r.tek = { ...r.tek, kniv: 1, flatarbank: 1, bensyl: 1, skinnklader: 1 };
    // benen räcker både till bensylen och halsbandet, som också görs av ben
    setMat(s, { bar: 300 }); setAmount(s, 'ved', 60); setAmount(s, 'ben', 6); setAmount(s, 'sten', 6); setAmount(s, 'skinn', 60); setAmount(s, 'rep', 12);
    // utan bensylen sys rocken och skorna för hand (steg B.72), men vattensäcken kräver bänkens bensyl
    const utan = SIM.kanGoras(s, 'rock') && SIM.kanGoras(s, 'skor') && !SIM.kanGoras(s, 'vattensack');
    let h = 0;
    const bensyl = () => tingOf(s).find(t => t.k === 'bensyl' && t.vid === st.id);
    while (!bensyl() && h < 72) { kor(s, 1); h++; }
    const slipad = !!bensyl(), timBensyl = h;
    const kan = SIM.kanGoras(s, 'rock');
    // kläderna sys och tas på
    const paSig = () => tingOf(s).filter(t => SAKER[t.k]?.klad && t.bar !== undefined);
    while (paSig().length < 2 && h < 240) { kor(s, 1); h++; }
    const sydda = tingOf(s).filter(t => SAKER[t.k]?.klad).length, buren = paSig()[0];
    const slits = (bensyl()?.c ?? 1) < 1 - 1e-9 || (s.stat?.bensylTrasiga ?? 0) > 0;
    const p = buren && byId(s, buren.bar!);
    const ejLiggande = !!buren && buren.x === undefined && buren.hos === undefined;
    // värmen: kylan tar mindre av den som har kläder på sig, och kläderna väger (på kroppen, inte i händerna, steg 6.1.8)
    const kyla = (q: Person) => SIM.varmeDelar(s, q, 1, new Map()).kyla;
    let varmare = false, tyngre = false;
    if (p) {
      const med = kyla(p), vikt0 = SIM.paSigVikt(s, p), mina = SIM.paSig(s, p);
      for (const t of mina) t.bar = undefined;
      varmare = kyla(p) > med + 1e-9; tyngre = vikt0 > SIM.paSigVikt(s, p) + 1e-9;
      for (const t of mina) t.bar = p.id;
    }
    // ett utslitet plagg försvinner och räknas
    const slitna0 = s.stat?.kladerSlitna ?? 0;
    if (buren) { buren.c = 1e-5; SIM.wearStore(s, 3600); }
    const slitet = !!buren && !tingOf(s).includes(buren) && (s.stat?.kladerSlitna ?? 0) > slitna0;
    // den dödes kläder kan någon annan ta på sig
    const nasta = paSig()[0], dod = nasta && byId(s, nasta.bar!);
    let arv = false;
    if (nasta && dod) {
      for (const t of tingOf(s)) if (SAKER[t.k]?.klad && t !== nasta) s.ting = tingOf(s).filter(x => x !== t);
      die(s, dod, 'olycka'); tidyTools(s); SIM.stepKlader(s);
      arv = nasta.bar !== undefined && nasta.bar !== dod.id;
    }
    // varje plagg och vattensäck som sys sliter bänkens bensyl (REDSKAP.bensylSlits), inte bara tiden i förrådet (kodgenomgången 3.10.25)
    let syrSlits = 'ingen bensyl', syrOk = false;
    const bs = bensyl(), sy = living(s)[0];
    if (bs && sy) {
      bs.c = 1; SIM.toolDone(s, sy, 'rock_kaninskinn'); const c1 = bs.c; SIM.toolDone(s, sy, 'vattensack'); const c2 = bs.c;
      syrSlits = `1 → ${c1.toFixed(2)} → ${c2.toFixed(2)}`; syrOk = c1 > 1 - 1e-9 && c2 < c1 - 0.01;
    }
    // kläderna är ett behov (steg 10.2.71): en rock väger mer i projekten ju kallare det är, och kylan som fara stoppar den inte
    const kv = (ai: number) => { const v = createState(9, START); v.ting = SIM.tingOf(v).filter(x => !SIM.kladAv(x.k)); v.now = SIM.ageStart(v, ai) + 30 * HOUR; for (const q of v.people) q.tek = { ...q.tek, skinnklader: 1 }; return SIM.projektVarde(v, 'rock'); };
    const rockIstid = kv(0), rockSommar = kv(2), motKyla = !!SIM.PROJEKT.rock?.motKyla && !SIM.PROJEKT.kniv?.motKyla;
    // kläderna från början (steg 10.2.73)
    const ny = createState(9, START), startPa = (q: Person) => SIM.tingOf(ny).filter(x => x.bar === q.id && SIM.kladAv(x.k)).map(x => SIM.kladAv(x.k)!.plagg);
    const startKlader = living(ny).map(q => startPa(q).join('+')).join(', ');
    const startOk = living(ny).every(q => ['rock', 'byxor', 'skor'].every(pl => startPa(q).includes(pl as never))) && living(ny).every(q => !q.tek?.skinnklader); // ingen kan sy dem från början, men alla kommer på det fort (steg B.77)
    return [
      ['utan bensylen sys rocken och skorna för hand (steg B.72), men inte vattensäcken', utan],
      [`en bensyl slipas och läggs vid slöjdbänken (efter ${timBensyl} timmar)`, slipad && kan],
      [`kläder sys vid bänken och tas på (${sydda} plagg efter ${h} timmar)`, sydda > 0 && !!buren],
      ['bensylen slits när kläderna sys', slits],
      [`bensylen slits av en vattensäck men inte av en rock som sys för hand (${syrSlits})`, syrOk],
      ['ett plagg som någon har på sig ligger inte i förrådet', ejLiggande],
      ['den som har kläder på sig fryser mindre', varmare],
      ['kläderna väger: den som har dem på sig bär mer på kroppen', tyngre],
      ['ett utslitet plagg försvinner och räknas', slitet],
      ['den dödes plagg tar någon annan på sig', arv],
      [`en rock väger mer i projekten i istiden än på sommaren (${rockIstid.toFixed(3)} mot ${rockSommar.toFixed(3)}), och kylan som fara stoppar den inte`, rockIstid > rockSommar && motKyla],
      [`i en ny koloni har alla enkla kläder och skor på sig, men ingen kan sy nya än (steg 10.2.73 och B.77; ${startKlader})`, startOk],
    ];
  },
};

SCENARIER.axelrem = {
  lang: true, // (steg 12.1.228)
  text: 'Steg 7.1.2: axelremmen sys av ett skinn och ett rep vid slöjdbänken av den som kan tekniken, och den som saknar en tar på sig en. När man bär hem hänger spjutet, metspöt eller vattensäcken på axeln och tar inga händer, så den som kommer hem med spjutet bär lika mycket som med tomma händer. Yxan och kniven hänger inte på axeln utan i bältet, och den som har både bälte och axelrem bär spjutet på axeln, yxan i bältet och bördan i båda händerna',
  kor: () => {
    const s = createState(2, START); tandEld(s);
    medBank(s, 'flatarbank');
    for (const r of s.people) r.tek = { ...r.tek, kniv: 1, flatarbank: 1, rep: 1, bensyl: 1, skinnklader: 1, axelrem: 1 };
    for (const r of s.people) for (const k of ['rock_kaninskinn', 'skor_kaninskinn', 'byxor_kaninskinn', 'mossa_kaninskinn', 'snoskor_kaninskinn']) if (SAKER[k]) addTool(s, k, r).bar = r.id; // plaggen har alla redan, så att skinnen inte går till dem först
    setMat(s, { bar: 300 }); setAmount(s, 'ved', 60); setAmount(s, 'skinn', 30); setAmount(s, 'rep', 12);
    (s.stat ??= {}).fiskeForsok = 1; // byn fiskar, så den vill ha spjut och axelremmar
    const tek = SIM.TEKNIK.find(t => t.id === 'axelrem');
    const regTek = !!tek && tek.krav.includes('skinnklader') && tek.krav.includes('balte') && tek.skill === 'somnad'; // nivå 3: ingen försöksteknik, men sömnaden är färdigheten
    const rem = () => tingOf(s).find(t => t.k.startsWith('axelrem_') && t.bar !== undefined);
    let h = 0;
    while (!rem() && h < 120) { kor(s, 1); h++; }
    const r = rem(), p = r && byId(s, r.bar!);
    const sytt = Object.keys(s.stat ?? {}).some(k => k.startsWith('axelrem_') && (s.stat![k] ?? 0) > 0);
    const recept = !!SAKER.axelrem_kaninskinn && SAKER.axelrem_kaninskinn.skaffa?.av?.skinn === 1 && SAKER.axelrem_kaninskinn.skaffa?.av?.rep === 1;
    let lika = false, paAxeln = false, mindreUtan = false, metspo = false, vattensack = false, yxaEj = false, bada = false;
    if (p) {
      for (const t of tingOf(s)) { if (t.hos === p.id) t.hos = undefined; if (t.bar === p.id && SAKER[t.k]?.klad?.krok) t.bar = undefined; }
      const fri = bordPlats(s, p);
      const spjut = addTool(s, 'flintspjut', p); take(s, p, 'flintspjut');
      lika = Math.abs(bordPlats(s, p) - fri) < 1e-9;
      const u = utrustning(s, p, true);
      paAxeln = u.axel.ting === spjut && u.axelrem.ting === r && u.hoger.borda === true && u.vanster.borda === true && !u.hoger.ting;
      r.bar = undefined; mindreUtan = bordPlats(s, p) < fri - 1e-6; r.bar = p.id;
      const ms = addTool(s, 'metspo', p); take(s, p, 'metspo');
      metspo = utrustning(s, p, true).axel.ting === ms && Math.abs(bordPlats(s, p) - fri) < 1e-9;
      const vs = addTool(s, 'vattensack', p); take(s, p, 'vattensack');
      vattensack = utrustning(s, p, true).axel.ting === vs;
      // yxan hänger inte på axeln: utan bälte bär man mindre med den
      const yxa = addTool(s, 'yxa', p); take(s, p, 'yxa');
      yxaEj = !utrustning(s, p, true).axel.ting && bordPlats(s, p) < fri - 1e-6;
      // med både bälte och axelrem: spjutet på axeln och yxan i bältet
      const b = addTool(s, 'balte_rep', p); b.bar = p.id;
      take(s, p, 'flintspjut');
      const ub = utrustning(s, p, true);
      bada = ub.axel.ting === spjut && ub.krok.ting === yxa && ub.hoger.borda === true && ub.vanster.borda === true && Math.abs(bordPlats(s, p) - fri) < 1e-9;
    }
    return [
      ['tekniken kräver skinnkläderna och bältet och är sömnad', regTek],
      ['axelremmen görs av ett skinn och ett rep', recept],
      [`en axelrem sys och tas på (efter ${h} timmar)`, !!r && sytt],
      ['med spjutet på axeln bär man lika mycket som med tomma händer', lika],
      ['spjutet hänger på axeln och bördan är i båda händerna', paAxeln],
      ['utan axelremmen bär man mindre med spjutet i handen', mindreUtan],
      ['metspöt hänger också på axeln', metspo],
      ['vattensäcken hänger också på axeln', vattensack],
      ['yxan hänger inte på axeln', yxaEj],
      ['med bälte och axelrem: spjutet på axeln, yxan i bältet och bördan i båda händerna', bada],
    ];
  },
};

SCENARIER.bagaxel = {
  text: 'Steg 16.3.263: pilbågen hänger på axeln och tar båda händerna. Jägaren med axelrem har bågen på axeln och båda händerna fria för bytet, så rådjuret bärs hem helt. Utan axelrem tar bågen båda händerna, hur stark jägaren än är, också för den som har ett bälte: rådjuret måste styckas där det föll, och bågen går inte att hålla tillsammans med en sköld',
  kor: () => {
    const s0 = createState(3, START), id = living(s0).find(q => SIM.ageOf(q, s0.now) >= SIM.ALDER.ansvar)!.id;
    SIM.addTool(s0, 'kniv', byId(s0, id)!); // byn har en kniv att stycka med
    // en stark jägare med ett bälte som fällt ett rådjur, med redskapet k i handen, med eller utan axelrem
    const jagare = (k: string | undefined, rem: boolean) => {
      const s = SIM.cloneState(s0), p = byId(s, id)!;
      for (const t of tingOf(s)) { if (t.hos === id) t.hos = undefined; if (t.bar === id) t.bar = undefined; }
      p.pot = { ...p.pot, styrka: 20 }; p.tek = { ...p.tek, kniv: 1 };
      addTool(s, 'balte_rep', p).bar = id;
      if (rem) addTool(s, 'axelrem_kaninskinn', p).bar = id;
      const ting = k ? addTool(s, k, p) : undefined;
      if (k) take(s, p, k);
      const u = utrustning(s, p, true), plats = bordPlats(s, p);
      const t = p.task = { act: 'jakt', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, items: { radjur: 1 }, why: 'Bär hem bytet' } as Task;
      SIM.styckaFallt(s, p, t, 'radjur');
      return { s, p, ting, u, plats, hel: t.items?.radjur === 1, delar: t.items?.radjurdel ?? 0 };
    };
    const tom = jagare(undefined, true), med = jagare('bage', true), utan = jagare('bage', false);
    // samma jägare i striden med en sköld: med kniven i ena handen har hen skölden i den andra, med bågen (och pilar) ingen
    const strid = (k: string) => {
      const { s, p } = jagare(k, false);
      addTool(s, 'skold', p); p.ammo = { pilar: { n: 8, ag: { [p.id]: 8 } } };
      const r = SIM.personKampe(s, p, 1, 0, 1, 1);
      return { vapen: r.vapen, skold: !!r.skold };
    };
    const bagen = strid('bage'), kniven = strid('kniv');
    return [
      ['med axelrem hänger bågen på axeln, inte i bältet, och bördan är i båda händerna', med.u.axel.ting === med.ting && !med.u.krok.ting && !med.u.hoger.ting && !med.u.vanster.ting && med.u.hoger.borda === true && med.u.vanster.borda === true],
      [`med bågen på axeln bär jägaren lika mycket som med tomma händer (${med.plats.toFixed(0)} kg mot ${tom.plats.toFixed(0)})`, tom.plats > 0 && Math.abs(med.plats - tom.plats) < 1e-9],
      [`... och bär rådjuret (${SIM.viktOf('radjur')} kg) helt`, med.hel && !med.delar],
      ['utan axelrem tar bågen båda händerna, också för den starka med bälte', utan.u.hoger.ting === utan.ting && utan.u.vanster.ting === utan.ting && utan.plats === 0],
      [`... och rådjuret måste styckas där det föll (bär ${utan.delar} del)`, !utan.hel && utan.delar === 1],
      [`bågen går inte att hålla tillsammans med en sköld (${bagen.vapen}, sköld: ${bagen.skold ? 'ja' : 'nej'}), kniven gör det (${kniven.vapen}, sköld: ${kniven.skold ? 'ja' : 'nej'})`, bagen.vapen === 'bage' && !bagen.skold && kniven.vapen === 'kniv' && kniven.skold],
    ];
  },
};

SCENARIER.ryggsack = {
  lang: true,
  text: 'Steg 7.1.3: ryggsäcken sys av tre skinn och ett rep vid slöjdbänken med bensylen av den som kan tekniken, och den som saknar en tar på sig en. Den sitter på ryggen, lämnar båda händerna fria och rymmer 20 i vikt, lika för alla, och väger själv 2 av harskinn (steg 16.3.505), så en vuxen bär ungefär dubbelt så mycket. Den som samlar med ryggsäcken tar ingen korg utan plockar rakt ner i den, och säcken slits av det som samlas. Den går att ha på sig tillsammans med axelremmen',
  kor: () => {
    const s = createState(2, START); tandEld(s);
    const st = medBank(s, 'flatarbank');
    SIM.newTing(s, 'bensyl', 1, BYN).vid = st.id; // bensylen ligger vid bänken
    for (const r of s.people) r.tek = { ...r.tek, kniv: 1, flatarbank: 1, rep: 1, bensyl: 1, korg: 1, skinnklader: 1, ryggsack: 1 };
    for (const r of s.people) for (const k of ['rock_kaninskinn', 'skor_kaninskinn', 'byxor_kaninskinn', 'mossa_kaninskinn', 'snoskor_kaninskinn']) if (SAKER[k]) addTool(s, k, r).bar = r.id; // plaggen har alla redan, så att skinnen inte går till dem först
    setMat(s, { bar: 300 }); setAmount(s, 'ved', 60); setAmount(s, 'skinn', 30); setAmount(s, 'rep', 12); setAmount(s, 'ben', 3); setAmount(s, 'sten', 6);
    const tek = SIM.TEKNIK.find(t => t.id === 'ryggsack');
    const regTek = !!tek && tek.krav.includes('korg') && tek.krav.includes('skinnklader') && !!tek.forsok;
    const sack = () => tingOf(s).find(t => t.k.startsWith('ryggsack_') && t.bar !== undefined);
    let h = 0;
    while (!sack() && h < 120) { kor(s, 1); h++; }
    const r = sack(), p = r && byId(s, r.bar!);
    const sytt = Object.keys(s.stat ?? {}).some(k => k.startsWith('ryggsack_') && (s.stat![k] ?? 0) > 0);
    const recept = !!SAKER.ryggsack_kaninskinn && SAKER.ryggsack_kaninskinn.skaffa?.av?.skinn === 3 && SAKER.ryggsack_kaninskinn.skaffa?.av?.rep === 1 && SIM.STATIONER.flatarbank.kraver?.ryggsack === 'bensyl';
    let dubbelt = false, lika = false, vager = 0, vagerLader = 0, ryms20 = false, paRyggen = false, medRem = false, ingenKorg = false, slits = false, samlade = 0;
    if (p) {
      for (const t of tingOf(s)) { if (t.hos === p.id) t.hos = undefined; if (t.bar === p.id && t !== r) t.bar = undefined; }
      p.pot.styrka = 10; // en vanlig vuxen: dubbelt så mycket gäller den, och den som råkar få säcken kan vara mycket svag eller stark
      const med = bordPlats(s, p); r.bar = undefined; const utan = bordPlats(s, p); r.bar = p.id;
      dubbelt = Math.abs(med - utan - 20) < 1e-9 && med / utan > 1.7 && med / utan < 2.6;
      // lika för alla: säcken på någon annan rymmer också 20
      const q = living(s).find(x => x !== p);
      if (q) { for (const t of tingOf(s)) if (t.bar === q.id || t.hos === q.id) { t.bar = undefined; t.hos = undefined; } const u0 = bordPlats(s, q); r.bar = q.id; lika = Math.abs(bordPlats(s, q) - u0 - 20) < 1e-9; r.bar = p.id; }
      // säckens egen vikt i det bäraren har på sig (steg 16.3.505): plaggets 2 gånger materialets
      const tyngd = (k: string) => { r.bar = undefined; const u0 = SIM.paSigVikt(s, p), t = addTool(s, k, p); t.bar = p.id; const v = SIM.paSigVikt(s, p) - u0; s.ting = s.ting!.filter(x => x !== t); r.bar = p.id; return v; };
      vager = tyngd('ryggsack_kaninskinn'); vagerLader = tyngd('ryggsack_lader');
      // bördan: en full säck och fulla händer ryms, mer gör det inte; bär ligger i säcken först. I händerna malm, som är
      // tung nog att kilona tar slut före stacken (en börda i händerna är också högst en stack, steg 16.3.295)
      const ok = ryms(s, p), H = handOrkar(s, p);
      ryms20 = ok({ bar: 20, malm: 2 * H - 0.5 }) && !ok({ bar: 20, malm: 2 * H + 3 }) && ok({ bar: 20, ved: H });
      const u = utrustning(s, p, true);
      paRyggen = u.rygg.ting === r && u.rygg.borda === true && u.hoger.borda === true && u.vanster.borda === true;
      // med axelremmen och spjutet på axeln
      const rem = addTool(s, 'axelrem_kaninskinn', p); rem.bar = p.id;
      addTool(s, 'flintspjut', p); take(s, p, 'flintspjut');
      medRem = Math.abs(bordPlats(s, p) - med) < 1e-9 && utrustning(s, p, true).rygg.ting === r && !!utrustning(s, p, true).axel.ting;
      for (const t of tingOf(s)) if (t.hos === p.id) t.hos = undefined;
      // samlandet: det finns korgar i förrådet, men den med ryggsäcken tar ingen
      SIM.newTing(s, 'korg', 1, BYN); SIM.newTing(s, 'korg', 1, BYN);
      const c0 = r.c, fore = new Map<number, { pa: boolean; t: SIM.Person['task'] }>(); let korg = false;
      setMat(s, { bar: 0 }); // maten är slut, så byn samlar
      for (let i = 0; i < 480 && samlade < 3; i++) {
        setMat(s, { bar: 0 }); // maten är fortfarande slut
        let samlar = false; // samlade någon med säcken under timmen? En tur tar några minuter, så den syns sällan just när timmen är slut
        // korgen räknas när uppgiften väljs med säcken på: den vars säck slits ut tar en korg, och kan få en ny säck på sig medan hen har den kvar
        kor(s, 1, s => {
          for (const q of living(s)) {
            const pa = !!SIM.ryggsack(s, q), f = fore.get(q.id);
            if (pa && f?.pa && q.task !== f.t && q.task?.tool === 'korg') korg = true;
            if (pa && q.task?.act === 'samla' && q.task.tool !== 'korg') samlar = true;
            fore.set(q.id, { pa, t: q.task });
          }
        });
        if (samlar) samlade++;
      }
      ingenKorg = samlade > 0 && !korg;
      slits = r.c < c0 - 1e-9 || !tingOf(s).includes(r);
    }
    return [
      ['tekniken kräver korgen och skinnkläderna och prövas vid slöjdbänken', regTek],
      ['ryggsäcken görs av tre skinn och ett rep, med bensylen', recept],
      [`en ryggsäck sys och tas på (efter ${h} timmar)`, !!r && sytt],
      ['med ryggsäcken bär en vuxen 20 mer, ungefär dubbelt så mycket', dubbelt],
      ['säcken rymmer 20 för alla', lika],
      [`säcken av harskinn väger 2 i det bäraren har på sig, och den av läder 2,4 (${vager.toFixed(2)} och ${vagerLader.toFixed(2)})`, Math.abs(vager - 2) < 1e-9 && Math.abs(vagerLader - 2.4) < 1e-9],
      ['en full säck och fulla händer ryms, mer gör det inte', ryms20],
      ['säcken sitter på ryggen och bördan är i säcken och båda händerna', paRyggen],
      ['ryggsäcken och axelremmen går att ha samtidigt', medRem],
      [`den som samlar med ryggsäcken tar ingen korg (samlade ${samlade} timmar)`, ingenKorg],
      ['ryggsäcken slits av det som samlas', slits],
    ];
  },
};

SCENARIER.balte = {
  lang: true,
  text: 'Steg 2.3.3: bältet flätas av rep vid elden av den som kan tekniken, och den som saknar ett tar på sig ett. När man bär hem hänger redskapet i bältet: det tar inga händer, så den som har yxan i bältet bär lika mycket som med tomma händer. En korg hänger inte i bältet. Steg 7.1.1: bältet har två krokar, så ett eget redskap (kniven, yxan, spaden) hänger där medan man arbetar med ett annat och tas fram när det behövs. Spjutet hänger på axeln, inte i bältet',
  kor: () => {
    const s = createState(2, START); tandEld(s);
    for (const r of s.people) r.tek = { ...r.tek, rep: 1, balte: 1 };
    setMat(s, { bar: 300 }); setAmount(s, 'ved', 60); setAmount(s, 'rep', 12);
    const balte = () => tingOf(s).find(t => t.k === 'balte_rep' && t.bar !== undefined);
    let h = 0;
    while (!balte() && h < 120) { kor(s, 1); h++; }
    const b = balte(), p = b && byId(s, b.bar!);
    const flatat = (s.stat?.balte_rep ?? 0) > 0;
    let lika = false, mindreUtan = false, iKroken = false, korgEj = false, knivYxa = false, tillbaka = false, baraBada = false, kvar = false, spjutEj = false, spjutHangerEj = false, byns = false, utan = false, hela = true;
    if (p) {
      for (const t of tingOf(s)) if (t.hos === p.id) t.hos = undefined;
      const fri = bordPlats(s, p);
      const yxa = addTool(s, 'yxa', p); take(s, p, 'yxa');
      lika = Math.abs(bordPlats(s, p) - fri) < 1e-9;
      const u = utrustning(s, p, true);
      iKroken = u.krok.ting === yxa && u.hoger.borda === true && u.vanster.borda === true && u.balte.ting === b;
      b.bar = undefined; mindreUtan = bordPlats(s, p) < fri - 1e-6; b.bar = p.id;
      const korg = addTool(s, 'korg', p); yxa.hos = undefined; take(s, p, 'korg');
      korgEj = utrustning(s, p, true).hoger.ting === korg && !utrustning(s, p, true).krok.ting;
      // två krokar (steg 7.1.1): den som tar kniven hänger sin yxa i bältet, och tar fram den igen när hen behöver den
      korg.hos = undefined; take(s, p, 'yxa');
      const kniv = addTool(s, 'kniv', p); take(s, p, 'kniv');
      knivYxa = kniv.hos === p.id && yxa.krok === p.id && yxa.hos === undefined && utrustning(s, p, false).krok.ting === yxa;
      take(s, p, 'yxa');
      tillbaka = yxa.hos === p.id && yxa.krok === undefined && kniv.krok === p.id;
      const ub = utrustning(s, p, true);
      baraBada = ub.krok.ting === yxa && ub.krok2.ting === kniv && ub.hoger.borda === true && ub.vanster.borda === true;
      tidyTools(s); placeTools(s);
      kvar = kniv.krok === p.id && kniv.x === undefined;
      // spjutet hänger på axeln, inte i bältet: med spjutet i handen bär man mindre
      const spjut = addTool(s, 'flintspjut', p); take(s, p, 'flintspjut');
      spjutEj = SAKER.flintspjut?.hanger === 'axel' && !utrustning(s, p, true).krok.ting?.k.includes('spjut') && bordPlats(s, p) < fri - 1e-6;
      // spjutet hänger inte heller på kroken; yxan tar den lediga kroken och kniven (som redan hängde där) får stanna
      take(s, p, 'yxa');
      spjutHangerEj = spjut.krok === undefined && spjut.hos === undefined;
      // byns kniv hänger inte i bältet: den läggs tillbaka när man tar ett annat redskap
      kniv.agare = BYN; tidyTools(s);
      byns = kniv.krok === undefined;
      // utan bälte: ingen krok
      take(s, p, 'kniv'); b.bar = undefined; kniv.agare = p.id; take(s, p, 'yxa');
      utan = kniv.krok === undefined; b.bar = p.id;
      // några timmar i byn: det som hänger i ett bälte ligger aldrig samtidigt i förrådet, hänger hos sin ägare och är ett bältesredskap
      for (let i = 0; i < 48 && hela; i++) {
        kor(s, 1);
        for (const x of tingOf(s)) if (x.krok !== undefined && (x.x !== undefined || x.hos !== undefined || x.agare !== x.krok || SAKER[x.k]?.hanger !== 'balte')) hela = false;
      }
    }
    return [
      [`ett bälte flätas och tas på (efter ${h} timmar)`, !!b && flatat],
      ['med yxan i bältet bär man lika mycket som med tomma händer', lika],
      ['utan bältet bär man mindre med yxan i handen', mindreUtan],
      ['yxan hänger i bältet och bördan är i båda händerna', iKroken],
      ['korgen hänger inte i bältet', korgEj],
      ['steg 7.1.1: den som tar kniven hänger sin yxa på den andra kroken', knivYxa],
      ['... och tar fram yxan igen, och kniven hängs i bältet', tillbaka],
      ['... och bär med båda i bältet och bördan i båda händerna', baraBada],
      ['... och kniven läggs inte i förrådet medan den hänger i bältet', kvar],
      ['spjutet hänger på axeln, inte i bältet: med spjutet i handen bär man mindre', spjutEj],
      ['... och hängs inte på kroken när man tar yxan', spjutHangerEj],
      ['byns kniv hänger inte i bältet', byns],
      ['utan bälte hänger inget på kroken', utan],
      ['i två dygn hänger det i bältena bara egna bältesredskap, som inte ligger i förrådet', hela],
    ];
  },
};

SCENARIER.plagg = {
  text: 'Steg 3.10.12: kläderna är plagg av ett material. Varje plagg och material som går ihop är en sak (en rock och skor av kaninskinn eller vargskinn, ett bälte av rep), med värmen, vikten, hållbarheten och skyddet räknade ur båda. Den som syr väljer materialet: det varma inför och under istiden, det som skyddar mest efter en strid, inte det som behövs till annat, och sist det enklare (den ansedda det finare)',
  kor: () => {
    const K = SIM.SAKER;
    // registret: varje par är en sak i plaggets grupp, och vargskinnet värmer och skyddar mer
    const alla = SIM.KLADER_AV.every(({ k, plagg }) => { const g = SIM.PLAGG[plagg].grupp ?? plagg; return !!K[k]?.klad && K[k]!.grupp === g && SIM.GORS[g].includes(k); }); // stövlarna i skornas grupp (steg 13.2.2)
    const varmare = K.rock_vargskinn!.klad!.varme > K.rock_kaninskinn!.klad!.varme && K.skor_vargskinn!.klad!.varme > K.skor_kaninskinn!.klad!.varme;
    const skyddar = (SIM.SKYDD.rock_vargskinn?.tar.bett ?? 0) > (SIM.SKYDD.rock_kaninskinn?.tar.bett ?? 0);
    const namn = K.rock_vargskinn!.namn === 'Rock av vargskinn' && K.rock_vargskinn!.gors!.text === 'Syr en rock av vargskinn.' && SIM.bestamd(K.skor_kaninskinn!.namn)[0] === 'skorna av harskinn';
    const recept = SIM.receptAv('rock', 'vargskinn').vargskinn === 1 && SIM.receptAv('rock', 'kaninskinn').skinn === 2 && SIM.receptAv('skor', 'vargskinn').vargskinn === 1; // rocken är två bitar (steg 16.2.2), vargskinnet två bitar
    // valet av material i en by som har båda skinnen
    const by = (ai: number) => {
      const s = createState(2, START); tandEld(s);
      s.ting = SIM.tingOf(s).filter(t => !SIM.kladAv(t.k)); // utan kläderna från början (steg 10.2.73): valet av material för den som saknar en rock
      s.now = SIM.ageStart(s, ai) + 30 * HOUR;
      for (const r of s.people) { r.tek = { ...r.tek, kniv: 1, flatarbank: 1, bensyl: 1, skinnklader: 1 }; r.warm = 1; }
      setAmount(s, 'skinn', 30); setAmount(s, 'vargskinn', 6); setAmount(s, 'rep', 12);
      return s;
    };
    const val = (s: State) => SIM.kindFor(s, living(s)[0], 'rock');
    const sommar = by(2), host = by(3), istid = by(0), strid = by(2), behovs = by(2);
    const kallt = val(host) === 'rock_vargskinn' && val(istid) === 'rock_vargskinn';
    const varmt = val(sommar) === 'rock_kaninskinn';
    (strid.stridRapporter ??= []).push({ t: strid.now - HOUR, orsak: 'test', vinnare: 0, n: 2 });
    const hot = val(strid) === 'rock_vargskinn';
    setAmount(behovs, 'skinn', 3); setAmount(behovs, 'vargskinn', 60); // tre kaninskinn: en rock, men skorna och rockarna som alla saknar behöver dem, och vargskinnet räcker till allt
    const sparas = val(behovs) === 'rock_vargskinn';
    setAmount(sommar, 'skinn', 0);
    const barafinns = val(sommar) === 'rock_vargskinn';
    // smak och anseende (punkt 6): när inget annat skiljer tar den ansedda det finare materialet (vargskinnet) och andra det
    // enklare (kodgenomgången 3.10.25: förut avgjorde plaggets värde, och vargrocken räknas billigare än harrocken)
    const lage = (k: string, mat: SIM.KladMaterial) => ({ k, varme: K[k]!.klad!.varme, skydd: SIM.KLADMATERIAL[mat].skydd, kvar: 20, behovs: 0, till: 1, finhet: SIM.KLADMATERIAL[mat].finhet, varde: SIM.grundvarde(k) });
    const tva = [lage('rock_kaninskinn', 'kaninskinn'), lage('rock_vargskinn', 'vargskinn')];
    const finare = SIM.valMaterial(tva, { kyla: false, hot: false, fin: true }) === 'rock_vargskinn' && SIM.valMaterial(tva, { kyla: false, hot: false, fin: false }) === 'rock_kaninskinn';
    return [
      ['varje plagg av ett material är en sak i plaggets grupp', alla],
      ['rock och skor av vargskinn värmer mer än av kaninskinn', varmare],
      ['rocken av vargskinn skyddar mer mot bett', skyddar],
      [`namnen: ${K.rock_vargskinn!.namn}, "${K.rock_vargskinn!.gors!.text}", ${SIM.bestamd(K.skor_kaninskinn!.namn)[0]}`, namn],
      ['receptet: en rock tar två harskinn eller ett vargskinn (två bitar), skorna ett vargskinn', recept],
      ['inför och under istiden sys rocken av vargskinn, som värmer nog', kallt],
      ['på sommaren sys den av kaninskinn, som finns gott om och är enklare', varmt],
      ['efter en strid i byn sys den av vargskinn, som skyddar mer', hot],
      ['på sommaren sparas kaninskinnet när det behövs till skorna som alla saknar', sparas],
      ['finns bara vargskinn sys rocken av det', barafinns],
      ['när inget annat skiljer tar den ansedda vargskinnet, som är finare, och andra kaninskinnet', finare],
    ];
  },
};

SCENARIER.bytessystem = {
  text: 'Ett bytessystem för alla byten (steg 4.4.1.1): ett byte mellan bybor går genom samma kod som handeln med handlaren sedan gör (parter i byte.ts). Ett stort byte (ett redskap) görs på en filt där sakerna ligger en stund och skrivs i krönikan; ett litet vardagsbyte är en överlämning från hand till hand och skrivs bara i loggen. En gåva av ett redskap till ett barn och mat till den som höll på att dö skrivs i krönikan. Den som handlar för byn byter till sig det projekten saknar av bybor som har det över (steg 10.5.18).',
  kor: () => {
    const ny = bytesBy;
    // krönikans rader av ett slag ('byte', 'gava') och loggens rader ur en mall (steg 6.7.7: texten varierar)
    const kron = (s: State, slag: string) => (s.hist?.kronika ?? []).filter(k => k[2] === slag).length;
    const logg = (s: State, mall: string) => s.log.filter(l => l.m === mall).length;
    // ett redskap mot mat: ett stort byte på en filt, i loggen och i krönikan
    let { s, a, b } = ny();
    korgbyte(s, a, b);
    const korg = askForTool(s, a, b) === 'byte';
    const fb = s.filtar?.find(f => f.vem === b.id), fa = s.filtar?.find(f => f.vem === a.id);
    const filt = s.filtar?.length === 2 && !!fa && !!fb && fa.par === fb.par && fb.varor.some(v => v.k === 'korg' && v.fran === b.id) && fa.varor.length > 0 && fa.varor.every(v => v.fran === a.id);
    const stort = korg && logg(s, 'l_byte') === 1 && (s.stat?.storaByten ?? 0) === 1;
    // filten plockas ihop efter en stund
    s.now += 2 * HOUR; SIM.stadaByten(s);
    const ihop = !s.filtar?.length;
    // ett litet byte (mat mot trä): en överlämning, i loggen men inte i krönikan
    ({ s, a, b } = ny());
    a.hunger = 0.3; addTo(s, 'bar', 5); gain(s, b, 'bar', 6); gain(s, a, 'ved', 6);
    needLadder(s, a, 1);
    const litet = (s.stat?.byten ?? 0) === 1 && logg(s, 'l_byte') === 1 && kron(s, 'k_handel') === 0 && !s.filtar?.length
      && (s.overl ?? []).some(o => o.a === b.id && o.b === a.id && o.k === 'bar') && (s.overl ?? []).some(o => o.a === a.id && o.b === b.id && o.k === 'ved');
    // en förälder ger ett redskap till sitt barn: i krönikan
    ({ s, a, b } = ny());
    addTool(s, 'fiskespjut', a); addTool(s, 'fiskespjut', a); b.habit = { fiske: 10 }; b.mother = a.id; b.born = s.now - (SIM.ALDER.vuxen - 4) * SIM.DAY; // b är ett barn
    let gav = false; for (let i = 0; i < 30 && !gav; i++) gav = askForTool(s, a, b) === 'gåva';
    const barnGava = gav && kron(s, 'gava') === 1;
    // mat till den som håller på att dö: i krönikan
    ({ s, a, b } = ny());
    a.hunger = 0; a.health = 0.5; gain(s, b, 'bar', 6); getRel(s, b, a).op = 80; getRel(s, a, b).op = 80; b.pot.empati = 20;
    let dor = 0; for (let i = 0; i < 20 && !dor; i++) { askForGift(s, a, b); dor = (s.hist?.kronika ?? []).filter(k => k[2] === 'gava' && k[1].includes('höll på att dö')).length; }
    // byn byter med invånarna (steg 10.5.18): den som handlar för byn byter till sig rep, som projekten saknar, av en bybo som har det över
    const medRep = (ledare: boolean, rep: number) => {
      const v = ny();
      if (ledare) v.s.styre = { historia: [], oppna: [], sedan: v.s.now, titel: '', satt: 0, pabud: {} as never, lagar: [], ledare: v.a.id } as unknown as State['styre'];
      else { v.a.skill.handel = 2; v.b.skill.handel = 1; v.c.skill.handel = 12; }
      v.s.projektSaknar = { rep: { beh: 3, n: 3, b: 1 } };
      SIM.put(v.s, 'silver', 10); if (rep) gain(v.s, v.b, 'rep', rep);
      const f = ledare ? v.a : v.c; f.x = v.b.x; f.y = v.b.y;
      const bybo0 = ownsAmount(v.s, v.b, 'silver');
      askForGift(v.s, f, v.b);
      const byn = Math.round(amountOf(v.s, 'rep') - ownsAmount(v.s, v.b, 'rep'));
      return { byn, rep: Math.round(ownsAmount(v.s, v.b, 'rep')), fick: Math.round(ownsAmount(v.s, v.b, 'silver') - bybo0) + SIM.payable(v.s, v.b, ['rep', 'silver']).length };
    };
    const led = medRep(true, 5), utanLed = medRep(false, 5), utan = medRep(false, 0);
    return [
      [`ett redskap byts på en filt med sakerna från båda (${korg ? 'bytte' : 'inget byte'})`, korg && filt],
      ['bytet på filtarna står i loggen och räknas', stort],
      ['filten plockas ihop efter en stund', ihop],
      ['ett litet byte är en överlämning från hand till hand, i loggen men inte i krönikan', litet],
      ['ett redskap som ges till ett barn står i krönikan', barnGava],
      [`mat till den som håller på att dö står i krönikan (${dor})`, dor > 0],
      [`ledaren byter till sig rep av en bybo åt byn (byn äger ${led.byn}, bybon har ${led.rep} kvar och fick betalt)`, led.byn >= 1 && led.byn <= 3 && led.rep === 5 - led.byn && led.fick > 0],
      [`i en by utan ledare gör den skickligaste i Handel detsamma (byn äger ${utanLed.byn})`, utanLed.byn >= 1],
      [`en bybo utan överflöd byter inte (byn äger ${utan.byn})`, utan.byn === 0],
    ];
  },
};

SCENARIER.bytesvikt = {
  text: 'Bytenas vikt efter värdet (B.41): ett byte under BYTE.stort i värde, båda sidornas med kvaliteten, ger ingen rad i krönikan också om ett redskap var med, och över det en enda rad vars vikt i sammanfattningen växer med värdet. Ett rep mot en fisk syns inte i sammanfattningen, ett hus mot silver gör det',
  kor: () => {
    const { s, a, b } = bytesBy(), A = SIM.personPart(s, a), B = SIM.personPart(s, b);
    const rader = () => (s.hist?.kronika ?? []).filter(k => k[2] === 'k_handel');
    const n0 = (s.hist?.kronika ?? []).length;
    SIM.byteKlart(s, A, B, [{ k: 'rep', n: 1 }], [{ k: 'rafisk', n: 1 }]);
    SIM.byteKlart(s, A, B, [{ k: 'korg', n: 1 }], [{ k: 'rafisk', n: 1 }]);
    const smaRader = (s.hist?.kronika ?? []).length - n0;
    SIM.byteKlart(s, A, B, [{ k: 'ved', n: 20 }], [{ k: 'silver', n: 20 }]);
    SIM.byteKlart(s, A, B, [{ k: 'hus', n: 1, hus: 1, varde: 200 }], [{ k: 'silver', n: 200 }]);
    const r = rader(), [mellan, hus] = r;
    // några andra händelser samma dag: det största bytet får plats bland de viktigaste, det mindre inte
    for (let i = 0; i < 2; i++) SIM.kronika(s, `Byn fann något nytt ${i}.`, 'k_uppfann');
    const text = bortaBerattelse(s, { fran: s.now - HOUR, fodda: 0, doda: 0 } as never).join(' ');
    return [
      [`ett rep mot en fisk och en korg mot en fisk ger ingen rad i krönikan (${smaRader})`, smaRader === 0],
      [`två större byten ger en rad var (${r.length})`, r.length === 2],
      [`vikten växer med värdet (${mellan?.[3]} och ${hus?.[3]})`, !!mellan && !!hus && hus[3]! > mellan[3]! && hus[3]! > 5],
      [`huset mot silver syns i sammanfattningen, det mindre bytet inte (${text.slice(0, 120)})`, !!hus && text.includes(hus[1]) && !text.includes(mellan[1])],
    ];
  },
};

SCENARIER.priser = {
  text: 'Priser som lärdomar (steg 10.5.15, minne.ts): byn minns vad en grannklan betalar för ett slag. En affär med klanens handlare ger priset på det som byttes med full säkerhet, handlarens småprat och främlingen som pratar med ledaren ett osäkrare. Priserna sprids i samtal oförändrade och med lägre säkerhet för varje led, glöms långsammare än platser, har ett eget tak och blir en nyhet när ett nytt pris skiljer mycket från det man trodde. Valet av handelsvaror läser det den som handlar för byn tror',
  kor: () => {
    const vuxna = (v: State) => living(v).filter(x => SIM.ageOf(x, v.now) >= SIM.ALDER.vuxen);
    const s = createState(6, START); rikBy(s); SIM.handlarFram(s, (SIM.handlarKlan(s) ?? SIM.handlarKlan(s, true))!.klan.rad!);
    for (let i = 0; i < 60 && !s.handlare; i++) step(s, BEAT);
    const h = s.handlare, [p, q, r] = vuxna(s);
    const hk = h ? SIM.klanById(s, SIM.hp(s, h).gast!.klan) : undefined;
    let affar = false, prat = false, led = false, nyhet = false, rattat = '';
    if (h && hk && p && q && r) {
      for (const x of s.people) x.lardomar = undefined;
      SIM.sattKlanPris(s, hk, { rep: 1.4 });
      SIM.put(s, 'rep', SIM.villHaAv(s, 'rep') + 3, { [p.id]: SIM.villHaAv(s, 'rep') + 3 });
      SIM.genomfor(s, SIM.handlarPart(s, h), SIM.personPart(s, p), [{ k: 'rep', n: 2 }], [{ k: 'silver', n: 3 }], 'handel');
      const l = SIM.findL(p, 'pris', hk.rad!, 'rep');
      affar = !!l && l.c === 1 && Math.abs(l.v - 1.4) < 1e-9 && l.src === undefined && SIM.klanPris(s, hk, 'rep') < 1.4; // priset före affären, som sedan sjönk
      SIM.prisIPrat(s, q, SIM.hp(s, h));
      const lq = (q.lardomar ?? []).find(x => x.k === 'pris');
      prat = !!lq && lq.c < 1 && lq.c >= SIM.MINNE.prisPrat ** 2 - 1e-9 && lq.src === SIM.hp(s, h).id && Math.abs(lq.v - SIM.prisKrok.radPris(s, lq.a, lq.sl!)) < 1e-9;
      SIM.tell(s, p, r, l!, getRel(s, p, r));
      const lr = SIM.findL(r, 'pris', hk.rad!, 'rep');
      led = !!lr && lr.v === l!.v && lr.c < l!.c && lr.led === 1 && lr.src === p.id;
      SIM.sattKlanPris(s, hk, { rep: 1.0 }); // priset har ändrats: nästa affär visar det
      SIM.larPris(s, p, hk.rad!, 'rep', 1);
      nyhet = SIM.findL(p, 'pris', hk.rad!, 'rep')?.ny === s.now && (s.stat?.prisRattat ?? 0) >= 1;
      rattat = SIM.describe(s, SIM.findL(p, 'pris', hk.rad!, 'rep')!).what;
    }
    // priset glöms långsammare än en plats
    const g = createState(3, START), z = vuxna(g)[0], gk = SIM.klanerOf(g)[0];
    z.lardomar = [{ k: 'samla', a: 0, v: 1, c: 1, t: g.now, led: 0 }, { k: 'pris', a: gk.rad!, sl: 'rep', v: 1, c: 1, t: g.now, led: 0 }];
    SIM.forget(g, 48);
    const cSamla = SIM.findL(z, 'samla', 0)?.c ?? 0, cPris = SIM.findL(z, 'pris', gk.rad!, 'rep')?.c ?? 0;
    // taket på åtta, och platserna trängs inte undan av priserna
    const tak = vuxna(g)[1];
    tak.lardomar = [{ k: 'flinta', a: 1, v: 1, c: 1, t: g.now, led: 0 }];
    const slag = SIM.SAK_LIST.filter(k => k !== 'silver' && SIM.grundvarde(k) > 0).slice(0, 12);
    for (const k of slag) SIM.larPris(g, tak, gk.rad!, k, 0.6);
    const nPris = tak.lardomar!.filter(l => l.k === 'pris').length, flinta = !!SIM.findL(tak, 'flinta', 1);
    // handelsmålet byter slag när den som handlar för byn tror annat (kniven och yxan tar lika lång tid)
    const w = createState(4, START);
    for (const x of w.people) x.tek = { kniv: 1, yxa: 1 };
    setItems(w, { flinta: 60, grenar: 60, torrgras: 60, rep: 0 });
    SIM.handelsMalRakna(w); const fore = w.handelsMal?.k;
    for (const k of SIM.klanerOf(w)) SIM.sattKlanPris(w, k, { yxa: 1.5 });
    SIM.handelsMalRakna(w); const sanning = w.handelsMal?.k;
    for (const x of vuxna(w)) for (const k of SIM.klanerOf(w)) SIM.larPris(w, x, k.rad!, 'yxa', 1);
    SIM.handelsMalRakna(w); const tro = w.handelsMal?.k;
    // en kartflytt rör inte prislärdomarna
    const v = SIM.KARTA.bredd / 2, hv = SIM.KARTA.hojd / 2, m = createState(4, START, { W: v, H: hv }), mp = vuxna(m)[0], mk = SIM.klanerOf(m)[0];
    mp.lardomar = [{ k: 'pris', a: mk.id, sl: 'rep', v: 1.3, c: 1, t: m.now, led: 0 }];
    const n = SIM.cloneState(m), np = n.people.find(x => x.id === mp.id);
    const flytt = !!np?.lardomar?.some(l => l.k === 'pris' && l.a === mk.id && l.sl === 'rep' && l.v === 1.3);
    return [
      ['en handlare kommer', !!h && !!hk],
      ['en affär ger en säker lärdom om priset på det som byttes, som det var när affären gjordes', affar],
      ['småpratet med handlaren ger en osäker lärdom om ett pris', prat],
      ['ett led till sänker säkerheten men inte värdet', led],
      [`ett pris som ändrats mycket blir en nyhet (${rattat})`, nyhet],
      [`priset glöms långsammare än en plats (säkerheten efter två dygn: pris ${cPris.toFixed(2)}, plats ${cSamla.toFixed(2)})`, cPris > cSamla + 0.1],
      [`taket på ${SIM.MINNE.prisMax} priser håller (${nPris}), och platserna trängs inte undan`, nPris === SIM.MINNE.prisMax && flinta],
      [`handelsmålet följer det den som handlar för byn tror (${fore}, med det verkliga priset ${sanning}, med lärdomen ${tro})`, fore === sanning && tro === 'yxa' && fore !== 'yxa'],
      ['en kartflytt rör inte prislärdomarna', flytt],
    ];
  },
};
SCENARIER.handelsvaror = {
  text: 'Handelsvarorna (steg 10.5.13): byn gör varor att byta med handlaren sist på Förbättra, av det slag som ger mest silver per arbetstimme, så många som ryms i handlarens silver och packning när det byn redan har över bufferten dragits av. Målet räknas en gång i timmen; varan är tillverkarens och säljs som annat överflöd',
  kor: () => {
    const vuxen = (v: State) => living(v).find(x => SIM.ageOf(x, v.now) >= SIM.ALDER.vuxen)!;
    const silverMitt = (SIM.HANDEL.silver[0] + SIM.HANDEL.silver[1]) / 2;
    // en by där alla kan tvinna rep och inget annat av handelsvarorna, med gott om hö
    const t = createState(4, START), q = vuxen(t); rikBy(t); // (ingen delning: det man gör är ens eget)
    for (const x of t.people) x.tek = { rep: 1 };
    setItems(t, { torrgras: 200, rep: 0 }); SIM.handelsMalRakna(t);
    const m = t.handelsMal, mal = m ? { ...m } : undefined;
    const varde = (mal?.n ?? 0) * SIM.grundvarde('rep') * SIM.handelsPris(t, 'rep');
    const forst = SIM.handlarVaraVal(t, q);
    vidStack(t, q, 'torrgras'); SIM.twineRope(t, q, 50, SIM.villHaAv(t, 'rep') + SIM.handelsTill(t, 'rep'));
    const repN = amountOf(t, 'rep'), egna = SIM.ownsAmount(t, q, 'rep');
    SIM.handelsMalRakna(t); const sedan = t.handelsMal, efter = SIM.handlarVaraVal(t, q);
    // en by som redan har yxor över bufferten, värda mer än silvret
    const u = createState(4, START);
    for (const x of u.people) x.tek = { rep: 1 };
    setItems(u, { torrgras: 200, rep: 0 });
    for (let i = 0; i < 12; i++) SIM.newTing(u, 'yxa', 1, BYN);
    SIM.handelsMalRakna(u);
    // repet säljs i tillverkarens tur, och silvret blir hens
    const s = createState(6, START); rikBy(s); SIM.handlarFram(s, (SIM.handlarKlan(s) ?? SIM.handlarKlan(s, true))!.klan.rad!);
    for (let i = 0; i < 60 && !s.handlare; i++) step(s, BEAT);
    const h = s.handlare, p = vuxen(s);
    let bjuds = false, silver = 0;
    if (h) {
      SIM.put(s, 'rep', SIM.villHaAv(s, 'rep') + 3, { [p.id]: SIM.villHaAv(s, 'rep') + 3 });
      bjuds = SIM.personPart(s, p).over(['silver']).some(x => x.k === 'rep' && x.n >= 1);
      const fore = SIM.ownsAmount(s, p, 'silver');
      SIM.genomfor(s, SIM.handlarPart(s, h), SIM.personPart(s, p), [{ k: 'rep', n: 2 }], [{ k: 'silver', n: 3 }], 'handel');
      silver = SIM.ownsAmount(s, p, 'silver') - fore;
    }
    // en sparad by med det gamla minnet laddas
    const g = createState(3, START);
    (g as State & { handlarKopt?: Record<string, number> }).handlarKopt = { rep: 3 };
    for (const x of g.people) if (x.task) (x.task as SIM.Task & { handel?: true }).handel = true;
    g.v = 52; SIM.migrate(g);
    const laddad = !('handlarKopt' in g) && g.people.every(x => !x.task || !('handel' in x.task)) && g.v === SIM.SPARVERSION;
    const hela = (x: number) => Math.abs(x - Math.round(x)) < 1e-9, packFri = SIM.HANDLAR_UTR.ryggsack.vikt * (1 - SIM.HANDEL.fylla); // (den vandrande; grannbyarna i den nya världen skickar ingen annan sort)
    return [
      [`målet är rep, så många som ryms i silvret och packningen (${mal?.n ?? 0} rep värda ${varde.toFixed(1)} av ${silverMitt} silver, ${((mal?.n ?? 0) * SIM.viktOf('rep')).toFixed(0)} av ${packFri.toFixed(0)} vikt)`, mal?.k === 'rep' && (mal?.n ?? 0) >= 1 && varde <= silverMitt + 1e-9 && (mal?.n ?? 0) * SIM.viktOf('rep') <= packFri + 1e-9 && (varde + SIM.grundvarde('rep') * SIM.handelsPris(t, 'rep') > silverMitt || ((mal?.n ?? 0) + 1) * SIM.viktOf('rep') > packFri + 1e-9)],
      [`raden tvinnar rep att byta med handlaren (${forst ? 'ja' : 'nej'})`, !!forst],
      [`repet tvinnas till bufferten plus målet (${repN.toFixed(1)} av ${SIM.villHaAv(t, 'rep')} + ${mal?.till ?? 0})`, Math.abs(repN - SIM.villHaAv(t, 'rep') - (mal?.till ?? 0)) < 1e-6],
      [`repet är tillverkarens (${egna.toFixed(1)} av ${repN.toFixed(1)})`, Math.abs(egna - repN) < 1e-6],
      [`när målet är fyllt finns inget mål och raden ger fritiden (${sedan ? sedan.n + ' ' + sedan.k : 'inget mål'}, ${efter ? 'raden' : 'ingen rad'})`, !sedan && !efter],
      [`en by med yxor över bufferten värda mer än silvret får inget mål (${u.handelsMal ? u.handelsMal.n + ' ' + u.handelsMal.k : 'inget'})`, !u.handelsMal],
      [`repet bjuds av tillverkaren och silvret blir hens (${bjuds ? 'bjuds' : 'bjuds inte'}, ${silver} silver)`, !!h && bjuds && silver === 3],
      [`allt i hela saker (mål ${mal?.n}, ${mal?.till})`, !!mal && hela(mal.n) && hela(mal.till)],
      ['en sparad by med det gamla minnet laddas', laddad],
    ];
  },
};
SCENARIER.handlare = {
  lang: true,
  text: 'Handlaren (steg 4.4.1.2, handel.ts) kommer bara när en by i världen skickat hen (steg 11.6.8). Handlaren kommer gående från kartans kant, väntar på kvällen (steg 4.5.4.11), breder ut en filt med sina varor nära elden på kvällen och går hem på morgonen. Byborna handlar på kvällen. Varorna ryms i ryggsäcken, den första handlaren står i krönikan, och under istiden kommer ingen. Byn köper det projekten saknar och säljer sedan sitt överflöd i samma besök, men inte det projekten behöver (steg 10.5.17).',
  kor: () => {
    const timmar = (s: State, n: number) => { for (let i = 0; i < n * 3600 / BEAT; i++) step(s, BEAT); };
    // ingen klocka (steg 11.6.8): utan en by som skickat hen kommer ingen handlare, hur rik byn än är
    const s = createState(6, START);
    rikBy(s); for (let i = 0; i < 40; i++) addTo(s, 'flinta', 10);
    s.varld!.farder = [];
    timmar(s, 3);
    const ingen = !s.handlare && !s.handlarVantar;
    // handlaren från en by kommer: från kanten, med varor som ryms i ryggsäcken
    const fran = SIM.klanerOf(s)[0];
    SIM.handlarFram(s, vanligBy(s, fran.rad!));
    for (let i = 0; i < 30 && s.handlare?.fas !== 'handlar' && s.handlare?.fas !== 'vantar'; i++) step(s, BEAT);
    // kvällsmarknaden (steg 4.5.4.11): på dagen väntar hen vid filtens plats till kvällen och går på morgonen
    const v0 = s.handlare, med = v0 && { varor: structuredClone(v0.varor), silver: SIM.antalI(v0.varor, 'silver') }, dagNu = SIM.hourOf(s.now), vantar = !!v0 && v0.fas === 'vantar' && !(s.filtar ?? []).some(f => f.handlare === v0.id) && SIM.hourOf(v0.kvall!) === SIM.HANDEL.kvall && SIM.handlarFas(v0) === 'Väntar på kvällen';
    for (let i = 0; i < 30 && s.handlare?.fas !== 'handlar'; i++) { step(s, BEAT); utanVantan(s); }
    const h = s.handlare, hNamn = h ? SIM.hp(s, h).name : '', morgon = !!h && Math.abs(SIM.hourOf(h.gar) - SIM.HANDEL.morgon) < 0.05;
    const kom = !!h && !!med && h.id < 0 && med.varor.length > 0 && SIM.kgOf(med.varor) <= SIM.rymmer(h) && med.silver >= SIM.HANDEL.silver[0] // det hen kom med (byn kan redan ha handlat)
      && (h.ut.x < 1 || h.ut.y < 1 || h.ut.x > SIM.W - 1 || h.ut.y > SIM.H - 1);
    const filt = !!h && h.fas === 'handlar' && SIM.utanforByn(s, SIM.hp(s, h).x, SIM.hp(s, h).y) <= SIM.HANDEL.avstand + SIM.HANDEL.letaLangre + 1
      && (s.filtar ?? []).some(f => f.handlare === h.id && f.varor.length === 0); // varorna ligger i packningen (steg 4.5.7.4)
    const kron = (s.hist?.kronika ?? []).filter(k => k[2] === 'k_forstaHandlare').length === 1;
    // på kvällen väljer den som handlar för byn att gå till filten (night i val.ts)
    const kv = SIM.cloneState(s); if (kv.handlare && med) Object.assign(kv.handlare, structuredClone(med), { handlat: [] }); // med det hen kom med
    kv.now = new Date(kv.now).setHours(20, 0, 0, 0);
    for (const q of living(kv)) Object.assign(q, { hunger: 1, rest: 1, warm: 1, toa: 1, torst: 1, health: 1, task: undefined });
    const kvVal = living(kv).filter(q => SIM.ageOf(q, kv.now) >= SIM.ALDER.vuxen).map(q => { SIM.chooseTask(kv, q); return q.task?.act; });
    // hen går hem efter några timmar, filten plockas ihop och nästa besök bestäms
    timmar(s, (h ? (h.gar - s.now) / HOUR : 0) + 1);
    const gick = !s.handlare && !(s.filtar ?? []).some(f => f.handlare !== undefined) && s.log.some(l => l.text.includes('gick hemåt'));
    // under istiden kommer ingen
    const t = createState(6, START); rikBy(t);
    t.kal = SIM.nyKalender(t.now, SIM.ISTID); SIM.handlarFram(t, vanligBy(t, (SIM.handlarKlan(t) ?? SIM.handlarKlan(t, true))!.klan.rad!));
    timmar(t, 3);
    const istid = SIM.iIstiden(SIM.ageIndex(t)) && !t.handlare;
    return [
      [`utan en by som skickat hen kommer ingen handlare (rikedom ${Math.round(rikedom(s))})`, ingen],
      [`handlaren kommer från kanten med varor som ryms i ryggsäcken (${h && med ? `${hNamn}, ${SIM.kgOf(med.varor).toFixed(1)} kg av ${SIM.rymmer(h)}` : 'ingen'})`, kom],
      [`handlaren som kommer klockan ${dagNu.toFixed(1)} väntar vid filtens plats till kvällen (${v0?.kvall ? SIM.hourOf(v0.kvall).toFixed(1) : '–'})`, vantar],
      ['handlaren breder ut en filt strax utanför byns område, med varorna kvar i packningen, och går på morgonen', filt && morgon],
      ['den första handlaren står i krönikan', kron],
      [`på kvällen går en vuxen till filten för att handla för byn (${kvVal.join(', ')})`, kvVal.includes('handla')],
      ['handlaren går hem efter några timmar', gick],
      ['under istiden kommer ingen handlare', istid],
      ...byHandel(),
    ];
  },
};
// byn handlar för projekten (steg 10.5.17): det projekten saknar köps, och efter köpet säljer byn sitt överflöd i samma besök
function byHandel(): [string, boolean][] {
  const fram = (s: State) => { rikBy(s); tandEld(s); setAmount(s, 'ved', 40); setAmount(s, 'grenar', 30); setAmount(s, 'torrgras', 30); SIM.handlarFram(s, vanligBy(s, (SIM.handlarKlan(s) ?? SIM.handlarKlan(s, true))!.klan.rad!)); for (let i = 0; i < 2000 && s.handlare?.fas !== 'handlar'; i++) { step(s, BEAT); utanVantan(s); } return s.handlare!; };
  const vuxen = (s: State) => SIM.ledareOf(s) ?? living(s).find(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen)!;
  // klanen tar vanligt pris för allt och den som handlar tror inget annat: vad den sparade byns ledare råkar tro om klanens priser
  // (steg 10.5.16) prövas inte här
  const kannerPriser = (s: State, h: SIM.Handlare) => { const kl = SIM.klanById(s, SIM.hp(s, h).gast?.klan ?? -1); if (kl) SIM.sattKlanPris(s, kl, Object.fromEntries(SIM.sakerMedPris().map(k => [k, 1]))); const p = vuxen(s); p.lardomar = p.lardomar?.filter(l => l.k !== 'pris'); };
  const bas = cloneState(testBy(10, naraGranne));
  // byn saknar knivar och flinta: kniven är ett projekt med brist, och flintan står i listan
  const s = cloneState(bas), h = fram(s);
  s.ting = tingOf(s).filter(t => SIM.gruppOf(t.k) !== 'kniv'); // alla knivar, också järnknivarna (harAv räknar gruppen)
  setAmount(s, 'flinta', 0); setAmount(s, 'torrfisk', 120); setAmount(s, 'silver', 10); // (silver att betala flintan med)
  SIM.projektSaknarRakna(s);
  const behov = s.projektSaknar?.flinta?.n ?? 0;
  const tar = Math.max(behov, SIM.bynKopAntal(s, 'flinta')); // och så många som byn tar emot innan det blir över (steg 12.1.48)
  h.varor = [{ k: 'flinta', n: behov + 1 }]; SIM.sattAntal(h.varor, 'silver', 40); // (lite flinta, så att handlaren har plats för betalningen i ryggsäcken)
  const b0 = s.stat?.handelByten ?? 0;
  vuxen(s).skill.handel = 20; // (en skicklig som handlar för byn: affären går igenom)
  kannerPriser(s, h);
  helAffar(s, vuxen(s), true);
  const flinta = Math.round(amountOf(s, 'flinta')), silver = Math.round(amountOf(s, 'silver')), salt = h.varor.filter(w => w.k !== 'flinta');
  const bada = behov >= 1 && flinta >= behov && flinta <= tar && salt.length > 0 && (s.stat?.handelByten ?? 0) - b0 >= 1 && !!h.bynKlar;
  // skinnen som plaggen väntar på säljs inte, och utan något att köpa säljer byn direkt för silver
  const skinnBy = testBy(10, b => { const c = cloneState(b); SIM.projektSaknarRakna(c); return (c.projektSaknar?.skinn?.beh ?? 0) >= 1; }); // en by där ett plagg väntar på skinn
  const t = cloneState(skinnBy), g = fram(t);
  SIM.projektSaknarRakna(t);
  const skinn = t.projektSaknar?.skinn?.beh ?? 0;
  setAmount(t, 'skinn', skinn); setAmount(t, 'torrfisk', 120); setAmount(t, 'silver', 0);
  SIM.projektSaknarRakna(t);
  const utan = cloneState(t); utan.projektSaknar = undefined; setAmount(utan, 'skinn', skinn + 1); // en till
  const annars = SIM.bynPart(utan, 30, 30).over([]).some(w => w.k === 'skinn'); // utan projekten hade byn sålt skinnen
  g.varor = []; SIM.sattAntal(g.varor, 'silver', 40);
  kannerPriser(t, g);
  helAffar(t, vuxen(t), true);
  const behollSkinn = skinn >= 1 && Math.round(amountOf(t, 'skinn')) === skinn && !g.varor.some(w => w.k === 'skinn');
  const direkt = Math.round(amountOf(t, 'silver')) >= 1 && g.varor.length > 0;
  return [
    [`byn köper flintan projekten saknar, högst så många som den tar emot (${flinta}, projekten ${behov}, högst ${tar}) och överflödet går till handlaren i samma besök, som betalning eller för silver (${silver} silver, handlaren fick ${salt.map(w => `${w.n} ${w.k}`).join(', ')})`, bada],
    [`byn säljer inte skinnen ett plagg väntar på (${Math.round(amountOf(t, 'skinn'))} av ${skinn} kvar; utan projekten hade byn sålt dem: ${annars ? 'ja' : 'nej'})`, behollSkinn && annars],
    [`utan något att köpa säljer byn direkt för silver (${Math.round(amountOf(t, 'silver'))} silver, handlaren fick ${g.varor.map(w => `${w.n} ${w.k}`).join(', ')})`, direkt],
  ];
}

SCENARIER.silver = {
  text: 'Handeln med silver (steg 4.4.1.3, handel.ts): byn handlar med handlaren genom ledaren eller den äldsta vuxna, som går till filten. Byn säljer det den har gott om och köper det den saknar, i samma byte som alla andra (bytaMed), och silvret jämnar ut skillnaden. Handlaren går aldrig med på ett byte till sin nackdel och köper aldrig mer än hen kan bära: är ryggsäcken full blir det vara mot vara eller silver.',
  kor: () => {
    const fram = (s: State) => { rikBy(s); tandEld(s); setAmount(s, 'ved', 40); setAmount(s, 'grenar', 30); setAmount(s, 'torrgras', 30); SIM.handlarFram(s, vanligBy(s, (SIM.handlarKlan(s) ?? SIM.handlarKlan(s, true))!.klan.rad!)); /* (ingen fara går före handeln) */ for (let i = 0; i < 40 && s.handlare?.fas !== 'handlar'; i++) { step(s, BEAT); utanVantan(s); } s.handlare!.utr = 'packdjur'; return s.handlare!; }; // (en handlare med packdjur, steg 11.6.10: testets varor ryms inte hos en vandrande)
    const varde = (h: SIM.Handlare) => h.varor.reduce((a, w) => a + w.n * grundvarde(w.k), 0);
    const vuxen = (s: State) => living(s).find(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen)!;
    const handla = (s: State, _h: SIM.Handlare) => { helAffar(s, vuxen(s), true); };
    // byn har gott om torkad fisk och saknar rep; handlaren har rep
    let s = createState(6, START);
    const h = fram(s);
    setAmount(s, 'torrfisk', 120); setAmount(s, 'rep', 0); setAmount(s, 'flinta', 0); setAmount(s, 'silver', 0);
    h.varor = [{ k: 'rep', n: 6 }, { k: 'flinta', n: 2 }]; SIM.sattAntal(h.varor, 'silver', 30);
    const fore = varde(h);
    handla(s, h);
    const salde = h.varor.some(w => w.k !== 'rep' && w.k !== 'flinta'); // något av det byn har gott om (fisken, bären eller höet: lättare saker sedan steg 4.5.5.1)
    const kopte = amountOf(s, 'rep') >= 1 || amountOf(s, 'flinta') >= 1; // byn saknar både rep och flinta och köper det den har råd med
    // har handlaren inget byn vill ha, betalar hen med silver
    const s2 = createState(6, START), h2 = fram(s2);
    setAmount(s2, 'torrfisk', 120); setAmount(s2, 'silver', 0);
    h2.varor = []; SIM.sattAntal(h2.varor, 'silver', 30);
    handla(s2, h2);
    const silver = amountOf(s2, 'silver') >= 1 && SIM.antalI(h2.varor, 'silver') === 30 - Math.round(amountOf(s2, 'silver')) && h2.varor.some(w => !SIM.arPengar(w.k)); // fisken, bären eller höet
    const vinst = varde(h) >= fore - 1e-9;
    const bara = SIM.kgOf(h.varor) <= SIM.rymmer(h) + 1e-9;
    const filt = (s.filtar ?? []).some(f => f.handlare === h.id && f.varor.length === 0) && (s.filtar ?? []).length === 1;
    // ryggsäcken är full: handlaren köper inget som väger, men byn kan ändå köpa (vara mot vara eller silver)
    const t = createState(6, START), g = fram(t);
    setAmount(t, 'torrfisk', 120); setAmount(t, 'rep', 0);
    g.varor = [{ k: 'rep', n: 4 }]; SIM.sattAntal(g.varor, 'silver', 5);
    for (const j of ['sten', 'ben', 'torrgras']) { const n = Math.floor((SIM.rymmer(g) - SIM.kgOf(g.varor)) / viktOf(j) + 1e-9); if (n >= 1) g.varor.push({ k: j, n }); } // (full: det lediga är lättare än allt byn kan sälja)
    const kg0 = SIM.kgOf(g.varor);
    handla(t, g);
    const full = SIM.kgOf(g.varor) <= Math.max(kg0, SIM.rymmer(g)) + 1e-9 && !g.varor.some(w => w.k === 'torrfisk');
    // ledaren (eller den äldsta vuxna) går till filten på dagen och handlar
    const u = createState(6, START); klockan(u, 10); const k = fram(u); // dag: före gryningen kan den som handlar för byn hålla vakt
    setAmount(u, 'torrfisk', 120); // något att betala med, som ovan (byns egna förråd när handlaren kommer beror på vad den hunnit samla)
    let gick = false;
    for (let i = 0; i < 12 * 3600 / BEAT && !k.bynKlar && u.handlare; i++) { step(u, BEAT); if (u.log.some(l => SIM.radByte(u, l)?.an.endsWith('för byn'))) gick = true; }
    return [
      [`byn säljer det den har gott om (handlaren har nu ${h.varor.map(w => `${w.n} ${SIM.sakNamn(w.k).toLowerCase()}`).join(', ')})`, salde],
      [`byn köper det den saknar (rep ${Math.round(amountOf(s, 'rep'))}, flinta ${Math.round(amountOf(s, 'flinta'))})`, kopte],
      [`har handlaren inget byn vill ha betalar hen med silver (byns silver ${Math.round(amountOf(s2, 'silver'))}, handlarens ${SIM.antalI(h2.varor, 'silver')})`, silver],
      [`handlaren förlorar inget på handeln (grundvärde ${fore.toFixed(1)} → ${varde(h).toFixed(1)})`, vinst],
      [`handlaren bär inte mer än ryggsäcken rymmer (${SIM.kgOf(h.varor).toFixed(1)} av ${SIM.rymmer(h)} kg)`, bara],
      ['efter affären är handlarens filt tom igen och byns filt hopplockad', filt],
      [`med full ryggsäck köper handlaren inget som väger (${SIM.kgOf(g.varor).toFixed(1)} kg av ${kg0.toFixed(1)}, rymmer ${SIM.rymmer(g)}: ${g.varor.map(w => w.n + ' ' + w.k).join(', ')})`, full],
      ['någon går till filten och handlar för byn', gick && !!k.bynKlar],
    ];
  },
};

SCENARIER.handelsfardighet = {
  text: 'Färdigheten Handel (steg 4.4.1.4, behov.ts): den skickligare i ett byte får en större del av vinsten, den som är mycket skickligare kan lura en ovan, och den lurade märker det ibland och minns det (en sur tanke). Båda övar Handel i varje byte. Byn handlar genom ledaren, och utan ledare genom den som är skickligast i Handel. En nykomling har lite handel från början, av berättandet och hantverket.',
  kor: () => {
    const fram = (s: State) => { rikBy(s); tandEld(s); setAmount(s, 'ved', 40); setAmount(s, 'grenar', 30); setAmount(s, 'torrgras', 30); SIM.handlarFram(s, (SIM.handlarKlan(s) ?? SIM.handlarKlan(s, true))!.klan.rad!); /* (ingen fara går före handeln) */ for (let i = 0; i < 40 && s.handlare?.fas !== 'handlar'; i++) { step(s, BEAT); utanVantan(s); } s.handlare!.utr = 'vagn'; return s.handlare!; }; // (en handlare med packdjur, steg 11.6.10: testets varor ryms inte hos en vandrande)
    const vuxna = (s: State) => living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    const bas = createState(6, START), h0 = fram(bas);
    setAmount(bas, 'torrfisk', 120); setAmount(bas, 'silver', 0); h0.varor = []; SIM.sattAntal(h0.varor, 'silver', 400); SIM.hp(bas, h0).skill.handel = 10;
    if (bas.styre) bas.styre.ledare = undefined;
    // byn säljer fisk för silver med en ovan och en skicklig i Handel
    const salj = (skill: number, i = 0, fisk = 120) => {
      const s = cloneState(bas), p = vuxna(s)[0];
      setAmount(s, 'torrfisk', fisk);
      s.stat = { ...s.stat }; const l0 = s.stat.lurat ?? 0;
      s.seed = bas.seed; for (let j = 0; j < i; j++) SIM.rnd(s, 'handel');
      p.skill.handel = skill;
      const fore = p.skill.handel;
      helAffar(s, p, true);
      return { silver: amountOf(s, 'silver'), ovat: p.skill.handel > fore, lurad: p.thoughts?.some(t => t.text.startsWith('Blev lurad')) ?? false, lurat: (s.stat?.lurat ?? 0) > l0 };
    };
    // packningen rymmer mycket här, så att det är silvret som tar slut i bytet och den som lurar har plats för det hen tar extra.
    // Luret prövas med mer fisk än handlarens silver räcker till: tar handlaren redan allt byn bjuder ut finns inget mer att lura till sig
    const utr = SIM.HANDLAR_UTR[h0.utr], vikt0 = utr.vikt; utr.vikt = vikt0 * 10;
    let ovan, skicklig, lurat = 0, markt = 0;
    try {
      ovan = salj(0); skicklig = salj(20);
      for (let i = 0; i < 60; i++) { const r = salj(0, i, 400); if (r.lurat) lurat++; if (r.lurad) markt++; }
    } finally { utr.vikt = vikt0; }
    // utan ledare handlar den skickligaste
    const t = cloneState(bas), v = vuxna(t);
    for (const p of t.people) if (p.task?.act === 'handla') p.task = undefined;
    t.handlare!.affar = undefined;
    for (const p of v) p.skill.handel = 2;
    v[v.length - 1].skill.handel = 15;
    const bast = !!SIM.handlaVal(t, v[v.length - 1]) && !SIM.handlaVal(t, v[0]);
    const ny = vuxna(createState(9, START))[0];
    return [
      [`den skickliga får mer betalt än den ovana (silver ${Math.round(skicklig.silver)} mot ${Math.round(ovan.silver)})`, skicklig.silver > ovan.silver],
      [`en skicklig handlare lurar ibland en ovan (${lurat} av 60 gånger), och den lurade märker det ibland (${markt})`, lurat > 0 && markt > 0 && markt <= lurat],
      ['den som handlar övar Handel', ovan.ovat],
      ['utan ledare handlar den som är skickligast i Handel', bast],
      [`en nykomling har lite Handel från början (${ny.skill.handel.toFixed(1)})`, Math.abs(ny.skill.handel - SIM.handelStart(ny)) < 1e-9 && ny.skill.handel > 0],
    ];
  },
};

SCENARIER.handelsko = {
  text: 'Hur handeln syns (steg 4.4.1.5, handel.ts): byn handlar först, sedan ställer sig de bybor som har nytta av något handlaren har i kö vid filten, först till kvarn. Den första handlar med sina egna saker, den andra väntar. Det den första köpte är borta för nästa, som går tomhänt och blir lite sämre till mods. Handlaren minns bytena under besöket, och bilden visar pratbubblor bara för den som handlar.',
  kor: () => {
    const s = createState(6, START);
    rikBy(s); tandEld(s); setAmount(s, 'ved', 40); setAmount(s, 'grenar', 30); setAmount(s, 'torrgras', 30); /* (ingen fara går före handeln) */ SIM.handlarFram(s, vanligBy(s, (SIM.handlarKlan(s) ?? SIM.handlarKlan(s, true))!.klan.rad!));
    for (let i = 0; i < 40 && s.handlare?.fas !== 'handlar'; i++) { step(s, BEAT); utanVantan(s); }
    const h = s.handlare!, [a, b] = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    const fore = SIM.handlaVal(s, a); // byn har inte handlat: den som handlar för byn går först
    h.bynKlar = true; delete h.affar;
    for (const p of living(s)) if (p.task?.act === 'handla') p.task = undefined;
    // torkat kött som båda har nytta av, och något över att betala med
    const k = 'torrkott';
    h.varor = [{ k, n: 2 }]; SIM.sattAntal(h.varor, 'silver', 20);
    const hk = SIM.klanById(s, SIM.hp(s, h).gast!.klan); if (hk) SIM.sattKlanPris(s, hk, { [k]: 1, skinn: 1 }); // (klanens priser som grundvärdet: kön prövas, inte priset)
    SIM.hp(s, h).skill.handel = 0; // (en ovan handlare: det prövade beror inte på vem som kom)
    SIM.put(s, 'skinn', 12, { [a.id]: 12 }); SIM.put(s, 'silver', 20, { [b.id]: 20 }); // b har bara silver: inget att sälja, så det enda b vill är köttet (a har inget silver: den som har silver betalar med det först, steg 15.1.29, och här prövas köpet med egna saker)
    const uppgift = (p: Person, v: Handla) => handlaUppgift(s, p, v, false);
    const va = SIM.handlaVal(s, a)!; uppgift(a, va);
    const vb = SIM.handlaVal(s, b)!; uppgift(b, vb);
    const affar = () => s.handlare?.affar;
    const ko = affar()?.vem === a.id && h.ko?.[0] === b.id && va.why.startsWith('Frågar vad') && vb.why.startsWith('Står i kö');
    const bubbla = !!SIM.handlarNu(s, a) && !SIM.handlarNu(s, b);
    SIM.handlaKlar(s, b, b.task!); // b väntade bara: inget händer
    const vantade = !h.handlat?.includes(b.id) && h.varor.filter(w => !SIM.arPengar(w.k)).length === 1 && affar()?.vem === a.id; // (silvret ligger bland varorna, steg 16.3.121)
    const gang = helAffar(s, a).steg;
    const kopte = ownsAmount(s, a, k) >= 2 && !h.varor.some(w => w.k === k);
    const minns = (h.bytt ?? []).some(x => x.vem === a.name);
    const vb2 = helAffar(s, b).forsta;
    const fram = !!vb2 && vb2.why.startsWith('Frågar vad');
    const tom = b.thoughts.some(t => t.text.startsWith('Gick tomhänt'));
    return [
      ['innan byn handlat går bara den som handlar för byn (eller ingen annan)', !fore || fore.why.includes('för byn')],
      ['två som vill ha samma sak ställer sig i kö, först till kvarn', ko],
      ['bara den som handlar har pratbubblor med varorna', bubbla],
      ['den som står i kö väntar på sin tur', vantade],
      [`den första köper (${k}) med sina egna saker: ${gang.join(', ')}`, kopte && gang[0].startsWith('Frågar') && gang.some(x => x.startsWith('Förhandlar')) && gang.includes('Hämtar det köpta')],
      ['handlaren minns bytet (inforutan)', minns],
      ['den andra flyttar fram i kön', fram],
      ['det den första köpte är borta: den andra går tomhänt och blir lite sämre till mods', tom],
      ['den som handlat ställer sig inte i kö igen', !SIM.handlaVal(s, a)],
    ];
  },
};

SCENARIER.tillfalle = {
  text: 'Nivån Tillfälle (steg 6.1.14, "Arbetsordningen" i designdokumentet): det som går förlorat om ingen tar det nu. Den som ska följa med på vargjakten går före vanlig trötthet men efter nöden (måste på toa genast). Handeln prövas på sin plats som de andra tillfällena (steg 12.1.74): också den trötta handlar först, både när handlaren just kommit och när hen snart går',
  kor: () => {
    // vargjakten: en by i istiden med en flock som någon just sett och modiga vuxna med spjut
    const s = createState(1, START); s.kal = SIM.nyKalender(s.now, 0); tandEld(s);
    while (!isLight(s.now)) s.now += HOUR;
    for (const [x, a] of [['m', 30], ['k', 28], ['m', 35], ['k', 24], ['m', 40]] as const) nyInvanare(s, x, a);
    setMat(s, { vilt: 60, bar: 60 });
    const vuxna = living(s).filter(q => SIM.ageOf(q, s.now) >= 18 && SIM.ageOf(q, s.now) < 55);
    for (const q of vuxna) { const t = addTool(s, 'flintspjut', q); t.hos = q.id; q.pot.mod = 18; q.pot.karisma = 14; }
    const c = SIM.bynsMitt(s);
    const f: SIM.Vargflock = { id: s.vargNr = 1, vargar: [10_000_008], x: c.x + 14, y: c.y, mx: c.x + 14, my: c.y, gar: s.now + 48 * HOUR, hunger: 0.5, gor: 'stryker', sedd: s.now, sag: vuxna[0].id };
    (s.vargar ??= []).push(f);
    for (let i = 0; i < 60 && !f.jagare; i++) SIM.jaktBeslut(s, f, living(s));
    const foljer = (f.jagare ?? []).map(id => byId(s, id)!).filter(q => q.id !== f.kallare);
    const kallarGar = byId(s, f.kallare ?? -1)?.task?.act === 'vargjakt', vantar = foljer.length >= 2 && foljer.every(q => !q.task);
    const [n, tr] = foljer;
    if (n) n.toa = 0; // måste på toa genast (Nöd)
    if (tr) tr.rest = 0.05; // trött (Grundbehov)
    if (n) chooseTask(s, n);
    if (tr) chooseTask(s, tr);
    const nod = n?.task?.act === 'toa', fore = tr?.task?.act === 'vargjakt';
    // när tiden att komma iväg är ute är tillfället borta
    const sen = foljer[2] ?? n;
    s.now += (SIM.VARG.kallMin + 1) * SIM.MIN;
    const borta = !!sen && !SIM.vargjaktVal(s, sen);
    // handeln: en rik by där handlaren just kommit (eller snart går) och byn redan handlat; a är trött
    const hs = createState(6, START); utanStartKlader(hs);
    rikBy(hs); SIM.handlarFram(hs, (SIM.handlarKlan(hs) ?? SIM.handlarKlan(hs, true))!.klan.rad!);
    for (let i = 0; i < 40 && hs.handlare?.fas !== 'handlar'; i++) { step(hs, BEAT); utanVantan(hs); }
    const h = hs.handlare!, a = living(hs).filter(p => SIM.ageOf(p, hs.now) >= SIM.ALDER.vuxen)[0];
    h.bynKlar = true; h.varor = [{ k: 'torrkott', n: 4 }];
    SIM.put(hs, 'silver', 40, { [a.id]: 40 });
    const prova = (fran: number, trott: boolean) => {
      let ja = 0;
      for (let i = 0; i < 200; i++) {
        h.kom = hs.now - fran * HOUR; h.gar = h.kom + 10 * HOUR; h.ko = []; delete h.affar; h.handlat = [];
        a.rest = trott ? 0.05 : 1; a.toa = 1; a.hunger = 1; a.torst = 1;
        valjIProvet(hs, a);
        const act: string | undefined = (a.task as Task | undefined)?.act; if (act === 'handla' || act === 'koa') ja++;
      }
      return ja / 200;
    };
    const borjan = prova(0, true), slut = prova(9.99, true), pigg = prova(5, false);
    return [
      [`den som kallar går genast, de ${foljer.length} som följer med väljer igen (${kallarGar ? 'går' : 'går inte'}, ${vantar ? 'väljer' : 'väljer inte'})`, kallarGar && vantar],
      [`den som måste på toa genast går dit först (${n?.task?.act})`, nod],
      [`den trötta följer med på vargjakten före vilan (${tr?.task?.act})`, fore],
      ['när tiden att komma iväg är ute är tillfället borta', borta],
      [`när handlaren just kommit handlar ${Math.round(borjan * 100)} % av de trötta först`, borjan > 0.95],
      [`när handlaren snart går handlar ${Math.round(slut * 100)} % av de trötta först`, slut > 0.95],
      [`den som inte är trött handlar (${Math.round(pigg * 100)} %)`, pigg > 0.95],
    ];
  },
};

SCENARIER.radda = {
  text: 'Nivån Rädda (steg 6.1.15, "Arbetsordningen" i designdokumentet): det som ska räddas väljs efter hur snart det blir dåligt i stället för med fasta chanser. Fisk som ruttnar inom ett dygn rensas varje gång den som kan väljer, färsk fisk som håller längre mer sällan, men aldrig mer sällan än golvet (VAL.raddaMin), så att det som inte ruttnar ändå tas om hand',
  kor: () => {
    // en by med slaktbänk och abborrar i förrådet; a är en vuxen utan behov
    const s = createState(1, START); s.kal = SIM.nyKalender(s.now, 1); tandEld(s);
    while (!isLight(s.now)) s.now += HOUR;
    medBank(s); setMat(s, { bar: 200 }); setAmount(s, 'abborre', 10);
    const a = living(s).find(p => SIM.ageOf(p, s.now) >= 18)!;
    const fisk = () => SIM.stacksOf(s).filter(x => x.k === 'abborre');
    const prova = (c: number) => {
      for (const x of fisk()) x.c = c;
      let ja = 0;
      for (let i = 0; i < 200; i++) {
        a.task = undefined; a.rest = 1; a.toa = 1; a.hunger = 1; a.torst = 1;
        chooseTask(s, a);
        if ((a.task as Task | undefined)?.act === 'rensa') ja++;
      }
      return { tim: SIM.timKvar(s, x => x.k === 'abborre'), andel: ja / 200 };
    };
    const farsk = prova(1), snart = prova(0.03);
    // det som inte slits alls (stenen) har ingen tid kvar att räkna: Infinity, och raden faller till golvet
    const sten = SIM.timKvar(s, x => x.k === 'sten');
    return [
      [`fisk som ruttnar om ${Math.round(snart.tim)} timmar rensas ${Math.round(snart.andel * 100)} % av gångerna`, snart.tim < SIM.VAL.raddaTim && snart.andel > 0.9],
      [`färsk fisk (${Math.round(farsk.tim)} timmar kvar) rensas mer sällan (${Math.round(farsk.andel * 100)} %)`, farsk.tim > SIM.VAL.raddaTim && farsk.andel < snart.andel - 0.1 && farsk.andel > 0],
      ['det som inte slits har ingen tid att räkna (Infinity)', sten === Infinity],
    ];
  },
};

SCENARIER.gastsida = {
  text: 'Alla personer har samma sida (steg 4.5.4.12, ui/gaster.ts): handlaren och rövarna är gäster i registret GASTER. De ritas som byborna och väljs som en bybo, och personsidan visar dem med samma flikrad: presentationen med det som är särskilt för sorten (handlarens klan, silver och packning, rövarens flock), egenskaperna och färdigheterna man vet och det hen bär. Fliken Handlaren finns inte längre.',
  kor: () => {
    utanWebblasare();
    const s = createState(6, START);
    rikBy(s); setByn(s);
    SIM.skickaHandlare(s); SIM.skickaRovare(s, 2);
    const g = gaster(s.now), h = g.find(x => x.id === s.handlare?.id), r = g.filter(x => x.sort === 'Rövare');
    ui.selected = h?.id; ui.personDel = 'pres';
    const pres = person.html();
    ui.personDel = 'egen'; const egen = person.html();
    ui.personDel = 'utr'; const utr = person.html();
    ui.selected = r[0]?.id; ui.personDel = 'pres'; const rp = person.html();
    ui.personDel = 'egen'; const re = person.html();
    const knappar = (x: string) => [...x.matchAll(/role="tab" data-pdel="(\w+)"/g)].map(m => m[1]).join(',');
    const by = living(s)[0]!; ui.selected = by.id; const bybo = person.html();
    // huvudet står still (steg 11.1.41): lika många rader för bybon och gästen, raden för öknamnet finns när den är tom, åldern
    // står inte i huvudet utan en gång, i Översikt (steg 12.1.25), och det hen gör klipps tills man trycker, då skälet kommer fram
    const rader = (x: string) => (x.split('class="phuvud"')[1] ?? '').split('</div></div>')[0].match(/<(h2|p)[ >]/g)?.length ?? 0;
    const tomtBi = /class="binamnrad">&nbsp;</.test(bybo) || /class="binamn /.test(bybo), alder = !/class="pfakta">[^<]*\d+ år/.test(bybo);
    hjalpKlick({ closest: () => ({ dataset: { hjalp: `pstat-${by.id}` } }) } as unknown as HTMLElement); const helStatus = person.html();
    hjalpKlick({ closest: () => ({ dataset: { hjalp: `pstat-${by.id}` } }) } as unknown as HTMLElement);
    const huvud = rader(bybo) === 5 && rader(pres) === 5 && tomtBi && alder && !/status klick hel/.test(bybo) && /status klick hel/.test(helStatus);
    // ögat vid namnet och märkena (steg 11.1.42): ögat följer med kartan, och väntar hen barn öppnar märket hälsan
    const oga = /data-folj="\d+"/.test(bybo) && /data-folj="-\d+"/.test(pres);
    by.pregnantSince = s.now; const gravid = /class="mark klick" data-pdel="halsa"/.test(person.html()); by.pregnantSince = undefined;
    // åtta flikar (steg 11.1.44): en flik med en del har flikens namn som rubrik, och hälsans symbol får en röd prick när något är fel
    ui.personDel = 'egen'; const ensam = person.html(); ui.personDel = 'om';
    const frisk = person.html(); by.hunger = 0; const svalt = person.html(); by.hunger = 1;
    const flik8 = /<h3 class="flikrub">Egenskaper<\/h3>/.test(ensam) && !/class="delrub/.test(ensam) && !/felprick/.test(frisk) && /data-pdel="halsa"[^>]*>[^<]*(<img[^>]*>)?[^<]*<span class="felprick">/.test(svalt);
    // Översikt (steg 11.1.45): Ålder med kön och födelse, familjen som porträtt, sederna, det hen gör och humöret, hälsan öppnar
    // Hälsa, och gångfarten och händelserna står inte här
    ui.personDel = 'om'; const ov = person.html();
    const oversikt = /<dt>Ålder<\/dt><dd>\d+ år · (man|kvinna) · född /.test(ov) && /<h3>Familjen<\/h3>/.test(ov) && /<h3>Seder hen håller<\/h3>/.test(ov)
      && /<dt>Gör nu<\/dt>/.test(ov) && /<dt>Humör<\/dt>/.test(ov) && /data-pdel="halsa" role="button"/.test(ov) && !/Gångfart|Viktiga händelser/.test(ov);
    // Behov (steg 11.1.46): Vätska efter Mättnad, takten med enhet, tårtan med åren och pliktkänslan med det den kommer av
    ui.personDel = 'behov'; ui.personFall['tid'] = true; SIM.addHabit(by, 'samla', 1, 3); const bh = person.html(); ui.personFall['tid'] = undefined as unknown as boolean;
    const behovFlik = /Mättnad<\/dt>[\s\S]*Vätska<\/dt>[\s\S]*Vila<\/dt>/.test(bh) && /% per timme/.test(bh) && new RegExp(`De senaste ${SIM.VANA_AR} åren`).test(bh) && /Pliktkänsla/.test(bh) && /Flit [+−]/.test(bh);
    // Egenskaper (steg 11.1.47): Temperament i stället för Aggression, och pliktkänslan står under Behov
    ui.personDel = 'egen'; const eg = person.html();
    const egenFlik = /Temperament/.test(eg) && !/Aggression/.test(eg) && !/>Pliktkänsla</.test(eg);
    // Hälsa (steg 11.1.48): figuren med H och V, Förmågor med gångfarten, och Näring utan vätskan
    ui.personDel = 'halsa'; const ha = person.html();
    const halsaFlik = /class="hv"[^>]*>H</.test(ha) && /class="hv"[^>]*>V</.test(ha) && /<h3>Förmågor<\/h3>[\s\S]*Gångfart[\s\S]*<h3>Näring<\/h3>/.test(ha) && !/Vätska/.test(ha.split('<h3>Näring</h3>')[1] ?? '');
    // Saker (steg 11.1.49): etiketter i Utrustning, vikten i kg och kolumnrubriker i Förmögenhet
    SIM.newTing(s, 'yxa', 0, by.id); ui.personDel = 'utr'; ui.personFall['form'] = true; const sk = person.html(); delete ui.personFall['form'];
    const sakerFlik = /class="utretik">På kroppen</.test(sk) && / kg</.test(sk) && !/ vikt</.test(sk) && /<th>Sak<\/th>/.test(sk);
    // sorteringen efter kvalitet (steg 11.1.50): samma knapp sist på rubriken, tryckt när listan står efter kvaliteten
    ui.kvSort = true; ui.personDel = 'utr'; ui.personFall['form'] = true; const kvPa = person.html(), rub = kvRubrik('Förvaring'); ui.kvSort = false;
    const kvSortering = /class="kvsort" data-kvsort="1" aria-pressed="true"/.test(kvPa) && /<h3 class="kvrub">Förvaring<button type="button" class="kvsort"/.test(rub) && !/aria-pressed="true"/.test(kvRubrik('Förvaring')); delete ui.personFall['form'];
    // Människor och Kunskap (steg 11.1.51): hela relationsraden fälls ut, och rubrikerna Kunnande och Lärdomar
    ui.personDel = 'kun'; const ku = person.html(); ui.personDel = 'rel'; const re2 = person.html();
    const kunFlik = /<h3>Kunnande<\/h3>/.test(ku) && /<h3>Lärdomar<\/h3>/.test(ku) && !/<h3>Kunskap<\/h3>/.test(ku) && (/<li class="klick falla" data-hjalp="rt-/.test(re2) || /Inga relationer/.test(re2));
    // Händelser (steg 11.1.52): delarna Livet och Händelser, och framträdandena och bytena står bara här
    ui.personDel = 'logg'; const lg = person.html();
    const loggFlik = /data-pfall="liv"[\s\S]*Livet[\s\S]*data-pfall="hand"/.test(lg);
    s.handlare = undefined; ui.selected = h?.id; const borta = person.html();
    return [
      ['Händelser har delarna Livet och Händelser (steg 11.1.52)', loggFlik],
      ['Människor och Kunskap: hela relationsraden fälls ut, och rubrikerna heter Kunnande och Lärdomar (steg 11.1.51)', kunFlik],
      ['sorteringen efter kvalitet har samma knapp sist på rubriken i Förmögenhet och förvaringen, tryckt när den gäller (steg 11.1.50)', kvSortering],
      ['Saker: etiketten På kroppen i Utrustning, vikten i kg och kolumnrubriker i Förmögenhet (steg 11.1.49)', sakerFlik],
      ['Hälsa: figuren med H och V, Förmågor med gångfarten och Näring utan vätskan (steg 11.1.48)', halsaFlik],
      ['Egenskaper: Temperament i stället för Aggression, och ingen pliktkänsla där (steg 11.1.47)', egenFlik],
      ['Behov: Vätska står efter Mättnad, takten skrivs i % per timme, tårtan har De senaste N åren och pliktkänslan står med flit, empati och seden (steg 11.1.46)', behovFlik],
      ['Översikt: ålder med kön och födelse, familjen, sederna hen håller, det hen gör, humöret och hälsan som öppnar Hälsa, utan gångfarten och händelserna (steg 11.1.45)', oversikt],
      ['en flik med en enda del visar flikens namn som rubrik utan delrubrik, och Hälsa får en röd prick när hen svälter (steg 11.1.44)', flik8],
      ['ögat vid namnet följer personen med kartan, för bybon och gästen, och märket Väntar barn öppnar hälsan (steg 11.1.42)', oga && gravid],
      ['huvudet står still: namnet, öknamnet (raden finns också tom), ålder och yrke, märkena och det hen gör, fem rader för både bybon och gästen, och det hen gör visas helt vid ett tryck (steg 11.1.41)', huvud],
      [`handlaren och ${r.length} rövare är gäster med var sitt negativa id`, !!h && r.length === 2 && g.every(x => x.id < 0) && new Set(g.map(x => x.id)).size === g.length],
      [`handlarens sida har namnet, vad hen gör och flikarna ${knappar(pres)}`, !!h && pres.includes(h.namn) && pres.includes(h.gor)],
      ['samma flikknappar som för en bybo, alla åtta flikar (steg 4.5.7.6, 5.3.4.1, 6.9.10, Händelser i 10.2.61 och åtta flikar i 11.1.44)', knappar(pres) === knappar(bybo) && knappar(pres).split(',').length === 8],
      ['presentationen har handlarens klan, silver och packning som rader', /från .+ vid /.test(pres) && pres.includes('Silver') && pres.includes('Packning') && pres.includes('Handlare')],
      ['egenskaperna visar färdigheten Handel (gästen är en person med alla flikar, steg 9.2.114)', egen.includes('Handel')],
      ['presentationen visar varorna i packningen med priset i silver, och utrustningen är hens egen', pres.includes('Varor') && /silver styck/.test(pres) && utr.includes('Utrustning')],
      ['en rövare har flocken som rad och sina egenskaper', rp.includes('Rövare') && rp.includes('Flocken') && re.includes('Styrka') && re.includes('Närstrid')],
      ['när handlaren gått står det att hen lämnat byn', borta.includes('lämnat byn')],
    ];
  },
};
SCENARIER.gastliv = {
  text: 'Gästerna har ett liv (steg 4.5.7.6, 4.5.7.7, gastliv.ts): handlaren och rövarna får alla flikar som en bybo, och ingen flik är tom. När en gäst skapas har hen ett liv bakåt i tiden i sin hemklan: föräldrar, partner, syskon och barn med namn, och händelser ur registret LIVSHANDELSER som passar åldern och stämmer med varandra (inget barn före giftermålet, den döda dör en gång). Livet räknas ur byns frö och gästens namn och klan, inte ur spelets slump: samma gäst får samma liv, och spelet utvecklas likadant. En handlare som kommer igen är samma person och har levt vidare.',
  kor: () => {
    utanWebblasare();
    const s = createState(6, START);
    rikBy(s); setByn(s);
    const fore = SIM.cloneState(s);
    SIM.skickaHandlare(s); SIM.skickaRovare(s, 3);
    const g = gaster(s.now), h = g.find(x => x.id === s.handlare?.id)!, r = g.filter(x => x.sort === 'Rövare');
    const delar = ['pres', 'behov', 'halsa', 'egen', 'tid', 'utr', 'kun', 'rel', 'ryk'];
    const sidor = (x: typeof h) => delar.map(d => { ui.selected = x.id; ui.personDel = d; return person.html(); });
    const hs = sidor(h), rs = sidor(r[0]);
    const tomma = [...hs, ...rs].filter(x => !/<(li|dd|p)[ >]/.test(x)).length;
    // livet stämmer med sig självt, för många gäster
    const liv = Array.from({ length: 300 }, (_, i) => SIM.gastLiv(s.seed + i, i * 7919, 'Test', i % 2 ? 'k' : 'm', i % 3 === 0 ? 'rovare' : 'handlare', 'Klanen', 'sjön', s.now - (18 + i % 40) * SIM.DAY, s.now));
    const stammer = liv.every(l => {
      const gift = l.liv.find(x => x.k === 'gift'), barn = l.liv.filter(x => x.k === 'barn');
      const dog = l.familj.filter(f => f.dog !== undefined), dodsfall = l.liv.filter(x => x.k === 'foralder' || x.k === 'partnerDog' || x.k === 'barnDog');
      return l.liv[0].k === 'fodd' && (!barn.length || (!!gift && barn.every(b => b.ar >= gift.ar))) && dog.length === dodsfall.length
        && l.liv.every((x, i) => i === 0 || x.ar >= l.liv[i - 1].ar) && l.liv.filter(x => x.k === 'gift').length <= 1 && l.liv.every(x => x.ar <= l.alder)
        && new Set([...l.familj.map(f => f.namn), 'Test']).size === l.familj.length + 1;
    });
    const sorter = new Set(liv.flatMap(l => l.liv.map(x => x.k))), allaSorter = Object.keys(SIM.LIVSHANDELSER).every(k => sorter.has(k));
    const familj = liv.filter(l => l.familj.some(f => f.roll === 'barn')).length > 50 && liv.every(l => l.familj.some(f => f.roll === 'mor') && l.familj.some(f => f.roll === 'far'));
    // samma liv varje gång, utan spelets slump
    const igen = gaster(s.now).find(x => x.id === h.id)!;
    const samma = JSON.stringify(igen.liv) === JSON.stringify(h.liv);
    const utanSlump = (() => { const x = SIM.cloneState(fore); SIM.gastLiv(x.seed, 1, 'A', 'm', 'handlare', 'K', 'h', x.now - 30 * SIM.DAY, x.now); return JSON.stringify(x.rngs) === JSON.stringify(fore.rngs) && !!x.rngs; })();
    // handlaren kommer igen: samma person, äldre och med fler år bakom sig
    const kp = SIM.klanById(s, SIM.hp(s, s.handlare!).gast!.klan)!.personer.find(p => p.namn === h.namn)!;
    const fodd = kp.fodd, alder0 = h.liv.alder, n0 = h.liv.liv.length;
    s.handlare = undefined; s.now += 6 * SIM.DAY;
    const kl = SIM.klanerOf(s).find(k => k.personer.includes(kp))!;
    const vidare = SIM.gastLiv(s.seed, SIM.gastNyckel(kl.id, h.namn), h.namn, h.sex, 'handlare', kl.namn, kl.hem, fodd!, s.now);
    const levt = vidare.alder === alder0 + 6 && vidare.liv.length >= n0 && JSON.stringify(vidare.liv.slice(0, n0).map(x => x.text)) === JSON.stringify(h.liv.liv.slice(0, n0).map(x => x.text));
    return [
      [`handlaren och rövaren har alla ${delar.length} flikar, och ingen är tom (${tomma} tomma)`, tomma === 0 && hs.every(x => x.includes(h.namn))],
      [`presentationen beskriver hen: ${h.liv.beskrivning.slice(0, 60)}…`, hs[0].includes(h.liv.beskrivning.split('.')[0]) && hs[0].includes('Föräldrar')],
      ['Tiden visar livet år för år och Relationer familjen i hemklanen', hs[4].includes('Föddes i') && h.liv.familj.every(f => hs[7].includes(f.namn))],
      ['handlaren kan handla; Kunskap säger det', h.liv.kan.includes('handla') && hs[6].includes('Handla och värdera')],
      ['livet stämmer med sig självt i 300 gäster: inget barn före giftermålet, ingen dör två gånger, inga dubbla namn', stammer],
      [`alla ${Object.keys(SIM.LIVSHANDELSER).length} slag i LIVSHANDELSER händer någon gång`, allaSorter],
      ['alla har mor och far, och många har barn', familj],
      ['samma gäst får samma liv varje gång', samma],
      ['livet drar ingen slump ur spelet', utanSlump],
      [`handlaren som kommer igen är samma person och har levt vidare (${alder0} → ${vidare.alder} år)`, fodd !== undefined && levt],
    ];
  },
};
SCENARIER.forhandling = {
  text: 'Handeln som förhandling (steg 4.5.7.4, handel.ts): handlarens varor ligger i packningen och filten är tom. Kunden frågar vad handlaren har (handlaren svarar med varornas symboler), väljer, och handlaren lägger det på sin filt. Kunden hämtar det hen bjuder från sina egna högar och förhandlar en kort stund; första budet är en bra affär för kunden. Handlaren svarar bara ja eller nej; vid nej bjuder kunden mer, och efter tre nej ger hen upp. Vid ja blir det handslag, var och en plockar upp det den fått och kunden bär hem det köpta. En kund i taget, också medan hen hämtar, och byn handlar genom den som handlar för byn. Buden sparas med bytet, och en affär som inte blev av får en egen rad (redogörelsen, steg 5.4.6.1), med en kort berättelse om argumenten och hur det gick (steg 5.4.6.2).',
  kor: () => {
    const s = createState(6, START);
    rikBy(s); tandEld(s); setAmount(s, 'ved', 40); setAmount(s, 'grenar', 30); setAmount(s, 'torrgras', 30); /* (ingen fara går före handeln) */ SIM.handlarFram(s, (SIM.handlarKlan(s) ?? SIM.handlarKlan(s, true))!.klan.rad!);
    for (let i = 0; i < 40 && s.handlare?.fas !== 'handlar'; i++) { step(s, BEAT); utanVantan(s); }
    s.handlare!.utr = 'vagn'; // (en handlare med vagn, steg 11.6.10: testets alla byten ryms inte hos en vandrande)
    const h = s.handlare!, vuxna = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    const hf = () => s.filtar?.find(f => f.handlare === h.id);
    const tom = !!hf() && hf()!.varor.length === 0 && h.varor.length > 0;
    // byn handlar först, genom den som handlar för byn
    const forByn = vuxna.find(p => !!SIM.handlaVal(s, p)), andra = vuxna.filter(p => p !== forByn);
    const byn = !!forByn && !!h.affar?.byn && andra.every(p => !SIM.handlaVal(s, p));
    h.bynKlar = true; delete h.affar;
    for (const p of living(s)) if (p.task?.act === 'handla') p.task = undefined;
    // a och b vill ha torkat kött; de betalar med det de har i sina högar
    const [a, b] = andra, k = 'torrkott';
    h.varor = [{ k, n: 2 }, { k: 'rep', n: 3 }]; SIM.sattAntal(h.varor, 'silver', 20);
    const hk = SIM.klanById(s, SIM.hp(s, h).gast!.klan); if (hk) SIM.sattKlanPris(s, hk, { [k]: 1, rep: 1, skinn: 1 }); // (klanens priser som grundvärdet: förhandlingen prövas, inte priset)
    SIM.hp(s, h).skill.handel = 0; // (en ovan handlare: det prövade beror inte på vem som kom)
    for (const p of [a, b]) SIM.put(s, 'skinn', 12, { [p.id]: 12 }); // (inget silver: den som har silver betalar med det först, steg 15.1.29, och här prövas förhandlingen med varor)
    const aff = () => s.handlare?.affar;
    const uppgift = (p: Person, v: Handla) => { handlaUppgift(s, p, v); return v; };
    const v1 = uppgift(a, SIM.handlaVal(s, a)!);
    const hn = SIM.handlarNu(s, a);
    const fraga = v1.why.startsWith('Frågar vad') && !!hn && hn.bybo[0] === 'a_prata' && hn.handlare.join() === h.varor.filter(w => !SIM.arPengar(w.k)).map(w => w.k).join(); // (pengar säljs inte, steg 16.3.120 och 16.3.121)
    SIM.handlaKlar(s, a, a.task!); SIM.visaFiltar(s, h);
    const kop = !!aff() && aff()!.kop.some(w => w.k === k) && hf()!.varor.some(w => w.k === k);
    const v2 = uppgift(a, SIM.handlaVal(s, a)!);
    const hamtar = aff()?.fas === 'hamta' && v2.why === 'Hämtar varor att sälja' && Math.hypot(v2.spot.x - v1.spot.x, v2.spot.y - v1.spot.y) > 0.5;
    // en kund i taget, också medan hen hämtar
    const vb = SIM.handlaVal(s, b), ko = !!vb && vb.why.startsWith('Står i kö');
    let v3 = v2;
    for (let i = 0; i < 10 && aff()?.fas === 'hamta'; i++) { SIM.handlaKlar(s, a, a.task!); v3 = uppgift(a, SIM.handlaVal(s, a)!); }
    const bud = aff()?.fas === 'bud' && v3.why.startsWith('Förhandlar med') && v3.dur >= SIM.HANDEL.budSek[0] * SIM.SEC && v3.dur <= SIM.HANDEL.budSek[1] * SIM.SEC;
    const bubbla = SIM.handlarNu(s, a), visar = !!bubbla && bubbla.bybo.length > 0 && bubbla.handlare.includes(k);
    const f0 = aff()?.f ?? 0, forsta = Math.abs(f0 - SIM.HANDEL.forstaBud) < 1e-9 && f0 < 1;
    // nej, och då bjuder hen mer; köpet blir av till slut
    const steg: string[] = [];
    let nej = false, hojde = false;
    for (let i = 0; i < 30 && aff()?.vem === a.id; i++) {
      const n0 = aff()!.nej, ff = aff()!.f;
      SIM.handlaKlar(s, a, a.task!);
      if (aff() && aff()!.nej > n0) { nej = true; if (aff()!.f > ff) hojde = true; }
      if (aff()?.vem !== a.id) break;
      const v = uppgift(a, SIM.handlaVal(s, a)!); steg.push(v.why);
    }
    a.task = undefined;
    const kopte = ownsAmount(s, a, k) >= 1 && steg.includes('Hämtar det köpta') && steg.includes('Bär hem det köpta');
    const handslag = (SIM.radByte(s, s.log.slice().reverse().find(l => SIM.radByte(s, l))!)?.a) === a.id;
    // b ger upp efter tre nej (vi håller budet nere); handlaren har torkat kött igen
    if (!h.varor.some(w => w.k === k)) h.varor.push({ k, n: 2 });
    const v4 = uppgift(b, SIM.handlaVal(s, b)!);
    let gav = !!v4 && v4.why.startsWith('Frågar vad'), antal = 0;
    for (let i = 0; i < 40 && aff()?.vem === b.id; i++) {
      if (aff()!.fas === 'bud') { aff()!.f = SIM.HANDEL.forstaBud / 2; antal++; }
      SIM.handlaKlar(s, b, b.task!);
      if (aff()?.vem !== b.id) break;
      uppgift(b, SIM.handlaVal(s, b)!);
    }
    gav = gav && antal === SIM.HANDEL.nejMax && b.thoughts.some(x => x.text.startsWith('Gick tomhänt')) && ownsAmount(s, b, k) === 0;
    // redogörelsen (steg 5.4.6.1): buden sparas med bytet, och den som gav upp får en rad och ett minne med buden
    const ma = a.byten?.[a.byten.length - 1], fa = ma?.forsok ?? [];
    const redogor = fa.length >= 2 && !!fa[fa.length - 1].ja && fa.slice(0, -1).every(f => !f.ja) && fa.every(f => f.vill.length > 0 && f.bud.length > 0 && f.krav >= 1 && f.bjod >= 1 && Number.isInteger(f.krav) && Number.isInteger(f.bjod))
      && fa[fa.length - 1].bjod >= fa[0].bjod && !!ma?.rel && ma.rel[1] > ma.rel[0];
    const mb = b.byten?.[b.byten.length - 1], rad = s.log.slice().reverse().find(l => SIM.radByte(s, l)?.avbruten);
    const avbr = !!mb?.avbruten && mb.forsok?.length === SIM.HANDEL.nejMax && mb.forsok.every(f => !f.ja) && !!rad && SIM.radByte(s, rad) === mb && rad.byte === undefined && rad.text.includes('blev inte överens') && !!mb.rel;
    // berättelsen (steg 5.4.6.2): argumenten ur det som fanns i affären, samma text varje gång, och slutet stämmer
    const berA = ma ? SIM.handelBerattelse(s, ma) : '', berB = mb ? SIM.handelBerattelse(s, mb) : '';
    const ber = !!ma?.arg?.includes('langt') && berA.includes(a.name) && berA === SIM.handelBerattelse(s, ma!) && !/\{|\}|  /.test(berA + berB)
      && berB.includes(b.name) && /gav .* upp|aldrig överens|ingen affär|utan något/.test(berB) && !/tog de i hand|var de överens|blev en affär|blev av/.test(berB);
    // många argument: högst tre i berättelsen, och irritationen kommer alltid med
    const manga = ma ? SIM.handelBerattelse(s, { ...ma, arg: ['byn', 'kemiGod', 'vanner', 'smicker', 'skicklig', 'irriterad', 'langt'] }) : '';
    const irr = /irriterad|lura mig|blev sur/.test(manga) && manga.split('. ').length <= 1 + 3 + 3;
    // budet efter tron (steg 10.5.16): kunden räknar med det hen tror om klanens pris på skinnen hen betalar med
    const prov = (tro: number | undefined, pris: number) => {
      const t = createState(6, START);
      rikBy(t); tandEld(t); setAmount(t, 'ved', 40); setAmount(t, 'grenar', 30); setAmount(t, 'torrgras', 30); SIM.handlarFram(t, (SIM.handlarKlan(t) ?? SIM.handlarKlan(t, true))!.klan.rad!);
      for (let i = 0; i < 40 && t.handlare?.fas !== 'handlar'; i++) { step(t, BEAT); utanVantan(t); }
      const th = t.handlare!, kl = SIM.klanById(t, SIM.hp(t, th).gast!.klan)!;
      th.bynKlar = true; delete th.affar;
      for (const q of living(t)) if (q.task?.act === 'handla') q.task = undefined;
      const q = living(t).filter(x => SIM.ageOf(x, t.now) >= SIM.ALDER.vuxen)[1];
      th.varor = [{ k, n: 2 }]; SIM.sattAntal(th.varor, 'silver', 20); SIM.sattKlanPris(t, kl, { [k]: 1, skinn: pris });
      SIM.put(t, 'skinn', 15, { [q.id]: 15 });
      q.lardomar = tro === undefined ? undefined : [{ k: 'pris', a: kl.rad!, sl: 'skinn', v: tro, c: 1, t: t.now, led: 0 }];
      helAffar(t, q);
      const m = q.byten?.[q.byten.length - 1], l = SIM.findL(q, 'pris', kl.rad!, 'skinn');
      return { tom: q.thoughts.some(x => x.text.startsWith('Gick tomhänt')), f: m?.forsok ?? [], l, ny: l?.ny === t.now, ratt: !!l && Math.abs(l.v - pris) < 1e-9 && l.c === 1 /* priset när affären gjordes; sedan sjunker det (steg 10.5.14) */, text: m ? SIM.describe(t, l!).what : '' };
    };
    const hog = prov(2, 1), utan = prov(undefined, 1.5), ratt = prov(1, 1);
    const fb = (r: ReturnType<typeof prov>) => r.f.map(f => `${f.tro}/${f.bjod}/${f.krav} ${f.ja ? 'ja' : 'nej'}`).join(', ');
    return [
      [`en bybo som tror att skinnen är värda dubbelt får tre nej, går tomhänt och har sedan rätt lärdom, som en nyhet (${fb(hog)}; trodde/bjöd/krav)`, hog.tom && hog.f.length === SIM.HANDEL.nejMax && hog.f.every(f => !f.ja && (f.tro ?? 0) > f.bjod) && hog.ratt && hog.ny],
      [`en bybo utan lärdom där skinnen är värda 1,5 får ja på första budet och lär sig priset (${fb(utan)})`, !utan.tom && utan.f.length === 1 && !!utan.f[0].ja && utan.ratt],
      [`med rätt lärdom går affären som förut (${fb(ratt)})`, !ratt.tom && !!ratt.f[ratt.f.length - 1]?.ja && ratt.f.every(f => f.tro === f.bjod) && !ratt.ny],
      ['handlarens filt är tom när hen lagt ut den; varorna ligger i packningen', tom],
      ['byn handlar först, genom den som handlar för byn; ingen annan går', byn],
      ['kunden frågar vad handlaren har, och handlaren svarar med varornas symboler', fraga],
      ['kunden väljer och handlaren lägger det på sin filt', kop],
      ['kunden går och hämtar det hen bjuder från sina egna högar', hamtar],
      ['en kund i taget: nästa står i kö också medan den första hämtar', ko],
      [`kunden förhandlar en kort stund (${((v3.dur ?? 0) / SIM.SEC).toFixed(0)} s), med pratbubblor med budet och varan`, bud && visar],
      ['första budet är en bra affär för kunden', forsta],
      ['handlaren säger nej, och kunden bjuder mer', nej && hojde],
      [`vid ja blir det handslag, var och en plockar upp sitt och kunden bär hem det köpta: ${steg.join(', ')}`, kopte && handslag],
      ['efter tre nej ger kunden upp och går tomhänt', gav],
      [`redogörelsen: bytet minns buden (${fa.map(f => `${f.bjod}/${f.krav} ${f.ja ? 'ja' : 'nej'}`).join(', ')}) och relationen före och efter (${ma?.rel?.join(' → ')})`, redogor],
      ['den som gav upp får en rad i loggen och ett minne med alla bud, så att affären kan visas', avbr],
      [`berättelsen om affären: "${berA}" / "${berB}"`, ber],
      [`med många argument tar berättelsen högst tre, och irritationen kommer med: "${manga}"`, irr],
    ];
  },
};

SCENARIER.handlarrel = {
  text: 'Handlaren och relationen (steg 4.5.7.11, gastrel.ts): handlaren har en relation till varje bybo hen handlar med, sparad hos hen i grannklanen. Hur gärna hen går med på ett bud räknas som vänskapen i ett samtal: kemin (ur fröet, ingen slump dras), likheten, värmen och bybons charm, och dessutom det de varit med om. Ett alldeles för dåligt bud irriterar handlaren så att nästa bud blir svårare; irritationen varar besöket och en liten del finns kvar när hen kommer igen. Den som märkt att den andra lurat hen minns det. Relationen syns i bybons relationsflik (handlaren i listan, märkt gäst, och alla under Utanför byn) och på handlarens sida.',
  kor: () => {
    utanWebblasare();
    const s = createState(6, START);
    rikBy(s); setByn(s);
    SIM.skickaHandlare(s);
    const h = s.handlare!, [a, b] = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    // kemin ur fröet: samma i en kopia, och ingen slump dras
    const rng0 = JSON.stringify(s.rngs), c = cloneState(s);
    const r = SIM.gastRel(s, h, a)!, rc = SIM.gastRel(c, c.handlare!, byId(c, a.id)!)!;
    const fro = r.chem === rc.chem && JSON.stringify(s.rngs) === rng0 && Math.abs(r.chem) <= 1;
    const c2 = cloneState(s), hc = SIM.hp(c2, c2.handlare!); SIM.gastRel(c2, c2.handlare!, byId(c2, a.id)!).op = 12; SIM.gastHem(c2, hc);
    const sparad = s.rels[SIM.relKey(h.id, a.id)] === r && SIM.hemPerson(c2, hc)?.rels?.[a.id]?.op === 12, x = SIM.affarRel(s, h, a)!;
    // samtalsdelarna: charmigare bybo gillas mer
    const g0 = SIM.gillar(s, h, a), k0 = a.pot.karisma, s0 = a.pot.skonhet;
    a.pot.karisma = 20; a.pot.skonhet = 20; const gCharm = SIM.gillar(s, h, a);
    a.pot.karisma = 1; a.pot.skonhet = 1; const gFul = SIM.gillar(s, h, a);
    a.pot.karisma = k0; a.pot.skonhet = s0;
    const charm = gCharm > g0 && g0 > gFul && SIM.kravRel(s, h, a) === 1 - SIM.GASTREL.krav * g0;
    // ett alldeles för dåligt bud irriterar, ett nästan bra gör det inte
    SIM.nejTill(s, h, a, 0.95); const lugn = x.irr === 0;
    SIM.nejTill(s, h, a, 0.5); const irr = x.irr === SIM.GASTREL.irr && SIM.gillar(s, h, a) < g0 && SIM.kravRel(s, h, a) > SIM.kravRel(s, h, b);
    // en affär gör relationen bättre; den som märkt att hen blivit lurad minns det
    SIM.affarMed(s, h, a); const affar = x.n === 1 && r.op === SIM.GASTREL.byteOp;
    SIM.luradMed(s, h, a, false); const lurad = x.lurad === 1 && r.op === SIM.GASTREL.byteOp - SIM.GASTREL.luradOp;
    // genom förhandlingen: ett dåligt bud från en bybo handlaren inte gillar ger nej och irritation
    const d = cloneState(s), dh = d.handlare!, da = byId(d, a.id)!;
    for (let i = 0; i < 40 && dh.fas !== 'handlar'; i++) { step(d, BEAT); utanVantan(d); }
    let viaSvar = false;
    if (dh.fas === 'handlar') {
      dh.bynKlar = true; delete dh.affar;
      for (const p of living(d)) if (p.task?.act === 'handla') p.task = undefined;
      dh.varor = [{ k: 'torrkott', n: 2 }]; SIM.put(d, 'silver', 30, { [da.id]: 30 }); // silvret är värt lika mycket i byn och hos handlarens by (steg 11.6.3)
      SIM.gastRel(d, dh, da).op = -100; const dr = SIM.affarRel(d, dh, da)!; dr.irr = 0;
      const upp = (v: Handla) => handlaUppgift(d, da, v);
      const n0 = d.stat?.handlarIrriterad ?? 0, aff = () => d.handlare?.affar;
      for (let i = 0; i < 40; i++) {
        const v = SIM.handlaVal(d, da); if (!v || aff()?.vem !== da.id) break; upp(v);
        if (aff()!.fas === 'bud') aff()!.f = 0.3;
        SIM.handlaKlar(d, da, da.task!);
      }
      viaSvar = dr.irr > 0 && (d.stat?.handlarIrriterad ?? 0) > n0;
    }
    // irritationen när hen går hem: en liten del finns kvar
    const fore = x.irr; SIM.glomIrritation(s, h); const kvar = Math.abs(x.irr - fore * SIM.GASTREL.kvar) < 1e-9 && x.irr > 0;
    // sparas med byn
    const sp = JSON.parse(JSON.stringify(s)) as State, sparas = SIM.klanById(sp, SIM.hp(s, h).gast!.klan)?.personer.find(q => q.namn === SIM.hp(s, h).name)?.rel?.[a.id]?.lurad === 1;
    // flikarna
    ui.selected = a.id; ui.personDel = 'rel'; const [lista, ute = ''] = person.html().split('Utanför byn');
    ui.selected = h.id; const hos = person.html();
    return [
      [`kemin (${r?.chem.toFixed(2)}) räknas ur fröet, likadant i en kopia, och ingen slump dras`, fro],
      ['relationen sparas hos handlaren i grannklanen', sparad],
      [`charmigare bybo gillas mer (${gFul.toFixed(2)} < ${g0.toFixed(2)} < ${gCharm.toFixed(2)}), och den som gillas får lägre krav`, charm],
      ['ett nästan bra bud irriterar inte', lugn],
      ['ett alldeles för dåligt bud irriterar handlaren, så att nästa bud blir svårare', irr],
      ['en affär gör relationen lite bättre', affar],
      ['den som märkt att hen blivit lurad minns det, och relationen blir sämre', lurad],
      ['i förhandlingen ger dåliga bud från en bybo hen inte gillar nej och irritation', viaSvar],
      [`när handlaren går hem finns ${Math.round(SIM.GASTREL.kvar * 100)} % av irritationen kvar`, kvar],
      ['relationen sparas med byn', sparas],
      ['bybons relationsflik: handlaren i listan märkt gäst', lista.includes(SIM.hp(s, h).name) && lista.includes('>gäst<')],
      ['och under Utanför byn med klanen', ute.includes(SIM.hp(s, h).name) && ute.includes(SIM.klanById(s, SIM.hp(s, h).gast!.klan)!.namn)],
      ['handlarens relationsflik visar bybon under Affärerna i byn', hos.includes('Affärerna i byn') && hos.includes(a.name) && hos.includes('lurade bybon 1 gång')],
    ];
  },
};

SCENARIER.gastminne = {
  text: 'Relationen till en gäst finns kvar när gästen går hem (steg 16.3.339, gast.ts och gastrel.ts): en främling som samtalat med en bybo går hem, relationen sparas hos klanen och syns under Utanför byn medan hen är borta, och när hen kommer igen är den densamma. En rövare har också kvar sin. Får främlingen stanna följer relationen med. Samtalen och affärerna med handlaren ändrar samma relation, och en sparad by behåller handlarens gamla tal',
  kor: () => {
    utanWebblasare();
    const s = createState(6, START);
    rikBy(s); setByn(s);
    const a = living(s).find(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen)!, nyckel = (g: Person) => SIM.relKey(g.id, a.id);
    const flik = () => { ui.selected = a.id; ui.personDel = 'rel'; return person.html(); };
    // främlingen samtalar med en bybo och går hem igen: en timme senare är hen borta, och relationen med hen
    const g = SIM.framling(s, { ja: false })!, namn = g.name, id = g.id, k = SIM.klanById(s, g.gast!.klan)!;
    Object.assign(g, { x: a.x + 1, y: a.y }); // de står nära varandra och hör varandra
    for (let i = 0; i < 25; i++) SIM.converse(s, a, [g]);
    SIM.minnsGava(s, a, g); SIM.minnsGava(s, a, g); SIM.minnsGava(s, g, a);
    const fore = JSON.stringify(s.rels[nyckel(g)]), op = s.rels[nyckel(g)].op, iByn = flik();
    const markt = iByn.includes(namn) && iByn.includes('>gäst<');
    g.gast!.mat = SIM.gastMat(g) + SIM.gastSaknas(s, g); // mat nog för vägen hem, så att hen går (steg 16.3.558): här prövas relationen
    const ut = SIM.kantMot(s, k.id)!; g.gast!.fas = 'gar'; g.x = ut.x; g.y = ut.y;
    SIM.framlingSteg(s, 5);
    const gick = !s.people.includes(g);
    for (let i = 0; i < 13; i++) step(s, 300);
    const hemma = gick && !Object.keys(s.rels).some(x => x.startsWith(`${id}-`)) && SIM.gastRelationer(s, a).some(x => x.namn === namn && x.klan === k.namn && !x.gast && JSON.stringify(x.r) === fore);
    if (!SIM.gastRelationer(s, a).length) return [['relationen finns hos klanen', false]];
    const [lista, ute = ''] = flik().split('Utanför byn'), syns = !lista.includes(namn) && ute.includes(namn) && ute.includes(k.namn);
    // byn känner så många därifrån som grannbyn har: den som visats bort kommer igen (steg 14.2.6)
    k.folk = k.personer.length;
    const g2 = SIM.framling(s, { ja: true }, k.rad)!, samma = g2.name === namn && g2.id !== id && JSON.stringify(s.rels[nyckel(g2)]) === fore;
    const borta2 = !SIM.hemPerson(s, g2)?.rels;
    // hen får stanna: relationen följer med till bybon, med gåvorna åt rätt håll
    SIM.framlingBeslut(s, g2);
    const r2 = s.rels[SIM.relKey(g2.id, a.id)], gav = r2?.minns?.gav, stannar = g2.id > 0 && r2?.op === op && gav?.[a.id < g2.id ? 0 : 1] === 2 && gav[a.id < g2.id ? 1 : 0] === 1 && !k.personer.some(q => q.namn === namn);
    // rövaren
    const rs = createState(7, START), rk = SIM.klanerOf(rs)[0]!, ra = living(rs)[0]!;
    SIM.rovarnaKommer(rs, 1, true, rk.id);
    const rov = SIM.gasterNu(rs, 'rovare')[0]!, rnamn = rov.name;
    Object.assign(rov, { x: ra.x + 1, y: ra.y });
    SIM.converse(rs, ra, [rov]); const rop = rs.rels[SIM.relKey(rov.id, ra.id)].op;
    SIM.gastGar(rs, rov.id, true); rs.rovare = undefined;
    SIM.rovarnaKommer(rs, 1, true, rk.id);
    const rov2 = SIM.gasterNu(rs, 'rovare')[0]!, rovare = rov2.name === rnamn && rov2.id !== rov.id && rop !== 0 && rs.rels[SIM.relKey(rov2.id, ra.id)]?.op === rop;
    // handlaren: ett samtal och en affär ändrar samma tal, det som gillar räknar med
    SIM.skickaHandlare(s);
    const h = s.handlare!, H = SIM.hp(s, h); h.fas = 'vantar'; h.kvall = s.now + SIM.DAY;
    a.x = H.x + 0.5; a.y = H.y; a.task = { act: 'samtal', phase: 'do', tx: a.x, ty: a.y, until: s.now + SIM.HOUR, carry: 0, why: '' } as SIM.Task;
    const r = SIM.gastRel(s, h, a), g0 = SIM.gillar(s, h, a), op0 = r.op;
    SIM.pratMedHandlare(s, 1e6);
    const opPrat = r.op, prat = r.talks === 1 && opPrat !== op0 && s.rels[nyckel(H)] === r;
    SIM.affarMed(s, h, a);
    const byte = Math.abs(r.op - opPrat - SIM.GASTREL.byteOp) < 1e-9 && s.rels[nyckel(H)] === r && Math.abs(SIM.gillar(s, h, a) - g0 - (r.op - op0) / 100) < 1e-9;
    // en sparad by från före steget: handlarens gamla tal finns kvar, i byn och hemma
    const old = (ute: boolean) => {
      const c = JSON.parse(JSON.stringify(s)) as State, C = SIM.hp(c, c.handlare!), kp = SIM.hemPerson(c, C)!;
      delete c.rels[nyckel(H)]; c.v = 82;
      (kp as unknown as { rel: unknown }).rel = { [a.id]: { chem: 0.4, op: 33, irr: 0.2, n: 7, lurad: 1 } };
      if (ute) { c.people = c.people.filter(p => p.id !== C.id); c.handlare = undefined; }
      SIM.migrate(c);
      const x = ute ? kp.rels?.[a.id] : c.rels[nyckel(H)], y = kp.rel?.[a.id];
      return x?.chem === 0.4 && x.op === 33 && y?.irr === 0.2 && y.n === 7 && y.lurad === 1 && !('op' in y);
    };
    const gammal = old(false), gammalUte = old(true);
    return [
      [`främlingen ${namn} står i bybons lista, märkt gäst, medan hen är i byn`, markt],
      [`hen går hem, och relationen (${op.toFixed(1)}) sparas hos klanen`, hemma],
      ['medan hen är borta syns relationen under Utanför byn, med var hen bor', syns],
      ['hen kommer igen under ett nytt id med samma relation', samma],
      ['som då ligger bland de andra, inte kvar hos klanen', borta2],
      ['får hen stanna följer relationen med, med gåvorna åt rätt håll, och hen bor inte kvar i grannbyn', stannar],
      [`rövaren ${rnamn} kommer igen med samma relation (${rop.toFixed(1)})`, rovare],
      [`ett samtal med handlaren ändrar relationen (${op0.toFixed(2)} → ${opPrat.toFixed(2)})`, prat],
      [`och en affär ändrar samma tal (→ ${r.op.toFixed(2)}), som gör att hen gillar bybon mer eller mindre`, byte],
      ['en sparad by behåller handlarens gamla tal medan hen är i byn', gammal],
      ['och medan hen är hemma', gammalUte],
    ];
  },
};

SCENARIER.utanforlista = {
  text: 'Utanför byn visar det viktigaste hopfällt (steg 16.3.340, ui/flikar/person.ts): en bybo med fem gästrelationer av olika styrka ser antalet och de tre starkaste (de hen tycker mest och minst om), och ett tryck visar alla fem i ordning med var de bor. Den som inte har fler än tre ser alla direkt',
  kor: () => {
    utanWebblasare();
    const s = createState(6, START); setByn(s);
    const [a, b] = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    const rel = (op: number): SIM.Rel => ({ chem: 0, op, rom: 0, talks: 3, flags: 0 });
    // en gäst som är i byn nu, och fyra som är hemma i sina klaner; styrkan följer inte klanernas ordning
    const g = SIM.framling(s, { ja: false })!; s.rels[SIM.relKey(g.id, a.id)] = rel(20);
    const alla = SIM.klanerOf(s).flatMap(k => k.personer.map(q => ({ q, k: k.namn })));
    const olika = alla.filter(x => x.q.namn !== g.name && alla.filter(y => y.q.namn === x.q.namn).length === 1);
    const hemma = [olika[0], olika[1], olika[olika.length - 2], olika[olika.length - 1]], op = [5, -60, 80, -35];
    hemma.forEach((x, i) => { (x.q.rels ??= {})[a.id] = rel(op[i]); if (i < 2) x.q.rels[b.id] = rel(op[i]); });
    const ordning = [hemma[2], hemma[1], hemma[3], { q: { namn: g.name }, k: SIM.klanById(s, g.gast!.klan)!.namn }, hemma[0]]; // 80, −60, −35, 20, 5
    // raderna i delen, som namn och klan
    const del = (p: Person) => {
      ui.selected = p.id; ui.personDel = 'rel';
      const h = person.html(), i = h.indexOf('Utanför byn'), d = h.slice(i, h.indexOf('</ul>', i));
      return { antal: +(/^Utanför byn \((\d+)\)/.exec(d)?.[1] ?? 0), klick: h.includes(`data-hjalp="utanfor-${p.id}"`), rader: d.split('<li').slice(1).map(r => ({ namn: ordning.find(x => r.includes(`>${x.q.namn}<`))?.q.namn, bor: ordning.some(x => r.includes(`>${x.q.namn}<`) && r.includes(`>${x.k}<`)) })) };
    };
    const lika = (r: { namn?: string }[], n: number) => r.length === n && r.every((x, i) => x.namn === ordning[i].q.namn);
    const tryck = () => hjalpKlick({ closest: () => ({ dataset: { hjalp: `utanfor-${a.id}` } }) } as unknown as HTMLElement);
    const stangd = del(a); tryck();
    const oppen = del(a); tryck();
    const igen = del(a), fa = del(b);
    return [
      [`rubriken visar antalet (${stangd.antal})`, stangd.antal === 5 && oppen.antal === 5],
      [`hopfälld visar den de tre starkaste, åt båda hållen (${stangd.rader.map(x => x.namn).join(', ')})`, stangd.klick && lika(stangd.rader, 3)],
      [`utfälld visar den alla fem i ordning (${oppen.rader.map(x => x.namn).join(', ')})`, lika(oppen.rader, 5)],
      ['med var var och en bor', oppen.rader.every(x => x.bor)],
      ['ett tryck till fäller ihop den igen', lika(igen.rader, 3)],
      [`den som bara känner två ser båda, och har inget att fälla ut (${fa.antal})`, fa.antal === 2 && !fa.klick && fa.rader.length === 2 && fa.rader[0].namn === ordning[1].q.namn],
    ];
  },
};

SCENARIER.filtar = {
  text: 'Filtarna mitt emot varandra (steg 4.5.4.13, byte.ts och handel.ts): den som byter, också en bybo som handlar med handlaren, lägger ut sin egen filt mitt emot den andras, och plockar ihop den när bytet är klart eller hen gått. Trycker man på en filt visas en enkel lista med vad som ligger på den och vems den är; två filtar mitt emot varandra visas alltid som en ruta, vilken av dem man än trycker på: vad var och en erbjuder och priserna i silver.',
  kor: () => {
    utanWebblasare();
    const s = createState(6, START);
    rikBy(s); setByn(s); tandEld(s); setAmount(s, 'ved', 40); setAmount(s, 'grenar', 30); setAmount(s, 'torrgras', 30); /* (ingen fara går före handeln) */ SIM.handlarFram(s, (SIM.handlarKlan(s) ?? SIM.handlarKlan(s, true))!.klan.rad!);
    for (let i = 0; i < 40 && s.handlare?.fas !== 'handlar'; i++) { step(s, BEAT); utanVantan(s); }
    const h = s.handlare!, hf = s.filtar?.find(f => f.handlare === h.id);
    // byn handlar först: den som handlar för byn lägger ut byns saker mitt emot handlaren när de förhandlar
    const forByn = living(s).find(p => !!SIM.handlaVal(s, p));
    if (forByn) helAffar(s, forByn, false, 'bud');
    const mot = hf && SIM.filtMot(s, hf);
    const motBy = !!forByn && !!mot && mot.vem === forByn.id && !!mot.byn && mot.par === hf!.par && mot.varor.length > 0 && Math.abs(mot.y - hf!.y - SIM.FILT_MOT) < 1e-9;
    // rutan: samma byte vilken filt man än trycker på
    ui.nu = s.now;
    ui.filtAt = { x: hf?.x ?? 0, y: hf?.y ?? 0 }; const r1 = filtFlik.html();
    ui.filtAt = { x: mot?.x ?? 0, y: mot?.y ?? 0 }; const r2 = filtFlik.html();
    const ruta = r1 === r2 && r1.includes('Bytet') && r1.includes('filtpar') && r1.includes(SIM.hp(s, h).name) && !!forByn && r1.includes(forByn.name) && r1.includes('för byn') && /silver/.test(r1) && r1.includes('Värt');
    // när bytet är klart plockas bybons filt ihop
    if (forByn) helAffar(s, forByn);
    for (let i = 0; i < 3; i++) step(s, BEAT);
    const ihop = !!hf && !(s.filtar ?? []).some(f => f.par === hf.par && f.handlare === undefined && f.vem === forByn?.id && f.byn);
    // ett byte mellan två bybor: två filtar med samma par, och en filt ensam (den andra hopplockad) visar en enkel lista
    const t = createState(6, START);
    rikBy(t); tomtForrad(t); t.ting = []; setByn(t);
    const [a, b] = treVuxna(t, 1, q => { q.warm = 1; q.pot.empati = 10; q.habit = {}; });
    korgbyte(t, a, b);
    const bytte = askForTool(t, a, b) === 'byte';
    const [f1, f2] = t.filtar ?? [];
    const par = bytte && t.filtar?.length === 2 && f1.par === f2.par && f1.vem !== f2.vem && Math.abs(Math.abs(f1.y - f2.y) - SIM.FILT_MOT) < 1e-9;
    ui.nu = t.now; ui.filtAt = { x: f1.x, y: f1.y };
    const parRuta = filtFlik.html();
    t.filtar = [f1]; f1.par = undefined;
    const ensam = filtFlik.html();
    const lista = !parRuta.includes('Filten<') && parRuta.includes('Bytet') && parRuta.includes(a.name) && parRuta.includes(b.name)
      && ensam.includes('>Filten</h2>') && !ensam.includes('Värt') && ensam.includes(byId(t, f1.vem!)!.name);
    return [
      ['handlaren har sin filt ute', !!hf && hf.vem === h.id && hf.par !== undefined],
      [`den som handlar för byn (${forByn?.name ?? 'ingen'}) lägger ut byns saker på en filt mitt emot handlarens`, motBy],
      ['trycker man på någon av de två filtarna visas samma ruta: båda sidorna och priserna i silver', ruta],
      ['bybons filt plockas ihop när bytet är klart', ihop],
      ['ett stort byte mellan två bybor: var sin filt mitt emot varandra', par],
      ['två filtar visas som ett byte med båda namnen; en filt ensam som en enkel lista med vems den är', lista],
    ];
  },
};

SCENARIER.filtfri = {
  text: 'Platsen för handeln (steg 4.5.7.1 och 4.5.7.3, handel.ts och byte.ts): filtarna ligger med ungefär en ruta fritt mellan sig, och var och en står bakom sin egen filt, på den sida som är längst från den andra. Filtarna och platserna där de står ligger på fri mark: ingen byggnad, station, möbel, lagerplats, hög eller fält.',
  kor: () => {
    utanWebblasare();
    const s = createState(6, START);
    rikBy(s); setByn(s); tandEld(s); setAmount(s, 'ved', 40); setAmount(s, 'grenar', 30); setAmount(s, 'torrgras', 30); /* (ingen fara går före handeln) */ SIM.handlarFram(s, (SIM.handlarKlan(s) ?? SIM.handlarKlan(s, true))!.klan.rad!);
    for (let i = 0; i < 40 && s.handlare?.fas !== 'handlar'; i++) { step(s, BEAT); utanVantan(s); }
    const h = s.handlare!, hf = s.filtar?.find(f => f.handlare === h.id);
    const forByn = living(s).find(p => !!SIM.handlaVal(s, p));
    if (forByn) helAffar(s, forByn, false, 'bud');
    const mot = hf && SIM.filtMot(s, hf);
    const isar = !!hf && !!mot && mot.y - hf.y >= 2.3;
    const bakom = !!hf && !!mot && !!forByn && SIM.hp(s, h).y < hf.y && forByn.task!.ty > mot.y && Math.abs(forByn.task!.ty - SIM.bakomFilt(s, mot).y) < 1e-9;
    const fri = !!hf && !!mot && [hf, mot].every(f => [-1, 0, 1].every(dx => SIM.ledig(s, Math.floor(f.x) + dx, Math.floor(f.y))));
    const z = SIM.zonesOf(s)[0], inteLager = !!z && !SIM.handelFri(s, z.x + 1, z.y - 1);
    return [
      [`filtarna ligger ${mot && hf ? (mot.y - hf.y).toFixed(1) : '?'} rutor isär, mitt till mitt (ungefär en ruta fritt mellan dem)`, isar],
      [`handlaren står bakom sin filt och ${forByn?.name ?? 'ingen'} bakom byns filt, på var sin sida`, bakom],
      ['filtarna ligger på fri mark', fri],
      ['en plats där en lagerplats ligger är inte fri för handeln', inteLager],
    ];
  },
};

SCENARIER.overflod = {
  text: 'Byborna säljer sitt överflöd för silver (steg 4.5.4.14, handel.ts): den som har mycket mer av något än hen behöver går till handlaren för att sälja det mot silver, när handlaren vill ha det, också om hen inte vill köpa något. Silvret sparas till nästa handlare eller byte. Den som bara har lite över går inte.',
  kor: () => {
    const s = createState(6, START);
    rikBy(s); tandEld(s); setAmount(s, 'ved', 40); setAmount(s, 'grenar', 30); setAmount(s, 'torrgras', 30); /* (ingen fara går före handeln) */ SIM.handlarFram(s, vanligBy(s, (SIM.handlarKlan(s) ?? SIM.handlarKlan(s, true))!.klan.rad!));
    for (let i = 0; i < 40 && s.handlare?.fas !== 'handlar'; i++) { step(s, BEAT); utanVantan(s); }
    const h = s.handlare!, [a, b] = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    h.bynKlar = true; h.varor = []; SIM.sattAntal(h.varor, 'silver', 100);
    for (const p of living(s)) if (p.task?.act === 'handla') p.task = undefined;
    const k = 'skinn';
    SIM.put(s, k, 12, { [a.id]: 12 }); // a har mycket mer än hen behöver
    const fore = ownsAmount(s, a, k), silver0 = ownsAmount(s, a, 'silver'), vill = SIM.handlarVarde(s, h, k) > 0;
    const va = SIM.handlaVal(s, a);
    const vb = SIM.handlaVal(s, b);
    if (va) helAffar(s, a);
    const silver = ownsAmount(s, a, 'silver') - silver0, salt = fore - ownsAmount(s, a, k);
    const hanFick = h.varor.some(w => w.k === k);
    // handlaren vill inte ha det (ryggsäcken full): ingen går dit för att sälja
    const t = createState(6, START);
    rikBy(t); SIM.handlarFram(t, (SIM.handlarKlan(t) ?? SIM.handlarKlan(t, true))!.klan.rad!);
    for (let i = 0; i < 40 && t.handlare?.fas !== 'handlar'; i++) { step(t, BEAT); utanVantan(t); }
    const h2 = t.handlare!, [c] = living(t).filter(p => SIM.ageOf(p, t.now) >= SIM.ALDER.vuxen);
    h2.bynKlar = true; h2.varor = [{ k: 'sten', n: 999 }];
    SIM.put(t, k, 12, { [c.id]: 12 });
    const full = SIM.handlarVarde(t, h2, k) === 0 && !SIM.handlaVal(t, c);
    return [
      [`handlaren vill ha ${k}`, vill],
      [`den som har mycket över (${fore} ${k}) går till handlaren för att sälja, utan att vilja köpa något`, !!va && va.why.startsWith('Frågar vad')],
      [`hen säljer (${salt}) och får silver (${silver}), som hen äger efteråt`, salt >= 1 && silver >= 1 && hanFick && (s.stat?.saltOver ?? 0) >= 1],
      ['den som inte har något över går inte', !vb],
      ['när handlaren inte kan bära mer går ingen dit för att sälja', full],
    ];
  },
};

SCENARIER.handlarprat = {
  text: 'Småprat med handlaren (steg 4.5.4.15, handel.ts): medan handlaren är i byn småpratar byborna som är nära med hen, som med en bybo (samtalen, symbolen och pratbubblan), också de som inte handlar. Ingen kunskap byts och ingen annan relation ändras: samtalet påverkar humöret och relationen till handlaren, som ett småprat mellan två bybor (steg 16.3.339).',
  kor: () => {
    const s = createState(6, START);
    rikBy(s); tandEld(s); setAmount(s, 'ved', 40); setAmount(s, 'grenar', 30); setAmount(s, 'torrgras', 30); /* (ingen fara går före handeln) */ SIM.handlarFram(s, vanligBy(s, (SIM.handlarKlan(s) ?? SIM.handlarKlan(s, true))!.klan.rad!));
    for (let i = 0; i < 40 && s.handlare?.fas !== 'handlar'; i++) { step(s, BEAT); utanVantan(s); }
    const h = s.handlare!, [a, b] = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    const social = (p: Person, x: number, y: number) => { p.x = x; p.y = y; p.task = { act: 'samtal', phase: 'do', tx: x, ty: y, until: s.now + HOUR, carry: 0, dark: false, why: '' } as Task; };
    social(a, SIM.hp(s, h).x + 1, SIM.hp(s, h).y + 1); social(b, SIM.hp(s, h).x + 30, SIM.hp(s, h).y); // a är nära handlaren, b långt borta
    const medH = SIM.relKey(h.id, a.id), rel = SIM.gastRel(s, h, a), op0 = rel.op, prat0 = rel.talks, andra = () => JSON.stringify(Object.entries(s.rels).filter(([k]) => k !== medH)), rels = andra(), kan = JSON.stringify(a.tek ?? null), skill = JSON.stringify(a.skill);
    const ev: SIM.TalkEvent[] = [];
    SIM.pratMedHandlare(s, SIM.HANDEL.pratSek * 2, ev); // så lång tid att hen säkert pratar
    const tanke = a.thoughts.some(x => x.text.includes(SIM.hp(s, h).name) && x.text.startsWith('Småprat')), ingenB = !b.thoughts.some(x => x.text.includes(SIM.hp(s, h).name));
    const handelse = ev.some(e => e.a === a.id && e.b === h.id && e.kind === 'småprat') && !ev.some(e => e.a === b.id);
    const mott = rel.op !== op0 && rel.talks === prat0 + 1 && s.rels[medH] === rel;
    const bara = andra() === rels && JSON.stringify(a.tek ?? null) === kan && JSON.stringify(a.skill) === skill;
    // medan någon handlar pratar varken hen eller handlaren med någon annan; den som står i kö får prata (steg 4.5.7.5)
    const c = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen)[2];
    h.affar = { vem: b.id, namn: b.name, fas: 'bud', kop: [], bud: [], hamta: [], framme: [], nej: 0, f: SIM.HANDEL.forstaBud, t: s.now };
    b.x = SIM.hp(s, h).x + 1; b.y = SIM.hp(s, h).y + 2; b.task = { act: 'handla', phase: 'do', tx: b.x, ty: b.y, until: s.now + HOUR, carry: 0, ref: h.id, dark: false, why: '' } as Task;
    c.x = SIM.hp(s, h).x + 1; c.y = SIM.hp(s, h).y + 3; c.task = { act: 'koa', phase: 'do', tx: c.x, ty: c.y, until: s.now + HOUR, carry: 0, ref: h.id, dark: false, why: '' } as Task;
    const ev2: SIM.TalkEvent[] = [];
    SIM.pratMedHandlare(s, SIM.HANDEL.pratSek * 2, ev2);
    const tyst = !ev2.length && !SIM.isSocial(b) && SIM.isSocial(c);
    delete h.affar; b.task = undefined; c.task = undefined;
    // i spelet: medan handlaren är kvar pratar någon med hen
    // det är slumpen om någon står nära just när hen är ledig: några byar
    let t = createState(6, START);
    for (const seed of [6, 7, 8, 9]) {
      t = createState(seed, START);
      rikBy(t); SIM.handlarFram(t, (SIM.handlarKlan(t) ?? SIM.handlarKlan(t, true))!.klan.rad!);
      for (let i = 0; i < 24 * 12 && !(t.stat?.handlarPrat); i++) { step(t, BEAT); utanVantan(t); }
      if (t.stat?.handlarPrat) break;
    }
    return [
      ['den som sitter vid elden nära handlaren småpratar med hen och får en tanke om det', tanke],
      ['samtalet blir ett småprat med handlaren (bubblan), den som är långt borta pratar inte', handelse && ingenB],
      ['ingen kunskap, färdighet eller annan relation ändras', bara],
      [`relationen till handlaren ändras av pratet (${op0.toFixed(1)} till ${rel.op.toFixed(1)})`, mott],
      ['medan någon handlar pratar varken hen eller handlaren med någon annan, men den som står i kö får prata', tyst],
      [`i spelet småpratar byborna med handlaren medan hen är i byn (${t.stat?.handlarPrat ?? 0} gånger)`, (t.stat?.handlarPrat ?? 0) > 0],
    ];
  },
};

SCENARIER.kopta = {
  text: 'Köpta redskap (steg 4.5.4.16, handel.ts, behov.ts, redskap.ts): finns inget redskap av ett slag i byn som ett arbete inte går utan (yxan för att fälla träd), vill byborna köpa ett av handlaren, också om de inte arbetar med det. Den som köpt det kan använda det men inte göra ett förrän byn kan tekniken, och kommer en fast bit närmare tekniken, en gång. Handlarens sort följer byns rikedom, inte byns tekniker, och hen har bara varor som sorten kan ha.',
  kor: () => {
    const s = createState(6, START);
    rikBy(s); tandEld(s); setAmount(s, 'ved', 40); setAmount(s, 'grenar', 30); setAmount(s, 'torrgras', 30); /* (ingen fara går före handeln) */ SIM.handlarFram(s, vanligBy(s, (SIM.handlarKlan(s) ?? SIM.handlarKlan(s, true))!.klan.rad!));
    for (let i = 0; i < 40 && s.handlare?.fas !== 'handlar'; i++) { step(s, BEAT); utanVantan(s); }
    const h = s.handlare!, [a, b] = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    const sort = !!h.sort && h.varor.every(w => SIM.arPengar(w.k) || SIM.HANDLARVAROR.some(v => v.k === w.k)); // (silvret ligger bland varorna, steg 16.3.121) // (sorten följer byns rikedom)
    h.bynKlar = true; SIM.sattAntal(h.varor, 'silver', 0);
    s.ting = tingOf(s).filter(q => q.k !== 'yxa' && q.k !== 'kniv'); // byn har ingen yxa eller kniv och kan inte göra dem
    for (const p of living(s)) { if (p.task?.act === 'handla') p.task = undefined; p.tek = { ...p.tek, yxa: 0, kniv: 0 }; p.hopp = undefined; }
    const saknar = SIM.behovAv(s, a, 'yxa') === SIM.DELA.saknar;
    h.varor = [{ k: 'yxa', n: 1, q: 1 }, { k: 'kniv', n: 1, q: 1 }];
    SIM.put(s, 'silver', 300, { [a.id]: 300 });
    const va = helAffar(s, a).forsta;
    const har = (p: Person, k: string) => tingOf(s).some(q => q.agare === p.id && q.k === k);
    const kopte = har(a, 'yxa'), kniv = har(a, 'kniv');
    const hopp = (a.tek?.yxa ?? 0), kan = SIM.knows(a, 'yxa'), gora = SIM.canMake(s, a, 'yxa');
    // det köpta används: den som äger kniven kan slakta (utan att kunna göra en kniv), den andra inte
    const art = SIM.DJURARTER.find(d => d.kniv)!;
    SIM.put(s, art.sak, art.mat * 3, { [a.id]: art.mat * 3 });
    const slakt = !kniv || SIM.canProcess(s, a, art) || !SIM.kanGoras(s, art.act, a), inteB = !SIM.canProcess(s, b, art);
    // en till yxa ger ingen ny knuff mot tekniken
    h.varor = [{ k: 'yxa', n: 1, q: 1 }]; SIM.put(s, 'silver', 60, { [b.id]: 60 });
    const bytt = (s.stat?.redskapHopp ?? 0), vb = helAffar(s, b).forsta;
    const ingenNy = !vb && (s.stat?.redskapHopp ?? 0) === bytt;
    return [
      [`handlaren har en sort och varor ur registret`, sort],
      ['finns ingen yxa i byn saknar man en, också den som inte fäller träd', saknar],
      [`den som saknar en yxa går till handlaren och köper den (${va?.why ?? 'gick inte'})`, kopte],
      [`hen kommer en fast bit närmare tekniken (${hopp.toFixed(2)}), men kan inte göra en yxa`, Math.abs(hopp - SIM.HANDEL.redskapHopp) < 1e-9 && !kan && !gora && (a.hopp ?? []).includes('yxa')],
      [`den som köpt en kniv kan slakta med den, den som inte äger någon kan inte`, kniv && slakt && inteB],
      ['när byn redan har en yxa vill ingen köpa en till för att den saknas, och ingen ny knuff ges', ingenNy],
    ];
  },
};

SCENARIER.handslag = {
  text: 'Bytet syns och minns (steg 4.5.4.17, byte.ts, ui/handel.ts, ui/flikar/filt.ts): när ett byte är godkänt syns ett handslag över båda i några sekunder, sakerna går från den ena filten till den andra och filtarna plockas ihop strax efter. Bytet minns med raden i loggen, hos byborna som var med och hos handlaren: vem, vad var och en gav och priserna i silver. Ett tryck på handslaget vid raden eller bland en persons byten visar hela bytet som rutan på filten.',
  kor: () => {
    utanWebblasare();
    // ett stort byte mellan två bybor
    const t = createState(6, START);
    rikBy(t); tomtForrad(t); t.ting = []; setByn(t);
    const [a, b] = treVuxna(t, 1, q => { q.warm = 1; q.pot.empati = 10; q.habit = {}; });
    korgbyte(t, a, b);
    const bytte = askForTool(t, a, b) === 'byte';
    const e = t.log.slice().reverse().find(l => SIM.radByte(t, l)), m = e && SIM.radByte(t, e);
    const hel = (v: SIM.ByteVara[]) => v.length > 0 && v.every(w => Number.isInteger(w.n) && w.n >= 1 && Number.isInteger(w.p) && w.p >= 1);
    const minns = !!m && [m.a, m.b].sort().join() === [a.id, b.id].sort().join() && hel(m.ag) && hel(m.bg) && !!m.fa && !!m.fb
      && !!a.byten?.some(x => x.nr === m.nr) && !!b.byten?.some(x => x.nr === m.nr);
    const [f1] = t.filtar ?? [];
    const kort = !!f1 && f1.byt === t.now && f1.slut - t.now === (SIM.BYTE.handslagSek + SIM.BYTE.flyttSek) * SIM.SEC + SIM.BYTE.packaMin * SIM.MIN;
    // gränssnittet: handslaget vid raden i loggen och bland personens byten, och rutan med hela bytet
    ui.nu = t.now; ui.selected = a.id; ui.personDel = 'hand'; // bytena står under Händelser (steg 11.1.45)
    const rad = !!e && linkify(e).includes(`data-byte="${m?.nr}"`), sida = person.html(), visas = sida.includes('<h3>Byten</h3>') && sida.includes(`data-byte="${m?.nr}"`);
    const klickat = filtFlik.klick!({ closest: () => ({ dataset: { byte: String(m?.nr) } }) } as unknown as HTMLElement) && ui.byteNr === m?.nr && ui.tab === 'filt';
    const ruta = filtFlik.html(), helRuta = ruta.includes('>Bytet</h2>') && ruta.includes(a.name) && ruta.includes(b.name) && ruta.includes('Värt') && /silver/.test(ruta);
    ui.byteNr = -1;
    // filtarna plockas ihop strax efter
    for (let i = 0; i < 40 && (t.filtar?.length ?? 0) > 0; i++) { t.now += SIM.MIN; SIM.stadaByten(t); }
    const ihop = !(t.filtar?.length) && t.now - (e?.t ?? 0) <= (SIM.BYTE.packaMin + 1) * SIM.MIN + (SIM.BYTE.handslagSek + SIM.BYTE.flyttSek) * SIM.SEC;
    // ett byte med handlaren: sakerna går mellan hens filt och den som handlar, och hen minns bytet
    const s = createState(6, START);
    rikBy(s); tandEld(s); setAmount(s, 'ved', 40); setAmount(s, 'grenar', 30); setAmount(s, 'torrgras', 30); /* (ingen fara går före handeln) */ SIM.handlarFram(s, (SIM.handlarKlan(s) ?? SIM.handlarKlan(s, true))!.klan.rad!);
    for (let i = 0; i < 40 && s.handlare?.fas !== 'handlar'; i++) { step(s, BEAT); utanVantan(s); }
    const h = s.handlare!, [c] = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    h.bynKlar = true; h.varor = []; SIM.sattAntal(h.varor, 'silver', 100);
    for (const p of living(s)) if (p.task?.act === 'handla') p.task = undefined;
    SIM.put(s, 'skinn', 12, { [c.id]: 12 });
    helAffar(s, c);
    const hm = s.log.slice().reverse().map(l => SIM.radByte(s, l)).find(Boolean), hf = s.filtar?.find(f => f.handlare === h.id);
    const hand = !!hm && hm.a === c.id && hm.b === h.id && !!hf && hm.fb?.x === hf.x && hm.fb?.y === hf.y && h.bytt?.at(-1)?.m?.nr === hm.nr
      && hm.bg.every(w => w.k === 'silver' && w.p === 1) && hel(hm.ag) && !!c.byten?.some(x => x.nr === hm.nr);
    return [
      [`ett stort byte mellan två bybor blir av`, bytte],
      ['bytet minns med raden i loggen och hos båda: vem, vad var och en gav och priserna i hela silver', minns],
      ['filtarna ligger bara medan handslaget syns, sakerna går över och strax efter', kort],
      ['raden i loggen och personens byten har handslaget, som öppnar bytet', rad && visas && klickat],
      ['rutan visar hela bytet: båda namnen, vad var och en gav, priserna i silver och vad det är värt', helRuta],
      ['filtarna plockas ihop strax efter bytet', ihop],
      ['ett byte med handlaren går mellan hens filt och den som handlar, med hens priser, och hen och bybon minns det', hand],
    ];
  },
};

SCENARIER.grannklaner = {
  text: 'Grannklanerna (steg 4.4.3, klaner.ts): en ny by har grannar, byarna i dess grannät i världen (steg 11.2.15), med namn, folk, styrka, resurser, inställning till byn och namngivna personer, och i en sparad by från före v531 blir grannklanerna byar i världen med allt de visste. Klanerna växer och krymper en gång om dygnet (ett år i spelet), och inställningen glöms mot det neutrala. Handlaren kommer från en klan som inte tycker illa om byn; en fientlig klan skickar ingen. Ett byte med handlaren gör klanen vänligare, och märker hen att byn lurat hen blir den mindre vänlig.',
  kor: () => {
    const s = createState(6, START), k = SIM.klanerOf(s);
    const huvud = s.varld!.platser!.find(p => p.by === s.varld!.huvud)!;
    const finns = k.length > 0 && k.length === huvud.grannar!.length && k.every(c => c.folk > 0 && c.styrka > 0 && c.personer.some(p => p.roll === 'hovding'));
    const unika = new Set(k.map(c => c.namn)).size === k.length;
    const g = cloneState(s); g.klaner = SIM.klanerOf(g).map(c => ({ ...c, rad: undefined, dygn: undefined, sallsynt: undefined, hem: 'kusten i söder' })); delete g.varld; g.v = 55; SIM.migrate(g);
    const migr = !g.klaner && SIM.klanerOf(g).length === k.length && SIM.klanerOf(g).every((c, i) => c.namn === k[i].namn && c.rad !== undefined && c.dygn !== undefined);
    // alla tycker illa om byn: ingen handlare
    const f = cloneState(s); rikBy(f);
    for (const c of SIM.klanerOf(f)) c.inst = -80;
    const fv = f.varld!, fh = fv.rader!.find(r => r.nr === fv.huvud)!;
    const ingen = SIM.klanerOf(f).every(c => { const r = fv.rader!.find(x => x.nr === c.rad); return !r || !SIM.fardAffar(SIM.byCtx(f, fv, r, fh)); }); // (steg 11.6.8: byn skickar ingen handlare)
    // en klan är vänlig: handlaren kommer därifrån
    rikBy(s); k[0].inst = 40; for (const c of k.slice(1)) c.inst = -80;
    SIM.handlarFram(s, k[0].rad!);
    for (let i = 0; i < 40 && s.handlare?.fas !== 'handlar'; i++) { step(s, BEAT); utanVantan(s); }
    const h = s.handlare, fran = !!h && SIM.hp(s, h).gast!.klan === k[0].id && SIM.hp(s, h).gast!.hem! === k[0].hem && k[0].personer.some(p => p.roll === 'handlare' && p.namn === SIM.hp(s, h).name);
    // ett byte gör klanen vänligare, en upptäckt lurendrejeri mindre vänlig
    const [a] = living(s), pa = { id: a.id, namn: a.name, x: a.x, y: a.y, varde: () => 0, over: () => [] } as SIM.Part;
    const ph = { ...pa, id: h?.id ?? -1, namn: h ? SIM.hp(s, h).name : '' } as SIM.Part;
    const i0 = k[0].inst;
    for (const fn of SIM.vidByte) fn(s, pa, ph, [], [], { nr: 0, t: s.now, a: pa.id, an: pa.namn, b: ph.id, bn: ph.namn, ag: [], bg: [] });
    const vanligare = k[0].inst === i0 + SIM.BYREL.handel;
    if (h) SIM.hp(s, h).skill.handel = 1000; // märker det säkert
    const i1 = k[0].inst;
    for (const fn of SIM.vidLura) fn(s, pa, ph, false);
    const lurad = k[0].inst === i1 - SIM.BYREL.lurad;
    // dygnen går: folket ändras, inställningen glöms
    const folk0 = k.map(c => c.folk).join(), inst0 = k[0].inst;
    for (let d = 0; d < 3; d++) { s.now += SIM.DAY; SIM.varldSteg(s); } // folket räknar raden i världen (steg 11.3.2)
    const andras = k.map(c => c.folk).join() !== folk0;
    const glomt = Math.abs(k[0].inst) < Math.abs(inst0);
    const instOrd = SIM.instText(60) === 'vänner' && SIM.instText(-80) === 'fientliga';
    // priserna (steg 10.5.14, från steg 11.6.3 radens priser): det sällsynta dyrare, handeln flyttar priset och dygnen för det tillbaka
    const pr = createState(6, START), pk = SIM.klanerOf(pr), pr0 = pk[0], prRad = SIM.radNr(pr.varld!, pr0.rad)!;
    const start = pk.every(c => { const r = SIM.radNr(pr.varld!, c.rad)!; return c.sallsynt!.every(j => !SIM.gruppAv(j) || SIM.radSakPaslag(pr, r, j) === 1 + SIM.RADPRIS.sallsynt); });
    const dygn = (v: State, n: number) => { for (let d = 0; d < n; d++) { v.now += SIM.DAY; SIM.radPrisGlom(v, v.varld!); } };
    const sald = cloneState(pr), sk = SIM.klanerOf(sald)[0], skRad = SIM.radNr(sald.varld!, sk.rad)!;
    const fore = SIM.radSakPaslag(sald, skRad, 'rep');
    SIM.prisAndras(sald, sk, 'rep', 20, -1); const sankt = fore - SIM.radSakPaslag(sald, skRad, 'rep');
    dygn(sald, 60);
    const kvar = SIM.radSakPaslag(sald, skRad, 'rep') - fore;
    let inom = true;
    for (const c of pk) for (const j of SIM.sakerMedPris()) { const v = SIM.klanPris(pr, c, j); if (v < SIM.PRIS.min - 1e-9 || v > SIM.PRIS.max + 1e-9) inom = false; }
    const avv = SIM.klanPris(pr, pr0, 'yxa') - SIM.radPaslag(pr, prRad, 'yxa');
    const a1 = createState(9, START), a2 = createState(9, START); dygn(a1, 5); dygn(a2, 5);
    const samma = JSON.stringify(SIM.klanerOf(a1).map(c => SIM.sakerMedPris().map(j => SIM.klanPris(a1, c, j)))) === JSON.stringify(SIM.klanerOf(a2).map(c => SIM.sakerMedPris().map(j => SIM.klanPris(a2, c, j))));
    let dyrt = false;
    if (h) {
      const hk = SIM.klanById(s, SIM.hp(s, h).gast!.klan)!;
      SIM.sattKlanPris(s, hk, { korg: 1 }); const kop1 = SIM.handlarVarde(s, h, 'korg');
      SIM.sattKlanPris(s, hk, { korg: 2 }); const kop2 = SIM.handlarVarde(s, h, 'korg');
      h.varor.push({ k: 'korg', n: 1 }); const salj2 = SIM.handlarGer(s, h, 'korg'); SIM.sattKlanPris(s, hk, { korg: 1 }); const salj1 = SIM.handlarGer(s, h, 'korg');
      h.varor.pop();
      dyrt = kop1 > 0 && Math.abs(kop2 - 2 * kop1) < 1e-9 && Math.abs(salj2 - 2 * salj1) < 1e-9;
    }
    // en sparad by från före v532 med slumpade priser: de tas bort, och priset är radens
    const u = cloneState(a1); for (const c of SIM.klanerOf(u)) c.pris = { yxa: 2 }; u.v = 56; SIM.migrate(u);
    const utan = SIM.klanerOf(u).every(c => !c.pris && SIM.klanPris(u, c, 'yxa') === SIM.klanPris(a1, SIM.klanById(a1, c.id), 'yxa'));
    // fliken Omvärlden (steg 11.1.39): hållningen som en stapel från mitten (rost åt det fientliga hållet), rikedomen med vågens
    // symbol och en ?-knapp som förklarar hållningen
    utanWebblasare();
    const fl = createState(6, START), fk = SIM.klanerOf(fl);
    fk[0].inst = -60; fk[1].inst = 40;
    setByn(fl); ui.omvDel = 'grannar';
    const stangd = grannarFlik.html();
    hjalpKlick({ closest: () => ({ dataset: { hjalp: 'omvarlden' } }) } as unknown as HTMLElement);
    const oppen = grannarFlik.html();
    hjalpKlick({ closest: () => ({ dataset: { hjalp: 'omvarlden' } }) } as unknown as HTMLElement);
    const staplar = (stangd.match(/class="sbar hall neg"><span style="left:20%;width:30%"/g) ?? []).length === 1 && (stangd.match(/class="sbar hall"><span style="left:50%;width:20%"/g) ?? []).length === 1;
    const vag = (stangd.match(/sym_vag|⚖/g) ?? []).length >= fk.length;
    const knapp = /data-hjalp="omvarlden"/.test(stangd) && !/Vakten håller sig vaken/.test(stangd) && /Vakten håller sig vaken/.test(oppen) && /fientligare/.test(oppen);
    // Handlarna, Räderna och Försvaret (steg 11.1.40): rubriken över räknarna, länkarna till krönikan och vaktraderna
    fl.handlarNr = 2; fl.rovarNr = 1; { const fv = fl.varld!, kr = SIM.klanerOf(fl)[0].rad!; (fv.farder ??= []).push({ id: 999, fran: kr, till: fv.huvud!, g: 'mat', n: 0, t0: fl.now, t1: fl.now + 2 * SIM.DAY, handlare: true }); }
    ui.omvDel = 'handlare'; const hH = grannarFlik.html(); ui.omvDel = 'rader'; const rH = grannarFlik.html(); ui.omvDel = 'forsvar'; const fH = grannarFlik.html(); ui.omvDel = 'grannar';
    const omv40 = /<h4>Sedan byn grundades<\/h4>/.test(hH) && /En handlare från .* är på väg, framme om ungefär två år/.test(hH) && /data-kkat-lank="grannar">Bytena i krönikan</.test(hH)
      && /Rövare som kommit/.test(rH) && /data-kkat-lank="strid">Striderna i krönikan</.test(rH) && /Vaktar nu/.test(fH);
    const forkl = /title="Hur de ser på byn: fientliga \(-60 av −100 till 100\)\. De skickar ingen handlare"/.test(stangd);
    return [
      [`hållningen ritas som en stapel från mitten, åt vänster när klanen är fientlig och åt höger när den är vänlig`, staplar],
      ['klanens rikedom har vågens symbol, som byns', vag],
      ['Omvärlden har en ?-knapp som säger vad hållningen är, vad som ändrar den och vad vakten gör', knapp],
      ['raden om hållningen förklaras vid ett tryck, också att en fientlig klan inte skickar handlare', forkl],
      ['namnen i Försvaret står i en rad som bryts mellan namnen (dd.rader med div; steg 16.1.21)', /<dt>Vaktar nu<\/dt><dd class="rader">/.test(fH) && !/<\/a>, <a/.test(fH)],
      ['Handlarna, Räderna och Försvaret: rubriken Sedan byn grundades, nästa handlare om ungefär N år, Rövare som kommit och Vaktar nu, och länkarna till krönikan (steg 11.1.40)', omv40],
      [`varje roll i KLAN_ROLLER har en symbol som finns, också barnen (steg 16.1.38; ${Object.entries(SIM.KLAN_ROLLER).map(([r, d]) => `${r} ${d.ikon}`).join(', ')})`, Object.values(SIM.KLAN_ROLLER).every(d => !!d.ikon && hasIcon(d.ikon))],
      [`en ny by har ${k.length} grannar, byarna i grannätet, med folk, styrka och en hövding`, finns],
      ['klanerna har olika namn', unika],
      ['i en sparad by från före v531 blir grannklanerna byar i världen, med samma namn', migr],
      ['en klan som tycker illa om byn skickar ingen handlare', ingen],
      ['handlaren kommer från en vänlig klan och är en av dess namngivna personer', fran],
      ['ett byte med handlaren gör klanen vänligare', vanligare],
      ['märker handlaren att byn lurat hen blir klanen mindre vänlig', lurad],
      ['klanerna växer eller krymper med dygnen', andras],
      ['inställningen glöms mot det neutrala', glomt],
      ['inställningen har ord (vänner … fientliga)', instOrd],
      ['det som är sällsynt på grannbyns mark har ett högre eget påslag', start],
      [`priserna håller sig inom gränserna, och grannbyns pris är radens (${avv.toFixed(3)})`, inom && Math.abs(avv) < 1e-9],
      [`en försäljning värd 20 silver sänker repets påslag ${sankt.toFixed(2)}, och efter 60 dygn är ${kvar.toFixed(3)} kvar`, Math.abs(sankt - 0.2) < 1e-6 && Math.abs(kvar) < 0.01],
      ['samma frö ger samma priser', samma],
      ['handlaren betalar mer för och tar mer betalt för det som är dyrt hos hens klan', dyrt],
      ['en sparad by med de slumpade priserna laddas, och priset är radens', utan],
    ];
  },
};

SCENARIER.vaktadeinatt = {
  lang: true,
  text: 'Steg 16.3.329: Försvaret i Omvärlden visar vilka som vaktade i natt. Personen sparar när hen senast stod på post (vaktT i vaktSteg), och raden “Vaktade i natt” har dem vars senaste vakt var under den senaste natten, också den som gått in för att hen frös. Nästa natt är det den nattens vakter',
  kor: () => {
    const s = createState(5, START); klockan(s, 23); setFood(s, 3000); tandOchFlinta(s); SIM.setAmount(s, 'ved', 60);
    while (living(s).length < 8) nyInvanare(s, living(s).length % 2 ? 'm' : 'k', 30);
    s.kal = SIM.nyKalender(s.now, SIM.HOST); s.vargar = undefined; s.rovarVila = undefined;
    for (const x of living(s)) Object.assign(x, { health: 1, sjuk: undefined, skador: [], hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, varsel: undefined, task: undefined });
    // två går vakt, och den ena fryser: hen lämnar passet i förtid. De andra vilar tills de väljer själva
    const e = SIM.eldPlats(s), [kall, varm] = living(s);
    [kall, varm].forEach((p, i) => {
      Object.assign(p, { x: e.x + 1.5, y: e.y + 0.5 + i });
      p.task = { act: 'vakt', phase: 'do', tx: p.x, ty: p.y, until: s.now + 8 * HOUR, carry: 0, dark: true, why: 'Håller vakt i natt' } as Task;
    });
    kall.warm = SIM.KROPP.kallt - 0.03;
    for (const q of living(s)) if (q !== kall && q !== varm) q.task = { act: 'vila', phase: 'do', tx: q.x, ty: q.y, until: s.now + (10 + q.id % 8 * 5) * SIM.MIN, carry: 0, dark: true, paus: true, why: 'Mörkt, vilar' } as Task;
    utanWebblasare();
    // raden i fliken: de som står med länk efter rubriken
    const rad = (rubrik: string) => { setByn(s); const forr = ui.omvDel; ui.omvDel = 'forsvar'; const h = grannarFlik.html(); ui.omvDel = forr; const dd = h.split(`<dt>${rubrik}</dt>`)[1]?.split('</dd>')[0]; return dd === undefined ? undefined : [...dd.matchAll(/class="plink" data-id="(\d+)"/g)].map(m => +m[1]).sort((a, b) => a - b); };
    const ordning = () => { setByn(s); ui.omvDel = 'forsvar'; const h = grannarFlik.html(); ui.omvDel = 'grannar'; return h.indexOf('<dt>Vaktade i natt</dt>') >= 0 && h.indexOf('<dt>Vaktade i natt</dt>') < h.indexOf('<dt>Vaktar nu</dt>'); };
    // de som scenariot självt ser på post, vid sidan av personens fält
    let sedda = new Set<number>();
    const till = (t: number, varje?: () => void) => korTills(s, () => s.now >= t, 48 * 3600, () => { for (const q of living(s)) if (q.task?.act === 'vakt' && q.task.phase === 'do') sedda.add(q.id); varje?.(); });
    const lista = () => [...sedda].filter(id => s.people.some(p => p.id === id && SIM.alive(p))).sort((a, b) => a - b).join(), namn = (x?: number[]) => x?.map(id => SIM.byId(s, id)?.name).join(', ') || 'ingen';
    const start = s.now;
    let inne: { t: number; vaktade?: number[]; nu?: number[] } | undefined;
    till(start + 5 * HOUR, () => { if (!inne && kall.task && kall.task.act !== 'vakt') inne = { t: s.now, vaktade: rad('Vaktade i natt'), nu: rad('Vaktar nu') }; });
    till(start + 13 * HOUR); // klockan 12 dagen efter
    const mitt = { kl: SIM.hourOf(s.now), vaktade: rad('Vaktade i natt'), nu: rad('Vaktar nu'), sedda: lista(), ordn: ordning() };
    // nästa natt är de två straffade med skam och går inte vakt: andra gör det
    kall.skam = varm.skam = s.now + 2 * SIM.DAY;
    till(start + 19 * HOUR); // klockan 18, före natten: det är fortfarande förra nattens vakter
    const kvall = rad('Vaktade i natt'); sedda = new Set();
    till(start + 37 * HOUR); // klockan 12 dagen därpå
    const nasta = { vaktade: rad('Vaktade i natt'), sedda: lista() };
    const bada = (x?: number[]) => !!x && x.includes(kall.id) && x.includes(varm.id);
    return [
      [`${kall.name} fryser och går in efter ${inne ? ((inne.t - start) / HOUR).toFixed(1) : '–'} timmar, och står kvar under Vaktade i natt men inte under Vaktar nu`, !!inne && bada(inne.vaktade) && !inne.nu!.includes(kall.id) && inne.nu!.includes(varm.id)],
      [`klockan ${mitt.kl.toFixed(0)} dagen efter står båda under Vaktade i natt (${namn(mitt.vaktade)}) och ingen under Vaktar nu (${namn(mitt.nu)})`, Math.floor(mitt.kl) === 12 && bada(mitt.vaktade) && mitt.nu?.length === 0],
      ['raden har alla som stod på post den natten och inga andra, ovanför Vaktar nu', mitt.vaktade?.join() === mitt.sedda && mitt.ordn],
      ['raden är densamma på kvällen, tills nästa natt börjar', kvall?.join() === mitt.vaktade?.join()],
      [`nästa dygn är de borta, och de som vaktade då står där (${namn(nasta.vaktade)})`, !!nasta.vaktade?.length && !nasta.vaktade.includes(kall.id) && !nasta.vaktade.includes(varm.id) && nasta.vaktade.join() === nasta.sedda],
    ];
  },
};

SCENARIER.rovare = {
  text: 'Rövarflocken (steg 4.4.5, 10.1.9, rovare.ts, steg 11.6.20): världen skickar rövarna. Flocken kommer från en grannklan som inte tycker om byn och går in från kartans kant. Den som ser dem ropar, och byn skyddar sig: den som vet varnar först och väljer sedan sin roll. Ett tyst anfall (alla sover) plundrar förrådet osett; står de vuxna emot blir det en strid; står många fler emot flyr eller faller rövarna utan att ha tagit något, och de som flyr lämnar kartan. Testknappen skickar ett gäng som går som vanligt men väntar kortare.',
  kor: () => {
    const s = createState(6, START); klockan(s);
    // flocken kommer från den fientliga klanen
    const k0 = SIM.klanerOf(s)[0]; for (const c of SIM.klanerOf(s)) c.inst = 10; k0.inst = -60;
    const bas = cloneState(s);
    // testläget (steg 4.5.4.4, 10.1.16): knapparna skickar en liten, mellanstor eller stor flock, och en handlare, också när ingen klan tycker om byn.
    // Flocken kommer in från kanten som vilket gäng som helst, och bara väntan på rastplatsen är kortare. En rad i Händelser säger varifrån,
    // och den andra knapptryckningen ger ett skäl
    let tlRad = '', tlSkal = '';
    const tl = (['liten', 'mellan', 'stor'] as const).map(k => {
      const q = cloneState(bas); for (const p of living(q)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: q.now + 8 * HOUR, carry: 0 };
      const r = SIM.skickaRovare(q, SIM.ROVARFLOCK[k]), r2 = SIM.skickaRovare(q, 2);
      const rad = q.log.find(e => e.text.startsWith('Testläget:'))?.text ?? ''; tlRad = rad; tlSkal = r2.text;
      const f = q.rovare!, kant = f.x < 3 || f.y < 3 || f.x > SIM.W - 3 || f.y > SIM.H - 3; // (flockens plats är gängets mitt, steg 10.2.25)
      const ok = r.ok && f.test === true && kant && f.folk.length === SIM.ROVARFLOCK[k] && f.gor === 'kommer' && /kommer in från kartans kant \d+ rutor .+ om elden, rastar (en minut|\d+ minuter) utanför byn/.test(rad) && !r2.ok && !!r2.text && !!SIM.rovarHinder(q);
      // den når byn inom en timme: väntan är några minuter på rastplatsen (ROVARE.testVanta), sedan går de till förrådet
      const sek = korTills(q, () => !!f.anfaller, 3600);
      return ok && f.anfaller && sek < 1200 ? SIM.ROVARFLOCK[k] : 0;
    });
    const th = cloneState(bas); for (const c of SIM.klanerOf(th)) c.inst = -60;
    const th1 = SIM.skickaHandlare(th), th2 = SIM.skickaHandlare(th);
    const testHandlare = th1.ok && !!th.handlare && th.handlare.fas === 'kommer' && th.log.some(e => e.text.startsWith('Testläget: handlaren')) && !th2.ok && th2.text === SIM.handlarHinder(th);
    const k = cloneState(bas);
    SIM.rovarnaKommer(k, 4);
    const f = k.rovare!;
    const kommer = !!f && f.folk.length === 4 && f.klan === k0.id && f.gor === 'kommer' && !f.test && SIM.rovarna(k, f).every(x => x.name && SIM.gastTingOf(k, x).length > 0) && (f.x < 1 || f.y < 1 || f.x > SIM.W - 1 || f.y > SIM.H - 1);
    // vakten ser den, gissar och ropar; den som hör det varnar först och skyddar sig sedan
    const [a, b] = living(k).filter(p => SIM.ageOf(p, k.now) >= SIM.ALDER.vaktFran);
    a.x = f.x + (f.x < 1 ? 6 : f.x > SIM.W - 1 ? -6 : 0); a.y = f.y + (f.y < 1 ? 6 : f.y > SIM.H - 1 ? -6 : 0);
    b.x = a.x + 1; b.y = a.y;
    a.task = { act: 'vakt', phase: 'do', tx: a.x, ty: a.y, until: k.now + HOUR, carry: 0 };
    b.task = { act: 'samtal', phase: 'do', tx: b.x, ty: b.y, until: k.now + HOUR, carry: 0 };
    SIM.rovarSteg(k, BEAT / SIM.SEC);
    const sedd = f.sedd !== undefined && (f.gissning ?? 0) >= 1 && a.larm?.rovare !== undefined && b.larm?.rovare !== undefined;
    const varnar = SIM.vargSkydd(k, b)?.act === 'varna';
    b.larm!.rovare!.varnat = 1;
    const skydd = /Rövare/.test(SIM.vargSkydd(k, b)?.why ?? '');
    // ett tyst anfall: alla sover, gänget går fram till förrådet och tar det mest värda
    const forrad = (x: State) => SIM.SAK_LIST.filter(k => !SAKER[k]!.redskap).reduce((n, k) => n + amountOf(x, k), 0);
    const malet = (x: State) => { const z = SIM.zoneOf(x)!; return { x: z.x + z.w / 2, y: z.y + z.h / 2 }; };
    const t = cloneState(bas); setAmount(t, 'skinn', 20);
    for (const p of living(t)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: t.now + 8 * HOUR, carry: 0 };
    const t0 = forrad(t), ft = rovarGang(t, 3, { x: malet(t).x + 12, y: malet(t).y }, { anfaller: true });
    korTills(t, () => !!ft.klar || !t.rovare, 3600);
    const tyst = (t.stat?.rovarTyst ?? 0) === 1 && forrad(t) < t0 && (t.stat?.rovat ?? 0) >= 1 && (t.hist?.kronika ?? []).some(x => x[2] === 'rovare' || x[2] === 'k_rovare');
    // de vuxna står emot: en strid
    const c = cloneState(bas), fc = rovarGang(c, 3, { x: malet(c).x + 12, y: malet(c).y }, { anfaller: true });
    const vuxna = living(c).filter(p => SIM.ageOf(p, c.now) >= SIM.ALDER.vaktFran && SIM.ageOf(p, c.now) < SIM.ALDER.vaktTill).slice(0, 2);
    for (const p of living(c)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: c.now + 8 * HOUR, carry: 0 };
    const m = malet(c);
    for (const p of vuxna) { Object.assign(p, SIM.freeNear(c, m.x, m.y)); p.task = { act: 'forsvar', hot: 'rovare', phase: 'do', tx: p.x, ty: p.y, until: c.now + HOUR, carry: 0 }; }
    korTills(c, () => !!SIM.flockStrid(c, fc), 1800);
    const gc = SIM.flockStrid(c, fc);
    const strid = (c.stat?.rovarStrid ?? 0) === 1 && !!gc && /rövare/.test(gc.orsak) && vuxna.some(p => p.task?.act === 'strid');
    const bada = new Set<number>(); korTills(c, () => { for (const p of vuxna) if (p.task?.act === 'strid') bada.add(p.id); return bada.size === vuxna.length || !SIM.flockStrid(c, fc); }, 120); // den andra kommer när hen märker striden
    // byn väntar med många fler: rövarna står inte emot, och tar ingenting. De flyr eller faller, och de som flyr lämnar kartan
    const d = cloneState(bas); for (const [x, al] of [['m', 30], ['k', 28], ['m', 34], ['k', 26]] as const) nyInvanare(d, x, al); // åtta vuxna mot två
    rovarGang(d, 2, { x: malet(d).x + 12, y: malet(d).y }, { anfaller: true });
    for (const p of living(d)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: d.now + 8 * HOUR, carry: 0 };
    const md = malet(d);
    for (const p of living(d).filter(p => SIM.ageOf(p, d.now) >= SIM.ALDER.vaktFran).slice(0, 8)) { Object.assign(p, SIM.freeNear(d, md.x, md.y)); p.task = { act: 'forsvar', hot: 'rovare', phase: 'do', tx: p.x, ty: p.y, until: d.now + 3 * HOUR, carry: 0 }; }
    korTills(d, () => !d.rovare, 3600);
    const vande = !d.rovare && (d.stat?.rovat ?? 0) === 0;
    const borta = !d.rovare && !d.people.some(p => p.gast?.sort === 'rovare' && SIM.gastLever(p)) && (d.stat?.rovarBorta ?? 0) + (d.stat?.rovarDoda ?? 0) >= 1;
    // direkt efter ett anfall är chansen liten, och den växer med tiden
    const vila = SIM.efterAnfall(k) < 0.1; // skyddet efter ett anfall avtar med tiden (steg 8.7.14)
    return [
      [`testläget skickar en liten, mellanstor och stor flock (${tl.join(', ')} rövare) från kanten, och den når byn inom en timme (steg 4.5.7.10, 10.1.16), och en handlare, med en rad i Händelser (${tlRad}) och ett skäl när det inte går (${tlSkal})`, tl[0] > 0 && tl[0] < tl[1] && tl[1] < tl[2] && testHandlare],
      ['flocken kommer från den fientliga klanen och går in från kartans kant', kommer],
      ['vakten ser flocken, gissar hur många och ropar', sedd],
      ['den som får larmet varnar först ...', varnar],
      ['... och skyddar sig sedan som mot vargar', skydd],
      ['ett tyst anfall plundrar förrådet osett och skrivs i krönikan', tyst],
      ['de vuxna som står emot slåss med rövarna', strid && bada.size === vuxna.length],
      ['står många fler emot flyr eller faller rövarna utan att ha tagit något', vande],
      ['de som flyr lämnar kartan', borta],
      ['direkt efter ett anfall är chansen liten, och den växer med tiden', vila],
    ];
  },
};

SCENARIER.rovargang = {
  text: 'Rövarna är människor (steg 6.6.9, 10.1.9, rovare.ts): varje rövare står och går för sig i en bybos fart med samma vägsökning. Gänget går till rastplatsen utanför byns område, där var och en rastar, går omkring och pratar i en lös klunga, och efter väntan går de till förrådet och plundrar. De som är nöjda eller flyr bär hem och springer var för sig mot kanten. Bilden följer vägen (rovarPlats), och en sparad by från före v450 får rövarna på plats.',
  kor: () => {
    const s = createState(6, START), dt = BEAT;
    for (const c of SIM.klanerOf(s)) c.inst = -60;
    for (const p of living(s)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * HOUR, carry: 0 };
    rovarGang(s, 5);
    const z = SIM.zoneOf(s)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 };
    const iVatten = (r: { x?: number; y?: number }) => SIM.vattenNu(s)[Math.floor(r.y!) * SIM.W + Math.floor(r.x!)] === SIM.T.Vatten;
    let fortast = 0, klunga = true, torrt = true, olika = false, vantade = false, lurAvst = 0, rastUt = -1, tag = false;
    const valde = new Set<string>();
    const fart = (r: Person) => { const sp = r.gast?.spar ?? []; for (let i = 3; i < sp.length; i += 3) { const dtt = (sp[i] - sp[i - 3]) / SIM.SEC; if (dtt > 0.05) fortast = Math.max(fortast, Math.hypot(sp[i + 1] - sp[i - 2], sp[i + 2] - sp[i - 1]) / dtt); } };
    korTills(s, () => !s.rovare || !!s.rovare.klar, 7200, () => {
      const g = s.rovare; if (!g) return;
      const fo = SIM.rovarna(s, g);
      fo.forEach(fart);
      if (fo.some(iVatten)) torrt = false;
      for (const r of fo) if (r.gast?.gor) valde.add(r.gast.gor);
      if (g.vantat && !g.anfaller && g.rast) {
        if (!vantade) { vantade = true; lurAvst = Math.hypot(g.rast.x - m.x, g.rast.y - m.y); rastUt = SIM.utanforByn(s, g.rast.x, g.rast.y); olika = new Set(fo.map(r => `${r.x.toFixed(1)},${r.y.toFixed(1)}`)).size === fo.length; }
        if (fo.some(r => r.gast?.gor !== 'tillRast' && Math.hypot(r.x - g.rast!.x, r.y - g.rast!.y) > SIM.ROVARE.rastR * 1.5 + 1)) klunga = false; // (de som ännu går dit rastar inte)
      }
      if (g.anfaller && !tag && (s.stat?.rovat ?? 0) > 0) tag = true;
    });
    const framme = (s.stat?.rovarPlundring ?? 0) > 0 && tag;
    // de som är nöjda bär hem och springer var för sig mot kanten
    let isar = false;
    for (let i = 0; i < 40 && s.rovare; i++) { SIM.step(s, SIM.nastaSteg(s)); if (s.rovare && s.rovare.folk.length > 1) { const fo = SIM.rovarna(s, s.rovare); isar ||= fo.some(r => r.x !== fo[0].x || r.y !== fo[0].y); } }
    korTills(s, () => !s.rovare, 3600);
    const ut = !s.rovare;
    // bilden: mitt emellan två punkter i spar
    const r0 = { name: 'A', sex: 'm', x: 1, y: 1, gast: { sort: 'rovare', vapen: 'kniv', spar: [0, 1, 1, 10 * SIM.SEC, 3, 1] } } as unknown as Person;
    const mitt = SIM.rovarPlats(r0, 5 * SIM.SEC), mittOk = Math.abs(mitt.x - 2) < 1e-6 && mitt.y === 1;
    // en sparad by från före v518 (före v450 utan plats): rövarna blir personer på flockens plats (steg 9.2.112)
    const g = createState(6, START); SIM.rovarnaKommer(g, 1); g.people = g.people.filter(p => !p.gast); (g.rovare as unknown as { folk: unknown[] }).folk = [{ namn: 'A', sex: 'm', st: { styrka: 10, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10 }, vapen: 'kniv', blod: 0.8 }]; g.v = 27;
    migrate(g); g.now += dt * SIM.SEC; SIM.rovarSteg(g, dt);
    const gammal = !!g.rovare && SIM.rovarna(g, g.rovare).length === 1 && SIM.rovarna(g, g.rovare).every(r => Number.isFinite(r.x) && Number.isFinite(r.y) && r.name === 'A' && SIM.gastVapen(g, r) === 'kniv');
    return [
      [`ingen rövare går fortare än en bybo (${fortast.toFixed(2)} rutor i sekunden, en bybo ${SIM.GANG.fart})`, fortast > 0.5 && fortast <= SIM.GANG.fart * 1.02],
      ['rövarna står var för sig vid rastplatsen, inte på exakt samma punkt', olika],
      ['och håller sig i en lös klunga kring den medan de rastar', klunga],
      ['ingen går ut i vattnet', torrt],
      [`gänget rastar en bit från förrådet (${lurAvst.toFixed(1)} rutor, ROVARE.lur ${SIM.ROVARE.lur}), utanför byns område (${rastUt.toFixed(1)} rutor, minst ${SIM.ROVARE.lurUt})`, vantade && Math.abs(lurAvst - SIM.ROVARE.lur) < 6 && rastUt >= SIM.ROVARE.lurUt - 1],
      [`var och en väljer själv: ${[...valde].join(', ')}`, valde.has('rasta') && valde.has('motMalet') && valde.has('ta')],
      ['sedan går de till förrådet och plundrar', framme],
      ['de som är nöjda bär hem och kommer ut ur kartan', ut],
      ['... och springer var för sig, inte på exakt samma punkt', isar],
      ['bilden följer vägen mellan punkterna', mittOk],
      ['en sparad by från före v450 får rövarna på plats', gammal],
    ];
  },
};

SCENARIER.barnrop = {
  text: 'Barnen ropar (steg 9.2.118): ett barn som har hört att rövare är nära och springer för att gömma sig ropar på vägen, så att den vuxna som barnet springer förbi och inte vet något hör larmet',
  kor: () => {
    const s = createState(6, START); klockan(s);
    for (const c of SIM.klanerOf(s)) c.inst = -60;
    const z = SIM.zoneOf(s)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 };
    const folk = living(s), vuxen = folk.find(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen && SIM.horsel(p) >= SIM.LARM.dov);
    const barn = folk.find(p => p !== vuxen && SIM.kanGa(p));
    if (barn) barn.born = s.now - 10 * SIM.DAY; // ett barn på tio år
    if (!barn || !vuxen) return [['ett barn och en vuxen i byn', false]];
    // flocken har setts långt bort; alla utom den vuxna, som står en bit från barnets väg, och barnet är bortflyttade ur hörhåll
    const f = rovarGang(s, 2, { x: m.x + 24, y: m.y + 18 }, { anfaller: true }); f.anfallT = s.now; f.sedd = s.now; f.gissning = 2; // gänget går mot byn, så ingen springer som bud (steg 9.2.117), och är så nära att man gömmer sig (steg B.13)
    for (const p of folk) { p.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 2, led: 0, varnat: 1 } }; p.task = undefined; } // alla vet och har redan varnat: de väljer sin roll (steg 10.1.12)
    vuxen.larm = undefined;
    // barnet väljer själv att gömma sig och springer mot sitt gömställe; den vuxna står nära gömstället, utom hörhåll från barnets start
    const hor = SIM.LARM.hor * (SIM.isLight(s.now) ? 1 : SIM.LARM.natt), spot = SIM.husPlats(s, barn) ?? SIM.skyddVidElden(s);
    const start = SIM.freeNear(s, spot.x - hor - 10, spot.y);
    for (const r of SIM.rovarna(s, f)) Object.assign(r, SIM.freeNear(s, start.x - 18, start.y)); f.x = start.x - 18; f.y = start.y; // gänget är så nära barnet att det gömmer sig (steg B.13)
    Object.assign(barn, { x: start.x, y: start.y }); barn.task = undefined as Person['task'];
    for (const p of folk) if (p !== barn && p !== vuxen) Object.assign(p, SIM.freeNear(s, start.x, start.y)); // de andra står där barnet började, utom hörhåll från den vuxna
    SIM.chooseTask(s, barn); // barnet väljer gömstället; den vuxna står nära det, vid barnets väg dit
    const mal = barn.task?.act === 'gomma' ? { x: barn.task.tx, y: barn.task.ty } : spot, vid2 = SIM.freeNear(s, Math.round(mal.x + (start.x - mal.x) * 0.3), Math.round(mal.y + (start.y - mal.y) * 0.3) + 2);
    Object.assign(vuxen, { x: vid2.x, y: vid2.y }); vuxen.task = { act: 'hantverk', phase: 'do', tx: vuxen.x, ty: vuxen.y, until: s.now + 4 * HOUR, carry: 0 }; // står kvar på sin plats
    const fore = Math.hypot(barn.x - vuxen.x, barn.y - vuxen.y);
    let hort = false, gomde = false;
    for (let i = 0; i < 400 && !hort; i++) {
      step(s, 2); if (barn.task?.act === 'gomma') gomde = true; hort = (vuxen as Person).larm?.rovare !== undefined;
      // barnet springer förbi: den vuxna står en bit vid sidan av där barnet springer (barnets gömställe kan vara ett annat än det provet räknade med)
      if (!hort && barn.task?.act === 'gomma' && barn.task.phase === 'go' && Math.hypot(barn.x - vuxen.x, barn.y - vuxen.y) > hor) { const v = SIM.freeNear(s, Math.round(barn.task.tx + (barn.x - barn.task.tx) * 0.5), Math.round(barn.task.ty + (barn.y - barn.task.ty) * 0.5) + 2); Object.assign(vuxen, { x: v.x + 0.5, y: v.y + 0.5 }); vuxen.task = { act: 'hantverk', phase: 'do', tx: vuxen.x, ty: vuxen.y, until: s.now + 4 * HOUR, carry: 0 }; }
    }
    return [
      [`${vuxen.name} står ${fore.toFixed(0)} rutor från barnet och har inte hört ropet från början`, fore > hor],
      [`${barn.name} springer för att gömma sig`, gomde],
      [`${vuxen.name} hör ${barn.name} ropa när barnet springer förbi (${s.stat?.rovarBarnRop ?? 0} rop)`, hort && (s.stat?.rovarBarnRop ?? 0) > 0],
    ];
  },
};

SCENARIER.rovarbud = {
  text: 'Budbäraren (steg 9.2.117): när en rövarflock väntar utanför byn och en vuxen som kan slåss är långt borta och inte hört ropet, springer den närmaste som har larmet och hämtar hen, och ropet sprids från budbäraren på vägen, så att den som är långt bort får larmet före anfallet',
  kor: () => {
    const s = createState(6, START); klockan(s);
    for (const c of SIM.klanerOf(s)) c.inst = -60;
    const z = SIM.zoneOf(s)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 }, vt = SIM.vattenNu(s);
    const vuxna = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vaktFran && SIM.ageOf(p, s.now) < SIM.ALDER.gammal && !SIM.isSick(p, s.now));
    const borta = vuxna[vuxna.length - 1];
    // hen arbetar långt bort, på land, utom hörhåll
    let plats: { x: number; y: number } | undefined;
    for (let r = 34; r < 50 && !plats; r += 2) for (let i = 0; i < 64 && !plats; i++) { const v = i * Math.PI / 32, x = Math.floor(m.x + Math.cos(v) * r), y = Math.floor(m.y + Math.sin(v) * r); if (x > 1 && y > 1 && x < SIM.W - 2 && y < SIM.H - 2 && vt[y * SIM.W + x] !== SIM.T.Vatten && !SIM.bitAt(s, x, y) && SIM.findPath(SIM.groundOf(s), m.x, m.y, x + 0.5, y + 0.5)) plats = { x: x + 0.5, y: y + 0.5 }; }
    if (!plats) return [['en plats långt bort på land', false]];
    Object.assign(borta, plats); borta.task = { act: 'samla', phase: 'do', tx: borta.x, ty: borta.y, until: s.now + 4 * HOUR, carry: 0 };
    const avstand = Math.hypot(borta.x - m.x, borta.y - m.y);
    // flocken väntar utanför byn och har setts; alla utom hen har larmet
    const f = rovarGang(s, 2, SIM.freeNear(s, m.x - (borta.x - m.x) / avstand * 22, m.y - (borta.y - m.y) / avstand * 22)); f.vantat = true; f.till = s.now + 20 * SIM.MIN; f.sedd = s.now; f.gissning = 2; // gänget rastar utanför byn och har setts
    for (const p of living(s)) if (p !== borta) { p.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 2, led: 0, varnat: 1 } }; p.task = undefined; }
    const fore = !!borta.larm;
    let bud: string | undefined, iTid = false, budAct = false;
    korTills(s, () => !s.rovare || !!s.rovare.anfaller, 1800, () => {
      if (s.rovare?.bud && !bud) bud = byId(s, s.rovare.bud.av)?.name;
      if (living(s).some(p => p.task?.act === 'larmbud')) budAct = true;
      if (borta.larm?.rovare !== undefined && !iTid) iTid = !!s.rovare && !s.rovare.anfaller;
    });
    return [
      [`den som arbetar ${avstand.toFixed(0)} rutor bort har inte hört ropet från början`, !fore],
      [`en budbärare springer (${bud ?? 'ingen'}) med handlingen "${SIM.ACTS.larmbud.namn}"`, !!bud && budAct],
      [`${borta.name} får larmet innan flocken anfaller (${s.stat?.rovarBudRop ?? 0} rop på vägen)`, iTid && (s.stat?.rovarBudRop ?? 0) > 0],
    ];
  },
};

SCENARIER.rovarstarkvar = {
  text: 'Steg 9.2.119, 10.1.14–10.1.15: rövarna tar ingenting medan någon står emot vid förrådet (de väljer att slåss i stället för att ta). En försvarare som står vid förrådet när gänget kommer gör att det blir strid först; när alla gömmer sig plundrar de utan strid',
  kor: () => {
    const prov = (gommer: boolean) => {
      const s = createState(6, START); klockan(s);
      for (const c of SIM.klanerOf(s)) c.inst = -60;
      const z = SIM.zoneOf(s)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 };
      const folk = living(s), h = folk.find(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vaktFran && SIM.ageOf(p, s.now) < SIM.ALDER.gammal && !SIM.isSick(p, s.now))!;
      // alla sover långt bort i huset utom hen, som står vid förrådet och väntar med vapen (eller har gömt sig)
      for (const p of folk) { p.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 2, led: 0, varnat: 1 } }; if (p !== h) { Object.assign(p, SIM.freeNear(s, m.x + 30, m.y + 30)); p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * HOUR, carry: 0 }; } }
      Object.assign(h, SIM.freeNear(s, m.x + 1, m.y));
      h.task = { act: gommer ? 'gomma' : 'forsvar', hot: 'rovare', phase: 'do', tx: h.x, ty: h.y, until: s.now + HOUR, carry: 0 };
      if (gommer) h.gavSig = s.now; // hen har nyss flytt och gömmer sig (rovarSkydd), så hen väljer inte att stå emot på nytt
      const f = rovarGang(s, 2, { x: m.x + 12, y: m.y }, { anfaller: true }); f.sedd = s.now;
      let slass = false, rovatFore = 0;
      korTills(s, () => !s.rovare || !!s.rovare.klar, 3600, () => { if (!slass && SIM.flockStrid(s, f)) { slass = true; rovatFore = s.stat?.rovat ?? 0; } });
      return { slass, rovatFore, rovat: s.stat?.rovat ?? 0, namn: h.name };
    };
    const h = prov(false), g = prov(true);
    return [
      [`${h.namn} väntar med vapen vid förrådet när flocken kommer: det blir strid`, h.slass],
      [`och inget togs innan striden började (${h.rovatFore})`, h.rovatFore === 0],
      [`gömmer sig alla plundrar rövarna utan strid (${g.rovat} saker)`, !g.slass && g.rovat > 0],
    ];
  },
};

SCENARIER.rovarrotar = {
  text: 'Steg 9.2.120, 10.1.15 och 15.1.65: rövarna går till lagerplatsen med något i och tar, framme vid en hög, på en gång så mycket de bär av det dyraste per vikt inom räckhåll, som byborna när de hämtar, och går sedan till nästa hög eller hem',
  kor: () => {
    const s = createState(6, START);
    for (const c of SIM.klanerOf(s)) c.inst = -60;
    const z = SIM.zoneOf(s)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 };
    // en andra lagerplats utan något i, och blommor (dyra och lätta) i förrådet; silvret är gömt i sin behållare och syns inte för den som rotar
    SIM.zonesOf(s).push({ ...z, x: z.x + 8, y: z.y, w: 2, h: 2, namn: 'Lagret bortom' }); SIM.touch(s);
    setAmount(s, 'blomma', 30);
    for (const p of living(s)) { Object.assign(p, SIM.freeNear(s, m.x + 30, m.y + 30)); p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * HOUR, carry: 0 }; }
    const f = rovarGang(s, 2, { x: m.x + 3, y: m.y }, { anfaller: true });
    let framme = -1, forsta = -1, vid = true;
    const antalTagna = () => Object.values(f.tagit ?? {}).reduce((a, b) => a + b, 0);
    const blommaAt = (s.stackar ?? []).filter(a => a.k === 'blomma' && a.n >= 1).map(a => ({ x: a.x, y: a.y })), vidBlomma = new Set<number>(); // blommorna ligger kvar tills de tas
    korTills(s, () => !s.rovare || !!f.klar, 3600, () => {
      const ta = SIM.rovarna(s, f).filter(r => r.gast?.gor === 'ta');
      if (ta.length && framme < 0) framme = s.now;
      for (const r of ta) { if (Math.hypot(r.x - m.x, r.y - m.y) > SIM.ROVARE.nara + 0.6 && !r.gast?.taVid?.hog) vid = false; if (blommaAt.some(a => SIM.iRackvidd(r, a))) vidBlomma.add(r.id); }
      if (antalTagna() > 0 && forsta < 0) forsta = s.now;
    });
    const sek = (forsta - framme) / SIM.SEC, tagna = f.tagit ?? {};
    const tot = Object.values(tagna).reduce((a, b) => a + b, 0), klarSek = (s.now - framme) / SIM.SEC;
    return [
      ['rövarna står vid lagerplatsen med något i när de tar', framme > 0 && vid],
      [`de tar när de är framme (${sek.toFixed(1)} sekunder efter att de börjat)`, framme > 0 && forsta > 0 && sek < 10],
      [`plundringen av ${tot} saker tar ${klarSek.toFixed(0)} sekunder`, tot > 2 && klarSek < 10 * SIM.MIN / SIM.SEC],
      [`de tar det dyraste inom räckhåll först: blommorna när de står vid dem (${30 - amountOf(s, 'blomma')} av 30, ${vidBlomma.size} stod vid dem)`, vidBlomma.size > 0 && (tagna.blomma ?? 0) > 0],
    ];
  },
};

SCENARIER.rovarkommer = {
  text: 'Fasens balans (9.9): striden med rövarna hörs. Den som hör den och vill slåss springer dit och går in i striden när hen är framme, vakten lämnar vakten och kommer, var och en tar det bästa lediga vapnet, ingen förälder stannar hos barnen, och striden tar slut när ena sidan inte har någon kvar som slåss (högst STRID.efterTid sekunder senare)',
  kor: () => {
    const s = createState(6, START);
    for (const c of SIM.klanerOf(s)) c.inst = -60;
    const z = SIM.zoneOf(s)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 };
    const vuxna = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vaktFran && SIM.ageOf(p, s.now) < SIM.ALDER.gammal);
    for (const p of vuxna) p.pot.mod = 14; // alla vill slåss
    const [forst, langt, vakt] = vuxna;
    for (const p of living(s)) if (!vuxna.slice(0, 3).includes(p)) { Object.assign(p, SIM.freeNear(s, m.x + 45, m.y + 45)); p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * HOUR, carry: 0 }; }
    Object.assign(forst, SIM.freeNear(s, m.x + 1, m.y)); forst.task = { act: 'forsvar', hot: 'rovare', phase: 'do', tx: forst.x, ty: forst.y, until: s.now + HOUR, carry: 0 };
    Object.assign(langt, SIM.freeNear(s, m.x - 9, m.y)); langt.task = { act: 'samla', phase: 'do', tx: langt.x, ty: langt.y, until: s.now + HOUR, carry: 0 };
    Object.assign(vakt, SIM.freeNear(s, m.x, m.y - 12)); vakt.task = { act: 'vakt', phase: 'do', tx: vakt.x, ty: vakt.y, until: s.now + 8 * HOUR, carry: 0 };
    for (let i = 0; i < vuxna.length; i++) SIM.newTing(s, 'fiskespjut', 1, SIM.BYN); // vapen så att alla som kommer kan få ett (var och en tar det bästa lediga)
    SIM.placeTools(s); // de ligger i förrådet: ett vapen hämtas där det ligger (steg 15.5.2)
    const f = rovarGang(s, 3, { x: m.x + 8, y: m.y }, { anfaller: true }); f.sedd = s.now;
    // gänget går mot förrådet; striden börjar där de möter den som väntar, och hörs
    korTills(s, () => !!SIM.flockStrid(s, f), 600);
    const g = SIM.flockStrid(s, f), st = g?.st;
    // den som hör striden och vill slåss springer dit och går in i den när hen är framme, vakten lämnar vakten
    const kom = new Set<number>(), vapen: string[] = [];
    const titta = () => { for (const k of g?.st.kampar ?? []) if (k.sida === 0 && k.pid !== undefined && !kom.has(k.pid)) { kom.add(k.pid); vapen.push(k.vapen); } };
    titta();
    korTills(s, () => !g || g.st.slut !== undefined || (kom.has(langt.id) && kom.has(vakt.id)), 600, titta);
    korTills(s, () => !g || !!g.st.slut, 900, titta);
    const sista = st ? Math.max(0, ...st.logg.filter(r => r.h !== 'slut' && r.h !== 'borta' && r.h !== 'dod').map(r => r.t)) : 0;
    return [
      [`${langt.name}, som samlade 9 rutor bort, hörde striden och kom till`, kom.has(langt.id)],
      [`vakten ${vakt.name} lämnade vakten och kom till`, kom.has(vakt.id)],
      [`ingen bybo slåss med bara händerna (${vapen.join(', ')})`, vapen.length > 0 && !vapen.includes('hand')],
      [`striden tog slut ${st?.slut ? Math.round(st.slut.t - sista) : '–'} s efter det sista som hände (högst ${SIM.STRID.efterTid} s)`, !!st?.slut && st.slut.t - sista <= SIM.STRID.efterTid + 1 && st.slut.t < SIM.STRID.maxTid],
    ];
  },
};

SCENARIER.rovarforsvar = {
  text: 'Steg 9.2.74–9.2.80 och 9.2.116: försvaret mot rövarna. Ålder, mod och hälsa delar folket i kämpar, hjälpare (en bit bakom) och gömda. De som försvarar väntar vid förrådet ("Väntar på rövarna med vapen"), också när förrådet ligger tolv rutor från elden, och valet väger modet, rövarna mot dem som står emot, hälsan och barnen, så att de flesta friska och modiga vuxna står emot en liten flock. I striden står var och en där hen var, den som flyr springer mot sitt hus eller elden och är fri medan striden pågår, ingen står i en annan, och rövarna har ingen ledare (steg 10.2.25; testknappen prövas i scenariot rovartest)',
  kor: () => {
    const s = createState(6, START);
    for (const c of SIM.klanerOf(s)) c.inst = -60;
    const z = SIM.zoneOf(s)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 }, vt = SIM.vattenNu(s);
    // elden flyttas tolv rutor från förrådet, på land
    for (let i = 0; i < 64; i++) { const v = i * Math.PI / 32, x = Math.floor(m.x + Math.cos(v) * 12), y = Math.floor(m.y + Math.sin(v) * 12); if (x > 1 && y > 1 && x < SIM.W - 2 && y < SIM.H - 2 && vt[y * SIM.W + x] !== SIM.T.Vatten && !SIM.bitAt(s, x, y)) { s.fire.at = { x, y }; break; } }
    const eldAvst = Math.hypot(SIM.eldPlats(s).x + 0.5 - m.x, SIM.eldPlats(s).y + 0.5 - m.y);
    // ropet: rövare är nära (två). Var och en väljer i tur och ordning
    const folk = living(s);
    for (const p of folk) { p.task = undefined; p.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 2, led: 0, varnat: 1 } }; } // alla vet och har varnat: de väljer sin roll (steg 10.1.12–10.1.13)
    for (const p of folk) { const v = SIM.vargSkydd(s, p); if (v) p.task = { act: v.act, hot: v.hot, phase: 'do', tx: v.spot?.x ?? p.x, ty: v.spot?.y ?? p.y, until: s.now + HOUR, carry: 0, why: v.why }; }
    const friska = folk.filter(p => { const a = SIM.ageOf(p, s.now); return a >= SIM.ALDER.vaktFran && a < SIM.ALDER.gammal && !SIM.isSick(p, s.now) && SIM.halsa(p) > 0.9 && SIM.stat(p, 'mod', s.now) >= 10; });
    const star = friska.filter(p => p.task?.act === 'forsvar').length;
    const forsv = folk.filter(p => p.task?.act === 'forsvar');
    const forsvNamn = forsv.map(p => SIM.taskName(p.task!));
    const vidForradet = forsv.length > 0 && forsv.every(p => Math.hypot(p.task!.tx - m.x, p.task!.ty - m.y) < 4);
    const barnGommer = folk.filter(p => SIM.ageOf(p, s.now) < SIM.ALDER.vaktFran).every(p => p.task?.act === 'gomma' || (p.task?.act === 'sova' && SIM.iHus(s, p)));
    // steg 9.2.116: en lite skadad med lågt mod stannar borta, en frisk med samma mod hjälper, hjälparna står bakom kämparna
    const u = createState(6, START), uv = living(u).filter(p => SIM.ageOf(p, u.now) >= SIM.ALDER.vaktFran && SIM.ageOf(p, u.now) < SIM.ALDER.gammal && !SIM.isSick(p, u.now));
    const [lag, frisk] = uv;
    u.people = u.people.filter(p => !(p.mother === lag.id || p.father === lag.id || p.mother === frisk.id || p.father === frisk.id) || SIM.ageOf(p, u.now) >= 12); // inga små barn att stanna hos
    for (const p of living(u)) { p.task = undefined; p.larm = { rovare: { t: u.now, vad: 'rovare', storlek: 2, led: 0, varnat: 1 } }; }
    const modSom = (p: SIM.Person, m: number) => { p.pot.mod *= m / SIM.stat(p, 'mod', u.now); };
    modSom(lag, 1.4); modSom(frisk, 1.4); lag.health = 0.8; // modet 1,4 (0,07 i viljan, 0,12 med någon att försvara): en hjälpare när hen är frisk (ROVARE.hjalpFran och kampeFran), gömd när hen är lite skadad
    const vl = SIM.vargSkydd(u, lag), vf = SIM.vargSkydd(u, frisk);
    const kampar = folk.filter(p => p.task?.act === 'forsvar'), hjalp = folk.filter(p => p.task?.act === 'larmhjalp');
    const medel = (q: SIM.Person[]) => q.reduce((a, p) => a + Math.hypot(p.task!.tx - m.x, p.task!.ty - m.y), 0) / Math.max(1, q.length);
    const mh = medel(hjalp), mk = medel(kampar), bakom = hjalp.length === 0 || mh > mk + 1;
    const vakenBort = folk.every(p => !/vaken vid elden/.test(p.task?.why ?? ''));
    // försvararna står på sina platser, och gänget (två) kommer till förrådet
    for (const p of forsv) { p.x = p.task!.tx; p.y = p.task!.ty; }
    for (const p of folk) if (!forsv.includes(p)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * HOUR, carry: 0 };
    const f = rovarGang(s, 2, { x: m.x + 12, y: m.y }, { anfaller: true }); f.sedd = s.now;
    korTills(s, () => !!SIM.flockStrid(s, f), 600);
    const g = SIM.flockStrid(s, f), emot = !!g;
    // striden börjar där sidorna möts: en bybo och en rövare är närmare varandra än ROVARE.moter när den börjar
    const sidor = (q: SIM.KartStrid) => [q.st.kampar.filter(k => k.sida === 0), q.st.kampar.filter(k => k.sida === 1)];
    const paPlats = !!g && sidor(g)[0].some(a => sidor(g)[1].some(b => Math.hypot(a.x - b.x, a.y - b.y) < SIM.ROVARE.moter + 1));
    // ingen flyttas mer än ett steg mellan två bilder (en sekund), och inga två rövare står på samma punkt
    let hopp = 0, ihop = false;
    const forra = new Map<number, { x: number; y: number }>();
    korTills(s, () => !g || !!g.st.slut, 400, () => {
      for (const k of g!.st.kampar) { if (k.lage === 'borta' || k.lage === 'dod') continue; const fr = forra.get(k.id); if (fr) hopp = Math.max(hopp, Math.hypot(k.x - fr.x, k.y - fr.y)); forra.set(k.id, { x: k.x, y: k.y }); }
      const rov = g!.st.kampar.filter(k => k.sida === 1 && (k.lage === 'strid' || k.lage === 'flykt'));
      for (let a = 0; a < rov.length; a++) for (let b = a + 1; b < rov.length; b++) if (Math.hypot(rov[a].x - rov[b].x, rov[a].y - rov[b].y) < 0.05) ihop = true;
    });
    // den som flyr är fri medan striden pågår: en feg försvarare och en modig mot två rövare
    const t = createState(6, START); klockan(t);
    for (const c of SIM.klanerOf(t)) c.inst = -60;
    const tz = SIM.zoneOf(t)!, tm = { x: tz.x + tz.w / 2, y: tz.y + tz.h / 2 };
    const tv = living(t).filter(p => SIM.ageOf(p, t.now) >= SIM.ALDER.vaktFran && SIM.ageOf(p, t.now) < SIM.ALDER.gammal);
    for (const p of living(t)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: t.now + 20 * HOUR, carry: 0 };
    const [modig, feg] = tv;
    for (const [p, dx] of [[modig, 0.6], [feg, -0.6]] as const) { p.x = tm.x + dx; p.y = tm.y; p.larm = { rovare: { t: t.now, vad: 'rovare', storlek: 2, led: 0, varnat: 1 } }; p.task = { act: 'forsvar', hot: 'rovare', phase: 'do', tx: p.x, ty: p.y, until: t.now + HOUR, carry: 0 }; }
    const tf = rovarGang(t, 2, { x: tm.x + 8, y: tm.y }, { anfaller: true }); tf.sedd = t.now;
    korTills(t, () => !!SIM.flockStrid(t, tf), 600);
    const tg = SIM.flockStrid(t, tf);
    if (tg) for (const k of tg.st.kampar) { if (k.pid === feg.id) { k.st.mod = 0; k.modNu = -1; } if (k.pid === modig.id) { k.st.mod = 20; k.modNu = 3; } } /* modet just nu räknades när striden började */
    let fri = false, gick = false, ledText = '';
    const f0 = { x: feg.x, y: feg.y };
    korTills(t, () => !tg || (fri && gick) || !!tg.st.slut, 600, () => {
      if (tg?.fri?.includes(feg.id) && !tg.st.slut) { fri = !feg.task || feg.task.act !== 'strid' || feg.task.until <= t.now; gick = Math.hypot(feg.x - f0.x, feg.y - f0.y) > 1; } // hen står där hen sprang, och striden pågår
    });
    if (tg) { const st = tg.st, r = st.logg.find(q => q.h === 'leder' && st.kampar.find(k => k.id === q.a)?.sida === 1); ledText = r ? SIM.stridText(st, r) : ''; }
    return [
      [`handlingen heter "${forsvNamn[0]}"`, forsvNamn.length > 0 && forsvNamn.every(n => n === 'Väntar på rövarna med vapen')],
      [`elden ligger ${eldAvst.toFixed(1)} rutor från förrådet`, eldAvst > 10],
      [`de som försvarar (${forsv.length}) väntar vid förrådet, inte vid elden`, vidForradet],
      ['barnen gömmer sig', barnGommer],
      [`de friska vuxna strider (${star} av ${friska.length}), ingen håller sig vaken vid elden`, friska.length > 0 && star === friska.length && vakenBort],
      [`en lite skadad med lågt mod stannar borta (${vl?.act}, ${vl?.why}) men en frisk med samma mod hjälper (${vf?.act})`, vl?.act === 'gomma' && vf?.act === 'larmhjalp'],
      [`hjälparna (${hjalp.length}) står längre från förrådet (${mh.toFixed(1)} rutor) än kämparna (${mk.toFixed(1)})`, bakom],
      ['byn står emot vid förrådet: striden börjar', emot],
      ['striden börjar där sidorna möts', paPlats],
      [`ingen flyttas mer än ett steg mellan två bilder (längst ${hopp.toFixed(2)} rutor på en sekund)`, hopp <= SIM.GANG.fart * 2 + 0.5],
      ['inga två rövare står på samma punkt', !ihop],
      ['den som flytt är fri och går vidare medan striden pågår', fri && gick],
      [`rövarna har ingen ledare som "leder rövarna" (steg 10.2.25): "${ledText}"`, !/leder rövarna/.test(ledText)],
    ];
  },
};

SCENARIER.rovartest = {
  lang: true,
  text: 'Steg 10.1.9–10.1.16: testknappen skickar ett gäng som går som ett vanligt gäng ur kartans kant till rastplatsen utanför byns område, och bara väntan där är kortare (en minut i stället för kvarten eller halvtimmen). Rastplatsen ligger utanför byns område också för en vanlig flock. En flock som kommit in i byns område ses av dem som har den inom synhåll och larmet sprids därifrån, och de som vågar går mot flocken så att striden börjar där de möts. Den som kommer nära en flock som rastar utanför byn ser den och får larmet. Prövas i en stor by (by 42 efter 50 dygn)',
  kor: () => {
    const { ROVARE, MIN, SEC, HOUR, utanforByn } = SIM;
    // en stor by
    // by 42 efter 50 dygn, sparad för det här scenariot (facit byter sina byar när testerna ändras)
    const stor = () => { const s = lasBy('test/rovarby.json.gz'); klockan(s); for (const c of SIM.klanerOf(s)) c.inst = -60; for (const p of living(s)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 8 * HOUR, carry: 0 }; return s; };
    const ut = (x: State, f: { x: number; y: number }) => utanforByn(x, f.x, f.y);
    // ett gäng från kanten till rastplatsen och anfallet: hur långt ute rastplatsen ligger, hur länge de väntar och när de går till anfall
    const forlopp = (x: State, f: SIM.Rovarflock) => {
      const t0 = x.now, kant = f.x < 1 || f.y < 1 || f.x > SIM.W - 1 || f.y > SIM.H - 1;
      const vald = SIM.cloneState(x); // byn när gänget väljer rastplatsen, i sitt första steg: i samma steg räknar den sparade byn om sina lager, och området växer
      let rastUt = -1, vantMin = -1, anfall = -1;
      korTills(x, () => !x.rovare || !!f.anfaller, 7200, () => { if (x.rovareFler?.length) { x.rovareFler = undefined; x.rovare = f; } /* bara scenariots gäng, inte det som världen skickar */ if (f.rast && rastUt < 0) rastUt = ut(vald, f.rast); /* när den väljs: byns område kan växa medan gänget går dit (en lagerplats som flyttas) */ if (f.vantat && vantMin < 0) vantMin = (f.till - x.now) / MIN; });
      if (f.anfaller) anfall = (x.now - t0) / SEC;
      return { kant, rastUt, vantMin, anfall };
    };
    // testknappen
    const u = stor(), svar = SIM.skickaRovare(u, 3), uf = u.rovare!, tf = forlopp(u, uf);
    // en vanlig flock i samma by: samma väg, men den väntar längre
    const v = stor();
    SIM.rovarnaKommer(v, 3); const vf = v.rovare!, vv = forlopp(v, vf);
    // anfallsläget: en flock som kommit in i byns område, 8–14 rutor från förrådet
    const a = stor(), am = SIM.malet(a), avt = SIM.vattenNu(a);
    let ap: { x: number; y: number } | undefined;
    for (let r = 8; r <= 14 && !ap; r++) for (let i = 0; i < 32 && !ap; i++) { const w = i * Math.PI / 16, x = Math.floor(am.x + Math.cos(w) * r), y = Math.floor(am.y + Math.sin(w) * r); if (x > 1 && y > 1 && x < SIM.W - 2 && y < SIM.H - 2 && avt[y * SIM.W + x] !== SIM.T.Vatten && !SIM.bitAt(a, x, y) && !SIM.isWall(a, x, y) && utanforByn(a, x + 0.5, y + 0.5) <= 0) ap = { x: x + 0.5, y: y + 0.5 }; }
    const alla = living(a), nara = alla.filter(p => SIM.ageOf(p, a.now) >= SIM.ALDER.vaktFran).sort((p, q) => Math.hypot(p.x - ap!.x, p.y - ap!.y) - Math.hypot(q.x - ap!.x, q.y - ap!.y));
    // den närmaste vuxna är vaken och står vid förrådet med vapen; de andra sover
    const [vaken] = nara;
    Object.assign(vaken, SIM.freeNear(a, ap!.x - 5, ap!.y)); vaken.task = { act: 'forsvar', hot: 'rovare', phase: 'do', tx: vaken.x, ty: vaken.y, until: a.now + HOUR, carry: 0 };
    const af = rovarGang(a, 2, ap!, { anfaller: true });
    const fplats = { x: af.x, y: af.y }, fran = Math.hypot(fplats.x - am.x, fplats.y - am.y);
    SIM.step(a, SIM.nastaSteg(a));
    const iByn = !!af.anfall;
    const sag = vaken.larm?.rovare !== undefined && af.sedd !== undefined;
    // larmet sprids från den som ser: efter en stund har fler fått det, och de som sover och kan slåss väcks av den som varnar
    korTills(a, () => !!SIM.flockStrid(a, af) || !a.rovare, 600);
    const larm = alla.filter(p => p.larm?.rovare !== undefined).length;
    const g = SIM.flockStrid(a, af);
    const striden = !!g && g.st.kampar.some(k => k.pid === vaken.id) && g.st.kampar.some(k => k.sida === 1);
    const motFlocken = !!g && g.st.kampar.filter(k => k.sida === 1).every(k => Math.hypot(k.x - am.x, k.y - am.y) > ROVARE.nara + 0.5); // de har inte hunnit till förrådet: striden börjar på vägen dit
    // den som kommer nära en flock som rastar utanför byn (steg 10.1.11): en vuxen går förbi och ser den
    const b = createState(6, START), bm = SIM.malet(b), bvt = SIM.vattenNu(b); klockan(b);
    for (const p of living(b)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: b.now + 20 * HOUR, carry: 0 };
    const gar = living(b).find(p => SIM.ageOf(p, b.now) >= 18 && SIM.ageOf(p, b.now) < SIM.ALDER.gammal)!;
    const land = (x: number, y: number) => x > 1 && y > 1 && x < SIM.W - 2 && y < SIM.H - 2 && bvt[Math.floor(y) * SIM.W + Math.floor(x)] !== SIM.T.Vatten && !SIM.bitAt(b, Math.floor(x), Math.floor(y)) && !SIM.isWall(b, Math.floor(x), Math.floor(y));
    let bv = 0, bp: { x: number; y: number } | undefined;
    for (let i = 0; i < 32 && !bp; i++) { bv = i * Math.PI / 16; for (let r = 6; r < 40 && !bp; r++) { const x = Math.floor(bm.x + Math.cos(bv) * r) + 0.5, y = Math.floor(bm.y + Math.sin(bv) * r) + 0.5; if (utanforByn(b, x, y) >= 8 && land(x, y) && land(x - Math.cos(bv) * 10, y - Math.sin(bv) * 10) && land(x + Math.cos(bv) * 8, y + Math.sin(bv) * 8)) bp = { x, y }; } }
    const bf = rovarGang(b, 3, bp!); bf.vantat = true; bf.till = b.now + 60 * MIN;
    gar.x = bp!.x - Math.cos(bv) * 10; gar.y = bp!.y - Math.sin(bv) * 10; gar.larm = undefined;
    gar.task = { act: 'bara', phase: 'go', tx: bp!.x + Math.cos(bv) * 8, ty: bp!.y + Math.sin(bv) * 8, until: b.now + HOUR, carry: 0, why: 'går förbi' };
    let fickLarm = -1;
    for (let i = 0; i < 90 && b.rovare; i++) {
      SIM.step(b, 1);
      if (fickLarm < 0 && (gar as Person).larm?.rovare !== undefined) fickLarm = Math.min(...(b.rovare ? SIM.rovarna(b, b.rovare) : []).map(r => Math.hypot(r.x - gar.x, r.y - gar.y)));
    }
    return [
      [`byn är stor (${SIM.omrade(u).n} rutor i området)`, SIM.omrade(u).n > 200],
      [`testknappen: "${svar.text}"`, svar.ok && uf.test === true],
      [`gänget från testknappen kommer in från kartans kant, som ett vanligt gäng`, tf.kant && uf.test === true],
      [`rastplatsen ligger ${tf.rastUt.toFixed(1)} rutor utanför byns område när den väljs (minst ${ROVARE.lurUt}), och de väntar där ${tf.vantMin.toFixed(1)} minuter (ROVARE.testVanta ${ROVARE.testVanta})`, tf.rastUt >= ROVARE.lurUt - 1 && Math.abs(tf.vantMin - ROVARE.testVanta) < 0.01],
      [`de går till anfall ${tf.anfall.toFixed(0)} sekunder efter att de kom in (vägen från kanten och en minuts väntan, i femminuterssteg: högst tjugo minuter)`, tf.anfall > 0 && tf.anfall <= 1200],
      [`en vanlig flock går samma väg: in från kanten (${vv.kant ? 'ja' : 'nej'}), rastplatsen ${vv.rastUt.toFixed(1)} rutor utanför byns område när den väljs`, vv.kant && vv.rastUt >= ROVARE.lurUt - 1],
      [`... men väntar ${vv.vantMin.toFixed(1)} minuter (ROVARE.lurMin ${ROVARE.lurMin[0]}–${ROVARE.lurMin[1]}), inte en`, vv.vantMin >= ROVARE.lurMin[0] - 0.01 && vv.vantMin <= ROVARE.lurMin[1] + 0.01],
      [`anfallsläget: flocken står ${fran.toFixed(1)} rutor från förrådet, inne i byns område`, !!ap && fran >= 6 && iByn],
      [`... den som står vid förrådet ser den och får larmet (${sag ? 'ja' : 'nej'})`, sag],
      [`... larmet sprids: ${larm} av ${alla.length} har det när striden börjar`, larm > 1],
      [`... striden börjar mellan den som står emot och flocken, innan flocken hunnit till förrådet`, striden && motFlocken],
      [`den som går förbi flocken får larmet ${fickLarm.toFixed(1)} rutor från den, och gör något annat: "${gar.task?.why ?? 'inget'}"`, fickLarm > 0 && fickLarm <= ROVARE.folkSer + 1 && gar.task?.why !== 'går förbi'],
    ];
  },
};

SCENARIER.rovarfackla = {
  env: { BALANS: 'karta.bredd=120,karta.hojd=120,start.klader=0,rovare.ser=100000' }, // den som har gänget inom synhåll ser det genast: provet gäller synhållet (chansen: seavstand)
  text: 'Facklan på natten (steg 10.1.10, rovare.ts, ljus.ts): på natten håller minst en rövare i gänget en tänd fackla, ett ting hen äger, som lyser som andra facklor, och därför syns gänget på längre håll än i mörker utan fackla (ROVARE.fackelSer mot ROVARE.nattSer). På dagen är facklan släckt, och när det blir dag släcks den. Ett gäng går aldrig ut utan en fackla.',
  kor: () => {
    const { ROVARE, HOUR } = SIM;
    const sov = (s: State) => { for (const c of SIM.klanerOf(s)) c.inst = -60; for (const p of living(s)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * HOUR, carry: 0 }; };
    const fackla = (s: State, f: SIM.Rovarflock) => (s.gastTing ?? []).filter(t => t.k === 'fackla' && f.folk.includes(t.agare));
    // en natt: gänget kommer in från kanten
    const n = createState(6, START); klockan(n, 2); sov(n);
    const nattMork = SIM.lightLevel(n.now) <= 0;
    const nf = rovarGang(n, 4);
    SIM.rovarSteg(n, 1);
    const tand = fackla(n, nf).filter(t => t.tand !== undefined);
    const minstEn = tand.length >= 1 && SIM.facklaTand(n, nf) && tand.every(t => t.tand === t.agare);
    const raknare = (n.stat?.rovarFackla ?? 0) >= 1;
    const bar = SIM.rovarna(n, nf).find(r => r.id === tand[0]?.agare);
    const lyser = !!bar && SIM.ljusAt(n, bar.x, bar.y) > 0;
    // med facklan syns gänget längre än utan, i samma mörker (förhållandet är fackelSer mot nattSer)
    const q = living(n)[0];
    const medFackla = SIM.synhall(n, nf, q);
    for (const t of tand) t.tand = undefined;
    const utanFackla = SIM.synhall(n, nf, q);
    for (const t of tand) t.tand = t.agare;
    const langre = medFackla > utanFackla && Math.abs(medFackla / utanFackla - ROVARE.fackelSer / ROVARE.nattSer) < 1e-9;
    // den som står mellan de två avstånden ser gänget med facklan men skulle inte sett det utan den
    const d = (medFackla + utanFackla) / 2;
    const s = cloneState(n), f = s.rovare!, fo = SIM.rovarna(s, f), x0 = fo[0].x, y0 = fo[0].y;
    for (const r of fo) { r.x = x0; r.y = y0; }
    const p = living(s)[0]; p.larm = undefined; p.x = x0 + d; p.y = y0; p.task = { act: 'samla', phase: 'do', tx: p.x, ty: p.y, until: s.now + HOUR, carry: 0 };
    SIM.rovarSteg(s, 1);
    const ser = (p as Person).larm?.rovare !== undefined && d > utanFackla && d < medFackla;
    // på dagen är facklan släckt, och när det blir dag släcks den (tinget finns kvar: ett gäng går aldrig ut utan en fackla)
    const dag = createState(6, START); klockan(dag, 12); sov(dag);
    const df = rovarGang(dag, 4); SIM.rovarSteg(dag, 1);
    const dagSlackt = !SIM.facklaTand(dag, df);
    n.now = new Date(n.now).setHours(10, 0, 0, 0);
    SIM.rovarSteg(n, 1);
    const slacks = !SIM.facklaTand(n, nf) && fackla(n, nf).length >= 1 && fackla(n, nf).every(t => t.tand === undefined);
    return [
      ['det är natt (inget dagsljus)', nattMork],
      [`på natten håller minst en rövare en tänd fackla (${tand.length} av ${nf.folk.length}) som hen själv äger`, minstEn],
      ['räknaren rovarFackla går upp när facklan tänds', raknare],
      ['facklan lyser som andra facklor (ljusAt vid bäraren)', lyser],
      [`gänget syns längre med facklan (${medFackla.toFixed(1)} rutor) än utan (${utanFackla.toFixed(1)}), i förhållandet fackelSer mot nattSer`, langre],
      [`den som står ${d.toFixed(1)} rutor från gänget på natten ser det tack vare facklan`, ser],
      ['på dagen är facklan släckt', dagSlackt],
      ['när det blir dag släcks den, men tinget finns kvar', slacks],
    ];
  },
};

SCENARIER.rovarsyn = {
  env: { BALANS: 'karta.bredd=120,karta.hojd=120,start.klader=0,rovare.ser=100000,rovare.folkSer=25' }, // den som har gänget inom synhåll ser det genast: provet gäller synhållet (chansen: seavstand)
  text: 'Att se faran (steg 10.1.11, rovare.ts): var och en som är vaken och har ett rövare inom synhåll ser gänget och får larmet: vanligt folk på ROVARE.folkSer rutor, den som håller vakt på ROVARE.vaktSer, kortare i dimma och i mörker, men längre bort när gänget har en tänd fackla. Den som sover ser inget. Den som ser dem och är utanför byn varnar och springer sedan hem. Den som är långt borta vet ingenting förrän hen själv ser dem eller hör larmet, som sprids led för led från den som varnar.',
  kor: () => {
    const { ROVARE, HOUR } = SIM;
    const ny = (timme = 12) => { const s = createState(6, START); klockan(s, timme); for (const c of SIM.klanerOf(s)) c.inst = -60; for (const p of living(s)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * HOUR, carry: 0 }; return s; };
    const x0 = 10.5, y0 = 20.5;
    // en person på avstånd fas × synhållet från gänget (eller så långt som fas anger), vaken och gör något annat. Svarar om hen ser det.
    // Gänget står på en punkt, och facklan (på natten) tänds i ett första steg innan avståndet räknas
    const prov = (s: State, fas: number | ((syn: number) => number), akt: 'samla' | 'vakt' | 'sova' = 'samla') => {
      const f = rovarGang(s, 3, { x: x0, y: y0 }), p = living(s)[0];
      SIM.rovarSteg(s, 1);
      for (const r of SIM.rovarna(s, f)) { r.x = x0; r.y = y0; }
      p.x = x0 + 5; p.y = y0; p.task = { act: akt, phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * HOUR, carry: 0 }; p.larm = undefined;
      const syn = SIM.synhall(s, f, p), d = typeof fas === 'number' ? syn * fas : fas(syn);
      p.x = x0 + d; p.task.tx = p.x;
      SIM.rovarSteg(s, 1);
      return { ser: (p as Person).larm?.rovare !== undefined, syn, d, f, p };
    };
    // dag: folk ser på folkSer rutor, vakten längre, den som sover ser inget
    const d0 = prov(ny(12), 0.7), d1 = prov(ny(12), 1.4), dv = prov(ny(12), 0.95, 'vakt'), dn = prov(ny(12), 0.2, 'sova');
    const vaktLangre = dv.syn > d0.syn;
    const dagSyn = d0.ser && !d1.ser && dv.ser && vaktLangre && !dn.ser;
    // natt: gänget har en tänd fackla och syns därför som på dagen
    const natt = ny(2), nn = prov(natt, 0.7), nl = prov(ny(2), 1.4);
    const nattSyn = SIM.lightLevel(natt.now) <= 0 && nn.ser && !nl.ser && nn.syn > ROVARE.folkSer * ROVARE.nattSer * 1.5;
    // dimma: samma avstånd ses i klart väder men inte i dimman
    const hitta = (ok: (s: State) => boolean) => { const s = ny(7); for (let i = 0; i < 24 * 60 && !(ok(s) && SIM.lightLevel(s.now) > 0); i++) s.now += HOUR; return ok(s) && SIM.lightLevel(s.now) > 0 ? s : undefined; };
    const dimS = hitta(s => SIM.vaderNu(s).dimma > 0.3), klarS = hitta(s => SIM.vaderNu(s).dimma === 0);
    let dimmaOk = false, dimDim = 0;
    if (dimS && klarS) {
      for (const p of living(dimS)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: dimS.now + 20 * HOUR, carry: 0 };
      for (const p of living(klarS)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: klarS.now + 20 * HOUR, carry: 0 };
      dimDim = SIM.vaderNu(dimS).dimma;
      const dd = prov(dimS, syn => (syn + ROVARE.folkSer) / 2), kk = prov(klarS, () => dd.d);
      dimmaOk = dd.syn < kk.syn && !dd.ser && kk.ser;
    }
    // den som är utanför byn och ser dem varnar och springer sedan hem (en som inte vågar möta dem)
    const u = ny(12), uf = rovarGang(u, 3, { x: x0, y: y0 }), up = living(u)[0];
    up.x = x0 + 8; up.y = y0; up.health = 0.7; up.pot.mod = 1; up.task = { act: 'samla', phase: 'do', tx: up.x, ty: up.y, until: u.now + 20 * HOUR, carry: 0 };
    for (const q of living(u)) if (q !== up) q.larm = { rovare: { t: u.now, vad: 'rovare', storlek: 3, led: 1, varnat: 1 } }; // alla andra vet redan: ingen springer som bud
    const hem = SIM.husPlats(u, up) ?? SIM.skyddVidElden(u), avByn = SIM.utanforByn(u, up.x, up.y), fore = Math.hypot(up.x - hem.x, up.y - hem.y);
    SIM.rovarSteg(u, 1);
    const sag = up.larm?.rovare !== undefined;
    let varnade = false;
    korTills(u, () => up.task?.act === 'gomma', 60, () => { if (up.task?.act === 'varna') varnade = true; });
    const gomde = up.task?.act === 'gomma' && Math.hypot(up.task.tx - hem.x, up.task.ty - hem.y) < 3;
    korTills(u, () => Math.hypot(up.x - hem.x, up.y - hem.y) < 3, 900);
    const hemat = Math.hypot(up.x - hem.x, up.y - hem.y) < 3 && uf.folk.length === 3;
    // den som är långt borta vet ingenting förrän hen själv ser dem eller hör larmet: en rad med 25 rutor emellan, som larmet sprids längs
    const r = ny(12); rovarGang(r, 3, { x: x0, y: y0 });
    const vux = (s: State) => living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vaktFran && SIM.ageOf(p, s.now) < SIM.ALDER.gammal && !SIM.isSick(p, s.now)); /* vuxna som kan slåss väcks av larmet */
    const rad = vux(r).slice(0, 4);
    const luckor = [9, 34, 59, 84];
    rad.forEach((p, i) => { p.x = x0 + luckor[i]; p.y = y0; p.task = { act: 'samla', phase: 'do', tx: p.x, ty: p.y, until: r.now + 20 * HOUR, carry: 0 }; p.larm = undefined; });
    for (const p of living(r)) if (!rad.includes(p)) { p.x = x0 + 150; p.y = y0; } // de sover långt bort
    const ingenInnan = rad.slice(1).every(p => !p.larm);
    SIM.rovarSteg(r, 1);
    const baraForsta = !!rad[0].larm && rad.slice(1).every(p => !p.larm);
    // larmet sprids: de andra i raden sover och väcks av den som varnar, och varnar själva vidare (hörhåll 30 rutor, 25 emellan)
    const k = ny(12); rovarGang(k, 3, { x: x0, y: y0 });
    const kad = vux(k).slice(0, 4);
    kad.forEach((p, i) => { p.x = x0 + luckor[i]; p.y = y0; p.task = { act: i ? 'sova' : 'samla', phase: 'do', tx: p.x, ty: p.y, until: k.now + 20 * HOUR, carry: 0 }; p.larm = undefined; });
    for (const p of living(k)) if (!kad.includes(p)) { p.x = x0 + 150; p.y = y0; }
    korTills(k, () => kad.every(p => p.larm?.rovare !== undefined), 1800); /* ett led per steg, och stegen är fem minuter när faran inte är nära */
    const led = kad.map(p => p.larm?.rovare?.led ?? -1);
    const ledvis = kad.every(p => p.larm?.rovare !== undefined) && led.every((l, i) => l === i);
    return [
      [`dag: den som är vaken ser gänget inom ${d0.syn.toFixed(0)} rutor (ser på ${d0.d.toFixed(1)}, inte på ${d1.d.toFixed(1)}), vakten längre (${dv.syn.toFixed(0)} rutor), och den som sover ser inget`, dagSyn],
      [`natt: gänget har en tänd fackla och syns på ${nn.syn.toFixed(0)} rutor, ses på ${nn.d.toFixed(1)} men inte på ${nl.d.toFixed(1)}`, nattSyn],
      [`dimma (${dimDim.toFixed(2)}): ett avstånd som ses i klart väder ses inte i dimman`, dimmaOk],
      [`den som är ${avByn.toFixed(0)} rutor utanför byns område ser dem på 8 rutor och får larmet`, sag],
      ['... varnar först (4 sekunder) ...', varnade],
      [`... gömmer sig sedan hemma, ${fore.toFixed(0)} rutor bort ("${up.task?.why ?? ''}")`, gomde],
      ['... och springer hem, bort från gänget', hemat],
      ['den som är långt borta vet ingenting innan någon ser gänget', ingenInnan],
      ['... bara den som ser dem har larmet först', baraForsta],
      [`... sedan sprids larmet led för led längs raden (led ${led.join(', ')})`, ledvis],
    ];
  },
};

SCENARIER.rovarflykt = {
  text: 'Anfallet och mötet (steg 10.1.14, rovare.ts, kartstrid.ts): striden börjar där sidorna möts, när en rövare och en som står emot kommer närmare varandra än ROVARE.moter rutor; den som står emot väntar mellan gänget och det gänget är ute efter (steg 10.2.27 och B.5). Den som kommer till ger sig in i samma strid. Om en rövare flyr avgörs av poängen för att fly (ROVARHANDLINGAR.fly): blodet hen förlorat, övermakten hen ser och hur stor del av gänget som är borta, mot poängen för att slåss, och inte av någon fast gräns. Den som flyr lämnar striden och går mot kanten.',
  kor: () => {
    const { ROVARE, HOUR } = SIM;
    const ny = () => { const s = createState(6, START); klockan(s); for (const c of SIM.klanerOf(s)) c.inst = -60; for (const p of living(s)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * HOUR, carry: 0 }; return s; };
    const vuxna = (s: State) => living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vaktFran && SIM.ageOf(p, s.now) < SIM.ALDER.vaktTill);
    const stall = (s: State, p: Person, x: number, y: number, act: Act = 'forsvar') => { Object.assign(p, SIM.freeNear(s, x, y)); p.pot.mod = 14; p.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 3, led: 0, varnat: 1 } }; p.task = { act, hot: 'rovare', phase: 'do', tx: p.x, ty: p.y, until: s.now + 4 * HOUR, carry: 0 }; };
    // mötet: en försvarare står vid förrådet, tolv rutor från gänget som kommer; en till står långt bakom och kommer fram under striden
    const s = ny(), z = SIM.zoneOf(s)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 };
    const [a, b] = vuxna(s);
    stall(s, a, m.x, m.y); stall(s, b, m.x - 16, m.y); a.pot.mod = 20; // modig, så att striden varar tills den andra hinner fram
    for (let i = 0; i < 3; i++) SIM.newTing(s, 'fiskespjut', 1, SIM.BYN);
    const f = rovarGang(s, 3, { x: m.x + 12, y: m.y }, { anfaller: true }); f.sedd = s.now;
    const a0 = { x: a.x, y: a.y };
    const forstridMot = Math.min(...SIM.rovarna(s, f).map(r => Math.hypot(r.x - a.x, r.y - a.y)));
    korTills(s, () => !!SIM.flockStrid(s, f), 600);
    const g = SIM.flockStrid(s, f)!;
    const bybo = g.st.kampar.filter(k => k.sida === 0), rov = g.st.kampar.filter(k => k.sida === 1);
    const narmast = Math.min(...bybo.flatMap(x => rov.map(y => Math.hypot(x.x - y.x, x.y - y.y))));
    const motet = !!g && narmast < ROVARE.moter + 1 && forstridMot > ROVARE.moter + 1;
    const vantade = a.x - a0.x <= SIM.ROVARE.radFram + 2 && Math.hypot(a.x - a0.x, a.y - a0.y) <= SIM.ROVARE.samlAvst; // den som stod emot gick inte ut mot dem: väntade vid förrådet, eller bakom det på den andra (steg B.5 och B.17)
    // den som kommer till ger sig in i samma strid
    let kom = false;
    korTills(s, () => !!g.st.slut || kom, 300, () => { if (g.st.kampar.some(k => k.pid === b.id)) kom = true; });
    const medStat = (s.stat?.kartStridMed ?? 0) >= 1;
    // om rövarna vänder avgörs av poängen: blodet och övermakten, och modet, mot poängen för att slåss
    const ctx = (blod: number, hot: number, mod: number, kvar = 3, flytt = false) => {
      const r = { blod, pot: { mod }, thoughts: [], skill: {}, born: 0, gast: { sort: 'rovare', flytt } } as unknown as Person;
      return { s, f, r, folk: [], dt: 1, mal: m, fiende: a, ivagen: undefined, hot, last: 0, kvar } as unknown as Parameters<typeof SIM.ROVARHANDLINGAR.fly.poang>[0];
    };
    const fly = (blod: number, hot: number, mod = 10, kvar = 3) => SIM.ROVARHANDLINGAR.fly.poang(ctx(blod, hot, mod, kvar));
    const sla = (blod: number, hot: number, mod = 10) => SIM.ROVARHANDLINGAR.sla.poang(ctx(blod, hot, mod));
    const blodet = fly(0.4, 1) > fly(1, 1), hotet = fly(1, 3) > fly(1, 1), modet = fly(1, 3, 6) > fly(1, 3, 16), flocken = fly(1, 1, 10, 1) > fly(1, 1, 10, 3);
    const frisk = fly(1, 1.2) < sla(1, 1.2), slagen = fly(0.3, 3.5, 8, 1) > sla(0.3, 3.5, 8);
    // ... och i spelet: friska rövare med en försvarare framför sig går in i striden, skadade rövare med fyra framför sig vänder innan de möts
    const prov = (blod: number, forsvarare: number) => {
      const q = ny(), qz = SIM.zoneOf(q)!, qm = { x: qz.x + qz.w / 2, y: qz.y + qz.h / 2 }, qv = vuxna(q).slice(0, forsvarare);
      for (let i = 0; i < forsvarare + 3; i++) SIM.newTing(q, 'fiskespjut', 1, SIM.BYN);
      qv.forEach((p, i) => stall(q, p, qm.x + (i % 3) * 0.6, qm.y + Math.floor(i / 3) * 0.6));
      const qf = rovarGang(q, 3, { x: qm.x + 10, y: qm.y }, { anfaller: true }); qf.sedd = q.now;
      for (const r of SIM.rovarna(q, qf)) r.blod = blod;
      korTills(q, () => !!SIM.flockStrid(q, qf) || SIM.rovarna(q, qf).every(r => r.gast?.flytt), 600);
      const t0 = q.now, strid = !!SIM.flockStrid(q, qf);
      korTills(q, () => !SIM.flockStrid(q, qf), 600); // striden går tills den är slut (steg B.1: den räknas från när den började, så den ryms inte i slaget där den började)
      const flyr = SIM.rovarna(q, qf).filter(r => r.gast?.flytt).length, sek = (q.now - t0) / 1000;
      return { strid, flyr, sek };
    };
    const modiga = prov(1, 1), skadade = prov(0.45, 4);
    return [
      [`striden börjar där sidorna möts: närmast ${narmast.toFixed(1)} rutor mellan en bybo och en rövare, och gänget var ${forstridMot.toFixed(1)} rutor bort när det började`, motet],
      [`den som stod emot gick inte ut mot dem utan väntade (${Math.hypot(a.x - a0.x, a.y - a0.y).toFixed(1)} rutor från förrådet, steg B.5)`, vantade],
      [`${b.name}, som stod långt bakom, ger sig in i striden när hen kommer fram`, kom && medStat],
      [`att fly väger blodet som är förlorat (${fly(0.4, 1).toFixed(2)} mot ${fly(1, 1).toFixed(2)})`, blodet],
      [`... övermakten (${fly(1, 3).toFixed(2)} mot ${fly(1, 1).toFixed(2)})`, hotet],
      [`... modet (${fly(1, 3, 6).toFixed(2)} för den räddare mot ${fly(1, 3, 16).toFixed(2)})`, modet],
      [`... och hur många i gänget som är kvar (${fly(1, 1, 10, 1).toFixed(2)} mot ${fly(1, 1, 10, 3).toFixed(2)})`, flocken],
      [`en frisk rövare med få emot väljer att slåss (${sla(1, 1.2).toFixed(2)} mot ${fly(1, 1.2).toFixed(2)})`, frisk],
      [`en skadad rövare med många emot vänder (${fly(0.3, 3.5, 8, 1).toFixed(2)} mot ${sla(0.3, 3.5, 8).toFixed(2)})`, slagen],
      [`i spelet: friska rövare mot en försvarare slåss (strid ${modiga.strid ? 'ja' : 'nej'}), skadade mot fyra vänder direkt (${skadade.flyr} av 3 flyr, efter ${skadade.sek.toFixed(0)} s)`, modiga.strid && skadade.flyr === 3 && skadade.sek <= 30],
    ];
  },
};

SCENARIER.rovarflyr = {
  text: 'Steg B.2: rövarna som flyr och de som gömt sig. Försvararna jagar inte en rövare som flyr (den närmaste rövaren räknas bara bland dem som inte flyr), så efter en vunnen strid börjar ingen ny strid mot gänget som flyr. Den som gömt sig i ett hus dras inte in i striden och hotas inte av en rövare som går förbi',
  kor: () => {
    const { HOUR } = SIM;
    const ny = (seed: number) => { const s = createState(seed, START); klockan(s); for (const c of SIM.klanerOf(s)) c.inst = -60; for (const p of living(s)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * HOUR, carry: 0 }; return s; };
    const vuxna = (s: State) => living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vaktFran && SIM.ageOf(p, s.now) < SIM.ALDER.vaktTill);
    const stall = (s: State, p: Person, x: number, y: number) => { Object.assign(p, SIM.freeNear(s, x, y)); p.pot.mod = 16; p.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 2, led: 0, varnat: 1 } }; p.task = { act: 'forsvar', hot: 'rovare', phase: 'do', tx: p.x, ty: p.y, until: s.now + 4 * HOUR, carry: 0 }; };
    // 1) fyra med spjut mot två svaga rövare: byn vinner, gänget flyr, och ingen ny strid börjar mot dem som flyr
    let vann = 0, efterSeger = 0;
    for (const seed of [6, 7, 8, 9]) {
      const s = ny(seed), z = SIM.zoneOf(s)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 };
      const fyra = vuxna(s).slice(0, 4);
      for (let i = 0; i < 4; i++) SIM.newTing(s, 'fiskespjut', 1, SIM.BYN);
      fyra.forEach((p, i) => stall(s, p, m.x + (i % 2) * 0.8, m.y + Math.floor(i / 2) * 0.8));
      const f = rovarGang(s, 2, { x: m.x + 6, y: m.y }, { anfaller: true }); f.sedd = s.now;
      for (const r of SIM.rovarna(s, f)) { r.blod = 0.7; r.pot.mod = 4; }
      korTills(s, () => !!SIM.flockStrid(s, f), 900);
      const g = SIM.flockStrid(s, f);
      if (!g) continue;
      korTills(s, () => !!g.st.slut && !SIM.flockStrid(s, f), 1800);
      if (g.st.slut?.vinnare !== 0) continue;
      vann++;
      const n0 = s.stat?.rovarStrid ?? 0;
      korTills(s, () => !SIM.rovarna(s, f).length, 600);
      efterSeger += (s.stat?.rovarStrid ?? 0) - n0;
    }
    // 2) den som gömt sig i huset när gänget går förbi utanför
    let gomda = 0, drogs = 0, hotad = 0, kvar = 0;
    // (FRON=6,7,…,13 prövar fler frön, steg 16.3.290)
    for (const seed of (process.env.FRON ? process.env.FRON.split(',').map(Number) : [6, 7, 8])) {
      const s = ny(seed); medHus(s);
      for (const p of living(s)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * HOUR, carry: 0 };
      const rum = SIM.gridOf(s).rooms[0]; if (!rum) continue;
      const i = rum.tiles[0], q = vuxna(s)[0];
      q.x = i % SIM.W + 0.5; q.y = Math.floor(i / SIM.W) + 0.5; q.pot.mod = 3;
      // en gammal med lite mod gömmer sig också när fler fått larmet och rollerna väljs om (steg B.60: övermakten krymper, men viljan
      // räcker ändå inte till att hjälpa), så att det är gömmandet som prövas och inte ett rollbyte
      q.born = s.now - (SIM.ALDER.gammal + 5) * SIM.DAY;
      q.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 3, led: 0, varnat: 1 } };
      q.task = { act: 'gomma', phase: 'do', tx: q.x, ty: q.y, until: s.now + 4 * HOUR, carry: 0 };
      SIM.taRoll(s, q, 'rovare', 'gomd'); // hen har valt att gömma sig
      gomda++;
      // gänget går förbi utanför: på den närmaste fria rutan utanför rummet, minst två rutor bort (steg 15.1.58: väggarna dämpar
      // bara faran från den som inte är i samma rum)
      let ute = { x: q.x + 2, y: q.y + 2 };
      for (let r = 2, hittad = false; r < 12 && !hittad; r++) for (let dy = -r; dy <= r && !hittad; dy++) for (let dx = -r; dx <= r && !hittad; dx++) {
        const x = Math.floor(q.x) + dx, y = Math.floor(q.y) + dy;
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !SIM.inMap(x, y) || SIM.blocked(s, x, y) || SIM.roomAt(s, x, y)) continue;
        ute = { x: x + 0.5, y: y + 0.5 }; hittad = true;
      }
      const f = rovarGang(s, 3, ute, { anfaller: true }); f.sedd = s.now;
      const t0 = s.now; let drog = false, lamnade = false;
      korTills(s, () => s.now - t0 > 20 * 60 * 1000, 1500, () => { if (SIM.kartStrider(s).some(g => g.st.kampar.some(k => k.pid === q.id))) drog = true; if (s.rovare && f.folk.length && f.gor !== 'flyr' && !(q.task?.act === 'gomma' && SIM.iHus(s, q))) lamnade = true; });
      if (drog) drogs++;
      if (q.gavSig !== undefined) hotad++;
      if (!lamnade) kvar++;
    }
    return [
      [`efter en vunnen strid börjar ingen ny strid mot gänget som flyr (${vann} vunna strider, ${efterSeger} nya strider efteråt)`, vann >= 2 && efterSeger === 0],
      [`den som gömt sig i huset dras inte in i striden (${drogs} av ${gomda}) och hotas inte (${hotad})`, gomda >= 2 && drogs === 0 && hotad === 0],
      [`och är kvar i sitt gömställe så länge gänget är i byn (${kvar} av ${gomda})`, kvar === gomda],
    ];
  },
};

SCENARIER.rovarbjorn = {
  text: 'Steg 16.3.405: gänget på väg hem är inget nytt hot när ett djur anfaller det. En björn möter ett gäng som bär hem sitt byte, och gängets läge är flyr och rovarHot noll för byborna under hela striden. Slåss gänget med en bybo, på väg in eller på väg hem, är det ett hot igen',
  kor: () => {
    const { HOUR, MIN } = SIM;
    // byn sover, och alla vet om gänget
    const sov = (s: State) => { for (const p of living(s)) { p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * HOUR, carry: 0 }; p.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 3, led: 0, varnat: 1 } }; } };
    const varst = (s: State) => Math.max(...living(s).filter(p => !p.gast).map(p => SIM.rovarHot(s, p)));
    const medByte = (s: State, f: SIM.Rovarflock) => { for (const r of SIM.rovarna(s, f)) { r.gast!.bar = { skinn: 2 }; r.gast!.nojd = true; } };
    const iStrid = (s: State, f: SIM.Rovarflock) => SIM.kartStrider(s).find(g => !g.st.slut && g.st.kampar.some(k => k.pid !== undefined && f.folk.includes(k.pid)));
    // 1) björnen och gänget på väg hem, tre olika tider: striden kommer av sig själv när de ser varandra (djurMotRovare)
    let strider = 0, slag = 0, traffar = 0, hotade = 0, fore = 0, efter = 0; const lagen = new Set<string>();
    for (const seed of [6, 7, 8]) {
      const s = createState(seed, START);
      let t0: number | undefined;
      for (let t = s.now; t < s.now + 60 * SIM.DAY && t0 === undefined; t += 20 * MIN) if (SIM.isLight(t) && SIM.bjornarOf(s, t).some(d => d.art === 'bjorn')) t0 = t;
      if (t0 === undefined) continue;
      s.now = t0; sov(s);
      const b = SIM.bjornarOf(s).find(d => d.art === 'bjorn')!, f = rovarGang(s, 3, SIM.freeNear(s, b.x + 3, b.y), { anfaller: true });
      f.sedd = s.now; medByte(s, f);
      korTills(s, () => !!iStrid(s, f), 300, () => { if (!iStrid(s, f)) fore = Math.max(fore, varst(s)); });
      const g = iStrid(s, f);
      if (!g?.djur?.some(d => d.art === 'bjorn')) continue;
      strider++;
      korTills(s, () => !iStrid(s, f) || !f.folk.length, 1800, () => { if (!iStrid(s, f)) return; slag++; lagen.add(f.gor); if (varst(s) > 0) hotade++; });
      traffar += g.st.logg.filter(r => r.h === 'traff').length;
      korTills(s, () => !f.folk.length, 60, () => { if (f.folk.length) efter = Math.max(efter, varst(s)); });
    }
    // 2) gänget slåss med en bybo, på väg in mot byn eller på väg hem med bytet: ett hot under hela striden
    const motBybo = (hem: boolean) => {
      const s = createState(6, START); klockan(s); sov(s);
      const z = SIM.zoneOf(s)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 };
      const q = living(s).find(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vaktFran && SIM.ageOf(p, s.now) < SIM.ALDER.vaktTill)!;
      SIM.newTing(s, 'fiskespjut', 1, SIM.BYN); Object.assign(q, SIM.freeNear(s, m.x, m.y)); q.pot.mod = 16;
      q.task = { act: 'forsvar', hot: 'rovare', phase: 'do', tx: q.x, ty: q.y, until: s.now + 4 * HOUR, carry: 0 };
      const f = rovarGang(s, 3, { x: m.x + 6, y: m.y }, { anfaller: true }); f.sedd = s.now;
      let innan = 1;
      if (hem) { medByte(s, f); SIM.step(s, 1); innan = varst(s); const r = SIM.rovarna(s, f)[0]!; Object.assign(q, SIM.freeNear(s, r.x + 1, r.y)); SIM.kartStridBorja(s, 'skada', [[q], SIM.rovarna(s, f)], 'vid förrådet', { typ: 'rovare', flock: f.id }); }
      korTills(s, () => !!SIM.flockStrid(s, f), 600);
      const strid = !!SIM.flockStrid(s, f); let n = 0, hot = 0;
      korTills(s, () => !iStrid(s, f), 600, () => { if (iStrid(s, f)) { n++; if (varst(s) > 0) hot++; } });
      return { strid, n, hot, innan };
    };
    const inat = motBybo(false), hemat = motBybo(true);
    return [
      [`björnen slåss med gänget som bär hem bytet (${strider} av 3 gånger, ${slag} slag på klockan, ${traffar} träffar)`, strider >= 2 && slag > 0 && traffar > 0],
      [`gänget är inget hot under striden (${hotade} av ${slag} slag med rovarHot över noll, läget ${[...lagen].join(', ')})`, slag > 0 && hotade === 0 && lagen.size === 1 && lagen.has('flyr')],
      [`och inte före eller efter den (${fore.toFixed(2)} och ${efter.toFixed(2)})`, fore === 0 && efter === 0],
      [`anfaller gänget en bybo är det ett hot under hela striden (${inat.hot} av ${inat.n} slag)`, inat.strid && inat.n > 0 && inat.hot === inat.n],
      [`också ett gäng på väg hem blir ett hot när det slåss med en bybo (${hemat.innan.toFixed(2)} innan, sedan ${hemat.hot} av ${hemat.n} slag)`, hemat.strid && hemat.innan === 0 && hemat.n > 0 && hemat.hot === hemat.n],
    ];
  },
};

SCENARIER.rovarrop = {
  text: 'Steg B.3: rövarnas rop och namn. Rövarna ropar inte byns larm när de själva slåss, så ropet sprids bara bland byborna, och raden i loggen om en rövares sår säger Rövaren och namnet',
  kor: () => {
    const { HOUR } = SIM;
    let rovHort = 0, byHort = 0, rader = 0, utanTitel = 0, strider = 0;
    for (const seed of [6, 7, 8, 9]) {
      const s = createState(seed, START); klockan(s);
      for (const c of SIM.klanerOf(s)) c.inst = -60;
      const z = SIM.zoneOf(s)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 };
      const vuxna = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vaktFran && SIM.ageOf(p, s.now) < SIM.ALDER.vaktTill);
      for (let i = 0; i < 3; i++) SIM.newTing(s, 'fiskespjut', 1, SIM.BYN);
      for (const p of vuxna.slice(0, 3)) { Object.assign(p, SIM.freeNear(s, m.x, m.y)); p.pot.mod = 16; p.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 3, led: 0, varnat: 1 } }; p.task = { act: 'forsvar', hot: 'rovare', phase: 'do', tx: p.x, ty: p.y, until: s.now + HOUR, carry: 0 }; }
      const f = rovarGang(s, 3, { x: m.x + 6, y: m.y }, { anfaller: true }); f.sedd = s.now;
      const rov = SIM.rovarna(s, f);
      for (const p of vuxna) p.pot.styrka = p.pot.uthallighet = 20;
      for (const q of rov) { q.pot.styrka = q.pot.uthallighet = q.pot.smidighet = 12; q.pot.mod = 20; } // rövarna är svagare och blir skadade, men inte så svaga att de ger sig före första slaget (steg 16.3.184)
      korTills(s, () => !!SIM.flockStrid(s, f), 900);
      const g = SIM.flockStrid(s, f); if (!g) continue;
      strider++;
      korTills(s, () => !!g.st.slut, 1800);
      rovHort += rov.filter(r => r.larm?.['slagsmål']).length;
      byHort += living(s).filter(p => !p.gast && p.larm?.['slagsmål']).length;
      for (const r of rov) for (const e of s.log) if (e.text.includes(`${r.name} fick `)) { rader++; if (!e.text.includes(`Rövaren ${r.name} fick `)) utanTitel++; }
    }
    return [
      [`rövarna hör inte byns larm från sin egen strid (${rovHort} rövare i ${strider} strider), men byborna gör det (${byHort})`, strider >= 2 && rovHort === 0 && byHort > 0],
      [`raden om en rövares sår säger Rövaren och namnet (${rader} rader, ${utanTitel} utan)`, rader > 0 && utanTitel === 0],
    ];
  },
};

SCENARIER.samlas = {
  text: 'Steg B.5: försvararna samlas och väntar. De som ska slåss går inte ut mot rövarna utan samlas där gänget är på väg (förrådet), mellan gänget och målet, i en rad bredvid varandra, och striden börjar när rövarna anfaller. Ingen möter gänget ensam på vägen. Står gänget inne i byns område går byn emot det som förut',
  kor: () => {
    const { HOUR } = SIM;
    let strider = 0, vidMalet = 0, ensam = 0, utspridda = 0;
    const lagen: string[] = [];
    for (const seed of [6, 7, 8, 9, 10]) {
      const s = createState(seed, START); klockan(s);
      for (const c of SIM.klanerOf(s)) c.inst = -60;
      const z = SIM.zoneOf(s)!, mal = SIM.malet(s);
      const vuxna = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vaktFran && SIM.ageOf(p, s.now) < SIM.ALDER.vaktTill);
      for (const p of living(s)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * HOUR, carry: 0 };
      for (let i = 0; i < 4; i++) SIM.newTing(s, 'fiskespjut', 1, SIM.BYN);
      // fyra som står emot, utspridda i byn (någon närmare gänget än förrådet), och vet att gänget kommer
      const fyra = vuxna.slice(0, 4), hor = [{ x: 4, y: 0 }, { x: -4, y: 3 }, { x: 0, y: -5 }, { x: 7, y: 4 }];
      fyra.forEach((p, i) => { Object.assign(p, SIM.freeNear(s, mal.x + hor[i].x, mal.y + hor[i].y)); p.pot.mod = 16; p.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 3, led: 0, varnat: 1 } }; p.task = { act: 'forsvar', hot: 'rovare', phase: 'do', tx: p.x, ty: p.y, until: s.now + 4 * HOUR, carry: 0 }; });
      const ut = { x: Math.min(SIM.W - 3, z.x + z.w + 14), y: mal.y };
      const f = rovarGang(s, 3, ut, { anfaller: true }); f.sedd = s.now;
      korTills(s, () => !!SIM.flockStrid(s, f), 1800);
      const g = SIM.flockStrid(s, f); if (!g) continue;
      strider++;
      const by = g.st.kampar.filter(k => k.sida === 0), mx = by.reduce((a, k) => a + k.x, 0) / by.length, my = by.reduce((a, k) => a + k.y, 0) / by.length;
      const d = Math.hypot(mx - mal.x, my - mal.y), isar = Math.max(...fyra.filter(SIM.alive).map(p => Math.hypot(p.x - mx, p.y - my)));
      if (d <= SIM.ROVARE.radFram + 3) vidMalet++;
      if (by.length < 2) ensam++;
      if (isar > 5) utspridda++;
      lagen.push(`${d.toFixed(1)} rutor från förrådet, ${by.length} bybor`);
    }
    // gänget som står inne i byns område utan att anfalla: byn går emot det
    const s = createState(6, START); klockan(s);
    for (const c of SIM.klanerOf(s)) c.inst = -60;
    const mal = SIM.malet(s), q = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vaktFran && SIM.ageOf(p, s.now) < SIM.ALDER.vaktTill)[0];
    for (const p of living(s)) { p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * HOUR, carry: 0 }; p.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 2, led: 0, varnat: 1 } }; } // alla vet (ingen behöver hämtas)
    Object.assign(q, SIM.freeNear(s, mal.x, mal.y)); q.pot.mod = 16; q.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 2, led: 0, varnat: 1 } }; q.task = { act: 'forsvar', hot: 'rovare', phase: 'do', tx: q.x, ty: q.y, until: s.now + 4 * HOUR, carry: 0 };
    let inne = { x: mal.x, y: mal.y };
    for (let r = 9; r >= 7 && inne.x === mal.x; r--) for (let v = 0; v < 32; v++) { const x = mal.x + Math.cos(v * 0.2) * r, y = mal.y + Math.sin(v * 0.2) * r; if (SIM.utanforByn(s, x, y) < 1 && !SIM.blocked(s, x, y)) { inne = { x, y }; break; } } // inne i byns område, en bit från förrådet
    Object.assign(q, SIM.freeNear(s, 2 * mal.x - inne.x, 2 * mal.y - inne.y)); q.task!.tx = q.x; q.task!.ty = q.y; // på andra sidan förrådet
    const fi = rovarGang(s, 2, inne); fi.sedd = s.now;
    let gickMot = false;
    korTills(s, () => !!SIM.flockStrid(s, fi), 600, () => { if (q.task?.why?.includes('går mot dem') && Math.min(...SIM.rovarna(s, fi).map(r => Math.hypot(r.x - q.x, r.y - q.y))) < 9) gickMot = true; });
    return [
      [`striden börjar vid förrådet, där byborna väntar (${vidMalet} av ${strider}: ${lagen.join('; ')})`, strider >= 4 && vidMalet === strider],
      [`ingen möter gänget ensam (${ensam} strider började med en bybo) och de står samlade (${utspridda} gånger mer än fem rutor isär)`, ensam === 0 && utspridda === 0],
      [`ett gäng som står inne i byn utan att anfalla går byn emot (${gickMot ? 'ja' : 'nej'})`, gickMot],
    ];
  },
};

SCENARIER.spridning = {
  text: 'Steg B.6: spridningen i striden. Var och en väljer helst en motståndare som inte redan har många mot sig (STRID.trangsel), den som redan slåss med någon lockar inte mer (STRID.ringa) och vännerna står en bit isär (STRID.van). Fyra bybor mot fyra rövare går mot fyra olika rövare',
  kor: () => {
    const { HOUR } = SIM;
    let prov = 0, fyra = 0, olika = 0, narmast = Infinity;
    for (const seed of [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]) { // tolv byar: varje val är en vägning, och med sex avgör slumpen
      const s = createState(seed, START); klockan(s);
      for (const c of SIM.klanerOf(s)) c.inst = -60;
      const mal = SIM.malet(s), by = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vaktFran && SIM.ageOf(p, s.now) < SIM.ALDER.vaktTill).slice(0, 4);
      if (by.length < 4) continue;
      for (const p of living(s)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * HOUR, carry: 0 };
      const f = rovarGang(s, 4, { x: mal.x + 3, y: mal.y });
      const rov = SIM.rovarna(s, f); if (rov.length < 4) continue;
      // byborna i en klunga, rövarna på en rad framför dem: utan spridning går flera mot samma
      by.forEach((p, i) => Object.assign(p, SIM.freeNear(s, mal.x - 1 + (i % 2) * 0.7, mal.y + Math.floor(i / 2) * 0.7)));
      rov.forEach((r, i) => Object.assign(r, SIM.freeNear(s, mal.x + 3, mal.y - 3 + i * 2)));
      for (const p of [...by, ...rov]) { p.pot.mod = 20; p.blod = 1; }
      for (const p of by) p.pot.styrka = Math.max(p.pot.styrka, 10); // fyra som står kvar: den tydligt svagare drar sig undan före första slaget (steg 16.3.184)
      const g = SIM.kartStridBorja(s, 'skada', [by, rov], 'för att pröva');
      let mal4 = new Set<number | undefined>(); // flest olika mål under de första sex sekunderna, innan någon fallit
      for (let i = 0; i < 12 && !g.st.kampar.some(k => k.lage !== 'strid'); i++) {
        step(s, SIM.nastaSteg(s));
        const nu = new Set(g.st.kampar.filter(k => k.sida === 0 && k.lage === 'strid' && k.mal !== undefined).map(k => k.mal));
        if (nu.size > mal4.size) mal4 = nu;
      }
      prov++; olika += mal4.size; if (mal4.size === 4) fyra++;
      const vann = g.st.kampar.filter(k => k.sida === 0 && k.lage === 'strid');
      for (const a of vann) for (const b of vann) if (a !== b) narmast = Math.min(narmast, Math.hypot(a.x - b.x, a.y - b.y));
    }
    return [
      [`fyra bybor mot fyra rövare går mot fyra olika (${fyra} av ${prov} gånger, i snitt ${(olika / Math.max(1, prov)).toFixed(1)} olika)`, prov >= 8 && fyra >= prov * 0.7 && olika / prov >= 3.6], // mätt på tolv byar: 10 av 12 och i snitt 3,8 olika före banret (steg 15.5.13), 9 av 12 och 3,8 efter
      [`vännerna står isär (närmast ${narmast.toFixed(2)} rutor, STRID.van ${SIM.STRID.van})`, narmast >= SIM.STRID.van * 0.8],
    ];
  },
};

SCENARIER.trangselby = {
  text: 'Steg B.9: byborna sprider ut sig. Den som väljer var hen ska stå, sitta eller vänta fritt prövar några platser och tar den där färst står eller är på väg (VAL.trangsel per person inom VAL.isar rutor), och alla som väljer en plats fritt frågar samma ställe (glesPlats i val.ts). Tio bybor som värmer sig vid elden, vilar på marken eller håller vakt står inte på samma ruta',
  kor: () => {
    const { HOUR } = SIM;
    const res: Record<string, { par: number; tatt: number; ruta: number; n: number }> = {};
    for (const act of ['varma', 'vila', 'vakt'] as SIM.Act[]) {
      const r = res[act] = { par: 0, tatt: 0, ruta: 0, n: 0 };
      for (const seed of [1, 2, 3, 4, 5]) {
        const s = createState(seed, START); klockan(s);
        const folk = living(s);
        while (folk.length < 10) { const q = SIM.cloneState(s).people[0]; q.id = 1000 + folk.length; s.people.push(q); folk.push(q); }
        const at: { x: number; y: number }[] = [];
        for (const p of folk.slice(0, 10)) {
          p.task = undefined;
          const u = SIM.spotFor(s, act, p);
          p.task = { act, phase: 'go', tx: u.x, ty: u.y, until: s.now + HOUR, carry: 0 };
          at.push(u); r.n++;
        }
        for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
          r.par++;
          if (Math.hypot(at[i].x - at[j].x, at[i].y - at[j].y) < SIM.TRANGSEL.isar) r.tatt++;
          if (Math.floor(at[i].x) === Math.floor(at[j].x) && Math.floor(at[i].y) === Math.floor(at[j].y)) r.ruta++;
        }
      }
    }
    return Object.entries(res).map(([act, r]) => [`${act}: tio bybor, ${r.tatt} av ${r.par} par närmare än ${SIM.TRANGSEL.isar} rutor; ${r.ruta} par i samma ruta`, r.tatt <= r.par * 0.02] as [string, boolean]);
  },
};

SCENARIER.rovarstrid = {
  text: 'Striden med rövarna på kartan (steg 6.6.10, 10.1.14, rovare.ts, kartstrid.ts): striden börjar där sidorna möts, vid förrådet där byn väntar, och går i spelets tid, steg för steg. Den som kommer fram under striden ger sig in i den, rövarna står där striden har dem, och när den är slut skrivs rapporten i byn. Byn går i korta steg medan faran är nära, så att ett långt steg och många korta ger samma utfall.',
  kor: () => {
    const s = createState(6, START); klockan(s);
    for (const c of SIM.klanerOf(s)) c.inst = -60;
    const z = SIM.zoneOf(s)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 };
    // gänget kommer från den öppnaste sidan: är det en sjö eller tät skog i vägen går de runt eller sakta, och kommer fram en i taget eller när alla redan står i raden
    const hinder = ([ux, uy]: number[]) => { let n = 0; for (let l = -8; l <= 15; l++) for (let t = -4; t <= 4; t++) { const x = m.x + ux * l - uy * t, y = m.y + uy * l + ux * t; if (SIM.blocked(s, x, y) || SIM.isForest(s, SIM.tileOf(x, y))) n++; } return n; };
    const [ux, uy] = [[1, 0], [-1, 0], [0, 1], [0, -1]].sort((p, q) => hinder(p) - hinder(q))[0], vid = (l: number) => ({ x: m.x + ux * l, y: m.y + uy * l });
    const vuxna = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vaktFran && SIM.ageOf(p, s.now) < SIM.ALDER.vaktTill);
    for (const p of living(s)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * HOUR, carry: 0 };
    const [a, b, c] = vuxna;
    for (const p of [a, b]) { Object.assign(p, SIM.freeNear(s, vid(0.5).x, vid(0.5).y)); p.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 3, led: 0, varnat: 1 } }; p.task = { act: 'forsvar', hot: 'rovare', phase: 'do', tx: p.x, ty: p.y, until: s.now + HOUR, carry: 0 }; }
    // en till står en bit bort och kommer fram under striden
    Object.assign(c, SIM.freeNear(s, vid(-5).x, vid(-5).y)); c.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 3, led: 0, varnat: 1 } }; c.task = { act: 'forsvar', hot: 'rovare', phase: 'do', tx: c.x, ty: c.y, until: s.now + HOUR, carry: 0 };
    for (const p of vuxna.slice(0, 3)) { p.pot.mod = 14; p.pot.styrka = Math.max(p.pot.styrka, 10); } // tre som slåss: är de för svaga mot gänget gömmer de sig, och då blir ingen strid av (Tre roller vid larm)
    const f = rovarGang(s, 3, vid(14), { anfaller: true }); f.sedd = s.now;
    const bort = { x: c.x, y: c.y };
    korTills(s, () => !!SIM.flockStrid(s, f), 600, () => { if (!SIM.kartStridAv(s, c)) Object.assign(c, bort); }); // hen hålls kvar där tills striden har börjat
    const g = SIM.flockStrid(s, f), st = g?.st;
    if (!g) return [['rövarna och försvararna möts, och striden börjar', false]];
    const forst = g.st.kampar.map(k => ({ pid: k.pid, sida: k.sida, x: k.x, y: k.y })), byn = forst.filter(k => k.sida === 0), rov = forst.filter(k => k.sida === 1);
    // där de möts: den närmaste rövaren har kommit inom ROVARE.moter från en försvarare, och platsen är vid förrådet (gänget börjar 14 rutor bort, och byn går inte ut mot det). Sedan får striden flytta sig: den som backar undan drar den med sig
    const mots = Math.min(...rov.flatMap(r => byn.map(q => Math.hypot(r.x - q.x, r.y - q.y)))), fran = Math.min(...rov.map(r => Math.hypot(r.x - m.x, r.y - m.y)));
    const borjar = a.task?.act === 'strid' && b.task?.act === 'strid' && (s.stat?.rovarStrid ?? 0) === 1 && mots <= SIM.ROVARE.moter;
    // samma strid med ett långt steg (300 s) och med korta (1 s): byn delar upp steget själv medan faran är nära
    const lang = cloneState(s), kort = cloneState(s);
    let mitt = false, dar = true, kvar = true, slag = false, kom = false;
    korTills(s, () => !!g.st.slut, 900, () => {
      if (!g.st.slut) mitt = true;
      for (const r of SIM.rovarna(s, f)) { const k = g.st.kampar.find(q => q.pid === r.id); if (k && !g.fri?.includes(r.id) && !['flykt', 'ger', 'borta', 'dod'].includes(k.lage) && (r.x !== k.x || r.y !== k.y)) dar = false; } // (den som flyr springer mot kanten)
      for (const p of [a, b, c]) if (!g.st.slut && g.st.kampar.some(k => k.pid === p.id && k.lage === 'strid' && !k.hjalp) && p.task?.act !== 'strid') kvar = false;
      if (!forst.some(k => k.pid === c.id) && g.st.kampar.some(k => k.pid === c.id && !k.hjalp)) kom = true;
      if (g.st.logg.some(r => (r.h === 'traff' || r.h === 'miss' || r.h === 'tog') && r.a !== undefined && r.b !== undefined && g.st.kampar.find(k => k.id === r.a)!.sida !== g.st.kampar.find(k => k.id === r.b)!.sida)) slag = true;
    });
    const rapport = s.stridRapporter?.[s.stridRapporter.length - 1];
    const slut = !!st?.slut && !SIM.kartStrider(s).includes(g) && !!rapport && /rövare/.test(rapport.orsak) && rapport.vinnare === st.slut.vinnare && !SIM.kartStridAv(s, c);
    const gl = SIM.flockStrid(lang, lang.rovare!)!, gk = SIM.flockStrid(kort, kort.rovare!)!;
    for (let i = 0; i < 4; i++) SIM.step(lang, 300);
    for (let i = 0; i < 1200; i++) SIM.step(kort, 1);
    /* striden själv, när den tog slut: vem som vann, när, och hur var och en mådde (det som händer efteråt räknas inte) */
    const utfall = (q: SIM.KartStrid) => JSON.stringify([q.st.slut, q.st.kampar.map(k => [k.lage, Math.round(k.blod * 1000)])]);
    const lika = !!gl.st.slut && !!gk.st.slut && utfall(gl) === utfall(gk);
    return [
      ['rövarna och försvararna börjar slåss där de möts, och de står kvar i striden', borjar && kvar],
      ['striden går steg för steg i spelets tid, och rövarna står där striden har dem', mitt && dar],
      [`den börjar vid förrådet, där byn väntar (den närmaste rövaren är ${fran.toFixed(1)} rutor därifrån)`, fran <= SIM.ROVARE.moter + 4],
      ['någon slår någon på den andra sidan', slag],
      ['den som kommer fram under striden ger sig in i den', kom],
      ['striden tar slut och rapporten sparas i byn', slut],
      [`samma strid med ett steg på 300 s och med 1200 steg på 1 s slutar likadant (${utfall(gl).slice(0, 60)}…)`, lika],
    ];
  },
};

SCENARIER.rovarbyte = {
  text: 'Plundringen och flykten på kartan (steg 6.6.11, rovare.ts): när ingen står emot tar varje rövare som når förrådet så mycket de kan bära, det med högst pris per vikt först, och bär dem. Sedan bär de hem mot kanten. Den som faller (här i en tornado) tappar det hen bär där hen ligger, och det är byns igen.',
  kor: () => {
    const s = createState(6, START);
    const z = SIM.zoneOf(s)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 };
    for (const p of living(s)) { Object.assign(p, SIM.freeNear(s, m.x + 40, m.y + 40)); p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * HOUR, carry: 0 }; } // alla sover långt bort: ingen står emot
    addTo(s, 'skinn', 300); addTo(s, 'rep', 300); // mer än tre rövare orkar (skinn och rep är lätta, steg 16.3.295)
    const fore = SAK_LIST.reduce((n, k) => n + (SAKER[k]!.redskap ? 0 : amountOf(s, k)), 0);
    const f = rovarGang(s, 3, { x: m.x + 3, y: m.y }, { anfaller: true });
    korTills(s, () => !s.rovare || !!f.klar, 1800);
    const efter = SAK_LIST.reduce((n, k) => n + (SAKER[k]!.redskap ? 0 : amountOf(s, k)), 0);
    const folk = s.rovare ? SIM.rovarna(s, s.rovare) : [], bars = folk.map(r => Object.values(r.gast?.bar ?? {}).reduce((a, b) => a + b, 0));
    const tog = !!f.klar && folk.length === 3 && bars.every(n => n > 0) && Math.round(fore - efter) === bars.reduce((a, b) => a + b, 0);
    const vardast = folk.every(r => Object.keys(r.gast?.bar ?? {}).every(k => SIM.grundvarde(k) >= Math.min(SIM.grundvarde('skinn'), SIM.grundvarde('rep'))));
    // de bär hem var för sig: avståndet från förrådet växer för alla
    const fran0 = folk.map(r => Math.hypot(r.x - m.x, r.y - m.y));
    for (let i = 0; i < 2; i++) SIM.step(s, 5);
    const folk2 = s.rovare ? SIM.rovarna(s, s.rovare) : []; if (!s.rovare) return [[`rövarna finns kvar efter plundringen (${bars.join(",")}, ${fore - efter}, ${s.stat?.rovarBorta})`, false]];
    const bort = folk2.length === 3 && folk2.every((r, j) => Math.hypot(r.x! - m.x, r.y! - m.y) > fran0[j] + 1);
    // tornadon dödar dem: bytet ligger där de föll
    const platser = folk2.map(r => ({ x: Math.floor(r.x!), y: Math.floor(r.y!) }));
    // högarna där de föll och på rutorna runt (det som inte ryms i en stack läggs intill)
    const hogar = () => SIM.pilesOf(s).filter(a => platser.some(q => Math.abs(q.x - a.x) <= 3 && Math.abs(q.y - a.y) <= 3) && !SAKER[a.k]!.redskap).reduce((n, a) => n + a.n, 0);
    const h0 = hogar();
    SIM.rovarTornado(s, s.rovare!, 0, 1, 0, [0, 0], () => 0);
    const tappat = !s.rovare && Math.round(hogar() - h0) === (s.stat?.rovarTappat ?? 0) && (s.stat?.rovarTappat ?? 0) > 0;
    return [
      [`varje rövare tar så mycket hen kan bära ur förrådet, sak för sak (${bars.join(', ')})`, tog],
      ['de tar det mest värda först', vardast],
      ['de bär hem bort från förrådet', bort],
      ['den som faller tappar det hen bär där hen ligger', tappat],
    ];
  },
};

SCENARIER.entitag = {
  lang: true,
  text: 'Steg 4.5.3.6: vid en arbetsbänk arbetar en i taget (STATIONER `samtidigt`, annars 1). Står någon redan vid bänken väljer en annan en annan bänk av samma sort eller ett annat arbete, och i en by som arbetar står aldrig två vid samma bänk',
  kor: () => {
    const s = createState(2, START); tandEld(s);
    const st = medBank(s, 'flatarbank');
    for (const r of s.people) r.tek = { ...r.tek, kniv: 1, flatarbank: 1, korg: 1 };
    const [a, b] = living(s);
    const at = SIM.vidStation(st);
    a.task = { act: 'korg', phase: 'do', tx: at.x, ty: at.y, until: s.now + HOUR, carry: 0 } as Task;
    const ledigForA = SIM.stationFor(s, 'korg', a) === st && SIM.kanGoras(s, 'korg', a);
    const fullForB = SIM.stationFull(s, st, b) && !SIM.stationFor(s, 'korg', b) && !SIM.kanGoras(s, 'korg', b) && SIM.kanGoras(s, 'korg');
    // en bänk till bredvid, där det är fritt framför den
    const st2: SIM.Station = { ...st, id: s.nextStation = (s.nextStation ?? 0) + 1, x: st.x + 3 };
    s.stationer!.push(st2);
    for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3], [4, 2], [-4, 2]]) { Object.assign(st2, { x: st.x + dx, y: st.y + dy }); SIM.touch(s); if (SIM.framFri(s, st2)) break; }
    const andra = SIM.stationFor(s, 'korg', b) === st2;
    a.task = undefined;
    // i en by med två vuxna som arbetar: aldrig två vid samma bänk
    setMat(s, { bar: 300 }); setAmount(s, 'ved', 60); setAmount(s, 'grenar', 60); setAmount(s, 'rep', 20);
    let dubbel = 0, vid = 0;
    for (let h = 0; h < 72 * 6; h++) {
      kor(s, 1 / 6);
      for (const t of [st, st2]) {
        const n = living(s).filter(q => q.task?.phase === 'do' && SIM.stationDef(t.k)!.gor.includes(q.task.act) && (p => Math.abs(q.task!.ty - p.y) < 0.3 && Math.abs(q.task!.tx - p.x) < 1)(SIM.vidStation(t))).length;
        if (n > 1) dubbel++; if (n) vid++;
      }
    }
    return [
      ['den som redan står vid bänken kan arbeta vidare där', ledigForA],
      ['en annan får inte plats vid den upptagna bänken', fullForB],
      ['hen väljer den andra bänken av samma sort', andra],
      [`aldrig två vid samma bänk (${dubbel} gånger av ${vid} med någon vid en bänk)`, dubbel === 0],
    ];
  },
};

SCENARIER.testborta = {
  text: 'Ta bort i testläget (steg 4.5.7.8): möbler, stationer och lagerplatser kan tas bort i testläget, och det som togs bort tas bort ur den riktiga byn också när testläget slutar (ui/testborta.ts). Det som låg i en kista eller på en lagerplats blir liggande där på marken. Allt annat i testläget är en kopia, och byns sista lagerplats kan inte tas bort.',
  kor: () => {
    utanWebblasare();
    const s = createState(6, START);
    rikBy(s);
    const z0 = SIM.zonesOf(s)[0], kista: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'kista', x: z0.x + z0.w + 1, y: z0.y, kvar: 0 };
    (s.stationer ??= []).push(kista);
    const yxa = SIM.newTing(s, 'yxa', 1, BYN);
    yxa.vid = kista.id; yxa.x = kista.x; yxa.y = kista.y;
    const z2 = { x: z0.x, y: z0.y + z0.h + 2, w: 2, h: 2, namn: 'Andra lagret' };
    s.lagren = [...SIM.zonesOf(s), z2];
    (s.stackar ??= []).push({ k: 'sten', n: 3, c: 1, x: z2.x, y: z2.y });
    SIM.touch(s);
    const antal = SIM.stationerOf(s).length, folk = s.people.length;
    // testläget: en kopia av byn
    const real = s, kopia = SIM.cloneState(s);
    setByn(kopia); ui.testMode = true; ui.testBorta = { st: [], lager: [] };
    const el = (test: string) => ({ closest: () => ({ dataset: { test } }) }) as unknown as HTMLElement;
    taBortITest(kopia, SIM.stationById(kopia, kista.id)!); const st = true;
    const kz = SIM.zonesOf(kopia), i2 = kz.findIndex(q => q.x === z2.x && q.y === z2.y);
    ui.lagerNr = i2;
    const lz = lagerFlik.klick!(el('lagerbort'));
    kopia.people.pop(); // något annat som händer i testläget följer inte med
    ui.testMode = false; testBortaIByn(real); setByn(real);
    const ry = SIM.tingOf(real).find(k => k.id === yxa.id), sten = SIM.pilesOf(real).find(a => a.k === 'sten' && a.x === z2.x && a.y === z2.y);
    const ensam = createState(6, START), enda = SIM.zonesOf(ensam)[0];
    return [
      ['i kopian togs kistan och lagerplatsen bort med knapparna', st && lz && !SIM.stationById(kopia, kista.id) && SIM.zonesOf(kopia).length === kz.length - 1],
      ['den riktiga byn är utan kistan och den andra lagerplatsen', !SIM.stationById(real, kista.id) && SIM.stationerOf(real).length === antal - 1 && !SIM.zonesOf(real).some(q => q.x === z2.x && q.y === z2.y)],
      ['yxan som låg i kistan ligger kvar på rutan', !!ry && ry.vid === undefined && ry.x === kista.x && ry.y === kista.y],
      ['stenarna på lagerplatsen ligger kvar på marken', !!sten && sten.n === 3 && !sten.stored],
      ['allt annat i testläget var en kopia', real.people.length === folk],
      ['byns sista lagerplats kan inte tas bort', !!SIM.lagerHinder(ensam) && !SIM.taBortLager(ensam, enda) && SIM.zonesOf(ensam).length === 1],
      ['listan över det borttagna töms', ui.testBorta.st.length === 0 && ui.testBorta.lager.length === 0],
    ];
  },
};

SCENARIER.forvarlista = {
  text: 'Det som förvaras i en kista eller på en hylla visas som i ett lager (steg 4.5.7.9): ett tryck på kistan eller hyllan visar innehållet i samma lista som lagret, med symbol, namn, antal, kvalitet och skick. Bara panelen.',
  kor: () => {
    utanWebblasare();
    const s = createState(6, START);
    rikBy(s); setByn(s);
    const z0 = SIM.zonesOf(s)[0], ny = (k: string, x: number, y: number) => { const t: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k, x, y, kvar: 0 }; (s.stationer ??= []).push(t); return t; };
    const kista = ny('kista', z0.x + z0.w + 1, z0.y), hylla = ny('hylla', z0.x, z0.y);
    kista.ag = living(s)[0].id;
    const yxa = SIM.newTing(s, 'yxa', 1, kista.ag); yxa.vid = kista.id; yxa.x = kista.x; yxa.y = kista.y; yxa.c = 0.5;
    (s.stackar ??= []).push({ k: 'sten', n: 3, c: 1, x: hylla.x, y: hylla.y });
    SIM.touch(s);
    ui.stationId = kista.id; const k = stationFlik.html();
    ui.stationId = hylla.id; const h = stationFlik.html();
    const tom = ny('kista', z0.x + z0.w + 2, z0.y); ui.stationId = tom.id; const t = stationFlik.html();
    return [
      ['kistan visar yxan i lagrets lista med skicket', /<dl class="kv stk">/.test(k) && k.includes(SIM.sakNamn('yxa')) && k.includes(`data-sak="t:${yxa.id}"`) && k.includes('50 %')],
      ['hyllan visar stenarna med antalet, som i lagret', /<dl class="kv stk">/.test(h) && /Sten 3 st/.test(h) && h.includes('100 %')],
      ['en tom kista säger att den är tom', t.includes('tom') && !/<dl class="kv stk">/.test(t)],
      ['rubrikerna står i samma ordning för alla stationer (Här görs, Material, Redskap, Förvaring, Platser, Sovplats, Tillbehör), och arbetstiden på en egen rad i hela ord (steg 11.1.56, 12.1.227)', [k, h].every(x => { const ord = ['Här görs', 'Material', 'Redskap', 'Förvaring', 'Platser', 'Sovplats', 'Tillbehör'].map(r => x.search(new RegExp(`<h3[^>]*>${r}`))).filter(i => i >= 0); return ord.every((v, i) => i === 0 || v > ord[i - 1]) && /<p>Arbete [a-zåäö ]+<\/p>/.test(x) && !/<p>Arbete [^<]*\d/.test(x); })],
    ];
  },
};

SCENARIER.kronikakat = {
  lang: true,
  text: 'Steg 9.2.73: krönikans kategorier. Varje krönikerad har ett slag, och registret KRONIKA_KAT säger vilken kategori slaget hör till: en födsel under Liv. En rad med kategoriernas symboler överst filtrerar, och en rad utan slag ur en gammal sparfil står bara när ingen kategori är vald',
  kor: () => {
    utanWebblasare();
    const s = createState(6, START);
    for (let i = 0; i < 3 * STEG_DYGN; i++) step(s, BEAT);
    const K = s.hist!.kronika, okanda = [...new Set(K.filter(r => r[2] !== undefined && !SIM.kronikaKat(r[2])).map(r => r[2]))];
    // alla slag som koden skriver (kronika, kronikaVid och kronikaBer med ett fast slag), jämförda med registret (steg 12.1.65)
    const simMapp = new URL('../../sim/', import.meta.url), kod = readdirSync(simMapp).filter(f => f.endsWith('.ts')).map(f => readFileSync(new URL(f, simMapp), 'utf8')).join('\n');
    const iKoden = [...new Set([...kod.matchAll(/\bkronika(?:Vid)?\(s,[^;]*?, '(\w+)'\)(?!\})/g), ...kod.matchAll(/\bkronikaBer\(s, '(\w+)'/g)].map(m => m[1]))];
    const utanKat = iKoden.filter(k => !SIM.kronikaKat(k));
    const a = living(s)[0];
    SIM.kronikaBer(s, 'k_fodd', a.id, { ...SIM.personFalt(a), mor: a.name, far: a.name });
    const fodd = K[K.length - 1];
    K.push([s.now, 'En rad ur en gammal sparfil.']);
    setByn(s);
    Object.assign(kronikaVal, { viktigt: true, ar: undefined, kat: undefined });
    const alla = kronikaFlik.html();
    kronikaVal.kat = 'liv';
    const liv = kronikaFlik.html();
    kronikaVal.kat = 'strid';
    const strid = kronikaFlik.html();
    kronikaVal.kat = undefined;
    const symboler = (alla.match(/data-kkat=/g) ?? []).length, utanTaggar = (h: string) => h.replace(/<[^>]+>/g, '');
    return [
      [`alla slag i krönikan har en kategori${okanda.length ? ` (saknas: ${okanda.join(', ')})` : ''}`, okanda.length === 0],
      [`alla ${iKoden.length} slag som koden skriver har en kategori${utanKat.length ? ` (saknas: ${utanKat.join(', ')})` : ''}`, iKoden.length > 20 && utanKat.length === 0],
      [`en födsel hamnar under Liv (${fodd[2]} → ${SIM.kronikaKat(fodd[2])})`, SIM.kronikaKat(fodd[2]) === 'liv'],
      [`raden med kategoriernas symboler: sju i Händelser, Skrifter och Fritid är egna delar (${symboler}, steg 11.1.34)`, symboler === SIM.KRONIKA_KAT.length - 2 && /data-kdel="skrifter"/.test(alla) && /data-kdel="fritid"/.test(alla) && !/data-kkat="(skrift|fritid)"/.test(alla)],
      ['Liv visar födseln, Strid inte', utanTaggar(liv).includes(fodd[1].slice(0, 10)) && !utanTaggar(strid).includes(fodd[1].slice(0, 10))], // texten utan märkningen: namnen är länkar
      ['raden utan slag står bara när ingen kategori är vald', alla.includes('En rad ur en gammal sparfil') && !liv.includes('En rad ur en gammal sparfil')],
    ];
  },
};

SCENARIER.skriftlista = {
  text: 'Steg 10.6.8: krönikans kategori Skrifter. En lista överst över alla stenar, blad och böcker som finns i byn, nyast först, med stadiets symbol, kvalitetsmärket, titeln och var de finns. Ett tryck på raden visar texten, tre knappar väljer stadium, och en skrift som brunnit försvinner ur listan; för en sten eller en bok skrivs då en rad i krönikan',
  kor: () => {
    utanWebblasare();
    const s = createState(6, START), p = living(s)[0];
    SIM.runstenarOf(s).push({ id: 1, x: 10, y: 10, t: s.now, slag: 'minne', av: { id: p.id, namn: p.name }, om: { id: 999, namn: 'Ulv' }, text: 'Här ligger Ulv.', runor: SIM.runor('Här ligger Ulv.') });
    const b = SIM.newTing(s, 'blad', 1, p.id); b.skrift = { slag: 'lardom', av: { id: p.id, namn: p.name }, t: s.now + 1, titel: 'Om faror', text: 'Ulvar vid ån.', q: 1 };
    const bok = SIM.newTing(s, 'bok', 1, p.id); bok.gjord = s.now + 2;
    bok.delar = [{ slag: 'kunskap', av: { id: p.id, namn: p.name }, t: s.now + 2, titel: 'Om garvning', text: 'Skinn blir läder.', tek: 'garvning', q: 3 }];
    SIM.placeTools(s);
    SIM.runstenTimme(s);
    setByn(s);
    Object.assign(kronikaVal, { del: 'skrifter', viktigt: true, ar: undefined, kat: undefined, stad: undefined, skrift: undefined });
    const h = kronikaFlik.html(), rader = (x: string) => (x.match(/data-kskrift="/g) ?? []).length;
    const ordning = [...h.matchAll(/data-kskrift="([^"]+)"/g)].map(m => m[1]);
    kronikaVal.stad = 'bok';
    const hBok = kronikaFlik.html();
    kronikaVal.skrift = `ting-${bok.id}`;
    const hOppen = kronikaFlik.html();
    kronikaVal.stad = undefined; kronikaVal.skrift = `sten-1`;
    const hSten = kronikaFlik.html();
    kronikaVal.skrift = undefined;
    // bladet och boken brinner
    s.ting = SIM.tingOf(s).filter(t => t !== b && t !== bok);
    SIM.runstenTimme(s);
    const hEfter = kronikaFlik.html(), K = s.hist?.kronika ?? [];
    const bortRad = K.some(k => k[2] === 'k_skriftBorta');
    const forsta = K.some(k => k[2] === 'k_bokBorjad');
    Object.assign(kronikaVal, { del: 'handelser', kat: undefined, stad: undefined, skrift: undefined });
    return [
      [`en sten, ett blad och en bok ger tre rader, nyast först (${ordning.join(', ')})`, rader(h) === 3 && ordning[0] === `ting-${bok.id}` && ordning[2] === 'sten-1'],
      ['tre knappar väljer stadium, och knappen för böckerna visar bara boken', (h.match(/data-kstad="/g) ?? []).length === 3 && rader(hBok) === 1 && hBok.includes(`data-kskrift="ting-${bok.id}"`)],
      ['boken visar sina delar', /class="bokdelar"[\s\S]*Om garvning/.test(hOppen)],
      ['stenen visar runorna överst och platsen går att trycka på', /class="runor"[\s\S]*Här ligger Ulv/.test(hSten) && h.includes('data-kplats="10,10"')],
      ['kvalitetsmärket står på bladet', /data-kskrift="ting-\d+"[^>]*>[^]*?class="kvm"/.test(h)],
      [`det brända bladet och boken försvinner ur listan (${rader(hEfter)} kvar), och krönikan säger att boken är borta`, rader(hEfter) === 1 && bortRad],
      [`kategorin finns med sina slag (runsten och skrift under ${SIM.kronikaKat('skrift')})`, SIM.kronikaKat('runsten') === 'skrift' && SIM.kronikaKat('skrift') === 'skrift' && !forsta],
    ];
  },
};

SCENARIER.kronikalista = {
  lang: true,
  text: 'Krönikan och händelserna i en lista (steg 5.4.2 och 10.2.60, ui/flikar/kronika.ts): en rad symboler där en i taget är vald (det viktiga, kategorierna och allt), alltid nyast först under en rubrik per år, och stenen Byns tal alla byns grafer (steg 9.3.2). Man bläddrar år för år. Bara panelen.',
  kor: () => {
    utanWebblasare();
    const s = createState(6, START);
    for (let i = 0; i < 2 * STEG_DYGN; i++) step(s, BEAT);
    setByn(s);
    const [a, b] = living(s), K = s.hist!.kronika, D = SIM.DAY;
    K.push([s.now - D, `${a.name} hittade en sten.`], [s.now, `${b.name} och ${a.name} byggde ett hus.`]);
    const rader = (h: string) => (h.match(/<li/g) ?? []).length;
    Object.assign(kronikaVal, { viktigt: true, ar: undefined, kat: undefined });
    const alla = kronikaFlik.html();
    kronikaVal.ar = SIM.kalender(s, s.now).ar; const iAr = kronikaFlik.html();
    kronikaVal.ar = undefined; kronikaVal.viktigt = false; const allt = kronikaFlik.html();
    // en i taget (steg 10.2.60): en kategori trycks, sedan stjärnan
    kronikaFlik.klick!({ closest: (q: string) => q === '[data-kkat]' ? { dataset: { kkat: 'liv' } } : null } as unknown as HTMLElement); const kat = kronikaFlik.html();
    kronikaFlik.klick!({ closest: (q: string) => q.includes('[data-kvis]') ? { dataset: { kvis: 'viktigt' } } : null } as unknown as HTMLElement); const vikt = kronikaFlik.html();
    const valda = (h: string) => (h.split('kblad')[0].match(/aria-pressed="true"/g) ?? []).length, /* (bara symbolraden, inte året) */ tryckt = (h: string, d: string) => new RegExp(`${d}[^>]*aria-pressed="true"`).test(h);
    talVal.vy = 'kartan'; const kartan = talFlik.html(); talVal.vy = 'grafer';
    const grafer = talFlik.html(); // graferna i stenen Byns tal (steg 9.3.2)
    Object.assign(rikVal, { vy: 'person', person: a.id }); const rikP = talFlik.html();
    Object.assign(rikVal, { vy: 'sak', sak: 'ved', person: undefined }); const rikS = talFlik.html();
    Object.assign(rikVal, { vy: 'byn', sak: undefined });
    Object.assign(kronikaVal, { viktigt: true, ar: undefined, kat: undefined });
    const forst = alla.indexOf(`${b.name}</button> och`), sen = alla.indexOf(`${a.name}</button> hittade`);
    return [
      ['raderna ur händelseloggen har tiden i en egen kolumn utan året, som står i rubriken (steg 11.1.35)', /<ol class="logg kron">/.test(allt) && /class="when">(vårtid|sommartid|hösttid|istid), kl\. \d\d:\d\d</.test(allt) && !/class="when">År /.test(allt)],
      [`Stort visar hela krönikan (${rader(alla)} rader av ${K.length})`, rader(alla) === K.length],
      ['senast först, med en rubrik per år', forst >= 0 && sen > forst && /<h4 class="kar">År \d+<\/h4>/.test(alla)],
      ['ett år visar bara det årets rader', rader(iAr) === K.filter(r => SIM.kalender(s, r[0]).ar === SIM.kalender(s, s.now).ar).length && rader(iAr) < rader(alla)],
      [`Allt visar krönikan och händelseloggen i en lista (${rader(allt)} rader, ${s.log.length} i loggen; steg 9.2.125)`, rader(allt) >= s.log.length && allt.includes('hittade en sten') && s.log.length > K.length],
      [`en rad symboler där en i taget är vald: det viktiga, ${(alla.match(/data-kkat=/g) ?? []).length} kategorier och allt, utan ordningen och personlistan, och ingen Karta i Krönikan (steg 10.2.60)`, /data-kvis="viktigt"/.test(alla) && /data-kvis="allt"/.test(alla) && (alla.match(/data-kkat=/g) ?? []).length === SIM.KRONIKA_KAT.length - 2 && !/data-kordning|data-kperson/.test(alla) && !/kmReglage|Kartan/.test(alla)],
      ['ett tryck på en kategori väljer bara den, och stjärnan väljer sedan bara det viktiga', valda(alla) === 1 && tryckt(alla, 'data-kvis="viktigt"') && valda(allt) === 1 && tryckt(allt, 'data-kvis="allt"') && valda(kat) === 1 && tryckt(kat, 'data-kkat="liv"') && valda(vikt) === 1 && tryckt(vikt, 'data-kvis="viktigt"')],
      ['Kartan är en flik i Byns tal bredvid graferna (steg 9.2.126)', kartan.includes('kmReglage') && /data-tvy="grafer"/.test(kartan) && /data-tvy="kartan"/.test(grafer)],
      [`Byns tal visar alla byns grafer under varandra (${(grafer.match(/data-graf=/g) ?? []).length} st, steg 9.3.2)`, ['folk', 'humor', 'eld', 'forrad', 'rik'].every(g => grafer.includes(`data-graf="${g}"`)) && !grafer.includes(`class="logg"`)],
      ['rikedomens graf har en väljare överst: byn, en person eller en sak (steg 6.9.14)', grafer.includes('data-rikvy') && !grafer.includes('data-rikval') && living(s).every(p => rikP.includes(`<option value="${p.id}"`)) && rikP.includes('data-rikvy="person"') && rikS.includes('data-rikvy="sak"') && rikS.includes('data-rikval')],
    ];
  },
};

SCENARIER.notislista = {
  text: 'Genomgången av notiserna (steg 5.4.3.2, ui/notiser.ts): brevet i raden överst visar antalet olästa, rutan visar en notis i taget (den viktigaste först) med namnen som knappar, nästa och föregående, ta bort och ta bort alla (efter ett ja), och den som visats är läst. Bara gränssnittet.',
  kor: () => {
    utanWebblasare();
    const s = createState(6, START);
    for (let i = 0; i < STEG_DYGN / 4; i++) step(s, BEAT);
    setByn(s); s.notiser = undefined; // bara scenariots notiser
    const [a, b] = living(s);
    SIM.notis(s, 'byte', 'Ett byte med handlaren.');
    SIM.notis(s, 'fodd', `${a.name} fick ett barn.`, [a.id]);
    SIM.notis(s, 'dod', `${b.name} dog.`, [b.id], { x: 5, y: 5 });
    const knapp = notisKnapp();
    Object.assign(notisVal, { oppen: false, nr: undefined, fraga: false });
    notisKlick('oppna');
    const forsta = notisHtml(), olastaEfter = SIM.olasta(s);
    notisKlick('nasta'); const andra = notisHtml();
    notisKlick('forra'); const igen = notisHtml();
    notisKlick('nasta'); notisKlick('nasta'); const sista = notisHtml();
    notisKlick('bort'); const efterBort = s.notiser!.lista.length, efter = notisHtml();
    notisKlick('alla'); const fraga = notisHtml(), kvar = s.notiser!.lista.length;
    notisKlick('allaJa');
    return [
      [`brevet visar tre olästa (${knapp.replace(/<[^>]*>/g, '').trim()})`, / 3$/.test(knapp)],
      ['rutan visar den viktigaste först, döden, med namnet som knapp och platsen', forsta.includes('Död i byn') && forsta.includes(`data-id="${b.id}"`) && forsta.includes('data-notis="plats"') && forsta.includes('1 / 3')],
      [`den som visats är läst (${olastaEfter} olästa kvar)`, olastaEfter === 2],
      ['nästa och föregående bläddrar', andra.includes('2 / 3') && andra.includes(a.name) && igen.includes('1 / 3') && sista.includes('3 / 3') && sista.includes('Byte med handlaren')],
      ['ta bort tar bort den som visas och visar en annan', efterBort === 2 && efter.includes('2 / 2')],
      ['ta bort alla frågar först, och sedan är alla borta och rutan stängd', fraga.includes('data-notis="allaJa"') && kvar === 2 && s.notiser!.lista.length === 0 && !notisVal.oppen],
    ];
  },
};

SCENARIER.sammanfattning = {
  text: 'Sammanfattningen efter ikappräkningen (steg 5.4.3.4 och 5.4.4, ui/borta.ts): berättelsen om tiden borta (det viktigaste ur krönikan, längre ju längre man varit borta), tiden, talen och hur många notiser som är nya, med en knapp som öppnar notiserna; ingen lista med händelser. Bara gränssnittet.',
  kor: () => {
    utanWebblasare();
    const s = createState(6, START);
    for (let i = 0; i < STEG_DYGN / 4; i++) step(s, BEAT);
    setByn(s); s.notiser = undefined;
    const b: SIM.Borta = { fran: s.now - 2 * SIM.DAY, fodda: (s.stat?.fodda ?? 0) - 1, doda: s.stat?.doda ?? 0 };
    const tom = bortaHtml(b);
    const [p] = living(s);
    SIM.notis(s, 'fodd', `${p.name} fick ett barn.`, [p.id]); SIM.notis(s, 'dod', `${p.name} dog.`, [p.id]);
    const html = bortaHtml(b);
    Object.assign(notisVal, { oppen: false, nr: undefined, fraga: false });
    notisKlick('visa');
    const ren = (h: string) => h.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    // ikappräkningen (steg 11.1.64): länken I krönikan på året byn lämnades, knappen Se byn spolas fram och förloppet i år
    const lank64 = new RegExp(`data-visa="kronika" data-kkat-lank="" data-kar-lank="${SIM.kalender(s, b.fran).ar}">I krönikan<`).test(html);
    const spara64 = readFileSync(new URL('../../ui/spara.ts', import.meta.url), 'utf8');
    const ikapp64 = lank64 && spolaText(false).includes('Se byn spolas fram') && spara64.includes('forloppText(span, nu - from)') && forloppText(5 * SIM.DAY, 2.5 * SIM.DAY) === 'År 3 av 5 · 50 %';
    // tiderna i rutan (steg 12.1.225): två dygn och några sekunder är två år, en halvtimme skrivs som den är, och knapparna har spelets typsnitt
    const halv = bortaHtml({ ...b, fran: s.now - 30 * SIM.MIN });
    const tider225: [string, boolean][] = [
      [`två dygn och fem sekunder: ${forloppText(2 * SIM.DAY + 5000, SIM.DAY + 1000)}`, forloppText(2 * SIM.DAY + 5000, SIM.DAY + 1000) === 'År 2 av 2 · 50 %'],
      [`en halvtimme borta: ${ren(halv).match(/Du var borta i [^)]*\)/)?.[0]}`, /Du var borta i (30|trettio) minuter \((?!en månad)[^)]*i spelet\)/.test(halv)],
      ['knappen Se byn spolas fram har spelets typsnitt (ghost)', /id="ovSpola" class="ghost"/.test(ikappHtml(false))],
    ];
    return [
      ['sammanfattningen har länken I krönikan på året byn lämnades, knappen heter Se byn spolas fram och förloppet skrivs År 3 av 5 · 60 % (steg 11.1.64)', ikapp64],
      [`tiden i verkligheten och i spelet (${ren(html).slice(0, 60)}…)`, /Du var borta i två dagar \(två år i spelet\)/.test(html) && !/\d,0/.test(html)],
      ['talen: födda, döda och invånare', /1 födda · 0 döda · \d+ lever nu i byn/.test(html)],
      [`antalet nya notiser och en knapp till dem (${ren(html).match(/\d+ nya notiser/)?.[0]})`, /2 nya notiser/.test(html) && html.includes('data-notis="visa"')],
      ['utan nya notiser ingen knapp till dem', /Inga nya notiser/.test(tom) && !tom.includes('data-notis')],
      ['ingen lista med händelser', !/<ol|<ul|<li/.test(html)],
      ['knappen öppnar notiserna med den viktigaste först', notisVal.oppen && notisVal.nr === undefined && /Död i byn/.test(notisHtml())],
      ...berattelseKoll(s), ...tider225,
      ['medan byn räknas ikapp: förloppet och en knapp som visar byn som snabbspolning (steg 5.4.5.1)', ikappHtml(false).includes('id="progBar"') && /id="ovSpola"[^>]*aria-pressed="false"[^>]*>\{sym_oga\} Se byn/.test(ikappHtml(false)) && /aria-pressed="true"[^>]*>\{sym_oga\} Dölj byn/.test(ikappHtml(true)) && !ikappHtml(false, false).includes('ovSpola')],
    ];
  },
};

// berättelsen om tiden borta (steg 5.4.4): krönikans rader väljs efter vikt och binds ihop av mallarna, längre ju längre bort
function berattelseKoll(s: SIM.State): [string, boolean][] {
  const H = SIM.HOUR, D = SIM.DAY, nu0 = s.now, hist = (s.hist ??= { tal: [], tim: [], dygn: [], kronika: [] });
  const k0 = hist.kronika; hist.kronika = [];
  const rad = (t: number, text: string, slag?: string) => hist.kronika.push(slag ? [Math.round(t), text, slag] : [Math.round(t), text]);
  const b = (fran: number): SIM.Borta => ({ fran, fodda: s.stat?.fodda ?? 0, doda: s.stat?.doda ?? 0, folk: living(s).length });
  const ut: [string, boolean][] = [];
  try {
    const tom = bortaBerattelse(s, b(s.now - 3 * H));
    ut.push([`några timmar utan något i krönikan: en mening om att det var lugnt ("${tom[0]}")`, tom.length === 1 && (SIM.BERATTELSER.b_lugnt as SIM.Variant[]).some(v => (typeof v === 'string' ? v : v.t) === tom[0])]);
    rad(s.now - 170 * SIM.MIN, 'Ugge bytte en skål.', 'byte'); rad(s.now - 160 * SIM.MIN, 'Mira föddes.', 'k_fodd'); rad(s.now - 150 * SIM.MIN, 'Något smått.');
    rad(s.now - 140 * SIM.MIN, 'Den första handlaren kom.', 'handel'); rad(s.now - 130 * SIM.MIN, 'Arvid dog.', 'k_dog');
    const kort = bortaBerattelse(s, b(s.now - 3 * H)), k = kort.join(' ').replace(/\n/g, ' ');
    ut.push([`några timmar: ett stycke med de tre viktigaste i tidsordning och resten som småsaker (${k})`,
      kort.length === 1 && /^Mira föddes\. Den första handlaren kom\. Arvid dog\. /.test(k) && !k.includes('skål') && !k.includes('smått')]);
    // några dygn: en inledning och ett stycke per år (ett lugnt år får sin mening); en vecka: per tidsålder och sist byn nu
    s.now = nu0 + 3 * D; hist.kronika = []; rad(nu0 + 2.5 * D, 'Arvid dog.', 'k_dog');
    const fa = bortaBerattelse(s, b(nu0)), ar = SIM.kalender(s, nu0).ar;
    ut.push([`tre dygn: inledning och ett stycke per år (${fa.length} stycken: ${fa.map(x => x.slice(0, 30)).join(' | ')})`,
      fa.length === 5 && fa.slice(1).every((x, i) => x.includes(`år ${ar + i}`) || x.includes(`År ${ar + i}`)) && fa.some(x => x.includes('Arvid dog.'))]);
    s.now = nu0 + 9 * D;
    const lang = bortaBerattelse(s, b(nu0));
    ut.push([`nio dygn: per tidsålder och sist hur byn har det nu ("${lang[lang.length - 1]}")`, lang.length >= 3 && /invånare|bor .* i byn/.test(lang[lang.length - 1])]);
    s.now = nu0;
    ut.push(['berättelsen står i rutan, före talen', /ovBerattelse[^]*Arvid dog[^]*födda ·/.test(bortaHtml(b(s.now - 3 * H)))]);
  } finally { s.now = nu0; hist.kronika = k0; }
  return ut;
}

SCENARIER.filtplats = {
  text: 'Steg 9.2.44: filten läggs aldrig på en lagerplats, en station, i en dörröppning eller på en byggruta',
  kor: () => {
    const s = createState(3, START);
    const z = SIM.zonesOf(s)[0];
    // mitt på lagerplatsen: filtarna hamnar bredvid den
    const n = SIM.filtNara(s, z.x + 0.5, z.y + 0.5, SIM.FILT_MOT);
    const fri = SIM.filtFri(s, n.x, n.y - SIM.FILT_MOT / 2) && SIM.filtFri(s, n.x, n.y + SIM.FILT_MOT / 2);
    const lager = !SIM.filtFri(s, z.x + 0.5, z.y + 0.5);
    return [
      ['en ruta i lagret är inte fri för en filt', lager],
      [`två filtar mitt på lagerplatsen flyttas bredvid den (${(n.x - z.x - 0.5).toFixed(0)}, ${(n.y - z.y - 0.5).toFixed(0)})`, fri],
    ];
  },
};

SCENARIER.gastperson = {
  text: 'Gästen är en person (steg 9.2.111, gast.ts): handlaren ligger bland folket med en gästrad (sort, klan, hem) och samma negativa id som i bytena, och handlarens egen data har bara det som gäller handeln. Byns tal räknar bara byborna, gästens kropp och egenskaper drar ingen slump ur byns följder, hen tas ur folket när hen lämnar kartan, och en sparad by med den gamla handlaren görs om när den laddas',
  kor: () => {
    const s = createState(6, START); rikBy(s);
    const folk0 = living(s).length;
    const sk = SIM.skickaHandlare(s), h = s.handlare!, p = s.people.find(q => q.id === h?.id);
    const rad = !!p && p.gast?.sort === 'handlare' && p.gast.klan !== undefined && !!p.gast.hem && p.id < 0;
    const bara = !!h && !('namn' in h) && !('hem' in h) && !('x' in h) && !('handel' in h) && Array.isArray(h.varor) && !('silver' in h) && !!h.fas;
    const kropp = !!p && p.skill.handel > 0 && SIM.STATS.every(k => p.pot[k] >= 1 && p.pot[k] <= 20) && p.health === 1 && p.blod === 1;
    const utanByn = living(s).length === folk0 && !living(s).includes(p!) && !SIM.alive(p!) && SIM.gastLever(p!);
    // samma person ur samma frö och nyckel, utan att byns slumpföljder rör sig
    const rng0 = JSON.stringify(s.rngs), igen = SIM.nyGast(s, { id: -99, namn: p!.name, sex: p!.sex, fodd: p!.born, rad: p!.gast!, x: 0, y: 0, nyckel: SIM.gastNyckel(p!.gast!.klan, p!.name) });
    const samma = JSON.stringify(igen.pot) === JSON.stringify(p!.pot) && igen.hue === p!.hue, ingenSlump = JSON.stringify(s.rngs) === rng0;
    // handlaren går: hen tas ur folket
    const g = SIM.cloneState(s); g.handlare!.fas = 'gar'; g.handlare!.framme = g.now; g.handlare!.fran = { x: 0.5, y: 0.5, t: g.now }; g.handlare!.mx = 0.5; g.handlare!.my = 0.5;
    step(g, 5);
    const borta = !g.handlare && !g.people.some(q => q.id === h.id);
    // en sparad by från före v518: handlarens namn, hem och plats stod i handlarens data
    const gl = JSON.parse(SIM.serialize(s));
    const gp = gl.people.find((q: Person) => q.id === h.id);
    Object.assign(gl.handlare, { namn: gp.name, hem: gp.gast.hem, klan: gp.gast.klan, sex: gp.sex, x: gp.x, y: gp.y, handel: gp.skill.handel, fodd: gp.born });
    gl.people = gl.people.filter((q: Person) => q.id !== h.id); gl.v = 26;
    const m = SIM.migrate(gl), mp = m.people.find(q => q.id === h.id);
    const gjordOm = !!mp && mp.name === p!.name && mp.gast?.sort === 'handlare' && mp.skill.handel === p!.skill.handel && !('namn' in m.handlare!) && living(m).length === folk0;
    return [
      [`handlaren kommer (${sk.text})`, sk.ok],
      [`handlaren är en person bland folket med en gästrad och samma negativa id (${p ? `${p.name} från ${p.gast?.hem}, id ${p.id}` : 'ingen'})`, rad],
      ['handlarens egen data har bara det som gäller handeln (varor, silver, fas, affären)', bara],
      [`gästen har en kropp, egenskaper och färdigheten Handel (${p?.skill.handel ?? 0})`, kropp],
      [`byns invånare räknar bara byborna (${living(s).length} av ${folk0})`, utanByn],
      ['gästen drar ingen slump ur byns följder, och samma frö och nyckel ger samma person', ingenSlump && samma],
      ['när handlaren lämnat kartan finns hen inte kvar bland folket', borta],
      ['en sparad by med den gamla handlaren görs om när den laddas', gjordOm],
    ];
  },
};

SCENARIER.rovarperson = {
  text: 'Rövarna är personer (steg 9.2.112, rovare.ts): flockens rövare ligger bland folket som gäster med kropp, blod, egenskaper, färdigheter och vapnet i gästraden, och flocken minns bara deras id. I striden räknas de som bybor (egenskaperna med åldern, skickligheten ur Närstrid), den som faller tas ur folket och lämnar det hen bar, och de som flyr ut ur kartan är borta ur folket',
  kor: () => {
    const s = createState(6, START); rikBy(s);
    const folk0 = living(s).length;
    SIM.rovarnaKommer(s, 4); const f = s.rovare!, rov = SIM.rovarna(s, f);
    const personer = rov.length === 4 && f.folk.every(id => typeof id === 'number' && id < -1e8) && rov.every(r => r.gast?.sort === 'rovare' && SIM.gastTingOf(s, r).length > 0 && r.blod === 1 && r.skill.narstrid >= 0 && SIM.STATS.every(k => r.pot[k] >= 1 && r.pot[k] <= 20));
    const utanByn = living(s).length === folk0 && rov.every(r => !SIM.alive(r) && SIM.gastLever(r));
    const unika = new Set(f.folk).size === 4 && !s.people.some(p => p.id === f.folk[0] && !p.gast);
    // striden: rövarnas kämpar har personens egenskaper (de är personer, så striden på kartan gör ingen skillnad på dem och byborna)
    const z = SIM.zoneOf(s)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 }; SIM.stallUpp(s, f, m.x + 2, m.y);
    const mot = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen).slice(0, 4);
    for (const p of mot) { Object.assign(p, SIM.freeNear(s, m.x - 1, m.y)); p.task = undefined; }
    rov[0].blod = 0.12; // en är redan svårt skadad och faller i striden
    const strid = SIM.kartStridBorja(s, 'skada', [mot, rov], 'rövare vid byn', { typ: 'rovare', egen: true, flock: f.id });
    const kampar = strid.st.kampar.filter(k => k.sida === 1), r0 = rov[0];
    const somBybo = kampar.length === 4 && Math.abs(kampar[0].st.styrka - SIM.stat(r0, 'styrka', s.now)) < 1e-9 && kampar[0].st.skicklighet === 5 + r0.skill.narstrid / 2 && kampar[0].vapen === (SIM.gastVapen(s, r0) ?? 'hand');
    korTills(s, () => !!strid.st.slut, 900);
    const doda = s.stat?.rovarDoda ?? 0, kvar = SIM.rovarna(s, f).length;
    const gav = strid.st.kampar.filter(k => k.sida === 1 && k.lage === 'ger').length; // den som ger upp får gå och lämnar flocken (upp_rovareBort är barnen som såg det, steg 12.1.133)
    // de som flydde från striden (lage borta, strid.ts) och redan hunnit ut ur kartan är inte längre i folket (tåligheten, steg 16.3.168, gör att fler hinner fly)
    const flydda = strid.st.kampar.filter(k => k.sida === 1 && k.lage === 'borta' && !s.people.some(p => p.id === k.pid)).length;
    const fallna = doda >= 1 && kvar + doda + gav + flydda === 4 && f.folk.length === kvar && s.people.filter(p => p.gast?.sort === 'rovare').length === kvar;
    // flykten: de som når kanten är borta ur folket
    for (const r of SIM.rovarna(s, f)) r.gast!.flytt = true;
    for (let i = 0; i < 4000 && s.rovare === f && f.folk.length; i++) SIM.step(s, SIM.nastaSteg(s)); // (korta slag: upp till en halvtimme)
    const borta = !s.people.some(p => p.gast?.sort === 'rovare');
    return [
      [`flockens rövare är personer bland folket med gästrad och vapen (${rov.map(r => `${r.name}: ${SIM.gastVapen(s, r) ?? 'inget'}`).join(', ')})`, personer],
      [`byns invånare räknar bara byborna (${living(s).length} av ${folk0})`, utanByn],
      ['flocken minns bara rövarnas id, och ingen bybo har samma id', unika],
      [`i striden räknas rövaren som en bybo (styrka ${kampar[0]?.st.styrka.toFixed(1)}, skicklighet ${kampar[0]?.st.skicklighet})`, somBybo],
      [`den som faller tas ur folket (${doda} döda, ${gav} gav upp och gick, ${flydda} flydde ut ur kartan, ${kvar} kvar)`, fallna],
      ['de som flyr ut ur kartan är borta ur folket', borta],
    ];
  },
};

SCENARIER.gastvardag = {
  text: 'Gästernas vardag (steg 9.2.113, gastvardag.ts): handlaren blir hungrig och äter ur sin egen packning, somnar när hen väntar och ingen handlar och vaknar utvilad, vårdas av en bybo när hen har ett sår som blöder, och gör gästernas egna handlingar ur registret (sorten är kravet, och byborna gör dem aldrig)',
  kor: () => {
    const s = createState(6, START); rikBy(s);
    const sk = SIM.skickaHandlare(s), h = s.handlare!, p = s.people.find(q => q.id === h?.id)!;
    // hungrig: äter en portion ur packningen, och byns förråd rörs inte
    const mat0 = SIM.foodOf(s);
    p.hunger = 0.2; p.naring = undefined;
    step(s, 30); // gästernas vardag räknas var 30:e sekund (TAKTER, steg 10.2.14)
    const at = p.hunger > 0.3 && (p.gast!.mat ?? 0) === SIM.GASTVARD.matsack - 1 && SIM.foodOf(s) === mat0;
    // trött medan hen väntar på kvällen: somnar, och vaknar när vilan är full
    h.fas = 'vantar'; h.kvall = s.now + 30 * HOUR; p.rest = 0.2;
    step(s, 30);
    const somnar = p.gast!.sover === 1 && p.task?.act === 'sova';
    for (let i = 0; i < 9 * 60 && p.gast!.sover; i++) step(s, 60);
    const vaknar = !p.gast!.sover && p.rest >= SIM.GASTVARD.vaken - 0.01 && p.task?.act === 'gastVantar';
    // ett sår som blöder: en bybo går för att vårda hen
    p.skador = [{ d: 'armV', k: 'skarsar', g: 0.5, b: 1 }];
    const by = living(s)[0]; p.x = by.x + 2; p.y = by.y; // handlaren står mitt i byn
    const v = living(s).map(q => SIM.vardVal(s, q, false)).find(x => x?.ref === p.id);
    const vardas = !!v;
    // handlingarna: handlarens är hens, rövarens är inte hens, och ingen bybo får göra dem
    const egna = SIM.kanGora(p, 'gastHandla') && !SIM.kanGora(p, 'plundra') && !living(s).some(q => SIM.kanGora(q, 'gaHem'));
    return [
      [`handlaren kommer (${sk.text})`, sk.ok],
      [`hen äter ur sin packning när hen är hungrig (mättnaden ${p.hunger.toFixed(2)}, ${p.gast!.mat} portioner kvar), och byns mat rörs inte`, at],
      ['hen somnar när hen väntar och är trött', somnar],
      [`och vaknar utvilad (vilan ${p.rest.toFixed(2)})`, vaknar],
      [`en bybo går för att vårda handlarens sår (${v?.why ?? 'ingen'})`, vardas],
      ['gästernas handlingar kräver sorten, och byborna gör dem aldrig', egna],
    ];
  },
};

SCENARIER.handlarenIgen = {
  text: 'Borta och tillbaka (steg 9.2.114, gast.ts): handlaren som går hem sparas hos sin klan som hela personen, och när samma handlare kommer igen är det samma person med minnena, det hen lärt sig, tankarna och relationerna. Hemma har hen åldrats och levt förenklat: skadorna har läkt och behoven är fyllda. En rövare som flyr hem sparas också',
  kor: () => {
    const gar = (g: State) => { const x = g.handlare!; x.fas = 'gar'; x.framme = g.now; x.fran = { x: 0.5, y: 0.5, t: g.now }; x.mx = 0.5; x.my = 0.5; step(g, 5); };
    // handlaren lever kvar hemma i tre dygn: krymper hens by kan hen dö som de andra där (kandaKrymper i rad.ts, steg 16.3.425), och det prövas inte här
    const lever = (fro: number) => { const v = createState(fro, START); rikBy(v); SIM.skickaHandlare(v); const q = v.people.find(x => x.id === v.handlare?.id); if (!q) return false; gar(v); v.now += 3 * SIM.DAY; step(v, 5); return !SIM.klanById(v, q.gast!.klan)?.doda?.some(d => d.namn === q.name); };
    const s = createState(Array.from({ length: 15 }, (_, i) => 6 + i).find(lever) ?? 6, START); rikBy(s);
    SIM.skickaHandlare(s);
    const h = s.handlare!, p = s.people.find(q => q.id === h.id)!, namn = p.name, klan = p.gast!.klan;
    // det hen varit med om i byn
    p.skill.handel += 3; p.kunskap = { ...p.kunskap, minne: { v: 0.7, t: s.now } };
    p.thoughts.push({ text: 'Minns byn', v: 0.2, until: s.now + 400 * SIM.DAY }, { text: 'Bleknar', v: 0.1, until: s.now + SIM.HOUR });
    p.health = 0.6; p.hunger = 0.2; p.skador = [{ d: 'armV', k: Object.keys(SIM.SKADOR)[0] as SIM.SkadaTyp, g: 0.3, b: 0 }];
    const handel = p.skill.handel, fodd = p.born;
    gar(s);
    const kp = SIM.klanById(s, klan)?.personer.find(q => q.namn === namn);
    const sparad = !!kp?.kropp && kp.borta !== undefined && !s.people.some(q => q.name === namn && q.gast);
    // dagar senare kommer handlare tills det är samma igen
    s.now += 3 * SIM.DAY;
    let igen: Person | undefined;
    for (let i = 0; i < 150 && !igen; i++) {
      s.handlare = undefined; SIM.skickaHandlare(s);
      const q = s.people.find(x => x.id === s.handlare?.id);
      if (q?.name === namn && q.gast?.klan === klan) igen = q; else gar(s);
    }
    const samma = !!igen && igen.skill.handel === handel && igen.kunskap?.minne?.v === 0.7 && igen.born === fodd && igen.id === s.handlare!.id;
    const tankar = !!igen && igen.thoughts.some(t => t.text === 'Minns byn') && !igen.thoughts.some(t => t.text === 'Bleknar');
    const levt = !!igen && igen.health === 1 && !igen.skador?.length && igen.hunger >= 0.8 && SIM.ageOf(igen, s.now) > SIM.ageOf(p, s.now - 3 * SIM.DAY);
    const slapp = !kp?.kropp;
    // en rövare som flyr hem sparas hos klanen
    const r = createState(7, START);
    const k = SIM.klanerOf(r)[0]; k.inst = -80;
    SIM.rovarnaKommer(r, 2, true, k.id);
    const f = r.rovare!, rv = r.people.find(q => q.id === f.folk[0])!;
    rv.gast!.flytt = true; const ut = SIM.kantMot(r, k.id) ?? { x: 0.6, y: 0.6 }; rv.x = ut.x; rv.y = ut.y; // hen flyr och står redan vid kanten mot sin by (steg 11.2.22)
    step(r, 5);
    const rovHem = !!k.personer.find(q => q.namn === rv.name && q.roll === 'rovare')?.kropp;
    return [
      [`handlaren ${namn} sparas hos klanen när hen går hem`, sparad],
      [`samma handlare kommer igen som samma person (Handel ${igen?.skill.handel ?? '–'} av ${handel}, minnet kvar)`, samma],
      ['tankarna som räcker finns kvar, de som bleknat är borta', tankar],
      [`hemma har hen åldrats och läkt (hälsa ${igen ? Math.round(igen.health * 100) : '–'} %, skador ${igen?.skador?.length ?? 0})`, levt],
      ['klanen håller inte kvar en kopia medan hen är här', slapp],
      [`en rövare som flyr hem sparas hos klanen (${rv.name})`, rovHem],
    ];
  },
};

SCENARIER.rovarstilla = {
  text: 'Steg 10.2.98: rövarna står inte stilla nära målet. När gänget nästan är framme och byborna gör sig redo vid förrådet står aldrig hela gänget stilla i bilden längre än en kort stund, utom när alla tar ur förrådet eller slåss; att någon enstaka står still är i sin ordning',
  kor: () => {
    let langst = 0, anfall = 0;
    for (const seed of [6, 7, 8]) {
      const s = createState(seed, START); klockan(s);
      for (const c of SIM.klanerOf(s)) c.inst = -60;
      const z = SIM.zoneOf(s)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 };
      const vuxna = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vaktFran && SIM.ageOf(p, s.now) < SIM.ALDER.vaktTill).slice(0, 3);
      for (const p of vuxna) { Object.assign(p, SIM.freeNear(s, m.x + 0.5, m.y)); p.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 3, led: 0, varnat: 1 } }; p.task = { act: 'forsvar', hot: 'rovare', phase: 'do', tx: p.x, ty: p.y, until: s.now + HOUR, carry: 0 }; }
      const f = rovarGang(s, 4, { x: m.x + 14, y: m.y }, { anfaller: true }); f.sedd = s.now;
      const forra = new Map<number, string>(); let still = 0;
      korTills(s, () => !!f.klar || !SIM.rovarna(s, f).length, 900, () => {
        anfall++;
        const rs = SIM.rovarna(s, f), upptagna = rs.every(r => r.gast!.gor === 'ta' || r.gast!.gor === 'sla');
        const stilla = rs.every(r => { const b = SIM.rovarPlats(r, s.now), k = `${b.x.toFixed(2)},${b.y.toFixed(2)}`, v = forra.get(r.id) === k; forra.set(r.id, k); return v; });
        if (stilla && !upptagna) { still += SIM.nastaSteg(s); langst = Math.max(langst, still); } else still = 0;
      });
    }
    return [
      [`tre anfall mot försvarare vid förrådet (${anfall} steg)`, anfall > 30],
      [`hela gänget står aldrig stilla längre än en kort stund (längst ${langst.toFixed(0)} s)`, langst <= 10],
    ];
  },
};

SCENARIER.bihandel = {
  text: 'Steg 10.10.26: honung och vax hos handlaren. Handlaren har ibland 2 till 4 honungskakor eller 1 till 3 bivax i packningen, en by som saknar mat byter till sig kakor och kan sedan komma på mjödet, en by med vax över det den behöver säljer det, och allt byts i hela saker',
  kor: () => {
    const s = createState(6, START);
    // packningen: många handlare packar, och några har honung eller vax i hela mängder inom spannet
    let hon = 0, vax = 0, hela = true;
    for (let i = 0; i < 300; i++) for (const w of SIM.packa(s, 125)) {
      if (w.k === 'honung') { hon++; hela &&= Number.isInteger(w.n) && w.n >= 2; }
      if (w.k === 'bivax') { vax++; hela &&= Number.isInteger(w.n) && w.n >= 1; }
    }
    rikBy(s); tandEld(s); setAmount(s, 'ved', 40); setAmount(s, 'grenar', 30); setAmount(s, 'torrgras', 30); SIM.handlarFram(s, (SIM.handlarKlan(s) ?? SIM.handlarKlan(s, true))!.klan.rad!);
    for (let i = 0; i < 40 && s.handlare?.fas !== 'handlar'; i++) { step(s, BEAT); utanVantan(s); }
    s.handlare!.utr = 'packdjur'; // (en handlare med packdjur, steg 11.6.10: testets varor ryms inte hos en vandrande)
    const h = s.handlare!, [a, b] = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    for (const p of living(s)) { if (p.task?.act === 'handla') p.task = undefined; p.hopp = undefined; }
    // en by utan honung och utan mat nog byter till sig kakor: honungen är mat, och en by med mat nog köper ingen
    setAmount(s, 'honung', 0); setAmount(s, 'bivax', 0); setMat(s, {});
    h.bynKlar = undefined; h.varor = [{ k: 'honung', n: 4 }];
    SIM.hp(s, h).skill.handel = 0; // (en ovan handlare: det prövade beror inte på vem som kom)
    SIM.put(s, 'silver', 300, { [BYN]: 300 }); // byns silver
    const ka = helAffar(s, a, true).forsta;
    const kopt = amountOf(s, 'honung');
    (b.tek ??= {}).bryggkar = 1; s.stat = { ...(s.stat ?? {}), brygt_vin: SIM.BRYGG.mjodVin }; SIM.mjodUpptackt(s); // en som kan bryggkaret, och vin gjort två gånger
    const mjod = living(s).some(p => SIM.knows(p, 'mjod'));
    // en by med vax över det den behöver säljer det
    const over = 6; // byn har inget mål för vaxet: allt är över
    setAmount(s, 'bivax', over);
    h.affar = undefined; h.bynKlar = undefined; h.varor = []; SIM.sattAntal(h.varor, 'silver', 300); delete h.handlat;
    for (const p of living(s)) if (p.task?.act === 'handla') p.task = undefined;
    const kb = helAffar(s, b, true).forsta;
    const kvar = amountOf(s, 'bivax');
    return [
      [`av 300 packningar har ${hon} honung och ${vax} vax, i hela mängder`, hon > 0 && vax > 0 && hon < 300 && vax < 300 && hela],
      [`en by som saknar mat byter till sig kakor (${kopt}, ${ka?.why ?? 'gick inte'})`, kopt >= 1 && Number.isInteger(kopt)],
      [`med honungen kan byn komma på mjödet (${mjod ? 'ja' : 'nej'})`, mjod],
      [`en by med vax över det den behöver säljer det (${over} → ${kvar}, ${kb?.why ?? 'gick inte'})`, kvar < over && Number.isInteger(kvar)],
    ];
  },
};

SCENARIER.byknivar = {
  text: 'Byn säljer inte ett redskap som en bybo saknar (granskaren efter 16.3, byOver, bynKvar och bynBruk i behov.ts): av byns lediga redskap i en grupp är bara det över som blir kvar när var och en som saknar ett fått sitt, så byns enda kniv är inte över när en bybo som slaktar saknar en kniv. Den som handlar för byn säljer i stället kniven till bybon. Har bybon en egen kniv säljs byns kniv som förut',
  kor: () => {
    const by = (egen: boolean) => {
      const s = createState(3, START); klockan(s, 12);
      s.ting = SIM.tingOf(s).filter(x => SIM.gruppOf(x.k) !== 'kniv');
      const f = SIM.forByn(s)!, m = living(s).find(q => q !== f && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen && !q.gast)!;
      SIM.newTing(s, 'kniv', 1, BYN); // byns enda lediga kniv
      m.habit = { slakta: 10 }; if (egen) addTool(s, 'kniv', m);
      for (const q of living(s)) if (q !== m) addTool(s, 'kniv', q); // de andra har sina egna: bara m kan sakna en
      for (const q of [f, m]) { q.x = 30; q.y = 30; q.task = undefined; }
      SIM.put(s, 'torrkott', 30, { [m.id]: 30 }); SIM.touch(s);
      const over = SIM.bynPart(s, f.x, f.y, f).over([]).filter(v => SIM.gruppOf(v.k) === 'kniv').length, kvar = SIM.bynKvar(s, 'kniv', 1);
      let fick = false;
      for (let i = 0; i < 20 && !egen && !fick; i++) { SIM.askForGift(s, f, m); fick = SIM.tingOf(s).some(x => x.agare === m.id && SIM.gruppOf(x.k) === 'kniv'); }
      return { over, kvar, fick, mal: SIM.REDSKAPMAL.kniv!(s) };
    };
    const utan = by(false), med = by(true);
    return [
      [`byns kniv är inte över när en bybo saknar en (${utan.over} till salu, värd ${SIM.kortTal(utan.kvar)}, målet ${utan.mal})`, utan.over === 0 && utan.kvar >= 1],
      ['den som handlar för byn säljer kniven till bybon som saknar en', utan.fick],
      [`har bybon en egen kniv säljs byns kniv som förut (${med.over} till salu)`, med.over >= 1],
    ];
  },
};

// värdet för byn av allt den har, en sak i taget från det sista den skulle ge bort (steg 16.3.459): det byn behöver räknas som
// bristen, och det över som överflöd. Mat och ved räknas ihop över sina slag
const bynsNytta = (s: State) => {
  const borta = new Map<string, number>();
  let v = 0;
  for (const k of SIM.SAK_LIST) {
    const n = isTool(k) ? SIM.tingOf(s).filter(t => t.k === k && t.agare === BYN).length : SIM.bynsDel(s, k);
    if (n < 1 || !SIM.grundvarde(k)) continue;
    const y = SIM.bynNytta(s, k), andra = borta.get(y.id) ?? 0;
    for (let i = 1; i <= n; i++) v += SIM.grundvarde(k) * y.en(-i, -andra);
    borta.set(y.id, andra + n * y.per);
  }
  return v;
};
SCENARIER.nyttokop = {
  text: 'Steg 16.3.459: byn köper det den har nytta av, och det en part får värderas en sak i taget som det den ger. En by utan flöjt där ingen vill ha en köper ingen, och en by utan kniv köper en. En by som kan odla och har mat och ved köper handlarens fyra linfrön, men inte en by där ingen kan odla och inte den som bara har mat för dagen. En by som vill ha ljus och saknar både talg och bivax köper handlarens bivax, men inte en by som inte vill ha ljus, och honung till mjödet köps först när byn gjort vin nog att komma på det. Fyra yxor är värda lika mycket för handlaren när byn bjuder som när hen svarar. En ensam sak som ingen behöver säljs till samma pris som annat överflöd. En by som betalar med hela sitt förråd av rölleka får inget av den tillbaka under besöket, fast handlaren betalar med varor, och byns nytta av det den har är inte mindre efter besöket än före',
  kor: () => {
    const by = (seed: number, varor: SIM.HVara[], ordna?: (s: State) => void) => {
      const s = createState(seed, START); klockan(s, 12);
      setFood(s, 400); tandEld(s); setAmount(s, 'ved', 120); setAmount(s, 'silver', 60);
      const p = SIM.forByn(s)!; p.skill.handel = 10;
      SIM.handlarFram(s, vanligBy(s, (SIM.handlarKlan(s) ?? SIM.handlarKlan(s, true))!.klan.rad!));
      for (let i = 0; i < 2000 && s.handlare?.fas !== 'handlar'; i++) { step(s, BEAT); utanVantan(s); }
      const h = s.handlare!, kl = SIM.klanById(s, SIM.hp(s, h).gast?.klan ?? -1);
      SIM.hp(s, h).skill.handel = 10; // lika skickliga: ingen lurar den andra
      if (kl) SIM.sattKlanPris(s, kl, Object.fromEntries(SIM.sakerMedPris().map(k => [k, 1])));
      for (const q of living(s)) { q.lardomar = q.lardomar?.filter(l => l.k !== 'pris'); q.task = undefined; }
      h.affar = undefined; h.ko = []; h.bynKlar = undefined;
      s.ting = SIM.tingOf(s).filter(t => t.agare !== BYN); // byn har inget redskap att betala med
      for (const [k, n] of [['ved', 120], ['silver', 60], ['grenar', 30], ['torrgras', 30]] as const) setAmount(s, k, n);
      setFood(s, 400);
      ordna?.(s);
      h.varor = varor.map(w => ({ ...w }));
      SIM.touch(s); SIM.brukTimme(s); SIM.projektSaknarRakna(s); SIM.arbetsTimme(s);
      return { s, h, p };
    };
    const antal = (s: State, k: string) => isTool(k) ? SIM.tingOf(s).filter(t => t.k === k).length : Math.round(amountOf(s, k));
    const kop = (b: ReturnType<typeof by>, k: string) => { const f = antal(b.s, k); helAffar(b.s, b.p, true); return antal(b.s, k) - f; };
    const odlar = (s: State) => { for (const q of living(s)) if (SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen) q.tek = { ...q.tek, odling: 1, lin: 0 }; };
    // flöjten och kniven
    const utanFlojt = by(3, [{ k: 'benflojt', n: 1, q: 2 }], s => { s.ting = SIM.tingOf(s).filter(t => t.k !== 'benflojt'); });
    const villHa = living(utanFlojt.s).filter(q => SIM.saknarNu(utanFlojt.s, q).includes('benflojt')).length, flojtMal = SIM.REDSKAPMAL.benflojt!(utanFlojt.s), flojtVarde = SIM.bynBehov(utanFlojt.s, 'benflojt');
    const flojt = kop(utanFlojt, 'benflojt');
    const kniv = kop(by(3, [{ k: 'kniv', n: 1, q: 2 }], s => { s.ting = SIM.tingOf(s).filter(t => SIM.gruppOf(t.k) !== 'kniv'); }), 'kniv');
    // linfröna: byn som kan odla, den som inte kan och den som bara har mat för dagen
    const fro: SIM.HVara[] = [{ k: 'linfron', n: 4 }];
    const kan = by(3, fro, odlar), vantar = Math.round(SIM.projektFattas(kan.s, 'linfron')), lin = kop(kan, 'linfron');
    const inteKan = kop(by(3, fro, s => { for (const q of living(s)) q.tek = { ...q.tek, odling: 0, lin: 0 }; }), 'linfron');
    const hungrig = kop(by(3, fro, s => { odlar(s); setFood(s, 0); }), 'linfron');
    // en ensam sak som ingen behöver, och samma sak bland trettio
    const ensam = (n: number) => { const b = by(3, [{ k: 'silver', n: 60 }], s => setAmount(s, 'salt', n)); const v = SIM.gerVarde({ k: 'salt', n: 1 }, SIM.bynPart(b.s, b.p.x, b.p.y, b.p)); helAffar(b.s, b.p, true); return { v, sald: n - antal(b.s, 'salt') }; };
    const en = ensam(1), manga = ensam(30);
    // byn ger bort hela sitt förråd av rölleka för en kniv den behöver, till en handlare med lite silver och mycket varor
    const ORT = 8, besok = [1, 2, 3, 4].map(seed => {
      const b = by(seed, [{ k: 'kniv', n: 1, q: 2 }, { k: 'silver', n: 2 }, { k: 'flinta', n: 4 }, { k: 'rep', n: 6 }], s => { s.ting = SIM.tingOf(s).filter(t => SIM.gruppOf(t.k) !== 'kniv'); setAmount(s, 'silver', 0); setAmount(s, 'rolleka', ORT); });
      const fore = bynsNytta(b.s), knivar = antal(b.s, 'kniv');
      for (let i = 0; i < 6 && !b.h.bynKlar; i++) helAffar(b.s, b.p, true); // köpet, och försäljningen efter det
      const gav = b.h.bytt?.[0]?.m?.ag.find(w => w.k === 'rolleka')?.n ?? 0;
      return { gav, kvar: antal(b.s, 'rolleka'), affarer: b.h.bytt?.length ?? 0, fick: antal(b.s, 'kniv') - knivar, fore, efter: bynsNytta(b.s) };
    });
    // det som är ett av flera sätt: ljuset görs av talg eller bivax, och plagget av vilket skinn som helst
    const vax = (vill: boolean) => {
      const b = by(3, [{ k: 'bivax', n: 2 }], s => {
        for (const q of living(s)) q.tek = { ...q.tek, fackla: 1 };
        for (const k of ['talg', 'bivax']) setAmount(s, k, 0);
        const hus = medHus(s)!, bitar = SIM.bitsOf(s).filter(x => x.hus === hus.id), inne = bitar.flatMap(x => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x.x + dx, x.y + dy])).find(([x, y]) => SIM.roomAt(s, x, y)?.hus === hus.id && !SIM.stationAt(s, x, y))!;
        (s.stationer ??= []).push({ id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'bord', x: inne[0], y: inne[1], kvar: 0 } as SIM.Station); SIM.touch(s);
        s.ting = SIM.tingOf(s).filter(x => SIM.gruppOf(x.k) !== 'talgljus');
        s.morkPlats = vill ? { [inne[1] * SIM.W + inne[0]]: 10 * SIM.UPPSATT.trosk } : undefined;
      });
      const mal = SIM.villAv(b.s, 'talgljus'), v = (k: string) => SIM.bynBehov(b.s, k), talg = v('talg'), bivax = v('bivax');
      return { mal, talg, bivax, kopt: kop(b, 'bivax') };
    };
    const villLjus = vax(true), ejLjus = vax(false);
    const SKINN = Object.values(SIM.KLADMATERIAL).map(m => m.sak).filter(k => /skinn$/.test(k));
    const utanSkinn = by(3, [{ k: 'silver', n: 1 }], s => { for (const q of living(s)) q.tek = { ...q.tek, skinnklader: 1, kniv: 1 }; medBank(s, 'slojdbank'); for (const k of SKINN) setAmount(s, k, 0); s.ting = SIM.tingOf(s).filter(x => !(SIM.gruppOf(x.k) in SIM.PLAGG)); SIM.newTing(s, 'kniv', 1, living(s)[0].id); });
    const skinnV = ['skinn', 'vargskinn'].map(k => SIM.bynBehov(utanSkinn.s, k));
    setAmount(utanSkinn.s, 'skinn', 30); SIM.touch(utanSkinn.s); SIM.projektSaknarRakna(utanSkinn.s);
    const vargMed = SIM.bynBehov(utanSkinn.s, 'vargskinn');
    // fyra yxor till handlaren: samma summa när byn bjuder och när handlaren svarar
    const yx = by(3, [{ k: 'silver', n: 5 }], s => { for (let i = 0; i < SIM.villAv(s, 'yxa') + living(s).length + 4; i++) SIM.newTing(s, 'yxa', 1, BYN); });
    const Hy = SIM.handlarPart(yx.s, yx.h), yxor = SIM.betalVaror(SIM.bynPart(yx.s, yx.p.x, yx.p.y, yx.p), Hy, []).filter(w => w.k === 'yxa').slice(0, 4);
    const bjuden = yxor.reduce((n, w) => n + w.n * w.ut, 0), svarad = SIM.farFor(yxor, Hy);
    // honungen till mjödet: först när byn gjort vin nog för att komma på det
    const mjod = (vin: number) => { const b = by(3, [{ k: 'honung', n: 3 }], s => { for (const q of living(s)) q.tek = { ...q.tek, kruka: 1, bryggkar: 1, mjod: 0 }; setAmount(s, 'honung', 0); s.stat = { ...s.stat, brygt_vin: vin }; }), n = SIM.projektFattas(b.s, 'honung'); helAffar(b.s, b.p, true); return { n, kopt: (b.h.bytt ?? []).filter(x => x.m?.ag.every(w => w.k === 'silver')).reduce((a, x) => a + SIM.antalI(x.m!.bg, 'honung'), 0) }; }; // det byn betalat med silver
    const utanVin = mjod(0), medVin = mjod(SIM.BRYGG.mjodVin);
    const tal = (x: number) => x.toFixed(1);
    return [
      [`ingen i byn vill ha en flöjt (${villHa} saknar en, målet ${flojtMal}), så den är överflöd (värd ${flojtVarde}) och byn köper ingen (${flojt})`, villHa === 0 && flojtMal === 0 && flojtVarde === SIM.DELA.over && flojt === 0],
      [`byn utan kniv köper en (${kniv})`, kniv === 1],
      [`byn som kan odla och har mat väntar på ${vantar} linfrön och köper handlarens fyra (${lin})`, vantar >= 4 && lin === 4],
      [`den där ingen kan odla köper inga (${inteKan}), och inte den som saknar mat (${hungrig})`, inteKan === 0 && hungrig === 0],
      [`byn som vill ha ${villLjus.mal} ljus och saknar både talg och bivax saknar båda lika mycket (värda ${villLjus.talg} och ${villLjus.bivax}) och köper handlarens bivax (${villLjus.kopt})`, villLjus.mal >= 1 && villLjus.talg === SIM.DELA.saknar && villLjus.bivax === SIM.DELA.saknar && villLjus.kopt >= 1],
      [`byn som inte vill ha något ljus (${ejLjus.mal}) köper ingen bivax (värd ${ejLjus.bivax}, köpte ${ejLjus.kopt})`, ejLjus.mal === 0 && ejLjus.bivax === SIM.DELA.over && ejLjus.kopt === 0],
      [`byn utan plagg och skinn saknar varje skinn plaggen kan sys av (harskinnet värt ${skinnV[0]}, vargskinnet ${skinnV[1]}), och med harskinn är vargskinnet överflöd (${vargMed})`, skinnV.every(v => v === SIM.DELA.saknar) && vargMed === SIM.DELA.over],
      [`fyra yxor är värda lika mycket för handlaren när byn bjuder (${bjuden.toFixed(2)}) som när hen svarar (${svarad.toFixed(2)}), och den fjärde mindre än den första (${yxor.map(w => w.ut.toFixed(2)).join(', ')})`, yxor.length === 4 && Math.abs(bjuden - svarad) < 1e-9 && yxor[3].ut < yxor[0].ut],
      [`byn som kan brygga men inte gjort vin väntar inte på någon honung till mjödet (${utanVin.n}) och köper ingen (${utanVin.kopt}), men den som gjort vin ${SIM.BRYGG.mjodVin} gånger väntar på en (${medVin.n}) och köper den (${medVin.kopt})`, utanVin.n === 0 && utanVin.kopt === 0 && medVin.n === 1 && medVin.kopt === 1],
      [`en ensam näve salt som ingen behöver är värd lika lite för byn som en av trettio (${tal(en.v)} och ${tal(manga.v)}) och säljs (${en.sald} av 1, ${manga.sald} av 30)`, en.v === manga.v && en.sald === 1 && manga.sald === 30],
      [`byn betalar kniven med hela sitt förråd av rölleka (gav ${besok.map(b => b.gav).join(', ')}, fick ${besok.map(b => b.fick).join(', ')} knivar)`, besok.every(b => b.fick === 1 && b.gav === ORT)],
      [`och får inget av den tillbaka under besöket, fast handlaren betalar också med varor när byn säljer (${besok.map(b => `${b.kvar} rölleka efter ${b.affarer} affärer`).join(', ')})`, besok.every(b => b.kvar === 0)],
      [`byns nytta av det den har är inte mindre efter besöket (${besok.map(b => `${tal(b.fore)} → ${tal(b.efter)}`).join(', ')})`, besok.every(b => b.efter >= b.fore - 1e-6)],
    ];
  },
};
