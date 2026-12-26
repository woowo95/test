import { loggNamn } from './gast';
import { heligtAvstar } from './kultlatt';
// Björnen möter folk (steg 6.6.5). Björnen själv och ungarna går sin väg ur kartan och klockan (bjornarOf i djur.ts); här
// avgörs vad som händer när någon kommer nära den. Den anfaller sällan: oftast blir man rädd och går därifrån. Men den som
// överraskar den på nära håll, och mest den som kommer nära ungarna, kan bli anfallen, och en björn slår hårt.
// Var och en möter björnen högst en gång per år (s.bjornMott), så att samma möte inte slås om varje slag.
// Björnjakten (steg 6.6.6): när någon sett björnen kan byn gå på björnjakt, men bara en stor grupp med spjut vågar och
// klarar det. En fälld björn styckas där den föll och bärs hem, och den som fällde den blir björndödare
// Björnen som hot (steg 16.3.191, Tre roller vid larm): ropet om björnen ger oro och kanske en björnjakt. Först när den är inom
// BJORNMOTE.hotNara rutor från byns område eller ett tamdjur tar den som hört ropet en roll (raden bjorn i LARMHOT)
//
// Ur den långa kodkartan (steg 16.1.47):
// Björnen och ungarna går sin väg ur kartan och klockan (`bjornarOf` i djur.ts, ungarna `art: 'bjornunge'` tätt kring
// björnen); `bjornSteg` (steg.ts, efter vargarna) låter den som är vaken, ute och kommer inom `BJORNMOTE.nara` rutor
// (`naraUngar` med ungar) möta den en gång per år (`s.bjornMott`). Oftast blir hen rädd och drar sig undan; med chansen
// `anfall` (`anfallUngar` med ungar) anfaller björnen, och då blir det en strid (`bjornStrid`, som vargStrid med björnen
// som kämpe ur KAMPAR med ramarna och käftarna), med skador, dödsorsaken `bjorn`, notisen och krönikan
// `k_bjornAnfall`. Scenariot `bjornmote`
import { balans } from './balans';
import { SLAGHINDER, kanNa, nasTid } from './klocka';
import { GANG } from './gang';
import { fraga, svara, tackadeNej } from './kallelse';
import { kronikaBer, och, personFalt } from './berattelser';
import { han, heltOrd, honom, svaraText, tal } from './ord';
import { blodas } from './blod';
import { freeNear, roomAt } from './byggnad';
import { djurStrid } from './kampar';
import { jaktFoljer, jaktKallare, jaktPlatsVid, jaktSamlas, rovdjurOverlevt } from './rovdjursjakt';
import { bjornarOf, dodaDjur, halsaOf, satDjurHalsa } from './djur';
import { alive, byId, count, forstaGang, livet, living, log, stat } from './folk';
import { type Fonster, isLight, yearNo } from './tid';
import { kanSlass } from './halsa';
import { avbryt, foodOf } from './lager';
import { FARLIGA } from './roller';
import { serRovdjur } from './varg';
import { notis } from './notiser';
import { motFara, vaken } from './handlingar';
import { LARM, handelse, larma, larmNu } from './rykten';
import { chansPer, clamp, rnd } from './slump';
import { tamArt, tamDor, tamUte, vaktat } from './tamdjur';
import { SLAGSMAL, VAPEN, Avsikt, personKampe, efterKampen, harSlagits } from './strid';
import { DjurMed, KartStrid, djurIKartStrid, djurSpel, kartStridBorja, kartStridMed } from './kartstrid';
import { EFTER, Efter, FAROR, STRIDSLAG } from './efterstrid';
import { DJUR } from './redskap';
import { djurDodat } from './seder';
import { lamnaFallt, styckaFallt } from './styckning';
import { upplev } from './uppvaxt';
import { tecken } from './religion';
import { H, HOUR, MIN, Person, SEC, State, Task, W } from './typer';
import { hundSkaller, tamdjurOf } from './tamdjur';
import { LARMHOT, larmBleknar, larmGaller, viljaKrok } from './roller';
import { soker } from './varg';
import { bynsMitt, utanforByn } from './omrade';
import { tanke } from './tankar';
import { ambeteStrid, ledareOf } from './styre';

export const BJORNMOTE = balans('bjornmote', {
  nara: 2.5, // så nära (rutor) man ska komma björnen för att överraska den ...
  naraUngar: 4, // ... och så nära när den har ungar med sig
  anfall: 0.1, // så ofta anfaller den den som överraskar den ...
  anfallUngar: 0.35, // ... och så ofta när den har ungar
  rädd: 0.25, // så mycket sämre humör den får som ser björnen på nära håll
  räddTim: 6, // i så många timmar
  med: 2.5, // de som är så här nära (rutor) den som anfalls slåss med
  grupp: 0.5, // en grupp skrämmer björnen: chansen att den anfaller delas med 1 + så här mycket för varje person utöver den första (steg 15.1.136)
  larmNara: 25, // den som möter björnen ropar när björnen är högst så här många rutor utanför byn (steg 12.1.142): björnen håller sig oftast längre bort
  hotNara: 8, // så nära (rutor) byns område eller ett av byns tamdjur är björnen ett hot som man gömmer sig för eller väntar på med vapen (steg 16.3.191)
  hotFler: 0.3, // viljan att möta den växer med så här mycket gånger de vuxna som kan slåss mot björnens styrka (BJORNJAKT.kraftBjorn) ...
  hotKampe: 0.8, hotHjalp: 0.5, // ... och från hotKampe väntar man med vapen, från hotHjalp håller man sig bakom, annars gömmer man sig
  undanTim: 4, // efter en strid som björnen vunnit eller gett upp går den bort från byn och kommer inte tillbaka på så här många timmar (steg 9.2.30) ...
  undanR: 30, // ... så här många rutor bort från platsen
  grisR: 3, // björnen tar en gris som är ute inom så här många rutor ... (steg 15.1.166)
  grisChans: 0.5, // ... med den här chansen i timmen ...
  grisVaken: 5, // ... när ingen vaken är inom så här många rutor från grisen, eller en vakthund på dubbla (vaktat i tamdjur.ts, som vargen)
  gaMed: 0.6, // den som jagar nära en björnstrid går med om modet (0 till 1) är minst så här stort, annars håller hen sig undan (steg 9.2.29)
});

export const BJORNJAKT = balans('bjornjakt', {
  vet: 12, // byn vet var björnen går i så här många timmar efter att någon sett den
  kraftBas: 0.5, kraftSkada: 2, // en jägares styrka: kraftBas + kraftSkada × vapnets skada (med flintspjutet 1,4)
  kraftBjorn: 5, // björnens styrka mot jägarnas (en jägare med flintspjut är 1,4: fem räcker, fyra gör det inte)
  kvot: 1.2, // jakten blir av när jägarnas styrka mot björnens, gånger (1 + nod × byns hunger), är över detta ...
  nod: 0.5, matNog: 8, // ... byns hunger: 1 − maten per person / matNog
  chans: 0.3, // ... och då med den här chansen i timmen (i dagsljus)
  vagar: 0.9, // den som kallar vågar när mod / 20 + fler × (styrkan hos dem som kan följa med / styrkan som behövs) är över detta
  fler: 0.3,
  foljMod: 1, foljTycke: 1, foljNod: 0.5, foljSlump: 0.4, folj: 0.1, // den som följer med: modet, tycket för den som kallar, byns hunger och slump, tillsammans över folj
  kallMin: 30, // den som ska följa med har så här många minuter på sig att komma iväg (nivån Tillfälle i val.ts)
  tim: 4, // jägarna letar efter björnen högst så här många timmar
  na: 4, // jägarna anfaller när björnen är så här nära ...
  samlas: 8, // ... med de jägare som är så här nära den första ...
  samlasTim: 0.5, // ... när de andra kommit fram, eller när den första väntat så här många timmar
  gar: 0.2, // björnen märker jägarna och går undan innan de hinner fram med den här chansen
});

const harSpjut = (s: State, p: Person) => VAPEN[personKampe(s, p, 0, 0, 0, 0).vapen].slag === 'stick';

// björnens rad bland hoten (steg 16.3.191, roller.ts): den är ett hot där den är nu, inte där den var vid ropet
const arHot = (s: State, b: { x: number; y: number }) => utanforByn(s, b.x, b.y) <= BJORNMOTE.hotNara || tamdjurOf(s).some(d => Math.hypot(d.x - b.x, d.y - b.y) <= BJORNMOTE.hotNara);
LARMHOT.bjorn = {
  namn: 'Björnen', ord: 'Björnen', nara: s => { const b = denVuxna(s); return !!b && arHot(s, b); }, senast: s => s.bjornNara?.t, minns: () => LARM.tim, jagar: (s, p) => !!bjornjaktVal(s, p),
  plus: s => BJORNMOTE.hotFler * living(s).filter(q => viljaKrok.kan(s, q)).length / BJORNJAKT.kraftBjorn, kampe: () => BJORNMOTE.hotKampe, hjalp: () => BJORNMOTE.hotHjalp,
};
// när björnen kommer så nära avbryter de som hört ropet det de gör och tar sin roll; ropet bleknar när den hållit sig borta
function bjornHot(s: State, b: { x: number; y: number } | undefined) {
  const folk = living(s), forr = s.bjornNara;
  if (b && arHot(s, b)) {
    s.bjornNara = { t: s.now, nu: 1 };
    if (!forr?.nu) soker(s, folk.filter(q => larmGaller(s, q, 'bjorn')));
  } else if (forr?.nu) s.bjornNara = { t: forr.t };
  larmBleknar(s, folk, 'bjorn');
}
// ropet om björnen: är den redan så nära söker de som hör det skydd genast
const ropaBjorn = (s: State, storlek: number, ropare: Person[]) => soker(s, [...ropare, ...larma(s, 'bjorn', storlek, ropare)]);

// varje slag (steg.ts): den som är vaken, ute och kommer nära björnen möter den
export function bjornSteg(s: State, dt = 0) {
  const alla = bjornarOf(s);
  const b = alla.find(d => d.art === 'bjorn');
  bjornHot(s, b);
  if (!b) return;
  if (djurIKartStrid(s, 'bjorn')) { jagareVidStriden(s); return; } // striden pågår på kartan (steg 9.2.29)
  if (dt > 0) bjornGris(s, b, dt);
  const ungar = alla.filter(d => d.art === 'bjornunge'), R = ungar.length ? BJORNMOTE.naraUngar : BJORNMOTE.nara;
  const ar = yearNo(s, s.now);
  if (s.bjornMott && s.bjornMott.ar !== ar) s.bjornMott = undefined;
  // vakthunden hör björnen (steg 9.8.11, 15.1.137), en gång per minut: när den skäller och björnen är nära byn väcks ägaren och byn larmas
  if (s.bjornHundT === undefined || s.now - s.bjornHundT >= MIN) {
    s.bjornHundT = s.now;
    const h = hundSkaller(s, d => Math.hypot(d.x - b.x, d.y - b.y));
    if (h && utanforByn(s, b.x, b.y) <= BJORNMOTE.larmNara) {
      if (!vaken(h.p)) { avbryt(s, h.p); h.p.task = undefined; }
      if (!larmNu(s, h.p, 'bjorn')) { ropaBjorn(s, 1 + ungar.length, [h.p]); count(s, 'bjornHundLarm'); }
    }
  }
  // alla som är nya i mötet samlas först (de vakna inom R, eller nära en unge), och sedan slås en tärning för mötet (steg 15.1.136):
  // en grupp skrämmer björnen, så chansen delas med 1 + grupp för varje person utöver den första
  const ute = (q: Person) => vaken(q) && q.task?.act !== 'strid' && !roomAt(s, q.x, q.y);
  const nya = living(s).filter(p => ute(p) && !s.bjornMott?.ids.includes(p.id) && (Math.hypot(p.x - b.x, p.y - b.y) <= R || ungar.some(u => Math.hypot(p.x - u.x, p.y - u.y) < BJORNMOTE.nara)));
  if (nya.length) {
    const mott = s.bjornMott ??= { ar, ids: [] };
    for (const p of nya) { mott.ids.push(p.id); count(s, 'bjornmote'); }
    count(s, 'bjornmoten'); count(s, 'bjornmoteFolk', nya.length);
    const ropar = nya.filter(p => !larmNu(s, p, 'bjorn'));
    if (utanforByn(s, b.x, b.y) <= BJORNMOTE.larmNara && ropar.length) { ropaBjorn(s, 1 + ungar.length, ropar); count(s, 'bjorn larm'); } // den som ser björnen nära byn ropar (steg 12.1.142)
    if (!s.bjornJakt?.jagare) s.bjornJakt = { ar, sedd: s.now, sag: nya[0].id, x: b.x, y: b.y }; // byn vet var björnen går (björnjakten, steg 6.6.6), och märket står där (steg 9.2.122)
    const chans = (ungar.length ? BJORNMOTE.anfallUngar : BJORNMOTE.anfall) / (1 + BJORNMOTE.grupp * (nya.length - 1));
    if (rnd(s, 'bjorn') < chans) {
      const folk = living(s).filter(q => nya.includes(q) || ute(q) && nya.some(p => Math.hypot(q.x - p.x, q.y - p.y) <= BJORNMOTE.med));
      for (const q of folk) if (!mott.ids.includes(q.id)) mott.ids.push(q.id);
      count(s, 'bjornmoteAnfall');
      bjornStrid(s, b.id, folk, ungar.length > 0, 'skada');
      return; // en strid per slag
    }
    // de ser björnen, blir rädda och går därifrån
    for (const p of nya) {
      tanke(p, ungar.length ? 'sagBjornUngar' : 'sagBjorn', s.now, { v: -BJORNMOTE.rädd, tid: BJORNMOTE.räddTim * HOUR });
      avbryt(s, p);
      tecken(s, p, 'bjornVande'); // björnen som vände om (steg 10.3.7)
      log(s, `${p.name} kom nära en björn${ungar.length ? ' med ungar' : ''} och drog sig försiktigt undan.`, 'world', [p.id]);
    }
  }
}
// byns beslut om björnjakten, när byn vet var björnen går. Raden björnjakten i TAKTER säger hur ofta (steg 16.3.385), så
// ett nytt möte ger ingen ny chans (steg 12.1.59). dt: sekunderna sedan sist
export function bjornjaktTimme(s: State, dt: number) {
  if (!s.bjornJakt || djurIKartStrid(s, 'bjorn')) return; // under striden på kartan tas inget beslut
  const b = denVuxna(s);
  if (b) jaktBeslut(s, b.x, b.y, dt);
}

// björnen tar grisar (steg 9.8.12 och 15.1.166): en gris som går lös nära björnen, utan någon vaken eller en vakthund bredvid,
// tas med en chans per tid, med samma prov som vargen (vaktat). En gris i fähuset står inte ute (tamUte)
function bjornGris(s: State, b: { x: number; y: number }, dt: number) {
  const folk = living(s);
  for (const d of tamUte(s)) {
    if (d.art !== 'gris' || Math.hypot(d.x - b.x, d.y - b.y) > BJORNMOTE.grisR || vaktat(s, d.x, d.y, BJORNMOTE.grisVaken, folk)) continue;
    if (!chansPer(s, BJORNMOTE.grisChans, HOUR / SEC, dt, 'bjorn')) continue;
    tamDor(s, d, 'av björnen'); blodas(s, d.x, d.y, 'jakt', 1);
    count(s, 'bjornTogGris');
    notis(s, 'motgang', `En björn tog ${tamArt(d.art).ord[0]} ${tamArt(d.art).ord[1]} som gick lös.`, d.agare !== undefined ? [d.agare] : [], { x: Math.floor(d.x), y: Math.floor(d.y) });
    return; // en gris i taget
  }
}

// platsen på land närmast björnen, där jägarna möter den
const jaktPlats = jaktPlatsVid;

// när byn vet var björnen går kallar den som såg den till björnjakt om hen vågar, annars ledaren eller den modigaste som
// vågar. Jakten blir bara av när gruppen är stark nog mot björnen
function jaktBeslut(s: State, bx: number, by: number, dt: number) {
  const j = s.bjornJakt!;
  if (j.jagare || j.ar !== yearNo(s, s.now) || !isLight(s.now) || s.now - j.sedd > BJORNJAKT.vet * HOUR) return;
  const folk = living(s);
  const kan = folk.filter(q => kanSlass(s, q) && !motFara(q) && !larmNu(s, q, 'fara')?.falskt && harSpjut(s, q));
  if (!kan.length) return;
  const kraftAv = (l: Person[]) => l.reduce((a, q) => a + BJORNJAKT.kraftBas + BJORNJAKT.kraftSkada * VAPEN[personKampe(s, q, 0, 0, 0, 0).vapen].skada, 0);
  // hur många som vågar och om jakten blir av kommer ur jägarnas styrka mot björnens (steg 10.1.17), inte ur fasta antal
  const kraftKan = kraftAv(kan); // gruppens styrka är densamma för var och en (steg 12.1.104)
  const vagar = (q?: Person) => !!q && kan.includes(q) && stat(q, 'mod', s.now) / 20 + BJORNJAKT.fler * kraftKan / (BJORNJAKT.kraftBjorn * BJORNJAKT.kvot) > BJORNJAKT.vagar;
  const { kallar } = jaktKallare(s, kan, byId(s, j.sag), vagar);
  if (!kallar) return;
  const nod = clamp(1 - foodOf(s) / Math.max(1, folk.length) / BJORNJAKT.matNog, 0, 1);
  const vill = jaktFoljer(s, kan, kallar, BJORNJAKT, 0, nod, 0, 'bjorn'); // ingen sed och inget gehör för den som kallar
  const racker = (l: Person[]) => kraftAv(l) / BJORNJAKT.kraftBjorn * (1 + BJORNJAKT.nod * nod) >= BJORNJAKT.kvot;
  if (!racker(vill) || !chansPer(s, BJORNJAKT.chans, 3600, dt, 'bjorn')) return;
  const sp = jaktPlats(s, bx, by);
  if (!sp) return;
  j.jagare = vill.map(q => q.id); j.kallare = kallar.id; j.kallTill = s.now + BJORNJAKT.kallMin * MIN; j.jaktTill = s.now + BJORNJAKT.tim * HOUR; j.samlas = undefined;
  // den som kallar går genast, och de andra väger jakten mot det de gör, som vid vargjakten (kallelse.ts, steg 16.3.499)
  const svar = fraga(s, vill.filter(q => q !== kallar), 'bjornjakt'), nej = tackadeNej(svar), med = vill.filter(q => !nej.has(q.id));
  if (!racker(med)) { j.jagare = j.kallare = j.kallTill = j.jaktTill = undefined; count(s, 'bjornjaktForFa'); return; }
  j.jagare = med.map(q => q.id);
  avbryt(s, kallar); svara(s, svar);
  kallar.task = { act: 'bjornjakt', phase: 'go', tx: sp.x, ty: sp.y, until: j.jaktTill, carry: 0, why: 'Kallar till björnjakt' };
  count(s, 'bjornjakt');
  log(s, `${kallar.name} kallade till björnjakt${med.length > 1 ? `, och ${heltOrd(med.length - 1)} följde med` : ''}.`, 'world', med.map(q => q.id));
}

// jakten är slut: ingen väntar längre på den, och byn måste se björnen igen för en ny jakt
function jaktSlut(s: State) { s.bjornJakt = undefined; }

// björnen och ungarna för den som vet om dem (steg 16.3.485): hen ser dem, eller minns larmet
FARLIGA.bjorn = (s, p, minns) => {
  const alla = bjornarOf(s);
  return alla.length && (minns || larmNu(s, p, 'bjorn') || alla.some(d => serRovdjur(s, p, d))) ? alla.map(d => ({ x: d.x, y: d.y, namn: 'björnen' })) : [];
};

// nivån Tillfälle (val.ts): den som ska följa med på björnjakten och ännu inte gått
// den vuxna björnen (inte ungarna), om den är här
const denVuxna = (s: State) => bjornarOf(s).find(d => d.art === 'bjorn');
// björnjakten som Tillfälle (steg 16.3.86): fönstret är tiden att komma iväg (BJORNJAKT.kallMin), och på spel står byn: 1, och
// upp till 2 ju närmare byns område björnen går (BJORNMOTE.larmNara rutor bort eller mer: 1)
export function bjornjaktFonster(s: State, p: Person): Fonster | undefined {
  const j = s.bjornJakt, b = denVuxna(s);
  if (!j?.jagare?.includes(p.id) || !b || j.kallTill === undefined || s.now >= j.kallTill || s.now >= (j.jaktTill ?? 0)) return undefined;
  return { spel: 1 + Math.min(1, Math.max(0, 1 - utanforByn(s, b.x, b.y) / BJORNMOTE.larmNara)), fran: j.kallTill - BJORNJAKT.kallMin * MIN, till: j.kallTill, ivag: true };
}
export function bjornjaktVal(s: State, p: Person) {
  if (heligtAvstar(s, p, 'bjorn')) return undefined; // det heliga djuret jagas inte (steg 10.3.15)
  const j = s.bjornJakt;
  if (!j?.jagare?.includes(p.id) || p.task?.act === 'bjornjakt' || s.now >= (j.kallTill ?? 0) || s.now >= (j.jaktTill ?? 0)) return undefined;
  const b = denVuxna(s);
  const sp = b && jaktPlats(s, b.x, b.y), k = j.kallare === undefined ? undefined : byId(s, j.kallare);
  if (!sp) return undefined;
  return { spot: sp, dur: j.jaktTill! - s.now, why: k ? `Följer ${k.name} på björnjakt` : 'Följer med på björnjakt' };
}

// jägaren på väg (MEDAN i steg.ts): följer björnen och anfaller den med de jägare som är nära
export function bjornjaktSteg(s: State, p: Person, tk: Task) {
  if (tk.carry || tk.prog || tk.items) return;
  // striden med björnen har börjat (steg 9.2.29): jägarna som kommer efter går dit och ger sig in i den
  const g = djurIKartStrid(s, 'bjorn');
  if (g && !g.g.st.kampar.some(k => k.pid === p.id)) {
    if (Math.hypot(p.x - g.k.x, p.y - g.k.y) <= BJORNMOTE.med * 2) { kartStridMed(s, g.g, p, 0); return; }
    tk.tx = g.k.x; tk.ty = g.k.y; tk.phase = 'go';
    return;
  }
  const j = s.bjornJakt, alla = bjornarOf(s), b = alla.find(d => d.art === 'bjorn');
  if (!j?.jagare?.includes(p.id) || !b || s.now >= (j.jaktTill ?? 0)) { tk.until = s.now; tk.prog = 1; if (j && (!b || s.now >= (j.jaktTill ?? 0))) jaktSlut(s); return; }
  if (Math.hypot(p.x - b.x, p.y - b.y) > BJORNJAKT.na) {
    const sp = jaktPlats(s, b.x, b.y);
    if (sp && Math.hypot(sp.x - tk.tx, sp.y - tk.ty) > 1) { tk.tx = sp.x; tk.ty = sp.y; tk.phase = 'go'; }
    return;
  }
  // de som kallats räknas tills kallelsen löpt ut, också de som inte hunnit ge sig av än (steg 9.9.3): förut räknades bara de som
  // redan var på väg, så att den som kallade aldrig väntade och mötte björnen ensam
  const { med, vanta } = jaktSamlas(s, p, j, 'bjornjakt', BJORNJAKT.samlas, BJORNJAKT.samlasTim);
  if (vanta) return; // väntar in de andra
  jaktSlut(s);
  if (rnd(s, 'bjorn') < BJORNJAKT.gar) {
    count(s, 'bjornjaktGick');
    for (const q of med) { q.task!.until = s.now; q.task!.prog = 1; }
    log(s, `Björnen märkte jägarna och gick undan innan ${p.name} och de andra hann fram.`, 'world', med.map(q => q.id));
    kronikaBer(s, 'k_bjornSprang', p.id, { ...personFalt(p), med: med.length > 1 ? ` med ${tal(med.length - 1)} till` : '', de: med.length > 1 ? 'de' : han(p), dem: med.length > 1 ? 'dem' : honom(p) });
    return;
  }
  bjornStrid(s, b.id, med, alla.some(d => d.art === 'bjornunge'), 'doda');
}

// en strid med björnen: den anfaller den som kom för nära (skada), eller jägarna anfaller den (doda). Striden sker på kartan
// (steg 10.1.18, kartstrid.ts): björnen är en kämpe där den står och människorna där de står, och såren sitter på folket när
// slaget träffar (STRIDSLAG.bjorn). När den är slut gör bjornSlut resten. En fälld björn styckas och bärs hem av den första som
// står kvar och kan stycka den; annars ligger den kvar där den föll
export const BJORN_MOT_ROVARNA = 'Björnen mot rövarna';
export function bjornStrid(s: State, id: number, folk: Person[], medUngar: boolean, avsikt: Avsikt) {
  const d = djurStrid('bjorn'), b = bjornarOf(s).find(q => q.id === id) ?? { x: folk[0].x + 1, y: folk[0].y }, bp = freeNear(s, b.x, b.y);
  const k: DjurMed['k'] = { id: 0, namn: d.namn, sida: 1, djur: 'bjorn', st: { styrka: d.styrka, uthallighet: d.uthallighet, mod: d.mod, smidighet: d.smidighet, skicklighet: d.skicklighet }, vapen: d.vapen, klader: [], fart: d.fart, x: bp.x, y: bp.y, ...(medUngar ? { ungar: true as const } : {}) }; // honan med ungar följer längre (KAMPAR.fly.ungar, steg B.25)
  const med = folk.filter(p => p.gast ? p.died === undefined && p.left === undefined : alive(p)) /* också rövarna (steg 10.2.29) */, jakt = avsikt === 'doda';
  if (!med.length) return;
  // striden bär själv vad den gällde (steg 12.1.258): björnen mot rövarna är inget anfall mot byn, och det avgörs när striden
  // börjar, inte ur vilka som lever när den är slut (de döda rövarna tas ur s.people)
  const rovarna = med.every(p => p.gast?.sort === 'rovare');
  kartStridBorja(s, avsikt, [med, []], jakt ? 'På björnjakt' : rovarna ? BJORN_MOT_ROVARNA : 'Anfölls av en björn', { typ: 'bjorn', egen: true, djur: id, avsikt, ...(medUngar ? { ungar: true } : {}) }, [{ art: 'bjorn', id, k, blod: halsaOf(s, id).blod }]);
  count(s, 'djurStrid');
}
STRIDSLAG.bjorn = { orsak: 'bjorn', text: 'i en strid med en björn', blodigt: true, dod: s => count(s, 'dodBjorn'), kampe: djurSpel }; // det som står på spel (steg 16.3.184)
// striden med björnen är slut (EFTER.bjorn, kartstrid.ts)
function bjornSlut(s: State, efter: Efter, vinnare: 0 | 1 | -1, g: KartStrid) {
  const id = Number(efter.djur), avsikt = efter.avsikt as Avsikt, medUngar = !!efter.ungar, st = g.st;
  const alla = st.kampar.filter(k => k.pid !== undefined).map(k => byId(s, k.pid!)!).filter(p => !!p), folk = alla.filter(p => alive(p));
  const kampeAv = (p: Person) => st.kampar.find(k => k.pid === p.id)!;
  const jakt = avsikt === 'doda';
  count(s, 'bjornstrid');
  const bk = st.kampar.find(k => k.djur === 'bjorn')!, falld = bk.lage === 'dod';
  if (falld) {
    dodaDjur(s, id); djurDodat(s, alla, DJUR.bjorn.sak); s.bjornFalld = yearNo(s, s.now); count(s, 'bjornDodadIStrid');
    const r = [...st.logg].reverse().find(x => x.h === 'traff' && x.b === bk.id), fk = r && st.kampar.find(k => k.id === r.a), fallde = fk?.pid !== undefined ? byId(s, fk.pid) : undefined;
    const forsta = !fallde?.gast && forstaGang(s, 'bjornDodad'); // räknar också; rövarens byte är inte byns (steg B.18)
    if (fallde) {
      handelse(s, fallde, 'bjorndodare'); livet(s, fallde, 'bjornar'); upplev(s, fallde, 'fallde');
      if (forsta) { log(s, `${fallde.name} dödade byns första björn.`, 'world', [fallde.id]); kronikaBer(s, 'k_forstaBjorn', fallde.id, personFalt(fallde)); }
    }
  } else satDjurHalsa(s, id, bk.blod, halsaOf(s, id).sar + bk.skador.reduce((a, w) => a + w.g, 0));
  const svara: string[] = [];
  let bar = false;
  if (!folk.length) { if (!falld) bjornGarUndan(s, bk.x, bk.y); return; } // alla som slogs är döda
  rovdjurOverlevt(s, st.kampar); // tecknen för den som överlevde björnen och de som såg det (steg 16.3.213)
  if (vinnare !== -1) { ambeteStrid(s, vinnare === 0, folk); if (vinnare === 0 && s.styre && ledareOf(s)) s.styre.vunna = (s.styre.vunna ?? 0) + 1; } // hersirens ämbete, och en vunnen strid i ledarens framgång (steg 15.4.9)
  folk.forEach(p => {
    const k = kampeAv(p);
    if (!k) return;
    efterKampen(s, p, st, k, svara, jakt ? (falld ? 'falldeBjorn' : 'bjornUndan') : 'anfollsBjorn', jakt && falld);
    avbryt(s, p);
    const tid = SLAGSMAL.minst * SEC; // striden har redan pågått på kartan (steg 9.2.29)
    // den första som står kvar styckar den fällda björnen och bär hem det hen orkar; resten ligger i en hög där den föll
    if (falld && !bar && k.lage === 'strid') {
      const t: Task = { act: 'bjornjakt', phase: 'do', tx: p.x, ty: p.y, until: s.now + tid, carry: 1, prog: 1, why: 'Bär hem en fälld björn' };
      styckaFallt(s, p, t, 'bjorn');
      if (t.items?.bjorndel) { p.task = t; bar = true; return; }
    }
    p.task = { act: 'strid', phase: 'do', tx: p.x, ty: p.y, until: s.now + tid, carry: 0, why: jakt ? 'På björnjakt' : 'Anfölls av en björn' };
  });
  if (falld && !bar) { count(s, 'bjornKvar'); lamnaFallt(s, 'bjorn', 1, folk[0].x, folk[0].y); }
  blodas(s, folk[0].x, folk[0].y, 'jakt', 1);
  const namn = och(folk.map(loggNamn)), svaraT = svaraText(folk, svara);
  const text = jakt ? `${namn} gick på björnjakt. ${falld ? 'Björnen dog.' : 'Björnen kom undan.'}`
    : `En björn${medUngar ? ' med ungar' : ''} anföll ${namn}. ${falld ? 'Björnen dog.' : vinnare === 0 ? 'Björnen gav sig av.' : 'Björnen vann och gick sin väg.'}`;
  if (jakt || harSlagits(st)) { log(s, text, 'world', folk.map(p => p.id)); notis(s, 'strid', text, folk.map(p => p.id), { x: Math.floor(folk[0].x), y: Math.floor(folk[0].y) }); } // (steg B.18)
  if (jakt) kronikaBer(s, falld ? 'k_bjornjakt' : 'k_bjornjaktMiss', folk[0].id, { folk: namn, svara: svaraT, de: folk.length > 1 ? 'de' : han(folk[0]) }); // en ensam jägare är ingen de (steg 15.1.115)
  else if (harSlagits(st)) kronikaBer(s, 'k_bjornAnfall', folk[0].id, { folk: namn, svara: svaraT });
  if (!falld) bjornGarUndan(s, bk.x, bk.y); // björnen som vunnit eller gett upp går bort från byn (steg 9.2.30), från där den är: den som flytt dyker inte upp hos den skadade igen (steg 16.3.485)
}
EFTER.bjorn = (s, efter, vinnare, g) => bjornSlut(s, efter, vinnare, g as KartStrid);

// den som jagar nära en björnstrid (steg 9.2.29) avbryter jakten: hen går med i striden om modet räcker, annars håller hen sig undan
function jagareVidStriden(s: State) {
  const g = djurIKartStrid(s, 'bjorn');
  if (!g) return;
  for (const p of living(s)) {
    if (g.g.st.kampar.some(k => k.pid === p.id) || !p.task || p.task.act !== 'jakt' || Math.hypot(p.x - g.k.x, p.y - g.k.y) > BJORNMOTE.med) continue;
    if (stat(p, 'mod', s.now) / 20 >= BJORNMOTE.gaMed) { kartStridMed(s, g.g, p, 0); count(s, 'bjornstridGickMed'); }
    else { avbryt(s, p); tanke(p, 'sagBjornSlass', s.now, { v: -BJORNMOTE.rädd, tid: BJORNMOTE.räddTim * HOUR }); count(s, 'bjornstridUndan'); }
  }
}
// björnen som vunnit eller gett upp (steg 9.2.30) går bort från byn och människorna, och kommer inte tillbaka på några timmar
function bjornGarUndan(s: State, x: number, y: number) {
  const e = bynsMitt(s), v = Math.atan2(y - e.y, x - e.x) || 0;
  const tx = Math.max(1, Math.min(W - 2, x + Math.cos(v) * BJORNMOTE.undanR)), ty = Math.max(1, Math.min(H - 2, y + Math.sin(v) * BJORNMOTE.undanR));
  s.bjornUndan = { fran: s.now, till: s.now + BJORNMOTE.undanTim * HOUR, x0: x, y0: y, x1: tx, y1: ty };
  count(s, 'bjornGickUndan');
}
// slaget hålls så kort att den som är vaken och ute inte hinner gå förbi björnen (klocka.ts, steg 10.2.14)
SLAGHINDER.push(s => {
  const b = denVuxna(s);
  if (!b) return undefined;
  let L = Infinity;
  for (const p of living(s)) if (vaken(p)) L = Math.min(L, nasTid(Math.hypot(p.x - b.x, p.y - b.y) - BJORNMOTE.naraUngar, GANG.fart * 2));
  return L;
});
// björnen och en vaken bybo som kan nå varandra under ett slag, plus synhållet: byn går i korta steg (steg 10.2.18)
FAROR.push(s => { const b = denVuxna(s); return !!b && living(s).some(q => vaken(q) && kanNa(Math.hypot(q.x - b.x, q.y - b.y), GANG.fart, GANG.fart)); });
