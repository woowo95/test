// Scenarier för fas 16.1: natten i byn och rättningarna efter Björns by (steg 16.1.1–16.1.149).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, byggare, byggKlart, egenMaterialDel, egenVedDel, utanWebblasare, klockan, kor, korTills, iRing, medBank, medHus, naraGranne, nyInvanare, rovarGang, setFood, setMat, tandEld, testBy, vidStack, sattSaker, valjIProvet } from './hjalp';
import { medTro } from './kultur';
import { foretagBy } from './fas14';
import { husPa } from './byggnader';
import { readFileSync } from 'node:fs';
import { KARNA } from '../../portrattkarna';
import { stalle } from '../../ui/stalle';
import { MAX_ELDAR, ljusIVyn } from '../../ui/ljusvy';
import { nyFlikOverst, ovanforArket } from '../../ui/rulla';
import { type HogRam, HogOrdning, OVER, RUTA, VARIANTER, hogFot, hogRam, personFot, radZ, skymdFran } from '../../ui/hogram';
import { KARTBILDER } from '../../kartbilder';
import { PAL, PIX, iRutan } from '../../ikoner';
import { Container } from '@pixi/display';
import { GRAFER, axelTopp, grafHtml } from '../../ui/graf';
import { antal } from '../../sim/ord';
import { skyltUnder, synligaSkyltar, type Skylt } from '../../ui/namnskyltar';
import { egAndel } from '../../ui/djurskala';
import { hallIhopText } from '../../ui/radbryt';
import { bortaBerattelse } from '../../ui/borta';
import { setByn } from '../../ui/lage';
import { notisHtml, notisKlick, notisVal } from '../../ui/notiser';
import { skapad } from '../../ui/utseende';
import { forLangaInstruktioner, INSTRUKTIONER, ordI } from '../instruktioner';
import { larmMot, registerNycklar, sankt, sarfallI, talPerNamn } from '../undantag';
import { ihaligt, redskapUtanHandling, REDSKAP_MED_AVSIKT, STATIONER_MED_AVSIKT } from '../ihaligt';

const { createState, living, HOUR, KROPP } = SIM;

// tio bybor vid samma eld (fler läggs till som kopior av den första): var och en står på sin plats vid elden
export function tioVidElden(seed: number, timme = 23) {
  const s = createState(seed, START); klockan(s, timme); tandEld(s);
  const folk = living(s);
  while (folk.length < 10) { const q = SIM.cloneState(s).people[0]; q.id = 1000 + folk.length; s.people.push(q); folk.push(q); }
  for (const p of folk.slice(0, 10)) {
    p.task = undefined;
    const u = SIM.spotFor(s, 'varma', p);
    p.x = u.x; p.y = u.y;
    p.task = { act: 'varma', phase: 'do', tx: u.x, ty: u.y, until: s.now + HOUR, carry: 0 };
  }
  return { s, folk: folk.slice(0, 10) };
}

SCENARIER.samtalglest = {
  text: 'Steg 16.1.1: samtalets plats följer trängseln. Den som går fram för att prata ställer sig på den av åtta platser bredvid den andra där trängseln är minst (trangselVid), och står någon annan för nära på alla blir hen kvar på platsen vid elden. Tio vid samma eld på natten: ingen utom samtalspartnern står närmare än TRANGSEL.isar',
  kor: () => {
    let par = 0, tatt = 0, bredvid = 0;
    for (const seed of [1, 2, 3, 4, 5]) {
      const { s, folk } = tioVidElden(seed);
      for (const p of folk) {
        const u = SIM.spotFor(s, 'samtal', p);
        p.task = { act: 'samtal', phase: 'go', tx: u.x, ty: u.y, until: s.now + HOUR, carry: 0 };
        SIM.samtalMed(s, p);
        const t = p.task;
        if (t.med === undefined) continue;
        bredvid++;
        for (const q of folk) {
          if (q === p || q.id === t.med) continue;
          par++;
          const qt = q.task && q.task.phase !== 'back' ? Math.hypot(q.task.tx - t.tx, q.task.ty - t.ty) : Infinity;
          if (Math.min(Math.hypot(q.x - t.tx, q.y - t.ty), qt) < SIM.TRANGSEL.isar) tatt++;
        }
      }
    }
    return [
      [`någon går fram och pratar bredvid en annan (${bredvid} gånger av 50)`, bredvid > 0],
      [`ingen utom samtalspartnern står närmare än ${SIM.TRANGSEL.isar} rutor där man ställer sig (${tatt} av ${par})`, tatt === 0],
    ];
  },
};

SCENARIER.nattliv = {
  text: 'Steg 16.1.2, 16.3.34 och 16.3.35: nattens fritid som dokumentet säger. Leken, bönen och besöket vid graven gäller också på natten, där det är ljust. En natt i en by med en eld, en tro och barn: barn leker vid elden och någon ber, och ingen går utanför byns område för det. En troende med skuld i en by med präst och förlåtande tro biktar sig på natten hos prästen eller där bönen bes, inne i byn. Facklan gäller bara ute: ingen väljer slakten vid en slaktbänk i ett mörkt rum på natten (det räknas i nattMorkt), men väl när ett talgljus brinner där',
  kor: () => {
    const { s, v, tr } = medTro(); klockan(s, 23); tandEld(s);
    for (const k of ['m', 'k'] as const) nyInvanare(s, k, 6);
    // steg 16.3.34: en tro på Förlåtande-sidan med en präst, och två troende med skuld som vill bikta sig
    tr.sk = { ...tr.sk, forlat: 20 }; tr.prast = v[0].id;
    const skyldiga = v.slice(1, 3);
    const n: Record<string, number> = {};
    let ute = 0, alla = 0, bikt = 0, biktUte = 0;
    for (let i = 0; i < 40; i++) {
      for (const p of living(s)) { Object.assign(p, { hunger: 0.9, rest: SIM.ageOf(p, s.now) < SIM.ALDER.hjalper ? SIM.VAL.nattVilaBarn : 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1 }); p.task = undefined; }
      for (const p of skyldiga) p.skuld = 1;
      SIM.tidyTools(s);
      for (const p of living(s)) {
        SIM.chooseTask(s, p); const t = p.task!;
        n[t.act] = (n[t.act] ?? 0) + 1;
        if (t.act === 'be' && t.tool === 'bikt') { bikt++; if (!SIM.iByn(s, t.tx, t.ty)) biktUte++; }
        if (['leka', 'be', 'gravbesok'].includes(t.act)) { alla++; if (!SIM.iByn(s, t.tx, t.ty)) { ute++; if (process.env.FELSOK) console.log(t.act, t.tool, t.tx.toFixed(1), t.ty.toFixed(1), p.x.toFixed(1), p.y.toFixed(1), SIM.ljusAt(s, t.tx, t.ty).toFixed(2)); } }
      }
    }
    return [
      [`barn leker vid elden på natten (${n.leka ?? 0} gånger)`, (n.leka ?? 0) > 0],
      [`någon ber på natten (${n.be ?? 0} gånger)`, (n.be ?? 0) > 0],
      [`ingen går utanför byns område för leken, bönen eller graven (${ute} av ${alla})`, ute === 0],
      [`en troende med skuld biktar sig på natten inne i byn, inte utanför byns område (${bikt} bikter, ${biktUte} utanför)`, bikt > 0 && biktUte === 0],
      ...morktRum(),
    ];
  },
};

// steg 16.3.35: facklan gäller bara ute. En natt med en brinnande eld, en fri fackla per bybo och vilt att slakta, och en hydda
// med slaktbänken så långt från elden att dess ljus inte når in: ingen väljer slakten (en inne-rad i ARBETEN) i det mörka rummet,
// och valet räknas i nattMorkt. Med ett talgljus som brinner på ett bord i samma rum väljer någon slakten där. Kvällens
// handarbete (hantRad i FRITID) går en egen väg och räknas inte här
const SLAKT_ARBETE = 'Det finns vilt att slakta'; // skälet raden slakta i ARBETEN (val.ts) ger
function morktRum() {
  const kor = (ljus: boolean) => {
    const s = createState(1, START); klockan(s, 23); tandEld(s, 30);
    for (const q of living(s)) { q.tek = { ...q.tek, slaktbank: 1, fackla: 1 }; SIM.addTool(s, 'kniv', q); SIM.addTool(s, 'fackla', q).hos = undefined; } // en fri fackla var: alla kan lysa upp mörkret
    for (const [k, n] of [['grenar', 20], ['ved', 40], ['vilt', 6]] as const) SIM.setAmount(s, k, n);
    const e = SIM.eldXY(s, s.fire), d = Math.ceil(SIM.MORKER.eldR) + 7;
    let hus: SIM.Hus | undefined;
    for (let a = 0; a < 16 && !hus; a++) {
      const x = Math.round(e.x + Math.cos(a / 16 * 6.283) * d), y = Math.round(e.y + Math.sin(a / 16 * 6.283) * d);
      let fri = x > 2 && y > 2 && x + 8 < SIM.W - 2 && y + 6 < SIM.H - 2;
      for (let yy = y - 1; fri && yy <= y + 5; yy++) for (let xx = x - 1; fri && xx <= x + 7; xx++) if (!SIM.ledig(s, xx, yy)) fri = false;
      if (fri) hus = husPa(s, x, y, 7, 5, true);
    }
    const st: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'slaktbank', x: hus!.x + 1, y: hus!.y + 1, kvar: 0, inne: 1 };
    (s.stationer ??= []).push(st);
    if (ljus) {
      const bord: SIM.Station = { id: s.nextStation = s.nextStation + 1, k: 'bord', x: hus!.x + 4, y: hus!.y + 3, kvar: 0, inne: 1 };
      s.stationer.push(bord); (s.ljus ??= []).push({ st: bord.id, c: 1, tand: true });
    }
    SIM.touch(s);
    const rum = SIM.roomAt(s, st.x, st.y), morktFore = s.stat?.nattMorkt ?? 0;
    const mork = SIM.ljusAt(s, st.x + 0.5, st.y + 0.5) <= 0, ok = !!rum && SIM.iByn(s, st.x + 0.5, st.y + 0.5);
    let slakt = 0, iRum = 0, lyser = true;
    for (let i = 0; i < 30; i++) {
      for (const p of living(s)) { Object.assign(p, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1 }); p.task = undefined; }
      SIM.tidyTools(s);
      for (const p of living(s)) {
        lyser &&= SIM.kanLysa(s, p);
        SIM.chooseTask(s, p); const t = p.task!;
        if (t.act !== 'slakta' || !t.why?.startsWith(SLAKT_ARBETE)) continue; // raden slakta i ARBETEN, inte kvällens handarbete i FRITID
        slakt++; if (SIM.roomAt(s, Math.floor(t.tx), Math.floor(t.ty)) === rum) iRum++;
      }
    }
    return { slakt, iRum, mork, ok, lyser, morkt: (s.stat?.nattMorkt ?? 0) - morktFore };
  };
  const m = kor(false), l = kor(true);
  return [
    [`slaktbänken står i en hydda i byn (${m.ok}), där det är mörkt (${m.mork}), och byn har en fackla att tända (${m.lyser})`, m.ok && m.mork && m.lyser],
    [`ingen väljer slakten i det mörka rummet på natten, och valen räknas i nattMorkt (${m.iRum} av ${m.slakt} slakter i rummet, nattMorkt ${m.morkt})`, m.iRum === 0 && m.morkt > 0],
    [`med ett talgljus som brinner i rummet väljer någon slakten där (${l.iRum} gånger)`, l.iRum > 0],
  ] as [string, boolean][];
}

SCENARIER.kvallsprom = {
  text: 'Steg 16.1.3: kvällspromenaden i byn. Promenaden gäller också på natten (vikten gånger VAL.nattProm), med punkterna inne i byns område och där det är ljust, eller med en fackla som den som går tänder. På natten går någon mellan husen och elden, och ingen punkt ligger utanför byns område',
  kor: () => {
    let valt = 0, punkter = 0, ute = 0;
    for (const seed of [1, 2, 3]) {
      const s = createState(seed, START); klockan(s, 22); tandEld(s, 20);
      for (let i = 0; i < 30; i++) {
        for (const p of living(s)) { Object.assign(p, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1 }); p.task = undefined; }
        SIM.tidyTools(s);
        for (const p of living(s)) { SIM.chooseTask(s, p); if (p.task!.act === 'promenad') valt++; }
      }
      // en vuxen tar en promenad en timme i mörkret: varje punkt hen går till ligger inne i byn
      const p = living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
      for (const q of living(s)) q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: s.now + 10 * HOUR, carry: 0 };
      const vakten = living(s).find(q => q !== p && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen); // en annan håller vakt i natt: annars behöver byn den som promenerar (steg 16.3.317)
      if (vakten) vakten.task = { act: 'vakt', phase: 'do', tx: vakten.x, ty: vakten.y, until: s.now + 10 * HOUR, carry: 0 };
      const u = SIM.platsIByn(s, p, 'val');
      p.task = { act: 'promenad', phase: 'go', tx: u.x, ty: u.y, until: s.now + HOUR, carry: 0, dark: true };
      let sist = '';
      kor(s, 1, () => { const t = p.task; if (t?.act !== 'promenad') return; const k = `${t.tx},${t.ty}`; if (k !== sist) { sist = k; punkter++; if (!SIM.iByn(s, t.tx, t.ty)) ute++; } });
    }
    return [
      [`någon väljer en promenad på natten (${valt} gånger)`, valt > 0],
      [`promenaden i mörkret går mellan punkter inne i byn (${punkter} punkter, ${ute} utanför byns område)`, punkter > 2 && ute === 0],
    ];
  },
};

SCENARIER.nattarbete = {
  text: 'Steg 16.1.4: arbetet inne i byn görs också på natten. Raderna i ARBETEN är märkta ute eller inne; det som görs ute väntar till dagen, och det som görs inne väljs på natten där det är ljust. En natt vid en brinnande eld med en kruka, mat och en snickarbänk: någon lagar mat och någon arbetar vid bänken, och ingen går utanför byns område för ett arbete (vakten som går runt byn är ett eget system)',
  kor: () => {
    let koka = 0, bank = 0, ute = 0, alla = 0;
    for (const seed of [1, 2, 3]) {
      const s = createState(seed, START); klockan(s, 23); tandEld(s, 30);
      const b = medBank(s, 'snickarbank');
      for (const q of living(s)) q.tek = { ...q.tek, kruka: 1, snickarbank: 1, leksak: 1, slagtra: 1, mal: 1, trumma: 1 };
      for (const [k, n] of [['fisk', 6], ['rotter', 6], ['grenar', 20], ['ved', 40], ['rep', 5]] as const) SIM.setAmount(s, k, n);
      SIM.addTool(s, 'lerkruka_mellan', living(s)[0]).hos = undefined;
      for (let i = 0; i < 30; i++) {
        for (const p of living(s)) { Object.assign(p, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1 }); p.task = undefined; }
        SIM.tidyTools(s);
        for (const p of living(s)) {
          SIM.chooseTask(s, p); const t = p.task!;
          if (t.act === 'koka_mat') koka++;
          if (t.act !== 'koka_mat' && SIM.ACTS[t.act]?.hantverk && Math.hypot(t.tx - b.x, t.ty - b.y) < 2) bank++;
          if (t.act === 'vakt' || t.act === 'sova') continue;
          alla++; if (!SIM.iByn(s, t.tx, t.ty)) ute++;
        }
      }
    }
    return [
      [`någon lagar mat i krukan på natten (${koka} gånger)`, koka > 0],
      [`någon arbetar vid snickarbänken på natten (${bank} gånger)`, bank > 0],
      [`ingen går utanför byns område (${ute} av ${alla})`, ute === 0],
    ];
  },
};

SCENARIER.tromang = {
  text: 'Steg 16.1.10: inget tak för antalet troslärer. Hur många som finns samtidigt kommer ur hur tron sprids. En by med fyra levande troslärer kan få en femte',
  kor: () => {
    const s = createState(4, START);
    while (living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen).length < 5) nyInvanare(s, 'k', 30);
    const folk = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    const typer = (Object.keys(SIM.TECKEN) as SIM.TeckenTyp[]).filter(k => k !== 'tolkning');
    for (let i = 0; i < 5 && i < folk.length; i++) SIM.grunda(s, folk[i], typer[i % typer.length]);
    const lev = (s.tron ?? []).filter(t => t.slut === undefined).length;
    return [[`fem bybor grundar var sin tro och alla fem lever samtidigt (${lev}; ${folk.length} vuxna)`, lev === 5]];
  },
};

// en by med 26 bybor som kan göra facklor, materialet m och 13 mörka platser där folk varit vakna (en facklas ljus isär),
// körd från kl. 17 en natt till morgonen: hur många uppsatta facklor den har sedan och i snitt medan det är mörkt. Platserna
// ligger inom byns område (ett ytterlager vid var och en, som i fackelplats): förrådsmålet räknar de mörka platserna i byn
// (morkaPlatser, steg 16.1.142), och på natten arbetar man inne i byn (steg 16.1.4)
export function fackelNatt(m: Record<string, number>, andra?: () => void, varje?: (s: SIM.State) => void, fro = 2) {
  const s = createState(fro, START); klockan(s, 17); tandEld(s, 40);
  while (living(s).length < 26) nyInvanare(s, living(s).length % 2 ? 'm' : 'k', 25);
  for (const q of living(s)) q.tek = { ...q.tek, fackla: 1 };
  for (const [k, n] of Object.entries({ grenar: 40, ved: 60, ...m })) SIM.setAmount(s, k, n);
  const e = SIM.eldXY(s, s.fire), mork = (s.morkPlats = {} as Record<number, number>);
  let n = 0;
  for (const dy of [-26, -13, 0, 13, 26]) for (const dx of [-26, -13, 0, 13, 26]) {
    const x = e.x + dx, y = e.y + dy;
    if ((dx || dy) && n < 13 && x > 2 && y > 2 && x < SIM.W - 3 && y < SIM.H - 3 && !SIM.blocked(s, x, y) && SIM.allUsable(s, { x: x + 1, y: y + 1, w: 2, h: 2, namn: '', prio: 0 })) { // lagerplatsen ligger på land, som byns egna: i sjön försöker folk bära dit saker om och om igen
      mork[y * SIM.W + x] = 20; n++;
      SIM.zonesOf(s).push({ x: x + 1, y: y + 1, w: 2, h: 2, namn: 'Ytterlagret', prio: 2 });
    }
  }
  SIM.touch(s);
  const gor = { ...SIM.RECEPT.fackla }, mal = SIM.REDSKAPMAL.fackla, fore = mal!(s); // fore: målet innan någon fackla är uppsatt
  let morka = 0, summa = 0;
  try { andra?.(); kor(s, 16, () => { varje?.(s); if (SIM.lightLevel(s.now) <= 0) { morka++; summa += (s.uppsatta ?? []).length; } }); } finally { Object.assign(SIM.RECEPT.fackla, gor); SIM.REDSKAPMAL.fackla = mal; }
  return { upp: (s.uppsatta ?? []).length, natt: summa / Math.max(1, morka), gjorda: s.stat?.facklorGjorda ?? 0, brunna: s.stat?.facklorBrunna ?? 0, fore, mal: mal!(s), vill: SIM.villAv(s, 'fackla'), platser: n };
}

// steg 16.3.57: en by där elden lyser upp hela området (inga mörka platser, förrådsmålet en fackla) och en fackla i förrådet.
// Tre går från elden ut i mörkret åt var sitt håll samtidigt (facklaVal, som i valet): en får facklan, och förrådsmålet blir
// så många som samtidigt behövde en (facklaBehov)
function treIMorkret() {
  const s = createState(6, START); klockan(s, 23); tandEld(s);
  while (living(s).length < 3) nyInvanare(s, 'm', 25);
  s.ting = (s.ting ?? []).filter(t => t.k !== 'fackla');
  SIM.newTing(s, 'fackla', 1, SIM.BYN); SIM.placeTools(s);
  const fore = SIM.REDSKAPMAL.fackla!(s), e = SIM.eldXY(s, s.fire), folk = living(s).slice(0, 3);
  folk.forEach((p, i) => {
    const [dx, dy] = [[25, 0], [-25, 0], [0, 25]][i]!;
    p.x = e.x + 0.5; p.y = e.y + 1.5;
    p.task = { act: 'samla', tx: e.x + dx! + 0.5, ty: e.y + dy! + 0.5 } as SIM.Task;
  });
  for (const p of folk) SIM.facklaVal(s, p);
  const fick = SIM.tingOf(s).filter(t => t.k === 'fackla' && t.bokad !== undefined).length; // den är på väg efter facklan (steg 16.3.206)
  return { fore, fick, mal: SIM.REDSKAPMAL.fackla!(s) };
}

SCENARIER.fackelmal = {
  lang: true,
  text: 'Steg 16.1.5: facklornas förrådsmål kommer ur förbrukningen: de som brunnit ut (i redskapens glidande medel), de uppsatta byn saknar (morkaPlatser, steg 16.1.142) och en till den som går ut i mörkret. En by med grenar och näver och 13 platser som saknar fackla har under natten fler uppsatta facklor än med målet en fackla där de som brunnit ut inte räknas, och de som brunnit ut höjer det byn vill ha. Steg 16.3.57: målet är minst så många som samtidigt behövde en fackla det senaste dygnet och inte fick någon (facklaBehov): när tre går ut i mörkret samtidigt och bara en får byns fackla blir målet minst tre',
  kor: () => {
    // hela natten: de första facklorna brinner ut efter midnatt, och då syns om förrådet räcker till nya. Jämförs med byn före steg 16.1.5:
    // målet en fackla, och de som brunnit ut räknas inte. Två byar, med näver till hela natten: tar den slut avgör nävern och inte målet
    const natter = (andra?: () => void, varje?: (s: SIM.State) => void) => [2, 5].map(fro => fackelNatt({ grenar: 60, naver: 60 }, andra, varje, fro));
    const summa = (l: ReturnType<typeof natter>, k: 'natt' | 'gjorda') => l.reduce((n, x) => n + x[k], 0);
    const ny = natter(), gammal = natter(() => { SIM.REDSKAPMAL.fackla = () => 1; }, s => { delete s.forbruk?.['@fackla']; });
    const tre = treIMorkret();
    return [
      [`under natten står fler uppsatta facklor med förrådsmålet ur förbrukningen (i snitt ${(summa(ny, 'natt') / 2).toFixed(1)} av ${ny[0]!.platser}, ${summa(ny, 'gjorda')} gjorda) än med målet en fackla (${(summa(gammal, 'natt') / 2).toFixed(1)}, ${summa(gammal, 'gjorda')} gjorda)`, summa(ny, 'natt') > summa(gammal, 'natt')],
      [`innan någon fackla är uppsatt räknar målet de platser som saknar en, inte bara en till den som går ut (${ny.map(x => x.fore).join(' och ')})`, ny.every(x => x.fore > 1)],
      [`de facklor som brunnit ut (${ny.map(x => x.brunna).join(' och ')}) gör att byn vill ha fler i förrådet än de mörka platserna och de som går ut kräver (${ny.map(x => `${x.vill} mot ${x.mal}`).join(' och ')})`, ny.every(x => x.brunna > 0 && x.vill > x.mal)],
      [`steg 16.3.57: tre går ut i mörkret samtidigt i en by där elden lyser upp hela området (förrådsmålet ${tre.fore} innan) och ${tre.fick} får byns enda fackla: målet blir minst tre (${tre.mal})`, tre.fore === 1 && tre.fick === 1 && tre.mal >= 3],
    ];
  },
};

SCENARIER.fackellatt = {
  lang: true,
  text: 'Steg 16.1.11: facklan är lätt och snabb att göra: en gren och en näver på 2 minuter, och tekniken kräver ingenting och är på nivå 1. En by utan slaktbänk och talg gör facklor av grenar och näver och har efter en natt fler uppsatta facklor än med det gamla receptet (grenar, torrgräs och talg)',
  kor: () => {
    const t = SIM.TEKNIK.find(k => k.id === 'fackla')!, r = SIM.RECEPT.fackla as SIM.ReceptRad;
    const ny = fackelNatt({ naver: 20, torrgras: 20 }), gammal = fackelNatt({ naver: 20, torrgras: 20 }, () => { r.av = { grenar: 1, torrgras: 1, talg: 1 }; r.min = 3; });
    return [
      [`receptet är en gren och en näver på 2 minuter (${JSON.stringify(r.av)}, ${r.min} min)`, JSON.stringify(r.av) === '{"grenar":1,"naver":1}' && r.min === 2],
      [`tekniken kräver ingenting och är på nivå 1 (${t.krav.join(', ') || 'inget'}, nivå ${t.niva})`, t.krav.length === 0 && t.niva === 1],
      [`utan talg står fler uppsatta facklor efter natten med det nya receptet (${ny.upp}, ${ny.gjorda} gjorda) än med det gamla (${gammal.upp}, ${gammal.gjorda} gjorda)`, ny.upp > gammal.upp],
    ];
  },
};

SCENARIER.vilaligger = {
  text: 'Steg 16.1.12: den som vilar utan sittplats ritas liggande. stalle() ger ligga för vilan utan sittplats, och bilden ritar figuren efter det (figurLage i stalle.ts, som manniskor.ts frågar), så att figuren är bredare än hög. Fältet ligger styr stalle() och täcket som förut (scenariot liggande prövar stammarna)',
  kor: () => {
    const s = createState(1, START), p = living(s)[0], x = p.x, y = p.y;
    const st = stalle(s, { ligger: false, gor: 'vila', x, y, vidBank: false, rorde: false });
    const q = skapad(s, p), F = KARNA.kartFigur(q, 'fram', 'sta', 'hanga', { ligga: st === 'ligga' });
    const kod = readFileSync('src/ui/manniskor.ts', 'utf8'), lage = readFileSync('src/ui/stalle.ts', 'utf8');
    return [
      [`vilan utan sittplats ger ligga (${st})`, st === 'ligga'],
      [`figuren är bredare än hög (${F.w} × ${F.h})`, F.w > F.h],
      ['bilden ritar efter liggBild = ligger || st === ligga', /const liggBild = ligger \|\| st === 'ligga'/.test(lage) && /ligger: liggBild/.test(lage) && /ligger: liggBild[^\n]* = l,/.test(kod) && /ligga: liggBild/.test(kod)],
    ];
  },
};

SCENARIER.ljuskallor = {
  text: 'Steg 16.1.13: alla ljuskällor på skärmen syns i natten. Lägereldarna står först som förut, och de andra tas bara med om deras cirkel skär skärmens synliga del, närmast mitten först, högst MAX_ELDAR (16). Tio uppsatta facklor på skärmen och tjugo utanför ger tio facklor bakom elden',
  kor: () => {
    const vy = { x0: 0, y0: 0, x1: 800, y1: 600 }, r = 12 * 16;
    const eld = { x: 400, y: 300, r: 14 * 16, k: -1 };
    const pa = Array.from({ length: 10 }, (_, i) => ({ x: 60 + i * 70, y: 100 + (i % 3) * 150, r, k: -1 }));
    const utanfor = Array.from({ length: 20 }, (_, i) => ({ x: 2000 + i * 300, y: -2000, r, k: -1 }));
    const ut = ljusIVyn([eld, ...utanfor, ...pa], 1, vy);
    const manga = ljusIVyn([eld, ...Array.from({ length: 30 }, (_, i) => ({ x: 400 + (i % 6) * 10, y: 300 + i * 5, r, k: -1 }))], 1, vy);
    return [
      [`elden och de tio facklorna på skärmen skickas, ingen utanför (uAntalEldar ${ut.length}, ${ut.filter(e => pa.includes(e)).length} facklor)`, ut.length === 11 && ut[0] === eld && ut.slice(1).every(e => pa.includes(e))],
      [`högst ${MAX_ELDAR} källor, och lägerelden står först (${manga.length})`, MAX_ELDAR === 16 && manga.length === 16 && manga[0] === eld],
    ];
  },
};

SCENARIER.bortaar = {
  lang: true,
  text: 'Steg 16.1.16: det som hänt i år står under rätt år i Välkommen tillbaka. Gruppernas loop räknar sista varvet vid nu, så att året nu får sin grupp. En by som varit borta 2,5 dygn (två och ett halvt år i spelet) med en krönikerad händelse efter det sista hela dygnet har händelsen under rätt år',
  kor: () => {
    const s = createState(3, START); setByn(s);
    const fran = s.now; kor(s, 60);
    const t = s.now - 3 * HOUR, text = 'Rage Hittaren dog under en jakt.';
    SIM.kronikaVid(s, t, text, 'k_dog'); // en död som i spelet (die i liv.ts): den väger mest, så den får plats i årets stycke hur mycket annat som än hänt
    const ar = SIM.kalender(s, t).ar, st = bortaBerattelse(s, { fran, fodda: 0, doda: 0 } as never);
    // årets rubrik har flera ordalag ("Sedan började år 3.", "År 3:"), så året söks utan hänsyn till stor bokstav
    const arTal = (n: number) => new RegExp(`år ${n}(?!\\d)`, 'i');
    const dar = st.find(x => x.includes(text)) ?? '', forra = st.find(x => arTal(ar - 1).test(x)) ?? '';
    return [[`händelsen år ${ar} står i årets stycke och inte under år ${ar - 1}`, arTal(ar).test(dar) && !forra.includes(text)]];
  },
};

SCENARIER.flikoverst = {
  text: 'Steg 16.1.24: en ny flik börjar överst. Panelen minns vilken flik den visar, och när en annan flik öppnas nollställs rullningen före kontrollen av force; samma flik som skrivs om behåller rullningen',
  kor: () => {
    const sd: { vy?: string; body: { scrollTop: number } } = { body: { scrollTop: 0 } };
    nyFlikOverst(sd, 'seder'); sd.body.scrollTop = 640; // Seder öppnas och rullas ner
    nyFlikOverst(sd, 'seder'); const samma = sd.body.scrollTop;
    nyFlikOverst(sd, 'statistik'); const ny = sd.body.scrollTop;
    const panel = readFileSync(new URL('../../ui/panel.ts', import.meta.url), 'utf8');
    const fore = panel.indexOf('nyFlikOverst(sd, id)'), force = panel.indexOf('if (!force && (ui.busy');
    return [
      [`samma flik som skrivs om behåller rullningen (${samma})`, samma === 640],
      [`Byns tal öppnas överst efter Seder (rullningen ${ny})`, ny === 0],
      ['skriv() i panel.ts nollställer före kontrollen av force', fore > 0 && fore < force],
    ];
  },
};

SCENARIER.djurskala = {
  text: 'Steg 16.1.27: djurrutan har en skala. Alla fem egenskaperna räknas som min(1, värdet / artens bästa), där artens bästa mod är högst 1, och texten är bara procenten; "av artens bästa" står i förklaringen',
  kor: () => {
    const bas = SIM.tamEg({ art: 'oxe' }), modig = { ...bas, mod: 1, styrka: bas.styrka * 1.3 };
    const v = (['styrka', 'snabbhet', 'talighet', 'mod', 'tamhet'] as const).map(k => Math.round(egAndel(modig, bas, k) * 100));
    const djur = readFileSync(new URL('../../ui/flikar/djur.ts', import.meta.url), 'utf8');
    return [
      [`ingen egenskap över 100 % (${v.join(', ')} %)`, v.every(x => x <= 100) && v[0] === 100 && v[3] === 100],
      ['texten är bara procenten, och "av artens bästa" står i förklaringen', !/% av artens bästa`, `/.test(djur) && /return rad\(namn, v, pr\(v\), `\$\{text\}\. \$\{pr\(v\)\} av artens bästa`/.test(djur)],
    ];
  },
};

SCENARIER.ikapp100 = {
  text: 'Steg 16.1.28: ikappräkningen slutar på 100 % och visar sammanställningen genast. Förloppet ritas till målet innan arbetarens by tas över och i sidan innan den är klar, sammanställningen får en bildruta innan sparningen och ritningen, och rutan har sin höjd från början',
  kor: () => {
    const src = readFileSync(new URL('../../ui/spara.ts', import.meta.url), 'utf8');
    return [
      ['arbetaren: förloppet till 100 % före bytTill', /m\.typ === 'klar'\) \{ visaForlopp\(target, false\); bytTill/.test(src)],
      ['i sidan: förloppet till 100 % före resolve', /else \{ visaForlopp\(target, false\); resolve\(\); \}/.test(src)],
      ['sammanställningen målas innan sparningen: efter bildrutan (setTimeout i requestAnimationFrame), inte i den', /showSummary\(s\.borta\); await new Promise<void>\(r => requestAnimationFrame\(\(\) => setTimeout\(r, 0\)\)\); \}[^\n]*\n  saveLocal\(\); saveDb\(\);/.test(src)],
      ['förloppet ritas från början', /visaForlopp\(from, false\);/.test(src)],
    ];
  },
};

SCENARIER.flyrlangt = {
  text: 'Steg 16.1.29: den som flyr i ett utbrott går ut i skogen långt utanför byn och vandrar där. Platsen kommer ur platsFor som för andra handlingar ute (ACTS.fly.plats vildmark): en skogsruta var som helst minst VAL.vildmark rutor utanför byns område, aldrig i ett hus',
  kor: () => {
    const s = testBy(20); klockan(s, 11);
    const vuxna = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= 16).slice(0, 6), utfall: string[] = [];
    let ok = vuxna.length > 0, nFly = 0;
    for (const p of vuxna) {
      Object.assign(p, { hunger: 1, torst: 1, warm: 1, rest: 1, task: undefined }); p.ubr = { k: 'fly', t: s.now };
      SIM.chooseTask(s, p);
      const t = p.task, x = Math.floor(t?.tx ?? -1), y = Math.floor(t?.ty ?? -1), d = t ? SIM.utanforByn(s, x, y) : -1;
      utfall.push(`${t?.act} ${d.toFixed(0)} rutor`);
      if (t?.act !== 'fly') continue; nFly++; // ett behov som går före (toan) väntar inte på utbrottet
      ok &&= SIM.isForest(s, y * SIM.W + x) && d >= 10 && !SIM.bitAt(s, x, y);
    }
    return [[`den som flyr går till skogen långt utanför byn (${(s.hus ?? []).length} hus; ${utfall.join(', ')})`, ok && nFly >= 4]];
  },
};

SCENARIER.namntacker = {
  text: 'Steg 16.1.30: ett litet namn under fötterna täcker aldrig symbolen eller pratbubblan över en grannes huvud; det göms då, som när två namn krockar. Symbolernas och bubblornas rutor läggs i upptaget innan synligaSkyltar',
  kor: () => {
    const k = (): Skylt[] => [{ id: 1, x: 100, y: skyltUnder(100), w: 20 }];
    const fri = synligaSkyltar(k(), 4), ruta = { x: 100 - 5, y: skyltUnder(100) - 4, w: 10, h: 11 }; // en grannes symbol där namnet står
    const gomd = synligaSkyltar(k(), 4, [ruta]);
    const src = readFileSync(new URL('../../ui/manniskor.ts', import.meta.url), 'utf8');
    return [
      [`namnet syns när platsen är fri (${fri.size}) och göms under en symbol (${gomd.size})`, fri.has(1) && !gomd.has(1)],
      ['symbolerna och pratbubblorna läggs i upptaget före namnen', /symbolRutor\.push\(\{ x: q\.x, y: q\.y - 1, w: q\.w, h: q\.h \+ 1 \}\)/.test(src) && /stallSymbol\(id, 'prat'\)/.test(src) && /stallSymbol\(id, 'arbete', markRuta\(m\)\)/.test(src) && /upptaget: \{[^}]*\}\[\] = \[\.\.\.symbolRutor\]/.test(src)],
    ];
  },
};

SCENARIER.plaggord = {
  text: 'Steg 16.1.34: plaggen skrivs med rätt form i alla texter, "en barndräkt av harskinn" och "tre barndräkter av harskinn". Plaggets rad i SAKER får sina ord ur PLAGG (ord och fler) med materialet efter, och sakOrd använder dem före namnet',
  kor: () => {
    const sett = new Set<string>(), fel: string[] = [], ord = new Map<string, string>();
    for (const x of SIM.KLADER_AV) {
      if (sett.has(x.plagg)) continue; sett.add(x.plagg);
      const en = antal(1, x.k), tre = antal(3, x.k), art = SIM.PLAGG[x.plagg].ord.split(' ')[0];
      if (!en.startsWith(art + ' ') || /^tre (en|ett) /.test(tre)) fel.push(`${en} / ${tre}`);
      ord.set(x.plagg, `${en}, ${tre}`);
    }
    const vant: [string, string][] = [['barnklader', 'en barndräkt av harskinn, tre barndräkter av harskinn'], ['prastdrakt', 'en prästdräkt av harskinn, tre prästdräkter av harskinn'], ['mask', 'en mask av harskinn, tre masker av harskinn']];
    return [
      [`varje plagg har plaggets artikel och ett flertal${fel.length ? `; fel: ${fel.join(', ')}` : ''}`, !fel.length],
      [`plaggen vars ord inte är namnet: ${vant.map(([k]) => ord.get(k)).join('; ')}`, vant.every(([k, v]) => ord.get(k) === v)],
    ];
  },
};

// steg 16.1.103: talet överst i varje graf är 1, 2 eller 5 gånger en tiopotens och minst värdet nu (och axelTopp ger det minsta sådana)
function jamnaAxlar(): [string, boolean][] {
  const tal = (t: string) => Number(t.replace(/[^\d,.-]/g, '').replace(',', '.'));
  const jamn = (v: number) => { if (!(v > 0)) return false; const m = v / 10 ** Math.floor(Math.log10(v) + 1e-9); return [1, 2, 5].some(k => Math.abs(m - k) < 1e-6); };
  const fel: string[] = [], alla: string[] = [];
  for (const [id, g] of Object.entries(GRAFER)) {
    const h = grafHtml(id), top = h.match(/<span class="grafmax">([^<]*)<\/span>/)?.[1] ?? '', nu = h.match(/<span class="grafforkl">[\s\S]*?<b>([^<]*)<\/b>/)?.[1] ?? h.match(/<div class="grafforkl">[\s\S]*?<b>([^<]*)<\/b>/)?.[1] ?? '';
    const v = g.procent ? tal(top) / 100 : tal(top), n = g.procent ? tal(nu) / 100 : tal(nu);
    alla.push(`${g.namn} ${top}`);
    if (!g.max && (!jamn(v) || (Number.isFinite(n) && n > v + 1e-9))) fel.push(`${g.namn}: ${top} (nu ${nu})`);
  }
  const prov = [[4.3, false, 5], [12, false, 20], [0.3, false, 0.5], [100, false, 100], [0.2, true, 1], [37, true, 50]] as const;
  const axFel = prov.filter(([v, hela, ska]) => Math.abs(axelTopp(v, hela) - ska) > 1e-9).map(([v, hela]) => `${v}${hela ? ' st' : ''} → ${axelTopp(v, hela)}`);
  return [
    [`talet överst i varje graf är 1, 2 eller 5 gånger en tiopotens och minst värdet nu (${fel.join('; ') || alla.slice(0, 6).join(', ')})`, fel.length === 0],
    [`axelTopp ger det minsta jämna talet (4,3 → 5, 12 → 20, 0,3 → 0,5, 100 → 100, 0,2 st → 1, 37 st → 50)${axFel.length ? ': ' + axFel.join(', ') : ''}`, axFel.length === 0],
  ];
}

SCENARIER.grafnu = {
  text: 'Steg 16.1.36: graferna för saker som räknas hela har ett helt tal överst på axeln, och talet överst i grafen är värdet just nu. historikSerie slutar med talets värde nu, och axelns topp avrundas uppåt till ett helt tal när enheten är st',
  kor: () => {
    const s = SIM.cloneState(testBy(20)); setByn(s);
    nyInvanare(s, 'k', 0); // en födsel efter timmens rad i historiken
    const n = SIM.living(s).length, folk = grafHtml('folk'), tam = grafHtml('tamdjur');
    const visar = folk.match(/<div class="grafhuvud">.*?<span class="grafserie">(\d+) st<\/span>/)?.[1], axel = tam.match(/<span class="grafmax">([^<]*)<\/span>/)?.[1] ?? '';
    return [
      [`Invånare visar ${visar} st när byn har ${n}`, Number(visar) === n],
      [`axeltalet för Tamdjur är ett heltal (${axel})`, /^\d+$/.test(axel)],
      ...jamnaAxlar(),
    ];
  },
};

SCENARIER.ratthallbar = {
  text: 'Steg 16.1.41: rätter som bara skiljer sig i hur länge de håller står som var sin rad, och texten säger hur länge var och en håller (hallerOrd). Innehållet i symbolen har huvudingrediensens färg, en platshållare tills Björn valt i bildstilen',
  kor: () => {
    const a = SIM.rattId('bar', 'grot', 'lagad', 3), b = SIM.rattId('bar', 'grot', 'lagad', 6), c = SIM.rattId('rot', 'grot', 'lagad', 3);
    const ha = SIM.hallerOrd(a), hb = SIM.hallerOrd(b), forrad = readFileSync(new URL('../../ui/flikar/forrad.ts', import.meta.url), 'utf8');
    return [
      [`två bärgrötar säger hur länge de håller (${ha}; ${hb}), och en vanlig sak har inget (${SIM.hallerOrd('ved')})`, ha === 'håller 3 år' && hb === 'håller 6 år' && SIM.hallerOrd('ved') === undefined],
      ['förrådets lista skriver hållbarheten efter namnet', /hallerOrd\(q\.k\)/.test(forrad)],
      [`bärgröten och rotgröten har olika färg på innehållet (${PAL[a]?.R} och ${PAL[c]?.R})`, !!PAL[a]?.R && PAL[a].R !== PAL[c]?.R],
    ];
  },
};

SCENARIER.ovanarket = {
  text: 'Steg 16.1.43: i mobilen syns den valda personen i kartans fria del ovanför arket. Står hen under arkets överkant flyttas kartan en gång så att hen står mitt mellan sidhuvudet och arkets överkant; det blir inte följ-läget',
  kor: () => {
    const under = ovanforArket(700, 60, 420), ovan = ovanforArket(200, 60, 420), panel = readFileSync(new URL('../../ui/panel.ts', import.meta.url), 'utf8');
    return [
      [`den som står under arket flyttas upp ${under} punkter, till mitt mellan sidhuvudet och arket (${700 - under})`, 700 - under === (60 + 420) / 2],
      [`den som redan syns flyttas inte (${ovan})`, ovan === 0],
      ['arkets överkant räknas som när det står färdigt (offsetHeight), inte medan det glider upp (getBoundingClientRect)', /ovanforArket\(y, topp, innerHeight - ark\.offsetHeight\)/.test(panel)],
      ['selectPerson flyttar kartan i mobilen och sätter inte följ-läget', /if \(smal\.matches\) synsOvanArket\(id\);/.test(panel) && !/function synsOvanArket[\s\S]{0,600}ui\.follow/.test(panel)],
    ];
  },
};

SCENARIER.instruktioner = {
  text: 'Steg 16.1.48: instruktionsfilerna (CLAUDE.md, ARKITEKTUR.md, TESTER.md) är under sina gränser i ord, och en fil med för många ord larmar. Instruktionerna följer med i källkoden som publiceras.',
  kor: () => {
    const nu = forLangaInstruktioner();
    const lang = forLangaInstruktioner(f => f === 'TESTER.md' ? 'ord '.repeat(4001) : 'kort');
    const bygg = readFileSync(new URL('../../../build.mjs', import.meta.url), 'utf8');
    const ord = INSTRUKTIONER.map(r => `${r.fil} ${ordI(readFileSync(new URL('../../../' + r.fil, import.meta.url), 'utf8'))}/${r.grans}`).join(', ');
    return [
      [`filerna är under sina gränser (${ord})${nu.length ? ': ' + nu.join('; ') : ''}`, nu.length === 0],
      [`en TESTER.md med 4 001 ord larmar, och bara den (${lang.join('; ')})`, lang.length === 1 && /^TESTER\.md har 4001 ord/.test(lang[0])],
      ['ordräkningen är som wc -w', ordI('  två  ord\n\ttre ') === 3],
      ['källkoden som publiceras tar med TESTER.md och GRANSKNING.md', /'TESTER\.md', 'GRANSKNING\.md'/.test(bygg)],
    ];
  },
};

SCENARIER.undantag = {
  text: 'Steg B.79: räknaren för undantag. En påhittad text med två jämförelser mot namn ur ett register ger talet två, en tredje ger larm, en godkänd räknas inte, och en jämförelse mot en sträng som inte är en nyckel i något register räknas inte. Ett objekt med k: \'ved\' i en funktion gör inte funktionen till radens definition',
  kor: async () => {
    const nycklar = await registerNycklar(), fil = 'src/sim/pahittad.ts';
    const tva = "if (k === 'ved') a++;\nswitch (p.task.act) { case 'jakt': b++; }\nconst x = 'ved';\nif (q !== 'luftslott') c++;\n";
    const tre = tva + "if ('ved' !== k) d++;\n";
    const tal = (t: string, g: { fil: string; namn: string; varfor: string }[] = []) => talPerNamn(sarfallI(t, nycklar), fil, g);
    const t2 = tal(tva), t3 = tal(tre), summa = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
    const lista = { summa: 2, tal: { [fil]: t2 }, godkanda: [] }, larm = larmMot(lista, { [fil]: t3 });
    const godkand = tal(tre, [{ fil, namn: 'ved', varfor: 'prov' }]);
    const egen = sarfallI("const DEF = { ved: { tung: k => k === 'ved' } };\n", nycklar);
    const idEgen = sarfallI("const RAD = [{ id: 'ved', tung: (k: string) => k === 'ved' }];\n", nycklar);
    const iFunktion = sarfallI("function f(k: string) {\n  const o = { k: 'ved', n: 0 };\n  if (k === 'ved') o.n++;\n  return o;\n}\n", nycklar);
    const lagre = sankt({ summa: 3, tal: { [fil]: { ved: 2, jakt: 1 } }, godkanda: [] }, { [fil]: { ved: 1, jakt: 4, ny: 1 } });
    return [
      ['ved (SAKER) och jakt (ACTS) är nycklar i registren, luftslott är det inte', nycklar.has('ved') && nycklar.has('jakt') && !nycklar.has('luftslott')],
      [`två jämförelser mot namn ur registren ger talet två (${JSON.stringify(t2)}); tilldelningen och luftslott räknas inte`, summa(t2) === 2 && t2.ved === 1 && t2.jakt === 1],
      [`en tredje jämförelse ger larm (${larm.join('; ')})`, summa(t3) === 3 && larm.length === 1 && /'ved' 2 gånger, listan säger 1/.test(larm[0])],
      ['ett nytt namn larmar', larmMot(lista, { [fil]: { ...t2, sova: 1 } }).some(l => /'sova' är ett nytt särfall/.test(l))],
      [`en godkänd räknas inte (${JSON.stringify(godkand)})`, godkand.ved === undefined && godkand.jakt === 1],
      ['en jämförelse i radens egen definition räknas inte, också när raden står i en lista med id', egen.length === 0 && idEgen.length === 0],
      [`en funktion som skapar { k: 'ved', n: 0 } och jämför k === 'ved' räknar jämförelsen (${JSON.stringify(iFunktion)})`, iFunktion.length === 1 && iFunktion[0].namn === 'ved' && iFunktion[0].rad === 3],
      [`listan sänks men höjs aldrig och får inga nya par (${JSON.stringify(lagre.tal)})`, lagre.summa === 2 && lagre.tal[fil].ved === 1 && lagre.tal[fil].jakt === 1 && !('ny' in lagre.tal[fil])],
    ];
  },
};

SCENARIER.ihaligt = {
  text: 'Steg 16.1.49: vakten för det ihåliga läser registren utan att någon by körs. Den larmar för ett påhittat redskap som ingen handling använder och är tyst för registren som de är; det som har sin verkan genom ett eget system står i registren med skälet.',
  kor: () => {
    const nu = ihaligt();
    const pahittat = redskapUtanHandling({ ...(SIM.SAKER as unknown as Record<string, { redskap?: true; mapp?: string }>), luftskrapa: { redskap: true, mapp: 'Redskap' } });
    const yxa = redskapUtanHandling({ yxa: { redskap: true, mapp: 'Redskap' } });
    return [
      [`registren är utan larm${nu.length ? ': ' + nu.join('; ') : ''}`, nu.length === 0],
      [`ett påhittat redskap utan handling larmar (${pahittat.join('; ')})`, pahittat.length === 1 && /luftskrapa/.test(pahittat[0])],
      ['yxan, som fällningen använder, larmar inte', yxa.length === 0],
      [`varje rad med avsikt har ett skäl (${Object.keys(REDSKAP_MED_AVSIKT).length} redskap, ${Object.keys(STATIONER_MED_AVSIKT).length} stationer)`, Object.values({ ...REDSKAP_MED_AVSIKT, ...STATIONER_MED_AVSIKT }).every(s => s.length > 10)],
    ];
  },
};

SCENARIER.husnotis = {
  text: 'Steg 16.1.25 (rättat efter kedjan): notisen när ett hus blir färdigt sedan trädet över det fällts har orden för huset (hus, klart, det), också för ett hus som heter i flertal, utan luckor.',
  kor: () => {
    const s = createState(1, START);
    const text = (namn: string) => { for (let n = 0; n < 40; n++) { const t = SIM.berattelse(s, 'n_hus', n, { namn: 'Igik', ...SIM.husFalt(namn), utan: true }); if (/trädet över/.test(t)) return t; } return ''; };
    const a = text('Igiks nattlogi'), b = text('Byns spjut'), bygg = readFileSync(new URL('../../sim/bygg.ts', import.meta.url), 'utf8');
    return [
      [`"${a}" har ordet efter "trädet över"`, !!a && !/ {2}/.test(a) && /trädet över (den|det|dem) /.test(a)],
      [`"${b}" säger "dem" om flera`, !!b && /trädet över dem /.test(b)],
      ['husKlart ger notisen alla husets ord (...hf)', /berattelse\(s, 'n_hus', h\.id, \{ namn: p\.name, \.\.\.hf,/.test(bygg)],
    ];
  },
};

SCENARIER.nodminne = {
  text: 'Steg 16.1.50: nöden avbryter bara när behoven har ändrats sedan uppgiften började, också för uppgifter som andra system än valet ger (Task.nod sätts första gången uppgiften räknas). Den som fryser farligt och hämtar ved till elden med fetchFuel har kvar elda efter sex slag och lägger veden på elden, och den fångne med farlig hunger behåller sin uppgift och räknar fangelse_bryter högst en gång',
  kor: () => {
    // A: farlig kyla, vedstölden till elden
    const a = createState(1, START); klockan(a, 10); tandEld(a);
    const p = living(a).find(q => SIM.ageOf(q, a.now) >= SIM.ALDER.vuxen)!;
    SIM.setAmount(a, 'ved', 20);
    const kall = () => { p.warm = SIM.KROPP.farligt * 0.5; };
    kall(); SIM.fetchFuel(a, p, 'Fryser');
    const uppg = p.task, fore = a.fire.fuel;
    let slag = 0;
    for (; slag < 6 && p.task === uppg; slag++) { SIM.step(a, SIM.nastaSteg(a)); kall(); }
    korTills(a, () => p.task !== uppg, 2 * 3600, kall);
    const lagd = a.fire.fuel - fore, kvarElda = slag === 6 || lagd >= 1; // (veden ligger nära: hen kan vara klar före sex slag)
    // B: den fångne med farlig hunger, i ett fängelse
    const b = createState(1, START); klockan(b, 10); medHus(b);
    const h = SIM.housesOf(b)[0]; h.fn = 'fangelse'; SIM.fangelseDorr(b, h)!.dorr = 'tradorr'; SIM.touch(b);
    const f = living(b).find(q => SIM.ageOf(q, b.now) >= SIM.ALDER.vuxen)!;
    const hungrig = () => { f.hunger = SIM.KROPP.hungrig * SIM.VARDRATT.snal * 0.5; };
    SIM.satt(b, f, h, 'Prov'); f.pot.mod = 20; hungrig();
    const ut = SIM.utVilja(b, f);
    SIM.step(b, SIM.nastaSteg(b)); hungrig();
    const fu = f.task;
    for (let i = 0; i < 6; i++) { SIM.step(b, SIM.nastaSteg(b)); hungrig(); }
    const bryter = b.stat?.fangelse_bryter ?? 0;
    return [
      [`den som fryser farligt har kvar elda efter sex slag eller tills veden ligger på elden (${slag} slag)`, kvarElda],
      [`... och lägger veden på elden (+${lagd.toFixed(1)})`, lagd >= 1],
      [`den fångne med farlig hunger behåller sin uppgift (${fu?.act}, ${f.task?.act}, viljan ${ut.toFixed(2)})`, !!fu && f.task === fu],
      [`... och räknar fangelse_bryter högst en gång (${bryter})`, bryter <= 1],
    ];
  },
};

SCENARIER.kopgranne = {
  text: 'Steg 16.1.51: köpet hos grannen räknas bara när p vill ha något och grannen är nära (kopval i kopbuffert.ts). Den som inte vill ha något skapar ingen ny relation i kopval, och den som vill ha ved köper av grannen intill som förut',
  kor: () => {
    const s = createState(1, START); klockan(s, 10); medHus(s);
    const [b, g, w] = living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen);
    for (const q of living(s)) q.task = undefined;
    // den som inte vill ha något: mycket ved och mat i sitt eget
    SIM.put(s, 'ved', 20, { [w.id]: 20 }); for (const k of SIM.FOOD.slice(0, 3)) SIM.put(s, k, 50, { [w.id]: 50 }); SIM.changed(s);
    const villW = ['ved', 'grenar'].reduce((a, k) => a + Math.floor(SIM.vilMangd(s, w, k) + 1e-9), 0);
    s.rels = {};
    SIM.kopval(s, w, 'ved');
    const nyaRel = Object.keys(s.rels).length;
    // den som vill ha ved, och grannen intill med ved över
    for (const k of ['ved', 'grenar']) { const n = SIM.ownsAmount(s, b, k); if (n > 0) SIM.use(s, undefined, k, n, true, b.id); }
    SIM.put(s, 'silver', 200, { [b.id]: 200 }); SIM.put(s, 'ved', 20, { [g.id]: 20 }); SIM.changed(s);
    for (const q of living(s)) if (q !== b && q !== g) q.x = b.x + 40; // de andra långt borta
    g.x = b.x + 1; g.y = b.y;
    for (const [x, y] of [[b, g], [g, b]]) SIM.getRel(s, x, y).op = Math.max(SIM.getRel(s, x, y).op, 0);
    const v = SIM.kopval(s, b, 'ved');
    return [
      [`den som inte vill ha något (vill ${villW}) skapar ingen relation i kopval (${nyaRel})`, villW === 0 && nyaRel === 0],
      [`den som vill ha ved (${Math.floor(SIM.vilMangd(s, b, 'ved'))}) köper av grannen intill (${v?.granne === g.id}, ${v?.k})`, v?.granne === g.id],
    ];
  },
};

SCENARIER.mastareskotsel = {
  text: 'Steg 16.1.52: alla som når mästarens nivå i en färdighet blir mästare, hur de än har övat (ova i folk.ts). En herde med skötsel strax under STEG.mastare som mjölkar blir Mästare i djurskötsel och får notisen, och en kock likadant i matlagning',
  kor: () => {
    // herden mjölkar kon (mjolkaKlar, övningen per arbetad tid genom ovaKrok)
    const s = createState(4, START); klockan(s, 10);
    const p = living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)[0];
    SIM.setAmount(s, 'levko', 1); SIM.stepBoskap(s);
    const ko = SIM.tamdjurOf(s).find(d => d.art === 'ko')!;
    ko.x = p.x + 1; ko.y = p.y; ko.hona = true; ko.hunger = 0;
    const kar = SIM.addTool(s, 'lerkruka_mellan', p); kar.hos = undefined;
    let mjolkat = 0;
    for (let i = 0; i < 400 && !p.fame.some(f => /djurskötsel/.test(f)); i++) {
      p.skill.skotsel = Math.max(p.skill.skotsel, SIM.mastareKrok.grans - 0.01);
      ko.mjolk = 1; kar.inne = undefined;
      const v = SIM.mjolkaVal(s, p); if (v) { SIM.mjolkaKlar(s, p, v.id); mjolkat++; }
    }
    const herde = p.fame.includes('Mästare i djurskötsel'), notisH = /mästare i djurskötsel/.test(JSON.stringify(s.notiser ?? {}));
    // kocken grillar (grilla, övningen i matlagningen)
    const k = createState(1, START), q = living(k).find(r => SIM.ageOf(r, k.now) >= SIM.ALDER.vuxen)!;
    k.fire.lit = true; k.stationer = [...(k.stationer ?? []), { id: 999, k: 'grill', x: 1, y: 1, kvar: 0 } as SIM.Station];
    SIM.setAmount(k, 'fisk', 40); q.skill.matlagning = SIM.mastareKrok.grans - 0.001; vidStack(k, q, 'fisk');
    for (let i = 0; i < 10; i++) SIM.grilla(k, q, 0.5);
    const kock = q.fame.includes('Mästare i matlagning'), notisK = /mästare i matlagning/.test(JSON.stringify(k.notiser ?? {}));
    return [
      [`herden som mjölkar blir Mästare i djurskötsel (${mjolkat} mjölkningar, ${p.skill.skotsel.toFixed(2)}) och notisen kommer (${notisH})`, herde && notisH],
      [`kocken som grillar blir Mästare i matlagning (${q.skill.matlagning.toFixed(2)}) och notisen kommer (${notisK})`, kock && notisK],
    ];
  },
};

SCENARIER.vacktutrustning = {
  text: 'Steg 16.1.58: utrustningen i en väckt by räknas om när byn lärt sig något nytt. somna bygger en ny r.tek-array med de nya teknikerna, så att minnet per array (utrMinne i radanfall.ts) inte ger den gamla utrustningen. En by rustas, väcks, lär sig göra spjut och somnar, och radUtrustning ger sedan spjutet, likadant som för samma by efter en sparning och laddning',
  kor: () => {
    const s = createState(6, Date.UTC(2026, 0, 1)), vl = s.varld!;
    const r = vl.rader!.filter(q => q.sort === 'by' && SIM.lever(vl, q)).sort((a, b) => b.tal.folk - a.tal.folk)[0];
    const spjut = ['fiskespjut', 'flintspjut', 'jarnspjut'];
    r.tek = Object.values(SIM.TEK).filter(t => t.niva <= 1 && !(t.id in SIM.VAPEN)).map(t => t.id); sattSaker(r, 3000); // inga vapen att göra
    const fore = SIM.radUtrustning(r).vapen; // byn rustas: minnet för arrayen fylls
    const b = SIM.vackBy(s, r.nr)!;
    const p = b.people.find(q => q.died === undefined && !q.gast)!;
    Object.assign((p.tek ??= {}), { fiskespjut: 1, flintspjut: 1 });
    SIM.useMap(s); SIM.somna(s, b);
    const efter = SIM.radUtrustning(r).vapen;
    const s2 = SIM.cloneState(s), r2 = s2.varld!.rader!.find(q => q.nr === r.nr)!, laddad = SIM.radUtrustning(r2).vapen;
    return [
      [`byn kan spjuten efter sömnen (${r.tek.filter(t => spjut.includes(t)).join(', ')})`, r.tek.includes('flintspjut')],
      [`radUtrustning ger spjutet (${fore} → ${efter})`, /spjut/.test(efter) && !/spjut/.test(fore)],
      [`likadant som efter en sparning och laddning (${laddad})`, laddad === efter],
    ];
  },
};

SCENARIER.resahalsa = {
  text: 'Steg 16.1.62: prognosen för en resa räknar hälsan som kroppen på vägen gör (halsaPaVagen i resa.ts): svälten först, sedan törsten, och med mat och vatten nog läker hälsan, i samma ordning som halsaLage. En resa utan mat och vatten tappar lika mycket hälsa per timme i prognosen som resenärerna gör på vägen',
  kor: () => {
    const s = testBy(3), v = SIM.varldMark(s)!;
    // en torr ruta i världen: de stannar där utan mat och vatten (mättnaden tar slut efter KROPP.hungerTim timmar)
    let torr = -1;
    for (let i = 0; i < v.w * v.h && torr < 0; i += 7) if (!SIM.rutaVid(s, i).vatten) torr = i;
    const prognos = (tim: number) => SIM.vattenLangsVagen(s, { rutor: [torr], t0: s.now, fart: 1, n: 1, klunkar: 0, vatska: 0, halsa: 5, stanna: tim, mat: 0, hem: false }).skada;
    const a = SIM.KROPP.hungerTim + 4, b = a + 2, perTim = (prognos(b) - prognos(a)) / (b - a);
    const vagen = SIM.halsaPaVagen(0, 0), vagenPerTim = vagen === 'svalt' ? 1 / SIM.KROPP.svaltTim : vagen === 'torst' ? 1 / SIM.TORST.tomTim : 0;
    return [
      [`på vägen svälter den som saknar både mat och vatten (${vagen}), som i byn (halsaLage)`, vagen === 'svalt'],
      [`prognosen tappar lika mycket per timme (${perTim.toFixed(3)}) som resenärerna på vägen (${vagenPerTim.toFixed(3)})`, torr >= 0 && Math.abs(perTim - vagenPerTim) < 1e-6],
    ];
  },
};

SCENARIER.grannmarknadlust = {
  text: 'Steg 16.1.63: det byborna vinner på grannbyarnas gäster räknas som ett byte som går att göra (gastVinst i marknadsgast.ts): det som delas ut till en bybo tas ur en kopia av packningen, och det byborna har över köps bara så långt gästens silver och varor räcker. En by där åtta saknar mat och grannbyns gäst har en fisk räknar vinsten för en fisk, inte åtta; en by utan något att byta med grannen kallar inte till marknad, och en by med mycket att byta gör det',
  kor: () => {
    const s = SIM.cloneState(testBy(25, b => naraGranne(b, 1.5))); s.marknad = undefined; klockan(s, 20);
    const ks = SIM.klanerOf(s), nara = ks.filter(k => SIM.kantMot(s, k.id) && k.rad !== undefined).sort((a, b) => (a.dygn ?? 9) - (b.dygn ?? 9))[0]!;
    const r = s.varld!.rader!.find(q => q.nr === nara.rad)!, timme = Math.floor(s.now / SIM.HOUR);
    const folk = SIM.living(s).filter(p => !p.gast && SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen).slice(0, 8);
    const sakna = (q: SIM.Person[], k: string[]) => { for (const p of SIM.living(s)) if (!p.gast) p.bruk = { t: timme, k: q.includes(p) ? k.map(x => [0, x] as [number, string]) : [] }; };
    // åtta saknar mat, och gästen har en fisk
    sakna(folk, ['mat']);
    const en = SIM.gastVinst(s, r, folk, new Map(), { fisk: 1 }), enFisk = SIM.slagVarde('mat') * (SIM.DELA.saknar - SIM.DELA.over) / 2;
    // marknaden: grannbyn är vänlig. Utan något att byta (ingen saknar något, ingen har något över som grannbyn vill ha, och
    // grannbyn har inget att packa och inget silver) kallar ingen; med mycket att byta (alla saknar det grannbyn har) kallar någon
    for (const k of ks) k.inst = k === nara ? 60 : SIM.KLAN.handelMin - 1;
    const kalla = () => { s.marknad = undefined; SIM.marknadDygn(s); return !!s.marknad; };
    const silver0 = r.tal.silver, varor0 = structuredClone(SIM.radVaror(r)), mat0 = r.tal.mat;
    sakna([], []); r.tal.silver = 0; for (const g in SIM.radVaror(r)) SIM.radVaror(r)[g] = 0; r.tal.mat = 0;
    const utan = kalla(), lustUtan = [...SIM.handelslust(s).values()].reduce((a, b) => a + b, 0);
    r.tal.silver = silver0 + 500; Object.assign(SIM.radVaror(r), varor0); for (const g in varor0) SIM.radVaror(r)[g] = (varor0[g] ?? 0) * 5; r.tal.mat = mat0 + 500;
    sakna(SIM.living(s).filter(p => !p.gast && SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen), ['mat', 'ved', 'grenar', 'skinn', 'torrfisk']);
    const med = kalla(), lustMed = [...SIM.handelslust(s).values()].reduce((a, b) => a + b, 0);
    return [
      [`åtta saknar mat och gästen har en fisk: vinsten är en fisks (${en.gast.toFixed(2)} mot ${enFisk.toFixed(2)}), inte åtta`, Math.abs(en.gast - enFisk) < 1e-6],
      [`en by utan något att byta med grannen kallar inte till marknad (${utan}, lusten ${lustUtan.toFixed(1)})`, !utan],
      [`en by med mycket att byta gör det (${med}, lusten ${lustMed.toFixed(1)})`, med],
    ];
  },
};

SCENARIER.letaskal = {
  text: 'Steg 16.1.95: skälet säger samma sak som handlingen när den som letar byter från flinta till stenar mitt i turen. Den som gick ut efter flinta i en by där flintan sedan räcker men stenarna till eldringen saknas har ett skäl som nämner stenar',
  kor: () => {
    const s = SIM.createState(4, START); klockan(s, 10); tandEld(s); s.fire.ring = true;
    SIM.setAmount(s, 'flinta', 0); SIM.setAmount(s, 'sten', 40); s.arbBehov = undefined; s.projektSaknar = undefined;
    for (const k of SIM.FOOD) SIM.setAmount(s, k, 0); SIM.setAmount(s, 'torrkott', 400);
    for (const k of ['torrgras', 'grenar', 'ved', 'naver']) SIM.setAmount(s, k, 60); // tändmaterialet och veden räcker
    const vuxna = SIM.living(s).filter(x => SIM.ageOf(x, s.now) >= SIM.ALDER.vuxen);
    let p: SIM.Person | undefined;
    for (let i = 0; i < 80 && !p; i++) for (const q of vuxna) { Object.assign(q, { rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: 1, task: undefined }); SIM.chooseTask(s, q); if (!p && (q.task as SIM.Task | undefined)?.sok === 'flinta') p = q; }
    const forst = p?.task?.why ?? '';
    // nu räcker flintan, men ringen och stenarna saknas
    SIM.setAmount(s, 'flinta', 20); SIM.setAmount(s, 'sten', 0); s.fire.ring = false; s.stackar = (s.stackar ?? []).filter(a => a.k !== 'sten'); s.arbBehov = undefined;
    if (p) korTills(s, () => p!.task?.sok === 'sten' || p!.task?.act !== 'samla', 3 * 3600);
    const t = p?.task, ruta = t ? SIM.taskName(t) : '';
    return [
      [`någon går ut efter flinta (${forst})`, !!p && /flinta/.test(forst)],
      [`mitt i turen letar hen efter stenar (${ruta})`, t?.sok === 'sten' && /stenar/i.test(ruta)],
      [`och skälet nämner stenar, inte flinta (${t?.why ?? ''})`, /stenar/.test(t?.why ?? '') && !/flinta/.test(t?.why ?? '')],
    ];
  },
};

SCENARIER.forstadjur = {
  text: 'Steg 16.1.99: raden om byns första tamdjur säger inte varifrån djuret kom och har rätt genus: "Byn fick en get, sin första." och "Byn fick ett får, sitt första."',
  kor: () => {
    const s = SIM.createState(1, START);
    for (const k of ['get', 'far'] as const) SIM.setAmount(s, SIM.TAMDJUR[k].lev!, 1);
    SIM.stepBoskap(s, 3600);
    const rad = (art: string) => s.log.find(l => l.text.startsWith(`Byn fick ${SIM.TAMDJUR[art as 'get'].ord[0]} ${SIM.TAMDJUR[art as 'get'].ord[1]}`))?.text ?? '';
    const get = rad('get'), far = rad('far');
    return [
      [`geten: ${get}`, get === 'Byn fick en get, sin första.'],
      [`fåret: ${far}`, far === 'Byn fick ett får, sitt första.'],
      ['ingen av raderna nämner handlaren', !/handlare/.test(get + far)],
    ];
  },
};

SCENARIER.leranbar = {
  text: 'Steg 16.1.100: den som gräver lera får bara lera, inga bär. En vuxen som gräver lera i 1,5 timme bär inget annat, byns matförråd växer inte, och leran räcker till bufferten',
  kor: () => {
    const s = SIM.createState(3, START); klockan(s, 9); tandEld(s);
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    s.people = [p]; SIM.setAmount(s, 'lera', 0); s.stackar = (s.stackar ?? []).filter(a => a.k !== 'lera');
    for (const k of SIM.FOOD) SIM.setAmount(s, k, 0); SIM.setAmount(s, 'torrkott', 300); // maten och veden räcker, så leran är det byn saknar
    for (const k of ['torrgras', 'grenar', 'ved', 'naver', 'flinta', 'sten']) SIM.setAmount(s, k, 60);
    SIM.arbetsTimme(s); s.projektSaknar = { lera: { beh: 2, n: 2, b: 1 } };
    const mat = () => SIM.FOOD.reduce((n, k) => n + SIM.amountOf(s, k), 0), mat0 = mat();
    let turer = 0, bar = 0;
    // turen ges direkt, som valet gör den (val.ts), så att inget annat byn vill ha kommer emellan
    const tur = () => { const u = SIM.projektNu(s, p, 'lera', { kyla: false, gras: 0 })!; Object.assign(p, { rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: 1 }); p.task = { act: 'lera', phase: 'go', tx: u.spot!.x, ty: u.spot!.y, until: s.now + u.min! * SIM.MIN, arbTid: u.min! * SIM.MIN, carry: 0, why: 'Byn behöver lera.', tool: u.tool }; turer++; };
    tur();
    const t0 = s.now; let sist = p.task;
    while (s.now - t0 < 1.5 * SIM.HOUR) {
      SIM.step(s, SIM.BEAT); s.projektSaknar = { lera: { beh: 2, n: 2, b: 1 } };
      const t = p.task; if (t?.act === 'lera') bar = Math.max(bar, t.carry, ...Object.entries(t.items ?? {}).filter(([k]) => k !== 'lera').map(([, n]) => n));
      else if (sist?.act === 'lera') tur();
      sist = p.task;
    }
    const lera = SIM.amountOf(s, 'lera') + SIM.stacksOf(s).filter(a => a.k === 'lera').reduce((n, a) => n + a.n, 0), buf = SIM.materialBuffert(s, 'lera');
    return [
      [`hen gräver lera (${turer} turer)`, turer > 1],
      [`och bär inget annat under turen (${bar.toFixed(1)})`, bar < 1e-9],
      [`inga bär räknas som grävandets (${Math.round((s.stat?.prod_lera as number) ?? 0)})`, !((s.stat?.prod_lera as number) > 0)],
      [`matförrådet växer inte (${Math.floor(mat0)} → ${Math.floor(mat())})`, mat() <= mat0 + 1e-9],
      [`leran räcker till bufferten (${lera} av ${buf.toFixed(1)})`, lera >= buf && lera > 0],
    ];
  },
};

SCENARIER.tekgrenar = {
  text: 'Steg 16.1.101: ingen bär hem grenar långt över förrådets tak för att kanske komma på en teknik. En by har sju gånger taket av grenar och vuxna som kan komma på bältet (ett arbete i området: grenarna); ingen går ut efter grenar för teknikens skull, och lagret växer inte. Med tomt lager väger raden som förut',
  // inga träd fälls för virket eller där något ska stå: de grenarna kommer av fällningen och inte av tekniken
  env: { BALANS: 'projekt.rojning=0,projekt.virke=0' },
  kor: () => {
    const s = SIM.createState(5, START); klockan(s, 10); tandEld(s);
    for (const k of SIM.FOOD) SIM.setAmount(s, k, 0); SIM.setAmount(s, 'torrkott', 300); // byn har det den behöver
    for (const k of ['torrgras', 'ved', 'naver', 'flinta', 'sten']) SIM.setAmount(s, k, 60);
    const vuxna = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen);
    for (const q of vuxna) { q.tek = { ...(q.tek ?? {}) }; for (const t of SIM.TEKNIK) if ((q.tek[t.id] ?? 0) < 1) delete q.tek[t.id]; q.tek.rep = q.tek.kniv = q.tek.yxa = 1; q.tek.balte = 0.9; } // kniven och yxan kan de redan, så att bältet är den teknik som är värd mest (den väljs, steg 16.3.552)
    SIM.setAmount(s, 'rep', 5);
    SIM.iForradet(() => egenVedDel(s)); // familjerna har sin ved i förrådet, där den räknas, fast byns ved är över taket (bufferten per jag, steg 16.3.91): annars går de ut efter egna grenar
    SIM.arbetsTimme(s);
    const tak = SIM.materialTak(s, 'grenar');
    const rad = (n: number) => { SIM.setAmount(s, 'grenar', n); s.arbBehov = undefined; SIM.arbetsTimme(s); return SIM.forbattraKandidater(s, vuxna[0]).find(k => k.id === 'tekArbete')?.sc ?? 0; };
    const tom = rad(0), full = rad(Math.ceil(7 * tak));
    egenMaterialDel(s, 'grenar'); s.arbBehov = undefined; SIM.arbetsTimme(s); // och sina grenar
    // grenarna i lagret och bredvid det (det familjerna fick och som bärs in räknas inte som nytt)
    const grenarAlla = () => SIM.amountOf(s, 'grenar') + SIM.paMarken(s, 'grenar');
    const grenar0 = grenarAlla();
    let tekTurer = 0;
    const t0 = s.now;
    while (s.now - t0 < 6 * SIM.HOUR) {
      SIM.step(s, SIM.BEAT);
      for (const q of vuxna) if (q.task?.act === 'ved' && /Kanske kommer/.test(q.task.why ?? '') && q.task.phase === 'go' && q.task.until - s.now > 0 && !(q.task as { _r?: true })._r) { tekTurer++; (q.task as { _r?: true })._r = true; }
    }
    const grenar1 = grenarAlla();
    return [
      [`med tomt lager väger raden tekniken (${tom.toFixed(3)})`, tom > 0],
      [`med sju gånger taket (${Math.ceil(7 * tak)} grenar) väger den nästan inget (${full.toFixed(4)})`, full < tom * 0.05],
      [`ingen går ut efter grenar för teknikens skull på 6 timmar (${tekTurer})`, tekTurer === 0],
      [`lagret av grenar växer inte (${Math.floor(grenar0)} → ${Math.floor(grenar1)})`, grenar1 <= grenar0],
    ];
  },
};

SCENARIER.harlagt = {
  text: 'Steg 16.1.102: ett lågt harbestånd ger färre grupper med harar, inte grupper som alla är tomma. Med beståndet 0,08 (där alla grupper förut var tomma) har en del av grupperna harar, i medeltal beståndet gånger storleken, och den som jagar ett dygn får minst en hare',
  kor: () => {
    const s = SIM.createState(2, START); klockan(s, 8);
    // grupperna kommer och går: storlekarna i 40 grupper, en gång var sjätte timme, med beståndet 0,08 (under 0,1 blev alla tomma)
    const B = 0.08, g: SIM.Kaningrupp[] = [], s0 = s.now;
    for (let i = 0; i < 40; i++) { s.now = s0 + i * 6 * SIM.HOUR; s.vilt = { ...(s.vilt ?? {}), kanin: { b: B } }; g.push(...SIM.grupperOf(s)); }
    s.now = s0; s.vilt = { ...(s.vilt ?? {}), kanin: { b: B } }; SIM.viltSteg(s, 1);
    const med = g.filter(x => x.n > 0).length, sum = g.reduce((n, x) => n + x.n, 0), mitt = B * (SIM.KANINER.storlek[0] + SIM.KANINER.storlek[1]) / 2 * g.length;
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen && SIM.kanGa(q))!;
    s.people = [p];
    const behov = () => Object.assign(p, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1 });
    behov(); tandEld(s); SIM.setAmount(s, 'ved', 100); SIM.put(s, 'torrkott', 300, { [p.id]: 300 });
    const f0 = s.stat?.jaktFangst ?? 0, t0 = s.now;
    while (s.now - t0 < 24 * SIM.HOUR) {
      if (p.task?.act !== 'jakt') p.task = { act: 'jakt', phase: 'do', tx: p.x, ty: p.y, until: s.now + 2 * SIM.HOUR, carry: 0, why: 'test', dark: !SIM.isLight(s.now) };
      SIM.step(s, 2); behov(); s.vilt!.kanin!.b = Math.min(s.vilt!.kanin!.b, B); // beståndet står kvar lågt
    }
    const fangst = (s.stat?.jaktFangst ?? 0) - f0;
    return [
      [`${med} av ${g.length} grupper har harar`, med > 0 && med < g.length],
      [`${sum} harar i grupperna, i medeltal beståndet gånger storleken (${mitt.toFixed(1)})`, sum > 0.6 * mitt && sum < 1.4 * mitt],
      [`den som jagar en dag får minst en hare (${fangst})`, fangst >= 1],
    ];
  },
};

SCENARIER.avihop = {
  text: 'Steg 16.1.107: ett tal står på samma rad som det det hör till också när det är "4 av 100": hallIhopText sätter hårda mellanslag på båda sidor om av mellan två tal, och bara där',
  kor: () => {
    const nb = (t: string) => [...hallIhopText(t)].map(c => c === ' ' ? '_' : c).join('');
    const a = nb('drar mot andlig (4 av 100)'), b = nb('en av dem');
    return [
      [`"4 av 100" hålls ihop (${a})`, a.endsWith('(4_av_100)')],
      [`"en av dem" bryts som förut (${b})`, b === 'en av dem'],
    ];
  },
};

SCENARIER.kompaigen = {
  text: 'Steg 16.1.108: byns logg skriver "kom på hur man kan" med teknikens hela förklaring bara när ingen i byn kunnat det förut. Två personer kommer på samma teknik: bara den första raden har förklaringen, den andra säger att någon redan kunde. När ingen längre kan den säger raden att det kom tillbaka',
  kor: () => {
    const s = SIM.createState(2, START), t = SIM.TEK.korg;
    const [a, b, c] = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen);
    for (const q of SIM.living(s)) if (q.tek) delete q.tek.korg;
    const rad = (q: SIM.Person) => s.log.filter(l => l.ids?.includes(q.id) && l.kind === 'skill').slice(-1)[0]?.text ?? '';
    SIM.learn(s, a, t); const ra = rad(a);
    SIM.learn(s, b, t); const rb = rad(b);
    for (const q of SIM.living(s)) if (q.tek) delete q.tek.korg; // nu kan ingen den längre
    SIM.learn(s, c, t); const rc = rad(c);
    return [
      [`den första raden har förklaringen: ${ra}`, ra.includes(t.effekt)],
      [`den andra har den inte och säger att ${a.name} redan kunde: ${rb}`, !rb.includes(t.effekt) && (rb.includes(a.name) || /också/.test(rb))],
      [`när ingen kan den längre: ${rc}`, !rc.includes(t.effekt) && /igen|glömt|längre/.test(rc)],
    ];
  },
};

SCENARIER.flodslinga = {
  text: 'Steg 16.1.121: floden slingrar sig. Vattnet väljer med slump bland grannarna nedför, oftare de brantaste (avrinning i varldmark.ts, VARLD.flodBrant), så att floderna i 12 världar har färre raka sträckor över 8 rutor än de 147 de hade när vattnet alltid gick dit det lutade mest (mätt med koden före 16.1.121), och de når fortfarande havet eller en sjö',
  kor: () => {
    let raka = 0, utan = 0;
    for (let k = 0; k < 12; k++) {
      const v = SIM.skapaVarldMark(2000 + k * 7919), n = v.w * v.h;
      const vatt = (i: number) => { const m = SIM.MARK_IDS[v.mark[i]]; return m === 'hav' || m === 'sjo'; };
      const sett = new Uint8Array(n), fran = new Uint8Array(n);
      for (let i = 0; i < n; i++) if (v.flod[i] && v.ned[i] >= 0) fran[v.ned[i]] = 1;
      // först från källorna (dit ingen flod rinner), så att en sträcka inte delas där en annan flod börjar räknas
      for (const i of [...Array(n).keys()].sort((a, b) => fran[a] - fran[b])) {
        if (!v.flod[i] || sett[i]) continue;
        // en rak sträcka börjar där floden inte kom hit i samma riktning
        let c = i, rikt = 0, langd = 0;
        while (c >= 0 && v.flod[c] && !vatt(c) && !(c !== i && sett[c])) {
          sett[c] = 1;
          const d = v.ned[c]; if (d < 0) break;
          const r = d - c;
          if (r === rikt) langd++; else { if (langd > 8) raka++; rikt = r; langd = 1; }
          c = d;
        }
        if (langd > 8) raka++;
        let e = i, steg = 0;
        while (e >= 0 && !vatt(e) && steg++ < n) e = v.ned[e];
        if (e < 0 || !vatt(e)) utan++;
      }
    }
    return [
      [`raka sträckor över 8 rutor i 12 världar: ${raka} (147 när vattnet alltid gick brantast)`, raka < 147],
      [`varje flod når havet eller en sjö (${utan} gör det inte)`, utan === 0],
    ];
  },
};

// arbetet för ett projekt gäller på natten inne i byn, men jakten på skinnet till det började i skogsbrynet och gick långt ut i mörkret
SCENARIER.nattjakt = {
  text: 'Steg 16.1.4 och 16.1.140: på natten samlar, jagar, hugger ved och fiskar ingen, inte heller för ett projekt, också när turen börjar i ljuset inne i byn. Samma projekt går att göra på dagen, och hantverk för ett projekt görs på natten som förut',
  kor: () => {
    // det projekt byn helst vill göra är handlingen act vid elden, i ljuset och inne i byn: så började jakten på skinnet till barnkläderna
    const val = (h: number, act: SIM.Act) => {
      const forut = SIM.PROJEKT_LIST.map(k => [SIM.PROJEKT[k]!.kan, SIM.PROJEKT[k]!.uppgift] as const);
      let n = 0, alla = 0;
      try {
        for (const seed of [1, 4, 6]) {
          const s = SIM.createState(seed, START); klockan(s, h); tandEld(s, 6); SIM.setAmount(s, 'ved', 20);
          const e = SIM.eldPlats(s), folk = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
          for (const k of SIM.PROJEKT_LIST) { SIM.PROJEKT[k]!.kan = () => true; SIM.PROJEKT[k]!.uppgift = () => ({ act, text: 'Provets projekt.', min: 30, spot: SIM.freeNear(s, e.x + 1.5, e.y + 1.5) }); }
          for (const p of folk) for (let i = 0; i < 150; i++) {
            Object.assign(p, { hunger: 0.95, social: 0.9, toa: 0.95, torst: 0.95, warm: 1, health: 1, rest: 1, somn: 1, task: undefined });
            SIM.chooseTask(s, p); alla++;
            const varfor = (p.task as SIM.Task | undefined)?.why ?? '';
            if (varfor.includes('Provets projekt') && !varfor.includes('handarbete')) n++; // (kvällens handarbete är fritid och ger i spelet aldrig jakt: det hämtar inget material)
          }
        }
      } finally { SIM.PROJEKT_LIST.forEach((k, x) => { [SIM.PROJEKT[k]!.kan, SIM.PROJEKT[k]!.uppgift] = forut[x]!; }); }
      return { n, alla };
    };
    const ute = (['jakt', 'samla', 'ved', 'fiske'] as const).map(a => ({ a, natt: val(22, a), dag: val(11, a) })), inne = val(22, 'talja');
    return [
      [`klockan 22 går ingen ut i naturen för ett projekt (${ute.map(x => `${x.a} ${x.natt.n} av ${x.natt.alla}`).join(', ')})`, ute.every(x => x.natt.n === 0)],
      [`klockan 11 gör de samma projekt (${ute.map(x => `${x.a} ${x.dag.n}`).join(', ')})`, ute.every(x => x.dag.n > 0)],
      [`hantverket för ett projekt görs vid elden också klockan 22 (${inne.n} av ${inne.alla})`, inne.n > 0],
    ];
  },
};

SCENARIER.nattsomn = {
  lang: true,
  text: 'Steg 16.1.140: de vuxna går och lägger sig i sin bädd när de är trötta. Att vara vaken tröttar: sömnbehovet (somn) sjunker vad man än gör och fylls bara av sömn, medan samtal, berättelser och att lyssna fyller långsamt på orken (KROPP.restLugn). Tre byar med bäddar lever själva i ett dygn och sedan två nätter till, utan att någon ställer in sömnbehovet eller klockan: klockan 21 är de flesta vuxna vakna, klockan 02 sover de flesta i sina bäddar, ingen är ute och jagar, och den som är utvilad lägger sig senare än den som arbetat hela dagen',
  kor: () => {
    const vuxna = (b: SIM.State) => SIM.living(b).filter(p => !p.gast && SIM.ageOf(p, b.now) >= SIM.ALDER.vuxen);
    const sover = (b: SIM.State) => vuxna(b).filter(p => p.task?.act === 'sova' && p.task.phase === 'do');
    const iBadd = (b: SIM.State) => sover(b).filter(p => { const bd = SIM.bedFor(b, p); return !!bd && SIM.roomAt(b, p.x, p.y) === SIM.roomAt(b, bd.x, bd.y); });
    // byn lever till nästa gång klockan är h
    const till = (b: SIM.State, h: number) => { let t = new Date(b.now).setHours(h, 0, 0, 0); if (t <= b.now) t += SIM.DAY; while (b.now < t) SIM.step(b, SIM.BEAT); };
    const kl21 = { vakna: 0, alla: 0 }, kl02 = { sover: 0, badd: 0, alla: 0, jagar: 0 }, rader: string[] = [], byar: SIM.State[] = [];
    for (const fro of [1511, 4634, 1]) {
      const s = SIM.cloneState(testBy(10, b => b.seed === fro && vuxna(b).length >= 3 && vuxna(b).every(p => !!SIM.bedFor(b, p))));
      const forsta = s.now + SIM.DAY; // den sparade byn har inget sömnbehov (uppgraderingen ger 1), så det första dygnet räknas inte
      while (s.now < forsta) SIM.step(s, SIM.BEAT);
      let sov = 0, alla = 0;
      for (let natt = 0; natt < 2; natt++) {
        till(s, 21);
        kl21.vakna += vuxna(s).length - sover(s).length; kl21.alla += vuxna(s).length;
        till(s, 2);
        sov += sover(s).length; alla += vuxna(s).length;
        kl02.badd += iBadd(s).length; kl02.jagar += vuxna(s).filter(p => p.task?.act === 'jakt').length;
      }
      kl02.sover += sov; kl02.alla += alla; rader.push(`by ${fro}: ${sov} av ${alla}`); byar.push(s);
    }
    // vad de vuxna i byarna väljer på natten: var och en 100 gånger, medan de andra gör det de gjorde (också byns vakter).
    // Arbetet i byn går före fritiden också på natten (steg 16.1.4), så andelen räknas av valen på fritiden, där sömnen vägs
    // (FRITID), utan handlingarna som också är arbete (hantverk i ACTS): på en byggare syns inte om bygget är fritid eller arbete
    // Bönen räknas inte heller: den som ber för en nära som är sjuk gör det före sömnen (bonNod i ARBETEN), och på bönen syns inte vilken det är
    // Gränsen nedan gäller alltså en del av valen: av alla val, med arbetet, var det 35 % som lade sig klockan 01 mot 0 % i skymningen
    const fritid = new Set<SIM.Act | undefined>(SIM.FRITID.flatMap(x => x.akt).filter(x => !SIM.ACTS[x].hantverk && x !== 'be'));
    const PROV = 100, pct = (x: number) => `${Math.round(x * 100)} %`;
    // Den som är så sjuk eller svag att hen ligger till sängs (raderna sjuk och svag i ARBETEN) räknas inte: hen väger inte sömnen
    // mot något annat, utan ligger lika mycket i skymningen som mitt i natten, utvilad eller trött
    const tillSangs = (p: SIM.Person, now: number) => SIM.ligger(p, now) || SIM.halsa(p) < KROPP.svag;
    const andelSover = (h: number, rest: number, somn: number) => {
      let n = 0, alla = 0;
      for (const by of byar) {
        const t = SIM.cloneState(by); klockan(t, h);
        for (const p of vuxna(t).filter(x => !tillSangs(x, t.now))) {
          const forr = { ...p };
          for (let i = 0; i < PROV; i++) {
            Object.assign(p, { hunger: 0.95, social: 1, toa: 0.95, torst: 0.95, warm: 1, health: 1, rest, somn }); p.task = undefined;
            SIM.chooseTask(t, p);
            const act = (p.task as SIM.Task | undefined)?.act;
            if (fritid.has(act)) alla++;
            if (act === 'sova') n++;
          }
          Object.assign(p, forr);
        }
      }
      return n / alla;
    };
    // trött efter dagens arbete eller utvilad efter en lugn kväll
    const trott = andelSover(22, 0.2, 0.8), utvilad = andelSover(22, 0.9, 0.8);
    // den som pratat hela kvällen har full ork men har varit vaken länge
    const skymning = andelSover(19, 1, 0.3), mittINatten = andelSover(1, 1, 0.3);
    // behoven i en timme: samtalet fyller på orken men inte sömnbehovet, och sömnen fyller båda
    const timme = (act: SIM.Act) => {
      const b = SIM.cloneState(byar[0]!), q = vuxna(b)[0]!;
      Object.assign(q, { rest: 0.5, somn: 0.5 }); q.task = { act, phase: 'do', tx: q.x, ty: q.y, until: b.now + 2 * HOUR, carry: 0 };
      b.people = [q];
      const c = { now: b.now, ai: SIM.ageIndex(b), ppl: [q] } as unknown as Parameters<(typeof SIM.TAKTER)[number]['fn']>[2];
      SIM.TAKTER.find(x => x.namn === 'behoven')!.fn(b, 3600, c);
      return { rest: q.rest - 0.5, somn: q.somn - 0.5 };
    };
    const prat = timme('samtal'), somnen = timme('sova'), svimmad = timme('medvetslos');
    return [
      [`klockan 21 är de flesta vuxna vakna (${kl21.vakna} av ${kl21.alla})`, kl21.vakna * 2 > kl21.alla],
      [`klockan 02 sover de flesta (${kl02.sover} av ${kl02.alla}; ${rader.join(', ')}), och de sover i sina bäddar (${kl02.badd})`, kl02.sover * 2 > kl02.alla && kl02.badd * 2 > kl02.sover],
      [`klockan 02 är ingen ute och jagar (${kl02.jagar})`, kl02.jagar === 0],
      [`samtalet vilar långsammare än sängen (${KROPP.restLugn} mot ${KROPP.restVila + KROPP.restBadd} i timmen)`, KROPP.restLugn * 3 < KROPP.restVila + KROPP.restBadd],
      [`en timmes samtal fyller på orken (${prat.rest.toFixed(2)}) men sömnbehovet sjunker (${prat.somn.toFixed(2)}), och en timmes sömn fyller båda (${somnen.rest.toFixed(2)} och ${somnen.somn.toFixed(2)})`, prat.rest > 0 && prat.somn < 0 && somnen.rest > 0 && somnen.somn > 0],
      [`den medvetslösas sömnbehov sjunker inte (${svimmad.somn.toFixed(2)} på en timme)`, svimmad.somn >= 0],
      [`den trötta lägger sig oftare än den utvilade (${pct(trott)} mot ${pct(utvilad)} av valen på fritiden klockan 22)`, trott > utvilad * 2],
      [`den som har full ork men varit vaken länge lägger sig oftare mitt i natten än i skymningen (${pct(mittINatten)} mot ${pct(skymning)} av valen på fritiden)`, mittINatten > 0.5 && mittINatten > skymning * 2],
    ];
  },
};

SCENARIER.radbar = {
  text: 'Steg 16.1.109: kunskapen i världens byar bärs av folket (RAD.perPerson i rad.ts): en by med 5 invånare som kan alla tekniker tappar flera inom 10 dygn (10 år i spelet), och en by med 30 invånare och lika många tekniker tappar färre',
  kor: () => {
    const s = SIM.createState(6, Date.UTC(2026, 0, 1)), vl = s.varld!;
    const a = vl.rader!.find(r => SIM.lever(vl, r) && r.sort === 'by')!;
    const alla = SIM.TEKNIK.map(t => t.id);
    const tapp = (folk: number) => { let n = 0; for (let f = 0; f < 5; f++) { const r = { ...a, nr: a.nr + f * 1000, tal: { ...a.tal, folk }, tek: [...alla] }; for (let d = 0; d < 10; d++) SIM.radKunskap(vl, r, 7000 + d); n += alla.filter(id => !r.tek.includes(id)).length; } return n / 5; };
    const liten = tapp(5), stor = tapp(30);
    return [
      [`en by med 5 som kan alla ${alla.length} tekniker tappar i medel ${liten.toFixed(1)} på 10 dygn`, liten >= 3],
      [`en by med 30 tappar färre (${stor.toFixed(1)})`, stor < liten],
      [`i en by med 5 som kan ${alla.length} tekniker kan färre var och en (${SIM.kunniga(5, 3, alla.length).toFixed(2)} på nivå 3, mot ${SIM.kunniga(5, 3, 10).toFixed(2)} när den kan 10)`, SIM.kunniga(5, 3, alla.length) < SIM.kunniga(5, 3, 10)],
      [`en by som bär sina tekniker har lika många som kan varje teknik som förut (${SIM.kunniga(30, 3, 10).toFixed(1)} av 30 på nivå 3)`, Math.abs(SIM.kunniga(30, 3, 10) - SIM.kunniga(30, 3)) < 1e-9],
    ];
  },
};

SCENARIER.gruvvatten = {
  text: 'Steg 16.1.110: gruvfärdens plan räknar vattnet som alla resor: säckarnas klunkar plus den tid kroppen klarar utan att dricka (VATTENKROK.dygn). Två bärare med två vattensäckar var får en plan med silver till en gruva utan vatten två och en halv dags väg från det sista vattnet, där säckarna ensamma inte räcker dit och tillbaka, och en by utan säckar får en plan till en gruva några timmar från vattnet',
  kor: () => {
    const n = SIM.BYHANDLING.barare, sackar = n * SIM.RESA.sackar, rum = n * SIM.RESA.hander - sackar * SIM.viktOf('vattensack'), klunkar = sackar * SIM.klunkarAv('vattensack');
    const kottKg = (m: number) => m * SIM.viktOf('kott'); // maten väger sina kilo (steg 16.3.295)
    const lang = SIM.silverPlan(n, rum, 2.5, SIM.RESA.margMitt, kottKg, 'silvergruva', 2.5, klunkar);
    const nara = SIM.silverPlan(n, n * SIM.RESA.hander, 0.1, SIM.RESA.margMitt, kottKg, 'silvergruva', 0.1, 0);
    const torr = n * 2 * 2.5 * SIM.drickPerResenar(); // det vägen dit och tillbaka dricker om kroppen inte räknas
    return [
      [`med ${sackar} säckar (${klunkar} klunkar, vägen dit och tillbaka dricker ${torr.toFixed(1)} om kroppen inte räknas) bryter de ${lang?.silver ?? 0} silver på ${((lang?.nere ?? 0) * 24).toFixed(0)} timmar nere`, !!lang && lang.silver >= 1],
      [`utan säckar klarar kroppen ${(SIM.VATTENKROK.dygn!() * 24).toFixed(0)} timmar, och en gruva 0,1 dygn från vattnet ger ${nara?.silver ?? 0} silver`, !!nara && nara.silver >= 1],
    ];
  },
};

SCENARIER.hortplats = {
  text: 'Steg 16.1.113: den som reser hör om platserna där färden kommer fram. By A, som inte känner en plats utan folk (en gruva när det finns en), skickar en handelsfärd till by B, som känner den. När färden kommit fram känner A platsen som ett rykte, och en by utan färder känner den inte',
  kor: () => {
    const s = SIM.cloneState(testBy(10)), vl = s.varld!;
    const byar = vl.rader!.filter(x => SIM.lever(vl, x) && x.nr !== vl.huvud && SIM.BYSORTER[x.sort].folk);
    const tomma = (vl.platser ?? []).filter(q => !(SIM.LANDMARKEN[q.k] as SIM.LandmarkDef).folk).sort((a, b) => (b.k === 'silvergruva' ? 1 : 0) - (a.k === 'silvergruva' ? 1 : 0));
    let hitta: { a: SIM.VarldRad; b: SIM.VarldRad; c: SIM.VarldRad; q: SIM.VarldPlats } | undefined;
    for (const q of tomma) {
      const vet = byar.filter(x => SIM.radKanner(vl, x, q.nr) !== undefined), inte = byar.filter(x => SIM.radKanner(vl, x, q.nr) === undefined);
      if (vet.length && inte.length > 1) { hitta = { a: inte[0]!, b: vet[0]!, c: inte[1]!, q }; break; }
    }
    if (!hitta) return [['en plats som en by känner och två inte', false]];
    const { a, b, c, q } = hitta;
    const f = { id: (vl.nastaFard = (vl.nastaFard ?? 0) + 1), fran: a.nr, till: b.nr, g: 'virke', n: 2, t0: s.now, t1: s.now + SIM.HOUR } as SIM.RadFard;
    (vl.farder ??= []).push(f); SIM.fardFramme(s, vl, f, f.t1);
    return [
      [`${a.namn} känner ${q.k} som ett rykte sedan handelsfärden till ${b.namn} kom fram`, SIM.radKanner(vl, a, q.nr) === SIM.O_RYKTE && SIM.radensPlatser(vl, a).has(q.nr)],
      [`${c.namn}, utan färder, känner den inte`, SIM.radKanner(vl, c, q.nr) === undefined],
      [`ryktena har taket ORT.max (${a.hort?.length ?? 0} ≤ ${SIM.ORT.max})`, (a.hort?.length ?? 0) <= SIM.ORT.max],
    ];
  },
};

SCENARIER.lagermat = {
  text: 'Steg 16.1.114: handelslägret packar mat som en färd, efter moderbyns ledare (margAv). Två handelsläger från byar med en försiktig och en modig ledare står sin tid: lägret från den försiktiga byn har mat kvar när det löses upp, och lägret från den modiga har packat mindre',
  kor: () => {
    const s = SIM.cloneState(testBy(10)), vl = s.varld!;
    const byar = vl.rader!.filter(x => x.sort === 'by' && SIM.lever(vl, x) && x.nr !== vl.huvud && x.tal.folk > SIM.HLAGER.folk)
      .map(r => ({ r, e: SIM.ledEg(r, s.now) })).filter(x => x.e).map(x => ({ r: x.r, m: SIM.margAv(x.e!.flit, x.e!.mod) })).sort((a, b) => b.m - a.m);
    const fo = byar[0], mo = byar[byar.length - 1];
    if (!fo || !mo || fo.m - mo.m < 0.1) return [[`två byar med olika försiktiga ledare (${byar.map(x => x.m.toFixed(2)).join(' ')})`, false]];
    const lager = [fo, mo].map(({ r }) => { r.tal.mat = Math.max(r.tal.mat, 500); return SIM.nyttHandelslager(s, vl, r, s.now)!; });
    if (lager.some(h => !h)) return [['två handelsläger slogs upp', false]];
    const packat = lager.map(h => h.tal.mat), behov = SIM.HLAGER.folk * SIM.HLAGER.dygn * SIM.portionerPerDygn();
    const n0 = Math.floor(s.now / SIM.HOUR);
    for (let i = 0; i < SIM.HLAGER.dygn * 24; i++) for (const h of lager) SIM.radMat(s, vl, h, n0 + i);
    return [
      [`den försiktiga byns läger (marginal ${fo.m.toFixed(2)}) packade ${packat[0]} portioner för ${behov.toFixed(1)} och har ${lager[0]!.tal.mat} kvar när tiden är ute`, lager[0]!.tal.mat > 0],
      [`den modiga byns läger (marginal ${mo.m.toFixed(2)}) packade mindre: ${packat[1]}`, packat[1]! < packat[0]!],
    ];
  },
};

SCENARIER.varldraknare = {
  text: 'Steg 16.1.115: underlaget räknar det som händer i världen. En by som går under räknas som en ruin (bytPlats), och en flytt med väg som kommer fram räknas som en flytt i kön (koNu)',
  kor: () => {
    const s = SIM.cloneState(testBy(10)), vl = s.varld!;
    const byar = vl.rader!.filter(x => x.sort === 'by' && SIM.lever(vl, x) && x.nr !== vl.huvud);
    const [a, b] = byar;
    if (!a || !b) return [['två byar i världen', false]];
    const st = (k: string) => vl.stat?.[k] ?? 0, ruin0 = st('plats:ruin'), flytt0 = st('ko:flytt');
    SIM.undergang(s, vl, a, s.now);
    const f = { id: (vl.nastaFard = (vl.nastaFard ?? 0) + 1), fran: b.nr, till: b.nr, flytt: 2, t0: s.now - SIM.DAY, t1: s.now } as SIM.RadFard;
    (vl.farder ??= []).push(f); SIM.fardFramme(s, vl, f, s.now);
    return [
      [`byn som gick under räknas som en ruin (${ruin0} → ${st('plats:ruin')})`, st('plats:ruin') === ruin0 + 1],
      [`flytten som kom fram längs vägen räknas (${flytt0} → ${st('ko:flytt')})`, st('ko:flytt') === flytt0 + 1],
    ];
  },
};

SCENARIER.flodby = {
  text: 'Steg 16.1.118: en by vid floden ligger på ena stranden. Restiden mellan en by på flodens nedre lopp och en granne skiljer sig bara med markens kostnad åt de två hållen, inte med vadet, och den som går tvärs genom byn vadar fortfarande',
  kor: () => {
    const s = SIM.cloneState(testBy(10)), vl = s.varld!, v = SIM.varldMark(s)!, ix = (p: SIM.VarldPlats) => p.y * v.w + p.x;
    const a = vl.platser!.find(p => p.k === 'by' && v.flod[ix(p)] === SIM.FLOD_NEDRE);
    const b = a && a.grannar?.map(g => SIM.varldPlatsNr(vl, g.nr)).find(q => q && q.k === 'by' && !v.flod[ix(q)]);
    if (!a || !b) return [['en by på flodens nedre lopp med en granne utanför floden', false]];
    const dit = SIM.billigasteVag(vl, v, ix(b), ix(a), 'fots'), hem = SIM.billigasteVag(vl, v, ix(a), ix(b), 'fots');
    const mA = SIM.malKostnad(vl, v, ix(a), 'fots'), genom = SIM.rutKostnad(vl, v, ix(a), 'fots');
    const skillnad = (dit?.kostnad ?? 0) - (hem?.kostnad ?? 0), mark = (genom - SIM.VARLD.flodNedre) / SIM.ledFart(vl, ix(a)) - SIM.rutKostnad(vl, v, ix(b), 'fots') / SIM.ledFart(vl, ix(b)); // markens kostnad utan vadet
    return [
      [`dit ${dit?.kostnad.toFixed(2)} och hem ${hem?.kostnad.toFixed(2)}: skillnaden ${skillnad.toFixed(2)} är markens (${mark.toFixed(2)}), inte vadets (${SIM.VARLD.flodNedre})`, !!dit && !!hem && Math.abs(skillnad - mark) < 0.5 * Math.SQRT2],
      [`att gå tvärs genom byn kostar vadet (${genom} mot ${mA} som mål)`, genom >= mA + SIM.VARLD.flodNedre - 1e-9],
    ];
  },
};

SCENARIER.betalframme = {
  text: 'Steg 16.1.119: en handelsfärd lämnar bara det mottagaren kan betala för, och det som inte säljs följer med hem. En mottagare utan silver och överskott får ingenting, och hela lasten kommer hem; en mottagare som kan betala hälften tar hälften',
  kor: () => {
    const s = SIM.cloneState(testBy(10)), vl = s.varld!;
    const r = vl.rader!.find(x => SIM.lever(vl, x) && x.nr !== vl.huvud && SIM.radGrannar(vl, x).some(g => g.nr !== vl.huvud && SIM.lever(vl, g)))!;
    const mot = r && SIM.radGrannar(vl, r).find(g => g.nr !== vl.huvud && SIM.lever(vl, g))!;
    if (!r || !mot) return [['två grannbyar i världen', false]];
    const g: SIM.VarugruppId = 'virke', utan = (x: SIM.VarldRad) => { x.tal.silver = 0; for (const k of SIM.VARUGRUPP_IDS) if (k !== g) SIM.radTaUr(x, k, SIM.radHar(x, k)); };
    const fard = (n: number) => { const f = { id: (vl.nastaFard = (vl.nastaFard ?? 0) + 1), fran: r.nr, till: mot.nr, g, n, t0: s.now, t1: s.now + SIM.HOUR } as SIM.RadFard; SIM.radTaUr(r, g, 0); (vl.farder ??= []).push(f); return f; };
    // 1: mottagaren kan inte betala
    utan(mot);
    const hos0 = SIM.radHar(mot, g), hem0 = SIM.radHar(r, g), f1 = fard(4);
    SIM.fardFramme(s, vl, f1, f1.t1);
    const hos1 = SIM.radHar(mot, g), bar1 = f1.osald ?? 0;
    SIM.fardHemma(s, vl, f1, f1.t1 + SIM.HOUR);
    const hem1 = SIM.radHar(r, g);
    // 2: mottagaren kan betala hälften
    const styck = SIM.enhet(g, r) * SIM.radGruppPaslag(s, mot, g);
    utan(mot); mot.tal.silver = Math.ceil(2 * styck);
    const f2 = fard(4), hos2 = SIM.radHar(mot, g);
    SIM.fardFramme(s, vl, f2, f2.t1);
    return [
      [`utan silver och överskott växer mottagarens förråd inte (${hos0} → ${hos1}), och färden bär hem ${bar1} av 4`, hos1 === hos0 && bar1 === 4 && f1.n === 0 && !f1.silver],
      [`hela lasten kommer hem (${hem0} → ${hem1})`, hem1 === hem0 + 4],
      [`en mottagare som kan betala hälften (${mot.tal.silver + (f2.silver ?? 0)} silver, ${styck.toFixed(1)} styck) tar ${SIM.radHar(mot, g) - hos2} och färden bär hem ${f2.osald ?? 0}`, SIM.radHar(mot, g) - hos2 === 2 && f2.osald === 2],
    ];
  },
};

SCENARIER.kandakrymper = {
  text: 'Steg 16.1.122: grannarnas ruta i Omvärlden visar bara de kända personer som finns kvar. En by med 20 kända personer som krymper till 5 visar högst 5 namn, och ingen som är i huvudbyn eller på färd försvinner. Steg 16.3.425: den som varit gäst och gått hem är hemma och kan försvinna som de andra, med samma chans (steg 16.3.433)',
  kor: () => {
    const s = SIM.cloneState(testBy(10)), vl = s.varld!;
    const r = vl.rader!.find(x => x.syn && SIM.lever(vl, x) && x.nr !== vl.huvud && x.syn.personer.length);
    if (!r) return [['en grannby med kända personer', false]];
    const k = r.syn!, mall = k.personer[0]!;
    k.personer = Array.from({ length: 20 }, (_, i) => ({ ...mall, namn: `Känd${i}`, roll: i === 0 ? 'hovding' : 'jagare', fodd: s.now - (15 + i * 3) * SIM.DAY, borta: i > 2 && i % 2 ? s.now - SIM.DAY : undefined, kropp: undefined })); // var annan har varit gäst och gått hem (gastHem)
    const hemkomna = k.personer.filter(q => q.borta !== undefined).map(q => q.namn), z = SIM.zoneOf(s)!;
    const gast = SIM.gastAv(s, rovarGang(s, 1, { x: z.x + z.w / 2 + 12, y: z.y + z.h / 2 }, { klan: k.id }).folk[0]!)!; // Känd1 är gäst i huvudbyn
    gast.name = k.personer[1]!.namn; gast.sex = k.personer[1]!.sex;
    (vl.farder ??= []).push({ id: (vl.nastaFard = (vl.nastaFard ?? 0) + 1), fran: r.nr, till: r.nr, g: 'mat', n: 0, t0: s.now, t1: s.now + SIM.DAY, folk: ['Känd2'] } as SIM.RadFard); // på färd
    delete k.doda; k.folk = 20; r.tal.folk = 5;
    for (const f of SIM.EFTERSTEG) f(s, vl);
    const dd = (k as SIM.Klan).doda ?? [], doda = new Set(dd.map(d => d.namn)), kvar = SIM.fastaI(r, s.now).filter(p => p.kp), igen = SIM.kandIgen(s, k, () => true, 0.3)?.namn ?? '';
    const hemkomnaBorta = hemkomna.filter(n => doda.has(n)).length;
    // samma chans: tio lika gamla, varannan har varit gäst och gått hem, och byn krymper från 40 till 30 många gånger
    const N = 400, tal = [0, 0];
    k.personer = Array.from({ length: 10 }, (_, i) => ({ ...mall, namn: `Lika${i}`, roll: 'jagare', fodd: s.now - 30 * SIM.DAY, borta: i % 2 ? s.now - SIM.DAY : undefined, kropp: undefined }));
    for (let n = 0; n < N; n++) { delete k.doda; k.folk = 40; r.tal.folk = 30; for (const f of SIM.EFTERSTEG) f(s, vl); for (const d of (k as SIM.Klan).doda ?? []) tal[Number(d.namn.slice(4)) % 2]!++; }
    const andel = tal.map(x => x / (N * 5));
    return [
      [`Känd1 är gäst i huvudbyn, och av de ${hemkomna.length} som gått hem därifrån försvann ${hemkomnaBorta}`, gast.gast?.klan === k.id && hemkomna.length === 9 && hemkomnaBorta > 0],
      [`när en fjärdedel av folket försvinner är chansen lika för den som alltid varit hemma (${andel[0]!.toFixed(3)}) och den som varit gäst (${andel[1]!.toFixed(3)})`, andel.every(x => Math.abs(x - 0.25) < 0.04)],
      [`av 20 kända visas ${kvar.length} när byn har ${r.tal.folk} invånare`, kvar.length <= 5],
      [`den i huvudbyn och den på färd finns kvar (${['Känd1', 'Känd2'].filter(n => doda.has(n)).length} försvann)`, !doda.has('Känd1') && !doda.has('Känd2')],
      [`de som försvann har en tid (${doda.size} st)`, dd.every(d => d.t > 0) && doda.size >= 13],
      ['den som kommer igen till huvudbyn är en som finns kvar', !doda.has(igen)],
    ];
  },
};

SCENARIER.bildstenstrid = {
  text: 'Steg 16.1.125 och 16.3.44: bärsärkagången, banret som räddas och segern som hersiren leder kan bli en bildsten om en strid. Den som gått bärsärkagång, den som tagit upp banret när bäraren föll och hersiren som lett byn till seger kan var och en resa en bildsten om striden, och rutan säger vad stenen föreställer. Bärsärkagången är en bedrift men inget man avundas: en rival som ser den blir inte avundsjuk, och relationen sjunker',
  kor: () => {
    const rader: [string, boolean][] = [];
    for (const h of ['barsarkagang', 'banerUpp', 'seger'] as const) {
      const s = SIM.createState(7, START); klockan(s, 10);
      const p = nyInvanare(s, 'm', 32);
      for (const q of SIM.living(s)) { (q.tek ??= {}).stenhuggarplats = 1; q.bedrift = undefined; q.upp = (q.upp ?? []).filter(u => u.t === undefined); q.intryck = []; }
      SIM.handelse(s, p, h);
      const l = SIM.runstenLust(s, p);
      SIM.setAmount(s, 'huggen_sten', 3);
      const at = SIM.runstenPlats(s)!; p.x = at.x + 0.5; p.y = at.y + 0.5;
      const n0 = SIM.runstenarOf(s).length;
      if (l) SIM.runstenKlar(s, p, { act: 'runsten', phase: 'do', until: s.now, tool: l.slag, ref: l.om.id, tx: at.x + 0.5, ty: at.y + 0.5 } as SIM.Task);
      const sten = SIM.runstenarOf(s).length > n0 ? SIM.runstenarOf(s).at(-1) : undefined;
      const ting = SIM.BILDMOTIV.strid.ting[h]!;
      rader.push([`${h}: lusten gäller en strid om just det (${l?.motiv}, ${l?.k})`, l?.motiv === "strid" && l.k === h]);
      rader.push([`${h}: stenen visar ${ting}: "${sten?.text}"`, !!sten && sten.motiv === 'strid' && sten.text.includes(ting)]);
    }
    // steg 16.3.44: bärsärkagången är en bedrift men ingen prestation att avundas: en rival som ser den blir inte avundsjuk,
    // och relationen sjunker som för andra som ser en bärsärk
    {
      const s = SIM.createState(7, START); klockan(s, 10);
      const p = nyInvanare(s, 'm', 32), r = nyInvanare(s, 'm', 30);
      r.x = p.x + 1; r.y = p.y; r.rivaler = [p.id]; r.intryck = []; r.thoughts = [];
      const op0 = SIM.getRel(s, r, p).op;
      SIM.handelse(s, p, 'barsarkagang', undefined, undefined, r);
      const op1 = SIM.getRel(s, r, p).op, avund = r.thoughts.some(t => t.k === 'avundsjuk');
      rader.push([`en rival som ser bärsärkagången blir inte avundsjuk (${avund ? 'avundsjuk' : 'ingen avund'})`, !avund]);
      rader.push([`rivalens relation till bärsärken sjunker (${op0.toFixed(1)} → ${op1.toFixed(1)})`, op1 < op0]);
      rader.push(['bärsärken har bedriften kvar för bildstenen', p.bedrift?.h === 'barsarkagang']);
    }
    return rader;
  },
};

SCENARIER.bildstensyn = {
  text: 'Steg 16.1.126: den som sett en syn i ruset eller i riten kan resa en bildsten om något heligt, med synen i bild: den som sett en syn av flugsvamp vill resa en sten om något heligt, och rutan vid ett tryck säger att stenen visar synen',
  kor: () => {
    const s = SIM.createState(5, START); klockan(s, 10);
    const p = nyInvanare(s, 'k', 34);
    for (const q of SIM.living(s)) { (q.tek ??= {}).stenhuggarplats = 1; q.bedrift = undefined; q.upp = (q.upp ?? []).filter(u => u.t === undefined); q.intryck = []; }
    (p.upp ??= []).push({ k: 'syn', a: 34, e: {}, v: 1, t: s.now, om: 'flugsvamp' }); // upplevelsen fastnar (upplev slumpar det)
    const l = SIM.runstenLust(s, p);
    SIM.setAmount(s, 'huggen_sten', 3);
    const at = SIM.runstenPlats(s)!; p.x = at.x + 0.5; p.y = at.y + 0.5;
    const n0 = SIM.runstenarOf(s).length;
    if (l) SIM.runstenKlar(s, p, { act: 'runsten', phase: 'do', until: s.now, tool: l.slag, ref: l.om.id, tx: at.x + 0.5, ty: at.y + 0.5 } as SIM.Task);
    const sten = SIM.runstenarOf(s).length > n0 ? SIM.runstenarOf(s).at(-1) : undefined;
    return [
      [`den som sett en syn vill resa en sten om något heligt (${l?.motiv}, ${l?.k}, ${l?.vad})`, l?.motiv === 'helig' && l.k === 'syn'],
      [`stenen visar synen: "${sten?.text}"`, !!sten && sten.motiv === 'helig' && sten.text.includes('en gestalt som stiger ur röken')],
    ];
  },
};

SCENARIER.siare = {
  text: 'Steg 16.1.127: den vars syn varnade för en motgång som sedan kom får anseende som siare. En präst som i synriten anat en hård vinter får intrycket siare hos byns vuxna när vintern kommer, och en präst vars syn inte gällde den motgång som kom får det inte',
  kor: () => {
    const s = SIM.createState(6, START);
    const t0 = s.now; let hittad: ReturnType<typeof SIM.motgangNasta> | undefined;
    for (let h = 0; h < 24 * 400 && !hittad; h += 6) { s.now = t0 + h * SIM.HOUR; const n = SIM.motgangNasta(s); if (n?.id === 'hardVinter' && n.start - s.now > 2 * SIM.DAY && n.start - s.now < 3 * SIM.DAY) hittad = n; }
    const v = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen), ratt = v[0]!, fel = v[1]!;
    for (const p of v) p.varsel = undefined;
    const sag = SIM.synVarsel(s, ratt, 3, 0.8);
    fel.varsel = { k: 'torka', t: hittad?.start ?? 0, c: 0.8, syn: 1 }; // synen gällde en annan motgång
    s.now = hittad?.start ?? s.now; SIM.stepMotgang(s);
    const vet = v.filter(q => q !== ratt && SIM.intryckOm(q, ratt.id, 'siare')).length, vetFel = v.filter(q => q !== fel && SIM.intryckOm(q, fel.id, 'siare')).length;
    return [
      [`en hård vinter kommer, och prästen ser den i synen (${hittad?.id ?? 'ingen'}, ${sag}, varslet minns synen: ${ratt.varsel?.syn ?? 'nej'})`, !!hittad && sag === 'hardVinter' && ratt.varsel?.syn === 1],
      [`när vintern kommer vet byns vuxna att ${ratt.name} är en siare (${vet} av ${v.length - 1})`, vet === v.length - 1],
      [`den vars syn gällde en torka blir ingen siare (${vetFel})`, vetFel === 0],
      [`intrycket har binamn (${SIM.BINAMN.siare.namn.map(n => n.join('/')).join(', ')})`, SIM.BINAMN.siare.namn.length === 4],
    ];
  },
};

SCENARIER.nyminister = {
  text: 'Steg 16.1.129: den som får ett ämbete blir stolt, och det står i krönikan under Styre och som en notis. Samma sak när byn röstar fram en förvaltare, när ledaren vid Envälde utser en minister och när någon får posten efter en provning',
  kor: () => {
    const fick = (s: SIM.State, q: SIM.Person, n0: number, nn0: number) => {
      const kron = (s.hist?.kronika ?? []).slice(n0).filter(k => k[2] === 'k_ambete' && SIM.kronikaKat(k[2]) === 'styre' && k[1].includes(q.name));
      const notis = JSON.stringify(s.notiser ?? {}).length > nn0 && JSON.stringify(s.notiser ?? {}).includes('ambete');
      return { tanke: SIM.harTanke(q, ['fickPost'], s.now), kron: kron.length > 0, notis, text: kron[0]?.[1] ?? '–' };
    };
    // omröstningen
    const s = SIM.cloneState(testBy(10)), v = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    const q = v[0]!; s.notiser = undefined;
    let n0 = s.hist?.kronika.length ?? 0;
    SIM.FRAGOR.minister.gor(s, { post: 'forvaltare', id: q.id, namn: q.name }, q);
    const rost = fick(s, q, n0, 2);
    // provningen
    const k = v[1]!; s.notiser = undefined; n0 = s.hist?.kronika.length ?? 0;
    SIM.FRAGOR.provning.gor(s, { post: 'forvaltare', id: q.id, namn: q.name, kand: k.id, kandNamn: k.name }, k);
    const prov = fick(s, k, n0, 2);
    // Envälde: ledaren utser
    const e = SIM.cloneState(testBy(10)); e.seder.v.rang = 1; e.notiser = undefined;
    const st = SIM.styreAv(e); st.ministrar = {};
    const n1 = e.hist?.kronika.length ?? 0;
    SIM.seOverMinistrar(e);
    const utsedd = Object.values(st.ministrar ?? {}).map(id => SIM.byId(e, id)).filter((x): x is SIM.Person => !!x);
    const env = utsedd[0] ? fick(e, utsedd[0], n1, 2) : undefined;
    // den nya ministern pratar om det (fickPost i NYSS): i tjugo samtal kommer lagarna upp
    const p = SIM.cloneState(testBy(10)), ny = SIM.living(p).find(x => SIM.ageOf(x, p.now) >= SIM.ALDER.vuxen)!, med = SIM.living(p).find(x => x !== ny)!;
    for (const x of [ny, med]) x.thoughts = [];
    SIM.tanke(ny, 'fickPost', p.now, { post: 'förvaltare' });
    const amnen = new Set<string>();
    for (let m = 0; m < 20; m++) { p.now += SIM.MIN; SIM.samtalBorjar(); SIM.samtalAmne(p, ny, med, 'småprat'); if (ny.prat) amnen.add(ny.prat.k); }
    return [
      [`byn röstar fram ${q.name} till förvaltare: tanken ${rost.tanke}, krönikan "${rost.text}", notisen ${rost.notis}`, rost.tanke && rost.kron && rost.notis],
      [`efter provningen får ${k.name} posten: tanken ${prov.tanke}, krönikan "${prov.text}", notisen ${prov.notis}`, prov.tanke && prov.kron && prov.notis],
      [`vid Envälde utser ledaren ${utsedd.map(x => x.name).join(', ') || 'ingen'}: tanken ${env?.tanke}, krönikan "${env?.text}", notisen ${env?.notis}`, !!env && env.tanke && env.kron && env.notis],
      [`den nya ministern pratar om lagarna (${[...amnen].join(' ')})`, amnen.has('lagar')],
    ];
  },
};

SCENARIER.pabudkronika = {
  text: 'Steg 16.1.130: ett påbud som byn ändrar står i krönikan under Styre och som en notis, som en ny lag. En by som röstar igenom ett påbud får raden i krönikan och notisen, och ett nedröstat påbud ger ingen',
  kor: () => {
    const utfall: { k: string; v: number; gick: boolean; rad?: string; notis: boolean }[] = [];
    ut: for (const k of Object.keys(SIM.PABUD)) for (const v of [1, -1]) {
      const s = SIM.cloneState(testBy(10)); s.notiser = undefined;
      const fraga = SIM.PABUD_FRAGOR.find(f => f.tal.includes(k as SIM.Pabud));
      if (!fraga || fraga.tal.length > 1 || (v < 0 && SIM.pabudMin(SIM.PABUD[k as SIM.Pabud]) === 0)) continue;
      const fram = SIM.living(s).find(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen)!, n0 = s.hist?.kronika.length ?? 0;
      SIM.rostaOm(s, { f: 'pabud', d: { k: fraga.id, [k]: v }, fram: fram.id });
      const r = SIM.styreAv(s).roster?.at(-1), nya = (s.hist?.kronika ?? []).slice(n0).filter(x => (x[2] === 'k_pabudAndrat' || x[2] === 'k_pabudHavt') && SIM.kronikaKat(x[2]) === 'styre');
      utfall.push({ k, v, gick: !!r?.gick, rad: nya[0]?.[1], notis: JSON.stringify(s.notiser ?? {}).includes('pabud') });
      if (utfall.some(u => u.gick) && utfall.some(u => !u.gick) && utfall.length >= 4) break ut;
    }
    const ja = utfall.filter(u => u.gick), nej = utfall.filter(u => !u.gick);
    return [
      [`påbud som gick igenom står i krönikan och som notis (${ja.map(u => `${u.k}: "${u.rad}"`).join('; ')})`, ja.length > 0 && ja.every(u => !!u.rad && u.notis)],
      [`nedröstade påbud ger ingen rad (${nej.map(u => u.k).join(', ') || 'inget nedröstat'})`, nej.length > 0 && nej.every(u => !u.rad && !u.notis)],
    ];
  },
};

SCENARIER.hirdvanner = {
  text: 'Steg 16.1.132: de som tränar ihop eller har svurit samma hersir trohet kommer varandra lite närmare, och relationens text säger det. Två som tränar vid dockan bredvid varandra i flera pass står närmare varandra än två som tränar ensamma, och två hirdmän med samma hersir har raden i relationens text',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s, 10);
    while (SIM.living(s).filter(x => SIM.ageOf(x, s.now) >= SIM.ALDER.vuxen).length < 4) nyInvanare(s, 'm', 30);
    const docka = medBank(s, 'docka');
    const [a, b, c, d] = SIM.living(s).filter(x => SIM.ageOf(x, s.now) >= SIM.ALDER.vuxen);
    const op = (x: SIM.Person, y: SIM.Person) => SIM.getRel(s, x, y).op;
    const [ab0, cd0] = [op(a!, b!), op(c!, d!)];
    a!.x = b!.x = docka.x; a!.y = docka.y; b!.y = docka.y + 1; // bredvid varandra vid dockan
    c!.x = 3; c!.y = 3; d!.x = SIM.W - 4; d!.y = SIM.W - 4; // långt från varandra
    // sex pass: a och c blir klara först, medan b och d fortfarande tränar (den som blir klar sist har ingen kvar som tränar)
    for (let i = 0; i < 6; i++) for (const p of [a!, c!]) {
      for (const q of [a!, b!, c!, d!]) { q.task = { act: 'trana', ref: docka.id, until: s.now, prog: 0.6 } as SIM.Task; q.tranaPass = { h: 1, r: 0, sk: 'narstrid', f: 1 }; }
      SIM.tranaKlar(s, p);
    }
    const ihop = op(a!, b!) - ab0, ensam = op(c!, d!) - cd0, text = SIM.relationText(s, a!, b!, SIM.getRel(s, a!, b!)).join(' ');
    // två hirdmän med samma hersir
    const h = SIM.createState(8, START); klockan(h, 21); tandEld(h); SIM.setAmount(h, 'ved', 200);
    for (let i = 0; i < 8; i++) nyInvanare(h, i % 2 ? 'k' : 'm', 24 + i * 3);
    SIM.setAmount(h, 'torrkott', 9000); SIM.changed(h);
    const vuxna = SIM.living(h).filter(p => SIM.ageOf(p, h.now) >= SIM.ALDER.vuxen).sort((x, y) => x.id - y.id);
    const st = (h.styre ??= {} as NonNullable<SIM.State['styre']>);
    st.ledare = vuxna[1]!.id; st.ministrar = { hersir: vuxna[0]!.id }; st.pabud = { ...(st.pabud ?? {}), hird: 1 } as NonNullable<SIM.State['styre']>['pabud'];
    for (const p of vuxna) { p.hunger = 0.9; p.habit = {}; }
    SIM.hirdDygn(h);
    const [m1, m2] = SIM.hirdmannen(h), edText = m1 && m2 ? SIM.relationText(h, m1, m2, SIM.getRel(h, m1, m2)).join(' ') : '';
    return [
      [`två som tränar bredvid varandra i sex pass kommer närmare (${ihop.toFixed(1)}) än två som tränar ensamma (${ensam.toFixed(1)})`, ihop > ensam && ihop >= 2.5],
      [`relationens text säger det: "${text}"`, /tränat ihop sex gånger/.test(text)],
      [`två hirdmän med samma hersir (${SIM.hirdmannen(h).length} i hirden): "${edText}"`, /svurit samma ed/.test(edText)],
    ];
  },
};

SCENARIER.hirdbarn = {
  text: 'Steg 16.1.133: barn som ofta ser hirden träna, eller ser någon gå bärsärkagång, formas av det: de blir modigare eller räddare, och det drar åt seden Fejd. Ett barn som i många timmar är nära träningsdockan får upplevelsen och drar åt Fejd, och ett barn som ser en bärsärk i strid får sagBarsark',
  kor: () => {
    // nära träningen
    const s = SIM.createState(5, START);
    const barn = nyInvanare(s, 'k', SIM.UPPV.fran + 2), kamp = SIM.living(s).find(q => q !== barn && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    for (const q of SIM.living(s)) if (q !== barn && q !== kamp) { q.x = barn.x + 20; q.task = undefined; }
    const fejd0 = SIM.drarSed(s, barn, 'fejd');
    let timmar = 0;
    for (; timmar < 5000 && !barn.upp?.some(u => u.k === 'hirden'); timmar++) { kamp.x = barn.x + 2; kamp.y = barn.y; kamp.task = { act: 'trana', phase: 'do', tx: kamp.x, ty: kamp.y, until: s.now + SIM.HOUR, carry: 0, why: 'prov' } as SIM.Task; SIM.stepUppvaxt(s); }
    const u = barn.upp?.find(x => x.k === 'hirden'), fejd1 = SIM.drarSed(s, barn, 'fejd');
    // en bärsärk i strid, med barn som ser på (chansen är hälften per barn)
    let sag = 0, sett = 0;
    for (let f = 0; f < 4 && !sag; f++) {
      const b = SIM.createState(6 + f, START);
      const vuxna = SIM.living(b).filter(q => SIM.ageOf(q, b.now) >= SIM.ALDER.vuxen), p = vuxna[0]!, q = vuxna[1]!;
      const barnen = [0, 1, 2].map(i => nyInvanare(b, i % 2 ? 'k' : 'm', SIM.UPPV.fran + 2 + i));
      const mot = SIM.personKampe(b, q, 2, 1, 8, 5);
      p.syn = 1; const st = SIM.nyStrid({ avsikt: 'skada', w: 12, h: 10, kampar: [SIM.personKampe(b, p, 1, 0, 3, 5), mot] }, 3); const k = st.kampar[0]!; k.traffar = 2;
      for (const o of barnen) { o.x = p.x + 1; o.y = p.y; o.task = undefined; }
      SIM.efterStrid(b, st, k, p, [q], [], () => undefined, false, 0);
      sett += barnen.length; sag += barnen.filter(o => o.upp?.some(x => x.k === 'sagBarsark' && x.om === p.name)).length;
    }
    return [
      [`barnet nära träningen fick upplevelsen efter ${timmar} timmar (${u ? SIM.upplevelseText(u) : 'ingen'}, ${JSON.stringify(u?.e ?? {})})`, !!u && (u.e.mod ?? 0) !== 0],
      [`och drar mer åt Fejd (${fejd0.toFixed(2)} → ${fejd1.toFixed(2)})`, fejd1 > fejd0],
      [`barn som ser en bärsärk i strid får sagBarsark (${sag} av ${sett})`, sag > 0],
    ];
  },
};

SCENARIER.banerskam = {
  text: 'Steg 16.1.135: skammen över ett förlorat baner kan driva byn mot hämnd: den blir en upplevelse som drar seden Krig åt Krig. En by vars baner tas har efter några dygn rört sig mot Krig mer än samma by där banret inte togs',
  kor: () => {
    const by = (tas: boolean) => {
      const s = SIM.cloneState(testBy(10)), vl = s.varld!;
      s.ting = (s.ting ?? []).filter(t => t.k !== 'baner'); delete s.flagga; delete s.banerForlust;
      const rad = (vl.rader ?? []).find(r => r.nr !== vl.huvud && SIM.lever(vl, r));
      const eget = SIM.newTing(s, 'baner', 1, SIM.BYN); eget.flagga = SIM.flaggaNu(s); s.flagga = eget.flagga;
      SIM.oppnaSed(s, 'krig'); // vågskålen Krig är öppen, så att byns sed kan röra sig
      for (let i = 0; i < 8; i++) nyInvanare(s, i % 2 ? 'k' : 'm', 22 + i * 2); // fler vuxna: var och en minns det med chansen hälften
      const k0 = s.seder.v.krig ?? 0;
      if (tas) { s.ting = s.ting!.filter(t => t !== eget); SIM.banerTaget(s, eget, rad?.nr); }
      const minns = SIM.living(s).filter(p => p.upp?.some(u => u.k === 'banerTaget')).length, mal = SIM.sederTarget(s).krig;
      s.seder.at = s.now; s.now += 2 * SIM.DAY; SIM.stepSeder(s); // bara sederna räknas fram två dygn: resten av byns slump skulle dölja skillnaden
      return { flytt: (s.seder.v.krig ?? 0) - k0, mal, minns, n: SIM.living(s).length };
    };
    const med = by(true), utan = by(false);
    return [
      [`när banret tas minns ungefär hälften det som en upplevelse (${med.minns} av ${med.n})`, med.minns > 0],
      [`det byns sed drar mot ligger närmare Krig (${med.mal.toFixed(3)} mot ${utan.mal.toFixed(3)})`, med.mal > utan.mal],
      [`efter två dygn (två år i spelet) har byn rört sig mer mot Krig (${med.flytt.toFixed(3)} mot ${utan.flytt.toFixed(3)})`, med.flytt > utan.flytt],
    ];
  },
};

SCENARIER.byandel = {
  text: 'Steg 16.1.138: byns del av det man skaffar märks ända tills skatten kommer. En by med en rikedom kring 900 och utan skattelag ger byn en del av det den samlar, och med skattelagen ger den inget',
  kor: () => {
    const s = SIM.cloneState(testBy(10, b => SIM.rikedom(b) >= 600 && SIM.rikedom(b) <= 1200 && !SIM.lagGaller(b, 'skatt')));
    const st = SIM.styreAv(s), p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    st.lagar = (st.lagar ?? []).filter(x => x.id !== 'skatt');
    s.seder.v.gemenskap = 0; // utan sedens tillägg: bara rikedomen räknas
    SIM.stepDelning(s); const utan = s.delning!.andel, egenUtan = SIM.egenGrans(s, p);
    st.lagar.push({ id: 'skatt', t: s.now, straff: SIM.LAGAR.skatt.straff, av: p.id, om: '' });
    SIM.stepDelning(s); const med = s.delning!.andel, egenMed = SIM.egenGrans(s, p);
    return [
      [`utan skattelag går en del av det man skaffar till byn (andelen ${utan.toFixed(2)} vid rikedomen ${SIM.rikedom(s).toFixed(0)}), och var och en behåller mindre själv (${egenUtan.toFixed(1)})`, utan >= 0.3 && egenUtan < egenMed],
      [`med skattelagen ger byn inget (andelen ${med.toFixed(2)}), och var och en behåller allt (${egenMed.toFixed(1)})`, med === 0],
    ];
  },
};

SCENARIER.grannbesok = {
  lang: true,
  text: 'Steg 16.1.141: den som vill umgås på natten kan gå hem till en vän och sitta i vännens hus, så att natten sprids över byns hus och inte bara elden. En natt i en by med tre familjehus, där en vän sitter vaken vid härden i vart och ett av husen: någon går dit och samtalar med hen, ingen går till en vän som sover, och vid lägerelden står färre än i samma by där vännerna är lika vakna men upptagna, så att ingen går på besök. Det sista räknas i valet: samma stund på natten väljer de andra vuxna i 200 omgångar, friska och utan behov, och de som går hem till en vän jämförs med vad samma person väljer i samma omgång när vännerna är upptagna',
  kor: () => {
    const rumAv = (s: SIM.State, p: SIM.Person) => { const b = SIM.bedFor(s, p); return b && SIM.roomAt(s, b.x, b.y); };
    const vuxna = (s: SIM.State) => SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    const by = testBy(5, b => new Set(vuxna(b).map(p => rumAv(b, p)).filter(Boolean)).size >= 3);
    const natt = (vaken: boolean, n: number) => {
      const s = SIM.cloneState(by); klockan(s, 22); s.now += n * 7 * SIM.MIN; // fyra nätter med olika slump tandEld(s); SIM.setAmount(s, 'ved', 200);
      // en vän i varje hus sitter vaken vid härden, eller sover i sin bädd, hela natten
      const vanner: SIM.Person[] = [];
      for (const p of vuxna(s).sort((a, b) => a.id - b.id)) if (rumAv(s, p) && !vanner.some(v => rumAv(s, v) === rumAv(s, p))) vanner.push(p);
      const sitt = (t: SIM.State, q: SIM.Person) => { const b = SIM.bedFor(t, q)!; q.x = b.x; q.y = b.y; q.task = { act: vaken ? 'vila' : 'sova', phase: 'do', tx: q.x, ty: q.y, until: t.now + SIM.HOUR, carry: 0, why: vaken ? 'Sitter vaken vid härden' : 'Sover', paus: vaken ? true : undefined, dark: true }; };
      for (const q of vanner) sitt(s, q);
      let slag = 0, hos = 0, gast: SIM.Person | undefined, ihop = false;
      kor(s, 7, t => {
        slag++;
        for (const q of vanner) if (!(q.task?.act === 'samtal' && q.task.med !== undefined) && (q.task?.act !== (vaken ? 'vila' : 'sova') || q.task.until < t.now + 10 * SIM.MIN)) sitt(t, q); // vännen sitter kvar (eller sover, steg 16.3.125: den som vilar är vaken) hela natten
        for (const p of SIM.living(t)) {
          const q = p.task?.act === 'besok' ? vanner.find(v => v.id === p.task!.ref) : undefined;
          if (q) { gast ??= p; hos++; if (p.task!.med === q.id && q.task?.med === p.id && q.task.act === 'samtal') ihop = true; }
        }
      });
      return { hos: hos / slag, gast, ihop, namn: vanner.map(q => q.name).join(', ') };
    };
    // valet samma stund: hur många av de andra vuxna som väljer en plats ute vid elden, och hur många som går hem till en vän
    // varje omgång är en egen kopia av byn med en egen slumpföljd, samma i båda fallen, så att besöket är den enda skillnaden
    const valet = (besok: boolean) => {
      const N = 200, eld: number[] = [], val: { hos: boolean; hemma: boolean; eld: boolean }[] = []; let av = 0; // eld: så många vid elden i varje omgång, val: vad var och en valde
      for (let n = 0; n < N; n++) {
        const fore = val.length;
        const s = SIM.cloneState(by); klockan(s, 23); tandEld(s); s.seed += 1000 + n;
        for (const p of SIM.living(s)) { p.hunger = p.torst = p.rest = p.toa = p.warm = 1; p.social = 0.5; p.skador = p.pregnantSince = p.task = p.rngs = undefined; } // friska och utan behov
        const vanner: SIM.Person[] = [];
        for (const p of vuxna(s).sort((a, b) => a.id - b.id)) if (rumAv(s, p) && !vanner.some(v => rumAv(s, v) === rumAv(s, p))) vanner.push(p);
        for (const q of vanner) { const b = SIM.bedFor(s, q)!; q.x = b.x; q.y = b.y; q.task = { act: 'vila', phase: 'do', tx: q.x, ty: q.y, until: s.now + SIM.HOUR, carry: 0, why: 'Sitter vaken vid härden', paus: true, dark: true, med: besok ? undefined : -1 }; } // med -1: upptagen
        const e = SIM.eldXY(s, s.fire), andra = vuxna(s).filter(p => !vanner.includes(p)); av = andra.length;
        for (const p of andra) { valjIProvet(s, p); const t = p.task!, hos = t.act === 'besok'; const van = hos ? vanner.find(v => v.id === t.ref) : undefined; val.push({ hos, hemma: !!van && !!rumAv(s, van) && SIM.roomAt(s, t.tx, t.ty) === rumAv(s, van), eld: t.act !== 'vakt' && !SIM.roomAt(s, t.tx, t.ty) && Math.hypot(t.tx - e.x, t.ty - e.y) < 8 }); }
        eld.push(val.slice(fore).filter(v => v.eld).length);
      }
      return { eld, val, av };
    };
    const sum = (vaken: boolean) => { const r = [0, 1, 2, 3].map(n => natt(vaken, n)); return { ...r[0]!, gast: r.find(x => x.gast)?.gast, ihop: r.some(x => x.ihop), hos: r.reduce((a, x) => a + x.hos, 0) / 4 }; };
    const med = sum(true), utan = sum(false), valMed = valet(true), valUtan = valet(false), snitt = (l: number[]) => l.reduce((a, n) => a + n, 0) / l.length;
    // besökarna, och hur många av dem som i samma omgång väljer en plats vid elden när vännerna är upptagna: det är de som saknas vid elden.
    // Att de andra också drar om (besöket är en rad till i lotteriet) är slump åt båda hållen, större än hela skillnaden: 0,5 per omgång mot 0,05
    const gaster = valMed.val.flatMap((v, i) => v.hos ? [valUtan.val[i]!] : []), franElden = gaster.filter(v => v.eld).length;
    const iHuset = valMed.val.filter(v => v.hemma).length; // gästens plats är i vännens rum
    const skillnad = valMed.eld.map((n, i) => n - valUtan.eld[i]!), mer = snitt(skillnad), osaker = Math.sqrt(snitt(skillnad.map(d => (d - mer) ** 2)) / skillnad.length);
    return [
      [`någon går hem till en av ${med.namn}, som sitter vakna i sina hus (${med.gast?.name ?? 'ingen'}; i snitt ${med.hos.toFixed(2)} gäster åt gången)`, !!med.gast],
      [`vännen och gästen samtalar (med på båda)`, med.ihop],
      [`ingen går till ${utan.namn} när de sover (${utan.gast?.name ?? 'ingen'})`, !utan.gast],
      [`${gaster.length} går hem till en vän i ${valMed.eld.length} omgångar (${iHuset} har platsen i vännens rum, alla ska ha det), och minst var femte av dem (${franElden}) väljer en plats vid lägerelden när vännerna är upptagna`, gaster.length > 0 && iHuset === gaster.length && franElden >= gaster.length / 5],
      [`av ${valMed.av} vuxna väljer ${snitt(valMed.eld).toFixed(3)} en plats vid lägerelden när vännerna är lediga, inte fler än när de är upptagna (${snitt(valUtan.eld).toFixed(3)}, slumpen ${osaker.toFixed(3)} och högst två gånger den)`, mer <= 2 * osaker],
    ];
  },
};

SCENARIER.fackelplats = {
  text: 'Steg 16.1.142: byn vill ha en uppsatt fackla där det är mörkt inom byn, inte ett antal per invånare. Av två byar med lika många invånare vill den med dubbelt så stort område ha fler facklor, och en by där lägerelden lyser upp hela området sätter bara upp facklor där folk ofta går i mörker',
  kor: () => {
    const by = (ytter: number[][]) => {
      const s = SIM.createState(6, START); klockan(s, 23); tandEld(s);
      const e = SIM.eldXY(s, s.fire);
      for (const [dx, dy] of ytter) SIM.zonesOf(s).push({ x: Math.round(e.x + dx!), y: Math.round(e.y + dy!), w: 2, h: 2, namn: 'Ytterlagret', prio: 2 });
      SIM.touch(s);
      return { s, n: SIM.omrade(s).n, platser: SIM.morkaPlatser(s).length, mal: SIM.REDSKAPMAL.fackla!(s), e };
    };
    const liten = by([[24, 0], [-24, 0]]), stor = by([[24, 0], [-24, 0], [0, 24], [0, -24], [24, 24], [-24, -24], [24, -24], [-24, 24]]);
    const ljus = by([]), utan = SIM.morkStalle(ljus.s);
    // där folk ofta går i mörker inom byn: en plats med många vakna timmar
    const x = Math.round(ljus.e.x) + 4, y = Math.round(ljus.e.y) + 4; ljus.s.morkPlats = { [y * SIM.W + x]: 20 };
    const dar = SIM.morkStalle(ljus.s);
    return [
      [`området är dubbelt så stort (${stor.n} rutor mot ${liten.n})`, stor.n >= 2 * liten.n],
      [`den större byn vill ha fler facklor (${stor.platser} mörka platser, förrådsmålet ${stor.mal}) än den mindre (${liten.platser}, ${liten.mal})`, stor.platser > liten.platser && stor.mal > liten.mal],
      [`där elden lyser upp hela området (${ljus.n} rutor) saknas inga facklor (${ljus.platser}, förrådsmålet ${ljus.mal}) och ingen plats väljs (${utan ? 'en plats' : 'ingen'})`, ljus.platser === 0 && ljus.mal === 1 && !utan],
      [`där folk ofta går i mörker sätts en fackla upp (${dar ? `${dar.x},${dar.y}` : 'ingen'})`, !!dar && dar.x === x && dar.y === y],
    ];
  },
};

// kubbarna runt elden (steg 16.1.139): n av de tio vid elden samtalar varje timme i två dygn (48 timmar), och de andra sover
// långt bort. Var och en väljer platsen som i spelet (spotFor: ringen runt elden, och en ledig sittplats nära). En vuxen med
// yxa och virke bygger en kubbe när projektet kubbe går att göra (kan och uppgift som i projektvalet). fore = kubbarna från början
function kubbBy(n: number, fore: { dx: number; dy: number }[] = []) {
  const { s, folk } = tioVidElden(1), e = SIM.eldXY(s, s.fire), f = { kyla: false, gras: 0 };
  for (const d of fore) (s.stationer ??= []).push({ id: (s.nextStation = (s.nextStation ?? 0) + 1), k: 'kubbe', x: e.x + d.dx, y: e.y + d.dy, kvar: 0, klar: s.now } as SIM.Station);
  s.byggV = (s.byggV ?? 0) + 1;
  const prata = folk.slice(0, n), bort = folk.slice(n), b = folk[0];
  SIM.addTool(s, 'yxa', b).hos = b.id;
  const staende: number[] = [];
  let byggda = 0;
  for (let h = 0; h < 48; h++) {
    s.now += HOUR;
    for (const q of bort) { q.x = e.x + 40.5; q.y = e.y + 0.5; q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: s.now + HOUR, carry: 0 } as SIM.Task; }
    for (const q of prata) { q.task = undefined; const u = SIM.spotFor(s, 'samtal', q); q.x = u.x; q.y = u.y; q.task = { act: 'samtal', phase: 'do', tx: u.x, ty: u.y, until: s.now + HOUR, carry: 0 } as SIM.Task; }
    staende.push(prata.filter(q => !SIM.sittAt(s, q.x, q.y)).length);
    SIM.facklorTimme(s, 1); // ljusets timme: timmarna vid elden räknas
    SIM.setAmount(s, 'virke', 5);
    const u = SIM.PROJEKT.kubbe.kan(s, b, f) ? SIM.PROJEKT.kubbe.uppgift(s, b) : undefined;
    if (u?.spot) {
      const tk = { act: 'station', tool: 'kubbe', phase: 'do', tx: u.spot.x, ty: u.spot.y, until: s.now, carry: 0 } as SIM.Task;
      SIM.startStation(s, b, tk);
      const t = SIM.stationById(s, tk.ref);
      if (t) { t.kvar = 0; SIM.finishStation(s, b, tk); byggda++; }
    }
  }
  const kubbar = SIM.stationerOf(s).filter(t => t.k === 'kubbe' && SIM.isKlar(t));
  const medel = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  return { s, e, kubbar, byggda, forst: staende[0], sist: medel(staende.slice(-8)), sitter: prata.filter(q => SIM.sittAt(s, q.x, q.y)).length };
}
SCENARIER.kubbar = {
  text: 'Steg 16.1.139: byn gör sittplatser runt elden efter hur många som brukar stå där. En by där tio samtalar vid elden varje timme bygger kubbar runt elden inom två dygn (två år i spelet), och efteråt står färre vid elden; en by där två sitter vid elden och båda har en plats bygger ingen',
  kor: () => {
    const tio = kubbBy(10), tva = kubbBy(2, [{ dx: 2, dy: 0 }, { dx: -2, dy: 0 }, { dx: 0, dy: 2 }, { dx: 0, dy: -2 }]);
    const runt = tio.kubbar.every(t => Math.hypot(t.x - tio.e.x, t.y - tio.e.y) <= SIM.KUBBE.vid + 1);
    const k0 = tio.kubbar[0], sitt = !!k0 && SIM.sittAt(tio.s, k0.x + 0.5, k0.y + 0.5);
    return [
      [`tio som samtalar vid elden: byn byggde ${tio.byggda} kubbar på två dygn, alla runt elden`, tio.byggda >= 1 && runt],
      [`före kubbarna stod ${tio.forst} av tio vid elden, de sista åtta timmarna i snitt ${tio.sist.toFixed(1)}`, tio.sist < tio.forst],
      [`kubben är en sittplats (${sitt})`, sitt],
      [`två som samtalar och båda har en plats (${tva.sitter} sitter, i snitt ${tva.sist.toFixed(1)} står): byn byggde ${tva.byggda} kubbar`, tva.byggda === 0 && tva.sitter === 2],
    ];
  },
};

SCENARIER.notisover = {
  text: 'Steg 16.1.147: en notis om en fara som är över står bland de vanliga notiserna med tillägget "(över)" och står kvar som historia. En blödningsnotis står först medan personen blöder, och när blödningen stoppats står den bland de vanliga med "(över)"',
  kor: () => {
    const s = SIM.createState(4, START); klockan(s, 10);
    const [p, q] = SIM.living(s).filter(x => SIM.ageOf(x, s.now) >= SIM.ALDER.vuxen);
    p!.skador = [{ d: 'armV', k: 'skarsar', g: 0.5, b: 1 }];
    SIM.notis(s, 'blodning', `${p!.name} förblöder om två veckor om ingen hjälper.`, [p!.id]);
    s.now += SIM.MIN; SIM.notis(s, 'fodd', `${q!.name} fick ett barn.`, [q!.id]); // vikt 2, senare
    const forst = SIM.notiserNu(s)[0]?.id, blod = SIM.blodning(p!);
    utanWebblasare(); setByn(s); notisKlick('visa');
    const html1 = notisHtml();
    p!.skador = []; // blödningen är stoppad
    const ordning = SIM.notiserNu(s).map(n => n.id), b = SIM.notiserNu(s).find(n => n.id === 'blodning')!;
    notisVal.nr = b.nr; const html2 = notisHtml();
    return [
      [`medan ${p!.name} blöder (${blod.toFixed(2)} per timme) står blödningsnotisen först (${forst})`, blod > 0 && forst === 'blodning' && !html1.includes('(över)')],
      [`när blödningen stoppats står den efter den vanliga notisen (${ordning.join(', ')})`, ordning[0] === 'fodd' && ordning.includes('blodning')],
      [`rubriken säger "(över)"`, html2.includes('Förblöder (över)')],
    ];
  },
};

SCENARIER.myrolycka = {
  env: { BALANS: 'gift.chans=0' }, // hon gifter sig inte bort till en grannby under timmarna i myren: att lämna byn är ingen död
  text: 'Steg 16.1.149: olyckor vid milan och i myren. Den som gräver torv med hög risk kan sjunka och dö, och krönikan säger "när hon grävde torv i myren"; den som kolar kan bränna sig',
  kor: () => {
    const task = (act: SIM.Act): SIM.Task => ({ act, phase: 'do', tx: 0, ty: 0, until: Infinity, carry: 0, why: '' });
    // myren: risken hög, samma person timme för timme tills hon sjunker (ett öppet benbrott ger också ett skärsår); skadorna och
    // minnet av smärtan tas bort mellan timmarna, så att hon inte lämnar byn för olyckorna innan hon sjunker
    const s = SIM.createState(4, START); klockan(s, 10);
    const p = nyInvanare(s, 'k', 30), r0 = SIM.OLYCKOR.torv!.risk;
    let dog = false, skador = new Set<string>();
    try {
      SIM.OLYCKOR.torv!.risk = 2;
      for (let i = 0; i < 400 && !dog; i++) {
        p.task = task('torv');
        kor(s, 1, () => { if (p.task?.act !== 'torv' && SIM.alive(p)) p.task = task('torv'); });
        for (const w of p.skador ?? []) skador.add(`${w.k} i ${w.d}`);
        if (!SIM.alive(p)) dog = true; else if (p.skador?.length) { p.skador = undefined; p.blod = 1; p.thoughts = []; }
      }
    } finally { SIM.OLYCKOR.torv!.risk = r0; }
    const kron = (s.hist?.kronika ?? []).filter(k => k[2] === 'k_dog' && k[1].includes(p.name)).pop()?.[1] ?? '', logg = '';
    // milan: den som kolar bränner sig
    const m = SIM.createState(4, START), q = SIM.living(m).find(x => SIM.ageOf(x, m.now) >= SIM.ALDER.vuxen)!;
    let brand: string | undefined;
    for (let h = 0; h < 20000 && !brand; h++) { q.task = task('kola'); SIM.halsaSteg(m, q, 3600); brand = q.skador?.[0]?.k; q.skador = undefined; }
    return [
      [`den som gräver torv sjunker i myren (${[...skador].join(', ') || 'inga skador'})`, [...skador].some(x => /kalltvatten|benbrott/.test(x)) && [...skador].every(x => !/kalltvatten|benbrott/.test(x) || /kalltvatten i lungor|benbrott i ben/.test(x))],
      [`och kan dö (${dog ? p.cause : 'lever'}); krönikan eller loggen säger "när hon grävde torv i myren" (${kron || logg})`, dog && /när hon grävde torv i myren/.test(kron + logg)],
      [`den som kolar bränner sig (${brand ?? 'ingen skada'})`, brand === 'brannskada'],
    ];
  },
};

SCENARIER.rovarrymmer = {
  lang: true,
  env: { BALANS: 'fangelse.bryt=-100' }, // stor vilja att komma ut
  text: 'Steg 16.1.150: en rövare som tagits till fånga kan slå sönder fängelsets dörr och komma ut, som en dömd bybo. I ett fängelse utan vakt slår hen sönder dörren efter 20 minuter, larmet rymning går och hen lämnar byn; med en vakt vid dörren stoppas hen som förut. Steg 16.3.180: den som slåss väljer inget nytt förrän striden är slut, och fången som gett upp mot vakten sitter kvar på sin plats FANG.fangenMin innan hen väljer igen, så hen startar högst 5 slagsmål på 2 timmar och är aldrig med i två strider samtidigt',
  kor: () => {
    const fall = (vakt: boolean) => {
      const s = SIM.createState(6, START); klockan(s, 10); medHus(s);
      const h = SIM.housesOf(s)[0]; h.fn = 'fangelse'; const d = SIM.fangelseDorr(s, h)!; d.dorr = 'tradorr'; SIM.touch(s);
      const z = SIM.zoneOf(s)!, f = rovarGang(s, 1, { x: z.x + z.w / 2 + 6, y: z.y + z.h / 2 });
      const r = SIM.gastAv(s, f.folk[0])!; SIM.geUpp(s, r);
      SIM.satt(s, r, h, 'Tagen i scenariot'); r.gast!.tagen = s.now;
      if (s.rovare && !s.rovare.folk.length) s.rovare = undefined;
      const v = SIM.living(s).find(q => !q.gast && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
      const hall = () => { if (!vakt) { for (const q of s.people) if (q.task?.act === 'fangvakt') q.task = undefined; } else if (SIM.alive(v)) { v.x = d.x + 0.5; v.y = d.y + 1.5; v.task = { act: 'fangvakt', phase: 'do', tx: v.x, ty: v.y, until: s.now + SIM.HOUR, carry: 0, why: '' } as SIM.Task; } };
      const rym: number[] = [];
      // steg 16.3.180: hur många strider fången är med i på en gång, mätt varje slag, och uppgiften efter varje strid där hen gav upp eller vakten vann
      let mest = 0, efter = 0, fel = 0, forra: SIM.KartStrid[] = [];
      hall();
      korTills(s, () => !r.fange, 2 * 3600, () => {
        hall(); if (r.task?.act === 'rymma' && rym[rym.length - 1] !== r.task.until) rym.push(r.task.until);
        const nu = SIM.kartStrider(s).filter(g => g.st.kampar.some(k => k.pid === r.id));
        mest = Math.max(mest, nu.length);
        for (const g of forra) if (!nu.includes(g) && r.fange && r.died === undefined && (g.st.slut?.vinnare === 0 || g.st.kampar.find(k => k.pid === r.id)?.lage === 'ger')) { efter++; if (r.task?.act !== 'fangen') fel++; }
        forra = nu;
      });
      const stopp = s.stat?.fangelse_stoppad ?? 0; // slagsmålen på de 2 timmarna
      const ute = korTills(s, () => !s.people.includes(r), 3 * 3600) < 3 * 3600;
      return { s, r, d, rym, ute, mest, efter, fel, stopp };
    };
    const a = fall(false), b = fall(true);
    return [
      [`utan vakt slår rövaren sönder dörren (${a.rym.length} rymningar, stoppad ${a.s.stat?.fangelse_stoppad ?? 0} gånger, dörren ${a.d.dorr ?? 'sönder'})`, !a.r.fange && !a.d.dorr && a.rym.length === 1 && (a.s.stat?.rymning ?? 0) >= 1],
      [`och lämnar byn`, a.ute],
      [`med en vakt vid dörren stoppas hen (${b.s.stat?.fangelse_stoppad ?? 0} gånger) och dörren står kvar`, (b.s.stat?.fangelse_stoppad ?? 0) >= 1 && !!b.d.dorr && !(b.s.stat?.rymning)],
      [`steg 16.3.180: fången startar minst ett och högst ${2 * 60 / SIM.FANG.fangenMin + 1} slagsmål på 2 timmar (${b.stopp})`, b.stopp >= 1 && b.stopp <= 2 * 60 / SIM.FANG.fangenMin + 1],
      [`fången är aldrig med i mer än en strid åt gången (som mest ${b.mest})`, b.mest === 1],
      [`efter varje strid där fången gav upp eller vakten vann har hen uppgiften fangen (${b.efter - b.fel} av ${b.efter})`, b.efter >= 1 && b.fel === 0],
    ];
  },
};

SCENARIER.fangnatt = {
  env: { BALANS: 'fangelse.bryt=100' }, // fången bryter sig inte ut: rymningen prövas i rovarrymmer och fangelse
  text: 'Steg 16.1.151: fångens uppgift i fängelset varar sin tid också på natten. En dömd i fängelset en hel natt får högst en ny uppgift per FANG.fangenMin och ingen när natten börjar',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s, 18); medHus(s);
    const h = SIM.housesOf(s)[0]; h.fn = 'fangelse'; SIM.fangelseDorr(s, h)!.dorr = 'tradorr'; SIM.touch(s);
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    SIM.satt(s, p, h, 'Dömd i scenariot', s.now + 3 * SIM.DAY);
    const sett = new Set<SIM.Task>(), byten: number[] = [];
    let vidNatt: SIM.Task | undefined, efterNatt: SIM.Task | undefined;
    const timmar = 14, t0 = s.now, natt = t0 + SIM.HOUR; // klockan 19 blir det mörkt
    kor(s, timmar, () => {
      p.hunger = p.torst = p.toa = p.rest = 1; // inga farliga behov: bara natten
      if (p.task && !sett.has(p.task)) { sett.add(p.task); byten.push(p.task.act === 'fangen' ? p.task.until - SIM.FANG.fangenMin * SIM.MIN : s.now); }
      if (s.now < natt) vidNatt = p.task; else if (s.now < natt + 5 * SIM.MIN && !efterNatt) efterNatt = p.task;
    });
    const tak = Math.ceil(timmar * 60 / SIM.FANG.fangenMin) + 2, tatast = Math.min(...byten.slice(1).map((t, i) => t - byten[i]!));
    return [
      [`hen sitter kvar (${p.fange ? 'inne' : 'ute'}) och får ${byten.length} uppgifter på ${timmar} timmar (högst ${tak})`, !!p.fange && byten.length <= tak],
      [`aldrig två uppgifter tätare än FANG.fangenMin (tätast ${Math.round(tatast / SIM.MIN)} min)`, tatast >= SIM.FANG.fangenMin * SIM.MIN - 1],
      [`ingen ny uppgift när natten börjar`, !!vidNatt && vidNatt === efterNatt || !!vidNatt && vidNatt.until <= natt + 1],
    ];
  },
};

SCENARIER.fangefoder = {
  text: 'Steg 16.1.152: den som sitter i fängelset och ska föda barn föder där inne. En dömd som föder barn under straffet ligger kvar i fängelsehuset hela förlossningen, och barnet föds där',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s, 10); medHus(s);
    const h = SIM.housesOf(s)[0]; h.fn = 'fangelse'; SIM.fangelseDorr(s, h)!.dorr = 'tradorr'; SIM.touch(s);
    const m = SIM.living(s).find(q => q.sex === 'k' && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    SIM.satt(s, m, h, 'Dömd i scenariot', s.now + 3 * SIM.DAY);
    m.pregnantSince = s.now - 400 * SIM.DAY; m.pregnantBy = m.partner;
    const inne = () => SIM.roomAt(s, Math.floor(m.x), Math.floor(m.y))?.hus === h.id;
    SIM.borjaForlossning(s, m);
    const n0 = s.people.length;
    let ute = 0, slag = 0;
    korTills(s, () => !m.foder || !SIM.alive(m), 30 * 3600, () => { slag++; if (!inne()) ute++; });
    const barn = s.people.slice(n0).find(q => q.mother === m.id);
    const barnInne = !!barn && SIM.roomAt(s, Math.floor(barn.x), Math.floor(barn.y))?.hus === h.id;
    return [
      [`modern ligger kvar i fängelsehuset hela förlossningen (utanför ${ute} av ${slag} slag)`, slag > 0 && ute === 0],
      [`barnet föds där (${barn ? (barnInne ? 'inne' : 'ute') : 'inget barn'})`, barnInne],
    ];
  },
};

SCENARIER.fangelseplatser = {
  text: 'Steg 16.1.154: fängelsets platser räknas ur hur många som dömts och tagits den senaste tiden. En by som dömt tre till fängelse på kort tid planerar tre platser innan den tredje kommer, en fånge tagen i en strid räknas med, och domar äldre än FANG.domDygn räknas inte',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s, 10);
    const l0 = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    s.seder.v.rang = 1;
    s.styre = { historia: [{ id: l0.id, namn: l0.name, titel: 'Ålderman', fran: s.now }], oppna: ['rang'], ledare: l0.id, sedan: s.now, titel: 'Ålderman', satt: 1 };
    const dom = (dygnSedan: number) => ({ t: s.now - dygnSedan * SIM.DAY, led: l0.id, ledNamn: l0.name, om: l0.id, namn: l0.name, steg: 3 }) as never;
    s.styre.ratt = [dom(0.1), dom(0.2), dom(0.3)];
    const tre = SIM.fangelseAkut(s), p3 = SIM.fangelsePlatser(s);
    SIM.fangeTagen(s); const fyra = SIM.fangelsePlatser(s);
    s.fangTagen = undefined; s.styre.ratt = [dom(SIM.FANG.domDygn + 1), dom(SIM.FANG.domDygn + 2), dom(0.1)]; const gamla = SIM.fangelsePlatser(s);
    return [
      [`tre hårda domar nyligen: byn vill bygga (${tre.v.toFixed(2)}) med ${tre.plats} platser, fast ingen sitter där än (platserna ${p3})`, tre.v > 0 && tre.plats === 3 && p3 === 3],
      [`en fånge tagen i en strid räknas med (${fyra} platser)`, fyra === 4],
      [`domar äldre än FANG.domDygn räknas inte (${gamla} plats)`, gamla === 1],
    ];
  },
};

SCENARIER.fangebrand = {
  env: { BALANS: 'fangelse.vakt=0,fangelse.stoppBas=-9,bjornmote.anfall=0' }, // ingen vaktar och ingen går dit: vakten prövas i fangvakt
  lang: true,
  text: 'Steg 16.3.180: den som sitter i fängelset kan varken fly eller släcka när det brinner nära eller en tornado går förbi, och sitter kvar utan att välja om gång på gång. Värmen från elden gör hens vilja att ta sig ut större, och då slår hen sönder dörren i ett svep och kommer ut. Ett slagsmål på isen ser den som står på stranden, och hen går emellan eller undan som på land',
  kor: () => {
    const by = () => {
      const s = SIM.createState(6, START); klockan(s, 10); medHus(s); setFood(s, 60);
      const h = SIM.housesOf(s)[0]!; h.fn = 'fangelse'; SIM.fangelseDorr(s, h)!.dorr = 'tradorr'; SIM.touch(s);
      const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!; SIM.satt(s, p, h, 'Dömd i scenariot', s.now + 2 * SIM.DAY); p.pot.mod = 10; p.thoughts = [{ text: 'Mår bra', v: 0.4, until: s.now + 30 * SIM.DAY }]; return { s, h, p }; // nöjd nog att sitta kvar när inget händer
    };
    // så många gånger hen valt varje uppgift på min minuter
    const val = (s: SIM.State, p: SIM.Person, min: number, varje?: () => void) => {
      const sedda = new Set<SIM.Task>(), n: Record<string, number> = {}, slut = s.now + min * SIM.MIN;
      while (s.now < slut) { varje?.(); SIM.step(s, 1); if (p.task && !sedda.has(p.task)) { sedda.add(p.task); n[p.task.act] = (n[p.task.act] ?? 0) + 1; } }
      return n;
    };
    const antal = (n: Record<string, number>) => Object.values(n).reduce((a, x) => a + x, 0), visa = (n: Record<string, number>) => Object.entries(n).map(([k, x]) => `${k} ${x}`).join(', ');
    const elda = (s: SIM.State, i: number) => { s.brand = { t: s.now, x: i % SIM.W, y: Math.floor(i / SIM.W), kalla: 'gnista', r: [[i, s.now, s.now + SIM.HOUR, 0]], ut: [], n: 1, trad: 0, vagg: 0, saker: 0, skadade: 0, slackt: 0, hot: 1 } as unknown as SIM.State['brand']; };
    const ruta = (p: SIM.Person, d: number) => Math.floor(p.y) * SIM.W + Math.floor(p.x) + d;
    const t = by(); t.s.tornado = { start: t.s.now, fran: t.s.now, till: t.s.now + SIM.HOUR, bana: [t.p.x + 5, Math.max(1, t.p.y - 8), t.p.x + 5, t.p.y + 40], L: 48, u: 0, trad: 0, vagg: 0, lyft: 0, sonder: 0, skadade: 0, storlek: 'liten', test: true } as unknown as SIM.State['tornado'];
    const tornado = val(t.s, t.p, 20);
    const l = by(), li = ruta(l.p, 15), langt = val(l.s, l.p, 20, () => elda(l.s, li));
    // så nära att värmen precis når fram till hens plats
    const n = by(), varmt = [6, 5, 4, 3, 2].find(d => { elda(n.s, ruta(n.p, d)); return SIM.brandHetta(n.s, n.p.x, n.p.y) > 0; }) ?? 1, ni = ruta(n.p, varmt), nara = val(n.s, n.p, 60, () => { if (n.p.fange) elda(n.s, ni); else n.s.brand = undefined; }), ute = !n.p.fange;
    const c = by(), lugnt = val(c.s, c.p, 60), kvar = !!c.p.fange;
    // en vakt vid dörren när det brinner: hen går och släcker, och fången kommer ut utan ett slagsmål
    const g = by(), gi = ruta(g.p, varmt), vakt = SIM.living(g.s).find(q => q !== g.p && SIM.ageOf(q, g.s.now) >= SIM.ALDER.vuxen)!, vid = SIM.utanforDorr(g.s, g.h)!;
    vakt.x = vid.x; vakt.y = vid.y; vakt.task = { act: 'fangvakt', phase: 'do', tx: vid.x, ty: vid.y, until: g.s.now + SIM.HOUR, carry: 0, why: '', dark: false } as SIM.Task;
    const medVakt = val(g.s, g.p, 60, () => { if (g.p.fange) elda(g.s, gi); else g.s.brand = undefined; }), stoppad = g.s.stat?.fangelse_stoppad ?? 0;
    // isen: den som står på stranden når den som står på sjön när den ligger, som i vägsökningen
    const isen = (() => {
      const { s, p } = by(), [q, r] = SIM.living(s).filter(x => x !== p) as [SIM.Person, SIM.Person], v = SIM.vattenNu(s), i = v.findIndex((x, k) => x === SIM.T.Vatten && [1, -1, SIM.W, -SIM.W].every(d => v[k + d] === SIM.T.Vatten));
      q.x = i % SIM.W + 0.5; q.y = Math.floor(i / SIM.W) + 0.5; const utan = SIM.kanGaFram(s, r)(q); s.is = { vatten: 0, cm: 40 } as SIM.State['is']; return { utan, med: SIM.kanGaFram(s, r)(q) };
    })();
    return [
      [`när en tornado går förbi sitter fången kvar och väljer inte om gång på gång (på 20 minuter: ${visa(tornado)})`, antal(tornado) <= 2 && !!t.p.fange],
      [`inte heller när det brinner femton rutor bort (${visa(langt)})`, antal(langt) <= 2 && !!l.p.fange],
      [`brinner det så nära att värmen når fram (${varmt} rutor bort) vill hen ut, slår på dörren och kommer ut inom en timme (${visa(nara)}; ute: ${ute})`, nara.rymma === 1 && ute],
      [`står en vakt vid dörren lämnar hen den, och fången kommer ut utan slagsmål (${visa(medVakt)}; stoppad ${stoppad} gånger, ute: ${!g.p.fange})`, medVakt.rymma === 1 && !stoppad && !g.p.fange],
      [`utan eld sitter hen kvar den timmen (${visa(lugnt)})`, kvar && !lugnt.rymma],
      [`den som står på isen når man bara när den ligger (utan is ${isen.utan}, med is ${isen.med})`, !isen.utan && isen.med],
    ];
  },
};

SCENARIER.gomeld = {
  env: { BALANS: 'rovare.kampeFran=-9' }, // den vuxna som sover är säkert en som vill försvara byn
  text: 'Steg 3.8.5: brinner det nära medan rövare kommer gäller samma ordning när elden avbryter som när hen väljer. Den som gömmer sig för rövarna i huset sitter kvar och väljer inte om gång på gång, och utan rövare avbryter elden den som arbetar, så att hen släcker eller går undan',
  kor: () => {
    // en by med ett hus, och en eld d rutor från p som brinner hela tiden. Med rövare vet p om dem och om elden
    const lage = (barn: boolean, rovare: boolean, d: number, sover = false) => {
      const s = SIM.createState(6, START); klockan(s, 10); medHus(s); setFood(s, 60);
      const p = barn ? nyInvanare(s, 'k', 2) : SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!, rum = SIM.gridOf(s).rooms.find(r => r.hus === SIM.housesOf(s)[0]!.id)!, i = rum.tiles[0]!;
      p.x = i % SIM.W + 0.5; p.y = Math.floor(i / SIM.W) + 0.5; for (const q of SIM.living(s)) Object.assign(q, { hunger: 1, rest: 1, toa: 1, social: 1, warm: 1, torst: 1 });
      if (rovare) { SIM.rovarnaKommer(s, 6, true); for (const id of s.rovare!.folk) { const r = SIM.gastAv(s, id)!; r.x = p.x + 25; r.y = p.y; } }
      const larm = () => {
        const eld = Math.floor(p.y) * SIM.W + Math.floor(p.x) + d; // elden är lika nära var i huset hen än gömmer sig
        s.brand = { t: s.now, x: eld % SIM.W, y: Math.floor(eld / SIM.W), kalla: 'gnista', r: [[eld, s.now, s.now + SIM.HOUR, 0]], ut: [], n: 1, trad: 0, vagg: 0, saker: 0, skadade: 0, slackt: 0, hot: 1 } as unknown as SIM.State['brand'];
        p.larm = { ...p.larm, brand: { t: s.now, vad: 'brand', storlek: 1, led: 0 }, ...(rovare ? { rovare: { t: s.now, vad: 'rovare', storlek: 6, led: 0, om: [s.rovare!.id] } } : {}) };
      };
      p.task = sover ? { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + SIM.HOUR, carry: 0, why: '', dark: !SIM.isLight(s.now) } as SIM.Task : undefined; const uppgift = () => p.task as SIM.Task | undefined, sedda = new Set<SIM.Task>(), n: Record<string, number> = {}, slut = s.now + 10 * SIM.MIN;
      while (s.now < slut && SIM.alive(p) && (!rovare || s.rovare)) { larm(); SIM.step(s, 1); const u = uppgift(); if (u && !sedda.has(u)) { sedda.add(u); n[u.act] = (n[u.act] ?? 0) + 1; } }
      return n;
    };
    const visa = (n: Record<string, number>) => Object.entries(n).map(([k, x]) => `${k} ${x}`).join(', ') || 'inget', antal = (n: Record<string, number>) => Object.values(n).reduce((a, x) => a + x, 0);
    const gomd = lage(true, true, 1), barnet = lage(true, false, 1), vuxen = lage(false, false, 4), sovande = lage(false, true, 1, true);
    return [
      [`barnet som gömmer sig för rövarna medan det brinner nära väljer högst fem gånger på tio minuter (${visa(gomd)})`, (gomd.gomma ?? 0) > 0 && antal(gomd) <= 5],
      [`utan rövare går barnet undan från elden (${visa(barnet)})`, (barnet.flyEld ?? 0) > 0],
      [`utan rövare släcker den vuxna (${visa(vuxen)})`, (vuxen.slacka ?? 0) > 0],
      [`den som sover i huset när rövarna kommer väcks genast av elden bredvid (${visa(sovande)})`, antal(sovande) > 0 && !sovande.sova],
    ];
  },
};

SCENARIER.fangkruka = {
  env: { BALANS: 'fangelse.bryt=100' }, // fången bryter sig inte ut: rymningen prövas i rovarrymmer och fangelse
  lang: true,
  text: 'Steg 16.1.155: den som sitter i fängelset går på en stor lerkruka inne i fängelset, och den som bär mat dit tömmer den. En dömd sitter två dygn i ett fängelse med en kruka: hens toa når aldrig botten, uppgiften görs inte om mer än var FANG.fangenMin (mellan två fånguppgifter i följd), krukan töms av den som bär mat, och utan kruka blir rummet smutsigt och byn vill ha en kruka till. Steg 16.3.179: en arg bybo utanför ett låst fängelse slår inte fången genom väggen, men en annan inom 15 rutor som hen kan gå fram till',
  kor: () => {
    const by = (kruka: boolean) => {
      const s = SIM.createState(6, START); klockan(s, 10); medHus(s); setFood(s, 60);
      const h = SIM.housesOf(s)[0]; h.fn = 'fangelse'; SIM.fangelseDorr(s, h)!.dorr = 'tradorr'; SIM.touch(s);
      medBank(s, 'kompost');
      s.ting = SIM.tingOf(s).filter(t => t.k !== 'lerkruka_stor');
      if (kruka) { const k = SIM.addTool(s, 'lerkruka_stor', SIM.living(s)[0]!), pl = SIM.krukPlats(s, h.id)!; k.hos = undefined; k.agare = -1; k.fhus = h.id; k.x = pl.x; k.y = pl.y; k.inne = { v: 'latrin', n: 3, t: s.now }; }
      const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
      SIM.satt(s, p, h, 'Dömd i scenariot', s.now + 5 * SIM.DAY);
      return { s, h, p };
    };
    // en arg bybo utanför ett låst fängelse slår inte fången genom väggen, men en annan inom HUMOR.malAvst som hen kan gå fram till (steg 16.3.179)
    const v = by(false), vs = v.s, vh = v.h; SIM.fangelseDorr(vs, vh)!.dorr = 'lasdorr'; SIM.touch(vs);
    const fp = SIM.fangePlats(vs, v.p)!; v.p.x = fp.x; v.p.y = fp.y;
    const ute = SIM.utanforDorr(vs, vh)!, fria = SIM.living(vs).filter(q => q !== v.p && SIM.ageOf(q, vs.now) >= SIM.ALDER.vuxen);
    const arg = fria.find(q => !SIM.living(vs).some(c => SIM.isParent(q, c))) ?? fria[0]!, annan = fria.find(q => q !== arg)!;
    arg.x = ute.x; arg.y = ute.y;
    const nara = iRing({ x: Math.floor(ute.x), y: Math.floor(ute.y) }, 2, 6, 24, (x, y) => SIM.ledig(vs, x, y) && !SIM.roomAt(vs, x, y) ? { x, y } : undefined)!;
    annan.x = nara.x + 0.5; annan.y = nara.y + 0.5;
    for (const q of SIM.living(vs)) if (q !== arg && q !== v.p && q !== annan) { q.x = 1.5; q.y = 1.5; }
    SIM.getRel(vs, arg, v.p).op = -100; SIM.getRel(vs, arg, annan).op = -40;
    arg.ubr = { k: 'sla', t: vs.now };
    const fd = Math.hypot(v.p.x - arg.x, v.p.y - arg.y), ad = Math.hypot(annan.x - arg.x, annan.y - arg.y);
    const valt = SIM.utbMal(vs, arg, true), utb = SIM.utbrottNu(vs, arg);
    const a = by(true), sett = new Set<SIM.Task>(), byten: { act: string; t: number; nod?: number; dark?: boolean }[] = [];
    let minToa = 1;
    kor(a.s, 48, () => { minToa = Math.min(minToa, a.p.toa); if (a.p.task && !sett.has(a.p.task)) { sett.add(a.p.task); byten.push({ act: a.p.task.act, nod: a.p.task.nod, dark: a.p.task.dark, t: a.p.task.act === 'fangen' ? a.p.task.until - SIM.FANG.fangenMin * SIM.MIN : a.s.now }); } });
    // tiden mellan två fånguppgifter som följer på varandra (steg 16.3.179): något annat som händer fången bryter raden, en annan
    // uppgift (ett slagsmål), ett nytt farligt behov (task.nod, nöden avbryter i steg.ts) eller att dag blir natt (task.dark, ACTS.fangen.dygn)
    const foljd = byten.slice(1).flatMap((b, i) => { const f = byten[i]!; return b.act === 'fangen' && f.act === 'fangen' && (b.nod ?? 0) === (f.nod ?? 0) && b.dark === f.dark ? [b.t - f.t] : []; });
    const tatast = Math.min(...foljd), k = SIM.fangKruka(a.s, a.h.id);
    const b = by(false), mal0 = SIM.REDSKAPMAL.lerkruka!(b.s);
    // den som gör en kruka när fängelset saknar en gör en stor (SLAGVILL i redskap.ts)
    const kr = SIM.cloneState(b.s), kp = SIM.living(kr).find(q => SIM.ageOf(q, kr.now) >= SIM.ALDER.vuxen)!; (kp.tek ??= {}).kruka = 1; SIM.setAmount(kr, 'lera', 20);
    const slag = SIM.kindFor(kr, kp, 'lerkruka');
    kor(b.s, 12);
    const c = by(true), mal1 = SIM.REDSKAPMAL.lerkruka!(c.s);
    return [
      [`med en kruka går fången på den (${a.s.stat?.fange_kruka ?? 0} gånger) och hens toa når aldrig botten (lägst ${minToa.toFixed(2)}, ${a.s.stat?.fange_golv ?? 0} gånger på golvet)`, (a.s.stat?.fange_kruka ?? 0) >= 2 && minToa > 0.05 && !(a.s.stat?.fange_golv)],
      [`uppgiften görs inte om oftare än var FANG.fangenMin (${byten.length} uppgifter, ${foljd.length} i följd, tätast ${Math.round(tatast / SIM.MIN)} min)`, SIM.alive(a.p) && !!a.p.fange && foljd.length >= 2 && tatast >= SIM.FANG.fangenMin * SIM.MIN - 1],
      [`en arg bybo utanför det låsta fängelset (fången ${fd.toFixed(1)} rutor bort, relationen -100) slår inte fången utan ${annan.name} (${ad.toFixed(1)} rutor bort): valt ${valt?.name ?? 'ingen'}, utbrottet ${utb?.k ?? 'inget'} mot ${utb?.mal?.name ?? 'ingen'}`, fd < SIM.HUMOR.malAvst && ad < SIM.HUMOR.malAvst && valt === annan && utb?.k === 'sla' && utb.mal === annan],
      [`den som bär mat tömmer krukan (${a.s.stat?.fange_kruka_tomd ?? 0} gånger; ${a.s.stat?.['bar mat till fangen'] ?? 0} måltider) och ställer tillbaka den (${k ? (k.hos === undefined ? 'i fängelset' : 'bärs') : 'borta'})`, (a.s.stat?.fange_kruka_tomd ?? 0) >= 1 && !!k && k.hos === undefined && k.x !== undefined],
      [`utan kruka går fången på golvet (${b.s.stat?.fange_golv ?? 0} gånger) och rummet blir smutsigt (${b.s.stat?.toafläckar ?? 0} fläckar)`, (b.s.stat?.fange_golv ?? 0) >= 1 && (b.s.stat?.toafläckar ?? 0) >= 1],
      [`utan kruka vill byn ha en lerkruka till (${mal1} med, ${mal0} utan)`, mal0 === mal1 + 1],
      [`den som gör en kruka åt fängelset gör en stor (${slag})`, slag === 'lerkruka_stor'],
    ];
  },
};

SCENARIER.foretagsbrist = {
  text: 'Steg 16.1.156: ett företag som saknar en bädd, en disk, ett varubord eller en krubba väger i byns brist som ett hushåll som saknar den, och som ägarens egen brist. Ett nattlogi utan bädd ger halmbädden bristen 1 delat med hushållen, och ägarens personVarde för halmbädden är högre än grannens; ett företag utan disk ger disken bristen 1 delat med hushållen',
  kor: () => {
    const { s, p, f, r, vux } = foretagBy(['servering']), W = SIM.W, i = new Set(r.tiles);
    SIM.utoka(s, f, ['nattlogi']);
    s.stationer = (s.stationer ?? []).filter(t => !(SIM.stationDef(t.k)?.sover && i.has(t.y * W + t.x))); SIM.touch(s);
    const H = SIM.hushall(s), badd = SIM.foretagBord.baddBrist(s);
    const granne = vux.find(q => !SIM.familjOf(s, q.id).includes(p))!;
    const agare = SIM.personVarde(s, 'halmbadd', SIM.familjOf(s, p.id), 0, p), hos = SIM.personVarde(s, 'halmbadd', SIM.familjOf(s, granne.id), 0, granne);
    s.stationer = s.stationer!.filter(t => t.k !== 'disk'); SIM.touch(s);
    const disk = (SIM.STATIONER.disk as SIM.StationDef).brist!(s, 'disk');
    return [
      [`ett nattlogi utan bädd i en by med ${H} hushåll ger halmbädden bristen ${badd.toFixed(3)} (1/${H})`, H >= 2 && Math.abs(badd - 1 / H) < 1e-9],
      [`ägarens värde för halmbädden är högre än grannens (${agare.toFixed(3)} mot ${hos.toFixed(3)})`, agare > hos],
      [`ett företag utan disk ger disken bristen ${disk.toFixed(3)} (1/${H})`, Math.abs(disk - 1 / H) < 1e-9],
    ];
  },
};

SCENARIER.stationsbrist = {
  text: 'Steg 16.1.157: en station som byn saknar är värd det arbete som väntar vid den, inte full brist bara för att den saknas. Utan snickarbänk och utan något som väntar där är bristen 0, med 60 minuters arbete som väntar 1; kolmilan har bristen 0 med kol över bufferten och 1 med ett tomt förråd',
  kor: () => {
    const s = SIM.createState(4, START);
    s.stationer = (s.stationer ?? []).filter(t => t.k !== 'snickarbank' && t.k !== 'kolmila'); SIM.touch(s);
    const vid0 = SIM.koKrok.vid, bristen = (min: number) => { SIM.koKrok.vid = (_s, k) => k === 'snickarbank' ? min : 0; try { return SIM.stationBrist(s, 'snickarbank'); } finally { SIM.koKrok.vid = vid0; } };
    const ingen = bristen(0), full = bristen(SIM.STATION.forstaHinner), halv = bristen(SIM.STATION.forstaHinner / 2);
    s.projektSaknar = { ...s.projektSaknar, kol: { beh: 10 } } as never;
    const buf = SIM.materialBuffert(s, 'kol');
    SIM.setAmount(s, 'kol', buf + 5); const over = SIM.stationBrist(s, 'kolmila');
    SIM.setAmount(s, 'kol', 0); const tom = SIM.stationBrist(s, 'kolmila');
    return [
      [`snickarbänken utan arbete som väntar: bristen ${ingen.toFixed(2)}; med hälften av STATION.forstaHinner ${halv.toFixed(2)}; med hela ${full.toFixed(2)}`, ingen === 0 && Math.abs(halv - 0.5) < 1e-9 && full === 1],
      [`kolmilan med kol över bufferten (${buf}): bristen ${over.toFixed(2)}; med ett tomt förråd ${tom.toFixed(2)}`, buf > 0 && over === 0 && tom === 1],
    ];
  },
};

SCENARIER.stationsvikt = {
  text: 'Steg 16.1.158: varje station och möbel har en vikt. Varje rad i STATIONER har en vikt över 0; halmbädden, kistan och mattorna väger högst vad en normalstark vuxen orkar, och slöjdbänken, härden och bryggkaret väger mer än den starkaste orkar',
  kor: () => {
    const s = SIM.createState(4, START), p = nyInvanare(s, 'm', 30);
    p.pot.styrka = 10; const normal = SIM.capacity(s, p);
    p.pot.styrka = 20; const stark = SIM.capacity(s, p);
    const rader = Object.keys(SIM.STATIONER), utan = rader.filter(k => !(SIM.viktAv({ k }) > 0));
    const v = (k: string) => SIM.viktAv({ k });
    return [
      [`alla ${rader.length} rader har en vikt över 0${utan.length ? ` (utan: ${utan.join(', ')})` : ''}`, !utan.length],
      [`halmbädden (${v('halmbadd')} kg) och kistan (${v('kista')} kg) väger högst vad en normalstark vuxen orkar (${normal.toFixed(1)} kg)`, v('halmbadd') <= normal && v('kista') <= normal],
      [`alla mattor väger högst vad en normalstark vuxen orkar (${rader.filter(k => k.startsWith('matta_')).map(k => v(k)).join(', ')} kg)`, rader.filter(k => k.startsWith('matta_')).every(k => v(k) <= normal)],
      [`slöjdbänken (${v('flatarbank')} kg), härden (${v('harden')} kg) och bryggkaret (${v('bryggkar')} kg) väger mer än den starkaste orkar (${stark.toFixed(1)} kg)`, ['flatarbank', 'harden', 'bryggkar'].every(k => v(k) > stark)],
    ];
  },
};

SCENARIER.flytt = {
  text: 'Steg 16.1.159: en station eller möbel byter bara ruta när någon arbetar med den. En halmbädd med ett mål bärs dit av en vuxen som orkar den; en slöjdbänk som ingen orkar plockas isär och hälften av materialet kommer tillbaka; den som bär en halmbädd och avbryts släpper den på marken, målet står kvar och en annan bär den sedan.',
  kor: () => {
    const s = SIM.createState(4, START); klockan(s);
    const vuxna = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen), [a, b] = vuxna;
    if (!a || !b) return [['två vuxna i byn', false]];
    for (const q of vuxna) q.pot.styrka = 15;
    const utanMal = () => { for (const t of SIM.stationerOf(s)) { t.flytt = undefined; t.isar = undefined; } };
    const fri = (t: SIM.Station) => iRing({ x: t.x, y: t.y }, 3, 9, 24, (x, y) => { const { w, h } = SIM.storlekAv(t); for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) if (!SIM.ledig(s, x + dx, y + dy) || SIM.bitAt(s, x + dx, y + dy)) return undefined; for (let ry = -1; ry <= h; ry++) for (let rx = -1; rx <= w; rx++) if (SIM.paStrak(s, x + rx, y + ry)) return undefined; return { x, y }; }); // inte på eller vid en stig, som kan bli en annan när byn lever
    const ge = (p: SIM.Person, t: SIM.Station) => { const u = SIM.PROJEKT.flytta.uppgift(s, p); if (!u || u.ref !== t.id) return false; p.task = { act: u.act, phase: 'go', tx: u.spot!.x, ty: u.spot!.y, until: s.now + SIM.HOUR, arbTid: (u.min ?? 2) * SIM.MIN, carry: 0, why: u.text, ref: u.ref } as SIM.Task; return true; };
    // ingen station byter ruta utan arbete: varje flytt räknas i stationBuren
    const plats = new Map<number, string>(), utanArbete: string[] = [];
    const vakt = () => { const n = (s.stat?.stationBuren ?? 0) + (s.stat?.stationSlappt ?? 0); for (const t of SIM.stationerOf(s)) { const k = `${t.x},${t.y}|${n}`, f = plats.get(t.id); if (f && f.split('|')[0] !== k.split('|')[0] && f.split('|')[1] === String(n)) utanArbete.push(t.k); plats.set(t.id, k); } };
    // 1. halmbädden bärs till målet
    utanMal();
    const badd = medBank(s, 'halmbadd'), mal = fri(badd);
    if (!mal) return [['en ledig plats nära halmbädden', false]];
    SIM.stationMal(s, badd, mal, 'agare');
    const gavs = ge(a, badd);
    const tid1 = korTills(s, () => SIM.stationerOf(s).includes(badd) && !badd.flytt && !a.task?.station, 2 * 3600, vakt), slut1 = `${tid1} s, ${a.name} ${a.task?.act ?? 'inget'}, mål ${JSON.stringify(badd.flytt)}`;
    const framme = badd.x === mal.x && badd.y === mal.y;
    // 2. slöjdbänken är för tung: den plockas isär och hälften av materialet kommer tillbaka
    utanMal();
    const bank = medBank(s, 'flatarbank'), bankMal = fri(bank), av = Object.entries(SIM.stationDef('flatarbank')!.av).find(([, n]) => Math.floor(n * SIM.HUS.rivTillbaka) > 0)!;
    if (bankMal) SIM.stationMal(s, bank, bankMal, 'agare');
    const isar = !!bank.isar && !bank.flytt, fore = SIM.amountOf(s, av[0]);
    ge(b, bank);
    korTills(s, () => !SIM.stationerOf(s).includes(bank), 2 * 3600, vakt);
    const tillbaka = SIM.amountOf(s, av[0]) - fore;
    // 3. bäraren svimmar och väljer om: bädden släpps på marken, målet står kvar, och en annan bär den
    utanMal();
    const badd2 = medBank(s, 'halmbadd'), mal2 = fri(badd2);
    if (!mal2) return [['en ledig plats nära den andra halmbädden', false]];
    SIM.stationMal(s, badd2, mal2, 'agare');
    ge(a, badd2);
    korTills(s, () => a.task?.station === badd2, 3600, vakt);
    const lyft = a.task?.station === badd2;
    a.svimmat = true; SIM.chooseTask(s, a); a.svimmat = undefined; a.task = undefined; // hen svimmar och väljer om: valet ställer ner möbeln
    const slappt = SIM.stationerOf(s).includes(badd2) && !!badd2.flytt;
    const forsteBar = s.log.length;
    ge(b, badd2);
    korTills(s, () => !badd2.flytt && !b.task?.station && SIM.stationerOf(s).includes(badd2), 2 * 3600, () => { vakt(); if (a.task?.act === 'baraStation') a.task = undefined; });
    const avB = s.log.slice(forsteBar).some(l => / bar halmbädden/.test(l.text) && !l.text.startsWith(`${a.name} `)); // en annan än den som avbröts
    return [
      [`halmbädden får uppgiften (${gavs}) och står på målet efter arbetet (${badd.x},${badd.y} mot ${mal.x},${mal.y}; ${slut1})`, gavs && framme],
      [`slöjdbänken (${SIM.viktAv(bank)} kg) får målet isär (${isar}) och ger ${tillbaka} ${av[0]} tillbaka (hälften av ${av[1]})`, isar && tillbaka === Math.floor(av[1] * SIM.HUS.rivTillbaka)],
      [`den andra halmbädden lyfts (${lyft}), släpps med målet kvar när bäraren avbryts (${slappt}) och bärs sedan av en annan (${avB}, ${badd2.x},${badd2.y} mot ${mal2.x},${mal2.y})`, lyft && slappt && avB && badd2.x === mal2.x && badd2.y === mal2.y],
      [`ingen station byter ruta utan arbete${utanArbete.length ? ` (${utanArbete.join(', ')})` : ''}`, !utanArbete.length],
    ];
  },
};

SCENARIER.felrum = {
  text: 'Steg 16.1.160: en station eller möbel i ett rum där den inte får stå bärs dit den får stå, eller plockas isär. En sovsal med tre bäddar (två ägda av döda och en utan ägare), en slöjdbänk och ett bord blir ett förrådshus: bäddarna bärs till den andra sovsalen, där de som sover utan bädd får dem, och slöjdbänken plockas isär; i en by utan någon annan sovsal plockas bäddarna isär och ger tillbaka hälften av materialet.',
  kor: () => {
    const fall = (tva: boolean) => {
      const s = SIM.createState(4, START); klockan(s); egenVedDel(s); // var och en har sin ved (bufferten per jag, steg 16.3.91)
      const h1 = medHus(s)!; h1.fn = 'sovsal'; SIM.touch(s);
      // den andra sovsalen, ett färdigt hus en bit bort
      const fritt = (x: number, y: number) => { for (let yy = y - 1; yy <= y + 7; yy++) for (let xx = x - 1; xx <= x + 10; xx++) if (!SIM.ledig(s, xx, yy) || SIM.bitAt(s, xx, yy)) return false; return true; };
      const h2pl = tva ? iRing(SIM.bynsMitt(s), 6, 30, 32, (x, y) => fritt(x, y) && { x, y }) : undefined;
      const h2 = h2pl ? husPa(s, h2pl.x, h2pl.y, 10, 7, true, { fn: 'sovsal', namn: 'Långhuset' }) : undefined;
      
      s.stationer = SIM.stationerOf(s).filter(t => !SIM.stationDef(t.k)?.sover); SIM.touch(s);
      const rum = SIM.gridOf(s).rooms.find(r => r.hus === h1.id)!, rutor = new Set(rum.tiles), satt = (k: string, ag?: number) => { const { w, h } = SIM.storlekAv({ k } as SIM.Station); const i = rum.tiles.find(i => { const x = i % SIM.W, y = (i - x) / SIM.W; for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) if (!rutor.has((y + dy) * SIM.W + x + dx) || SIM.stationAt(s, x + dx, y + dy)) return false; return true; }); if (i === undefined) return undefined; const t: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k, x: i % SIM.W, y: Math.floor(i / SIM.W), kvar: 0, inne: 1, ...(ag !== undefined ? { ag } : {}) }; (s.stationer ??= []).push(t); SIM.touch(s); return t; };
      const baddar = [satt('halmbadd', 9998), satt('halmbadd', 9999), satt('halmbadd')].filter(t => t) as SIM.Station[];
      const bank = satt('flatarbank'), bord = satt('bord'); // bordet har inte flaggan inne men står inne
      const av = Object.entries(SIM.stationDef('halmbadd')!.av).find(([, n]) => Math.floor(n * SIM.HUS.rivTillbaka) > 0), fore = av ? SIM.amountOf(s, av[0]) : 0;
      SIM.bytFn(s, h1, 'forrad' as SIM.Fn);
      const i = (t: SIM.Station) => SIM.roomAt(s, t.x, t.y)?.hus;
      korTills(s, () => baddar.every(t => !SIM.stationerOf(s).includes(t) || i(t) !== h1.id && !t.flytt) && !!bank && !SIM.stationerOf(s).includes(bank) && (!bord || !SIM.stationerOf(s).includes(bord) || i(bord) !== h1.id && !bord.flytt), 5 * 24 * 3600);
      SIM.step(s, 3600); // bädden får sin ägare vid byns timslag (inredningen), högst en timme efter att den ställts ner
      const kvar = baddar.filter(t => SIM.stationerOf(s).includes(t));
      return { s, h1, h2, baddar, bank, kvar, iH2: kvar.filter(t => h2 && i(t) === h2.id), agda: kvar.filter(t => t.ag !== undefined && SIM.byId(s, t.ag)), tillbaka: av ? SIM.amountOf(s, av[0]) - fore : 0, av, bordUt: !!bord && (!SIM.stationerOf(s).includes(bord) || i(bord) !== h1.id) };
    };
    const a = fall(true), b = fall(false);
    const bankIsar = !!a.bank && !SIM.stationerOf(a.s).includes(a.bank);
    return [
      [`tre bäddar och en slöjdbänk i sovsalen (${a.baddar.length}, ${!!a.bank})`, a.baddar.length === 3 && !!a.bank],
      [`bäddarna bärs till den andra sovsalen (${a.h2 ? a.h2.namn : 'ingen andra sovsal'}: ${a.iH2.length} av 3, ${a.kvar.length} kvar) och de som sover där får dem (${a.agda.length} ägda)`, a.iH2.length === 3 && a.agda.length === 3],
      [`slöjdbänken plockas isär (${bankIsar}); stationFelRum ${a.s.stat?.stationFelRum ?? 0}`, bankIsar && (a.s.stat?.stationFelRum ?? 0) >= 4],
      [`bordet, som står inne utan flaggan inne, lämnar förrådet (${a.bordUt})`, a.bordUt],
      [`utan någon annan sovsal plockas bäddarna isär (${b.kvar.length} kvar av ${b.baddar.length}, ${b.s.stat?.stationIsar ?? 0} isärtagna)`, b.baddar.length === 3 && b.kvar.length === 0 && (b.s.stat?.stationIsar ?? 0) >= 3],
    ];
  },
};

SCENARIER.bryggkarinne = {
  env: { BALANS: 'vader.medel=-18/-18/-18/-18' }, // minus tio grader och kallare ute
  text: 'Steg 16.1.161: bryggkaret står alltid inne i ett hus. Ett kar som byggs får en plats inne; ett kar ute med en sats vin plockas isär först när vinet är tappat och bränningen klar, och ett nytt byggs inne; en sats i karet inne jäser när det är minus tio grader ute.',
  kor: () => {
    const s = SIM.createState(4, START); klockan(s); medHus(s);
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    for (const t of SIM.stationerOf(s)) { t.flytt = undefined; t.isar = undefined; }
    s.stationer = SIM.stationerOf(s).filter(t => t.k !== 'bryggkar'); SIM.touch(s);
    const plats = SIM.stationSite(s, 'bryggkar');
    // ett kar ute med en sats vin
    const ute = iRing(SIM.bynsMitt(s), 3, 14, 32, (x, y) => [0, 1, 2].every(dx => SIM.ledig(s, x + dx, y) && !SIM.bitAt(s, x + dx, y)) && { x, y });
    if (!ute) return [['en plats ute för karet', false]];
    const kar: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'bryggkar', x: ute.x, y: ute.y, kvar: 0, sats: { v: 'vin', n: 4, jas: 0, dygn: 1 } } as SIM.Station;
    (s.stationer ??= []).push(kar); SIM.touch(s);
    SIM.stepStationer(s);
    const mal = kar.isar ?? kar.flytt?.skal, u0 = SIM.PROJEKT.flytta.uppgift(s, p);
    const forst = !(u0 && u0.ref === kar.id);
    kar.sats = undefined; kar.bran = { n: 1, kvar: 30 * SIM.MIN }; // vinet är tappat men en bränning går
    const ub = SIM.PROJEKT.flytta.uppgift(s, p), branVantar = !(ub && ub.ref === kar.id);
    kar.bran = undefined; // spriten är upphälld
    const u1 = SIM.PROJEKT.flytta.uppgift(s, p), sedan = !!u1 && u1.ref === kar.id && u1.act === 'taIsar';
    // en sats i ett kar inne jäser i kylan
    const ip = SIM.stationSite(s, 'bryggkar');
    let jaser = false, temp = 0;
    if (ip) {
      const inne: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'bryggkar', x: ip.x, y: ip.y, kvar: 0, inne: 1, ...(ip.rot ? { rot: 1 } : {}), sats: { v: 'vin', n: 4, jas: 0, dygn: 1 } } as SIM.Station;
      s.stationer.push(inne); SIM.touch(s);
      temp = SIM.temperature(s); SIM.stepBrygg(s, 3600); jaser = (inne.sats?.jas ?? 0) > 0 || !!inne.sats?.klar;
    }
    return [
      [`ett kar som byggs får en plats inne (${plats ? ('inne' in plats ? 'inne' : 'ute') : 'ingen'})`, !!plats && 'inne' in plats],
      [`karet ute får målet ${mal ?? 'inget'} och plockas inte isär medan vinet är i (${forst}), inte medan det bränns (${branVantar}), men när vinet är tappat och spriten upphälld (${sedan})`, mal === 'inne' && !!kar.isar && forst && branVantar && sedan],
      [`en sats i karet inne jäser när det är ${temp.toFixed(0)} grader ute (${jaser})`, temp <= -10 && jaser],
    ];
  },
};

SCENARIER.hagdjur = {
  text: 'Steg 16.1.163: djuren i hagen går omkring och betar. Tre får i en hage följs i ett dygn (ett år i spelet): de står på många rutor, går aldrig fortare än betesfarten, stannar i hagen och står still på natten, och betet går åt lika fort som när djuren hoppade till betesrutan',
  kor: () => {
    const W = SIM.W;
    // en hage på 7 × 7 rutor fri mark nära byn, med staket runt och gräs på varje ruta
    const forbered = () => {
      const s = createState(5, START); klockan(s, 0); s.tamdjur = []; s.hagar = []; s.staket = [];
      const m = SIM.bynsMitt(s), t = SIM.getMap(s.seed).tiles, g = SIM.groundOf(s);
      let q: { x: number; y: number } | undefined;
      for (let r = 10; r < 40 && !q; r++) for (let v = 0; v < 32 && !q; v++) {
        const x = Math.round(m.x + Math.cos(v / 32 * 2 * Math.PI) * r) - 3, y = Math.round(m.y + Math.sin(v / 32 * 2 * Math.PI) * r) - 3;
        let ok = true;
        for (let dy = -1; dy <= 7 && ok; dy++) for (let dx = -1; dx <= 7 && ok; dx++) ok = SIM.inMap(x + dx, y + dy) && y + dy < SIM.H && t[(y + dy) * W + x + dx] !== SIM.T.Vatten && !SIM.blocked(s, x + dx + 0.5, y + dy + 0.5) && !SIM.bitAt(s, x + dx, y + dy);
        if (ok) q = { x, y };
      }
      if (!q) return undefined;
      const h = SIM.nyHage(s, { x: q.x, y: q.y, w: 7, h: 7 });
      s.staket = [...SIM.hageKant(s, h)];
      for (const i of SIM.hageRutor(h)) { g.cover[i] = 1; g.trees[i] = 0; if (g.buske) g.buske[i] = 0; }
      const far = [0, 1, 2].map(k => { const d = SIM.nyttTamdjur(s, 'far', h.x + 2.5 + k, h.y + 3.5, undefined, s.now - 3 * SIM.DAY); d.hage = h.id; d.hunger = 0; return d; });
      SIM.touch(s);
      return { s, h, far, g };
    };
    const a = forbered(), b = forbered();
    if (!a || !b) return [['en ledig plats för hagen nära byn', false]];
    const iHagen = (d: SIM.Tamdjur) => d.x >= a.h.x && d.x <= a.h.x + a.h.w && d.y >= a.h.y && d.y <= a.h.y + a.h.h;
    const bete = (q: typeof a) => SIM.hageRutor(q.h).reduce((n, i) => n + q.g.cover[i], 0), bete0 = bete(a);
    const DT = 10, maxSteg = SIM.TAM.betesFart * SIM.GANG.fart * DT + 1e-6;
    const rutor = a.far.map(() => new Set<number>());
    let snabbast = 0, utanfor = 0, nattRor = 0;
    for (let sek = 0; sek < 2 * 86400; sek += DT) {
      if (sek % 3600 === 0) { // varje timme: hungern och valet av betesruta
        SIM.stepTamdjur(a.s); SIM.stepHagar(a.s);
        SIM.stepTamdjur(b.s); SIM.stepHagar(b.s); SIM.betesdjurSteg(b.s, 3600); // jämförelsen: djuret är framme samma timme, som när det hoppade
      }
      const fore = a.far.map(d => ({ x: d.x, y: d.y })), natt = !SIM.isLight(a.s.now);
      a.s.now += DT * SIM.SEC; b.s.now += DT * SIM.SEC;
      SIM.betesdjurSteg(a.s, DT);
      a.far.forEach((d, k) => {
        const steg = Math.hypot(d.x - fore[k].x, d.y - fore[k].y);
        snabbast = Math.max(snabbast, steg);
        if (natt && steg > 0) nattRor++;
        if (!iHagen(d)) utanfor++;
        if (sek < 86400) rutor[k].add(Math.floor(d.y) * W + Math.floor(d.x));
      });
    }
    const atA = bete0 - bete(a), atB = bete0 - bete(b);
    return [
      [`varje får står på minst åtta rutor under dygnet (${rutor.map(r => r.size).join(', ')})`, rutor.every(r => r.size >= 8)],
      [`inget får går längre än betesfarten mellan två slag (längst ${snabbast.toFixed(2)} rutor på ${DT} s, högst ${maxSteg.toFixed(2)})`, snabbast <= maxSteg],
      [`fåren står i hagen hela tiden (${utanfor} gånger utanför)`, utanfor === 0],
      [`på natten står de still (${nattRor} rörelser)`, nattRor === 0],
      [`betet går åt lika fort som när djuren hoppade (${atA.toFixed(2)} mot ${atB.toFixed(2)}, inom en tiondel)`, atB > 0 && Math.abs(atA - atB) <= atB * 0.1],
    ];
  },
};

SCENARIER.marknadvantan = {
  lang: true,
  text: 'Steg 16.1.164: gästerna från grannbyarna ger sig av så att de är framme ungefär när marknaden öppnar. Med en grannby på 60 rutors avstånd skapas gästerna vid kanten så sent att de är framme högst MGAST.vantMin plus två minuter innan marknaden öppnar, ingen står still med fas kommer, och den som är framme för tidigt väntar (fas vantar) och börjar byta när marknaden öppnar',
  kor: () => {
    const s = SIM.cloneState(testBy(25, b => naraGranne(b, 1.5)));
    s.marknad = undefined; klockan(s, 7);
    const folk = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.hjalper), ks = SIM.klanerOf(s);
    const nara = ks.filter(k => SIM.kantMot(s, k.id)).sort((a, b) => (a.dygn ?? 9) - (b.dygn ?? 9))[0];
    if (!nara) return [['en grannby med en väg från kanten', false]];
    nara.inst = Math.max(nara.inst, 40);
    const gaster = SIM.marknadKrok.gaster(s, folk, new Map());
    // marknaden 60 rutor från kanten mot grannbyn, på väg mot byns mitt
    const ut = SIM.kantMot(s, nara.id)!, mitt = SIM.bynsMitt(s), d = Math.hypot(mitt.x - ut.x, mitt.y - ut.y), f = Math.min(1, 60 / d);
    const plats = SIM.freeNear(s, ut.x + (mitt.x - ut.x) * f, ut.y + (mitt.y - ut.y) * f), t = s.now + 2 * HOUR;
    s.marknad = { x: plats.x, y: plats.y, t, slut: t + SIM.MARKNAD.timmar * HOUR, lust: Object.fromEntries(SIM.handelslust(s)), byten: 0, gaster: { [nara.id]: Math.max(2, gaster[nara.id] ?? 0) } };
    const avstand = Math.hypot(plats.x - ut.x, plats.y - ut.y);
    const skapad = new Map<number, { t: number; kant: number }>(), framme = new Map<number, number>(), sist = new Map<number, { x: number; y: number; t: number }>();
    let stilla = 0, borjade = 0;
    const vantade = new Set<number>();
    for (let i = 0; i < 4 * 720; i++) { SIM.step(s, 5); const x = s; // korta slag, så att platsen där gästen skapas syns
      for (const q of x.people) {
        const g = q.gast;
        if (g?.sort !== 'torg' || !SIM.gastLever(q)) continue;
        if (!skapad.has(q.id)) skapad.set(q.id, { t: x.now, kant: Math.hypot(q.x - ut.x, q.y - ut.y) });
        if (g.fas === 'kommer') {
          const l = sist.get(q.id);
          if (l && l.x === q.x && l.y === q.y) { if (x.now - l.t > 2 * SIM.MIN) stilla++; } else sist.set(q.id, { x: q.x, y: q.y, t: x.now });
        } else if (!framme.has(q.id)) framme.set(q.id, x.now);
        if (g.fas === 'vantar') vantade.add(q.id);
        if (g.fas === 'pratar' && vantade.has(q.id) && x.now >= t) borjade++;
      }
    }
    const tidigast = Math.min(...framme.values()), fore = (t - tidigast) / SIM.MIN, kanten = [...skapad.values()].every(v => v.kant < SIM.GANG.fart * 5 + 1);
    return [
      [`gästerna skapas vid kanten (${skapad.size} gäster, ${avstand.toFixed(0)} rutor från marknaden)`, skapad.size >= 1 && kanten],
      [`den första är framme ${fore.toFixed(1)} minuter innan marknaden öppnar, högst ${SIM.MGAST.vantMin + 2}`, framme.size >= 1 && fore <= SIM.MGAST.vantMin + 2],
      [`ingen står still med fas kommer (${stilla} slag)`, stilla === 0],
      [`den som är framme för tidigt väntar (fas vantar, ${vantade.size} gäster) och börjar byta när marknaden öppnar (${borjade > 0 ? 'ja' : 'nej'})`, vantade.size > 0 && borjade > 0],
    ];
  },
};

SCENARIER.marknadsliv = {
  lang: true,
  text: 'Steg 16.1.165: gästerna på marknaden lever som folk gör medan de väntar och när ingen byter med dem (GASTFRITID i gastvardag.ts). En marknad med fyra gäster följs från att de kommer fram tills den slutar: varje gäst gör minst tre olika saker, minst en samtalar med en bybo, ingen står på samma ruta mer än 20 minuter (fem dygn i spelet) utom när hen sover eller sitter och vilar, och medan marknaden är öppen är gästerna inom radien minst tre fjärdedelar av tiden, räknat i varje steg',
  kor: () => {
    const s = SIM.cloneState(testBy(25, b => naraGranne(b, 1.5)));
    s.marknad = undefined; klockan(s, 7);
    const ks = SIM.klanerOf(s), nara = ks.filter(k => SIM.kantMot(s, k.id)).sort((a, b) => (a.dygn ?? 9) - (b.dygn ?? 9))[0];
    if (!nara) return [['en grannby med en väg från kanten', false]];
    nara.inst = Math.max(nara.inst, 40);
    const m = SIM.bynsMitt(s), t = s.now + 2 * HOUR;
    s.marknad = { x: m.x, y: m.y, t, slut: t + SIM.MARKNAD.timmar * HOUR, lust: Object.fromEntries(SIM.handelslust(s)), byten: 0, gaster: { [nara.id]: 4 } };
    const gjort = new Map<number, Set<string>>(), still = new Map<number, { i: number; t: number }>();
    let langst = 0, medBybo = 0, inom = 0, prov = 0;
    for (let i = 0; i < 9 * 720 && (s.marknad && s.now < s.marknad.slut + 10 * SIM.MIN); i++) {
      SIM.step(s, 5);
      const oppen = !!SIM.marknadOppen(s);
      for (const q of s.people) {
        const g = q.gast;
        if (g?.sort !== 'torg' || !SIM.gastLever(q) || (g.fas !== 'vantar' && g.fas !== 'pratar')) continue;
        if (g.fri) (gjort.get(q.id) ?? gjort.set(q.id, new Set()).get(q.id)!).add(g.fri.k);
        const med = g.fri?.med !== undefined ? s.people.find(x => x.id === g.fri!.med) : undefined;
        if (med && !med.gast && Math.hypot(med.x - q.x, med.y - q.y) <= SIM.GASTVARD.friNara + 0.5) medBybo++;
        const ruta = Math.floor(q.y) * SIM.W + Math.floor(q.x), l = still.get(q.id);
        if (g.sover || q.task?.act === 'gastVila' || !l || l.i !== ruta) still.set(q.id, { i: ruta, t: s.now });
        else langst = Math.max(langst, (s.now - l.t) / SIM.MIN);
        if (oppen) { prov++; if (Math.hypot(q.x - s.marknad!.x, q.y - s.marknad!.y) <= SIM.MARKNAD.radie) inom++; }
      }
    }
    const olika = [...gjort.values()].map(v => v.size);
    return [
      [`fyra gäster kom fram (${gjort.size})`, gjort.size >= 4],
      [`varje gäst gör minst tre olika saker (${[...gjort.values()].map(v => [...v].join('/')).join(', ')})`, olika.length > 0 && olika.every(n => n >= 3)],
      [`minst en samtalar med en bybo (${medBybo} slag)`, medBybo > 0],
      [`ingen står på samma ruta mer än 20 minuter utom när hen sover eller sitter och vilar (längst ${langst.toFixed(0)} minuter)`, langst <= 20],
      [`medan marknaden är öppen är gästerna inom radien nästan hela tiden (${Math.round(100 * inom / Math.max(1, prov))} %, räknat i varje steg)`, prov > 0 && inom > prov * 0.75],
    ];
  },
};

// steg 16.1.167 och 16.3.438: en hög står med foten i sin ruta och ritas i full storlek (hogRam i ui/hogram.ts), för en, några och en full
// stack av varje sak med kartbild. natur: bildens storlek i bildstilen (bildstil/bilder/<id>.json)
type Matt = { w: number; h: number };
const hogFel = (r: HogRam, natur: Matt, rader = PIX[`kb_${r.bild}`] ?? []) => {
  const fel: string[] = [], bild = { w: rader[0]?.length ?? 0, h: rader.length };
  if (bild.w !== natur.w || bild.h !== natur.h) fel.push(`bilden är ${bild.w} × ${bild.h} och inte ${natur.w} × ${natur.h}`);
  if (r.pos.length > 1 && (r.x < 0 || r.x + r.w > RUTA)) fel.push(`${r.pos.length} bilder är bredare än rutan (${r.x} till ${r.x + r.w})`);
  // foten, som trädens: mitt i högens nedre kant, räknat på det som är ritat. Den ligger i rutan
  const pa = r.pos.flatMap(([x, y]) => rader.flatMap((q, j) => [...q].flatMap((c, i) => c === '.' ? [] : [{ x: x + i, y: y + j }]))), fot = Math.max(...pa.map(q => q.y));
  const mitt = (Math.min(...pa.map(q => q.x)) + Math.max(...pa.map(q => q.x)) + 1) / 2;
  if (!(fot >= 0 && fot < RUTA && mitt >= 0 && mitt <= RUTA)) fel.push(`foten står vid ${mitt.toFixed(1)}, ${fot}, utanför rutan`);
  return fel;
};
// de valda bilderna som är större än rutan, i den storlek Björn valde dem: saken, så full stacken är, bilden och dess storlek
const STORA_HOGAR: [string, number, string, number, number][] = [
  ['lin', 1, 'lin', 39, 15], ['salva', 1, 'salva', 25, 11], ['horn', 1, 'horn', 18, 17], ['surfisk', 1, 'surfisk', 21, 14], ['torrsvamp', 1, 'torrsvamp', 20, 12], ['torrappel', 1, 'torrappel', 18, 18],
  ['torrrolleka', 1, 'torrrolleka', 15, 21], ['korn', 0.5, 'korn_nagra', 20, 19], ['korn', 1, 'korn_manga', 30, 24], ['slade', 1, 'slade', 41, 15], ['bage', 1, 'bage', 20, 20],
  ['rustning_lader', 1, 'rustning_lader', 19, 12], ['slunga', 1, 'slunga', 17, 11], ['varg', 1, 'varg', 22, 10], ['radjur', 1, 'radjur', 31, 15], ['bjorn', 1, 'bjorn', 48, 23],
];
SCENARIER.hogruta = {
  text: 'Steg 16.1.167, 16.3.411 och 16.3.438: högen står med foten i sin ruta. För varje sak med kartbild ritas en, några och en full stack i full storlek, aldrig förminskad, och en hög av flera bilder är inte bredare än rutan. De stora bilderna sticker upp över rutan. Den som står i högens ruta eller söder om den syns framför högen, den som står norr om den skyms, och en möbel söder om högen ligger framför den. Det som ritas av kod på en hög (vätskan i krukan, skickets stapel) ligger ovanpå högens bilder också när byn har flera hundra högar',
  kor: () => {
    const fel: string[] = [];
    let n = 0;
    const natur = (id: string) => JSON.parse(readFileSync(new URL(`../../../bildstil/bilder/${id}.json`, import.meta.url), 'utf8')) as { rader: string[] };
    const matt = new Map<string, Matt>(), storlek = (id: string) => { let m = matt.get(id); if (!m) { const { rader } = natur(id); matt.set(id, m = { w: rader[0]!.length, h: rader.length }); } return m; };
    const ligger = (k: string) => (SIM.STACK[k] ?? 1) === 1 || !!KARTBILDER[k]?.ensam;
    for (const k of SIM.SAK_LIST) {
      const st = SIM.STACK[k] ?? 1;
      // en sak med flera bilder (leksaken) prövas med var och en
      for (const bild of (VARIANTER[k] ?? [k]).filter(b => KARTBILDER[b])) for (const f of [1 / st, 0.5, 1]) {
        n++; const r = hogRam(k, f, ligger(k), bild), v = r ? hogFel(r, storlek(r.bild)) : ['ingen ram'];
        if (v.length) fel.push(`${bild} ${f === 1 ? 'full' : f === 0.5 ? 'några' : 'en'}: ${v.join(' och ')}`);
      }
    }
    const stora = STORA_HOGAR.filter(([k, f, bild, w, h]) => { const r = hogRam(k, f, ligger(k)); return !r || r.bild !== bild || r.pos.length !== 1 || r.w !== w || r.h !== h || !!hogFel(r, { w, h }).length; }).map(q => q[2]);
    const korn = hogRam('korn', 1)!, hog = STORA_HOGAR.filter(q => q[4] > RUTA + OVER).map(([k, f]) => hogRam(k, f, ligger(k))!); // de högsta når över rutan bakom, med nederkanten på rutans
    const lok = [0.5, 1].map(f => hogRam('lok', f)!); // löken ritas med sina gamla valda bilder, som de är
    // kontrollen själv larmar för en fot utanför rutan (under den, ovanför den och vid sidan), en flerbildshög bredare än rutan och en förminskad bild
    const flytt = (dx: number, dy: number): HogRam => ({ ...korn, x: korn.x + dx, y: korn.y + dy, pos: korn.pos.map(([x, y]) => [x + dx, y + dy]) }), km = storlek('korn_manga'), lin = hogRam('lin', 1)!;
    const larm: [string, string[], string][] = [
      ['foten under rutan', hogFel(flytt(0, 1), km), 'foten'], ['foten ovanför rutan', hogFel(flytt(0, -RUTA), km), 'foten'], ['foten vid sidan', hogFel(flytt(RUTA, 0), km), 'foten'],
      ['två bilder i bredd utanför rutan', hogFel({ bild: 'korn', pos: [[0, 1], [10, 1]], x: 0, y: 1, w: 20, h: 14 }, storlek('korn')), 'bredare'],
      ['en förminskad bild', hogFel(lin, storlek('lin'), iRutan(KARTBILDER.lin!)), 'bilden är'],
    ];
    const stumma = larm.filter(([, f, ord]) => !f.some(q => q.includes(ord))).map(q => q[0]);
    // ordningen: samma lager som sorteras efter zIndex, högen på raden 10 och folk (vuxna och barn) på raderna runt den, mitt på sin ruta
    const Y = 10, ordning = (y: number, r: number) => { const lag = new Container(); const a = new Container(), h = new Container(); lag.sortableChildren = true; a.zIndex = personFot(y, r); h.zIndex = hogFot(Y); lag.addChild(a, h); lag.sortChildren(); return lag.children.indexOf(a) > lag.children.indexOf(h); };
    const framfor = [5, 3.8, 2.8].every(r => ordning(Y + 0.5, r) && ordning(Y + 1.5, r) && ordning(Y + 1, r)), bakom = [5, 3.8, 2.8].every(r => !ordning(Y - 0.5, r) && !ordning(Y - 1.5, r));
    const soder = hogFot(Y + 1) > hogFot(Y);
    // ordningen i en hög när kartan är full: varje ruta på fyra rader har en full hög på sex bilder, och sist ritas en kruka mitt på raden med
    // sin vätska och skickets stapel. Lagret sorteras två gånger, som bildruta efter bildruta med samma bilder
    const lager = new Container(), hogO = new HogOrdning(), W = SIM.KARTA.bredd, KX = W >> 1, bitar: { c: Container; x: number; y: number; vad: string }[] = [];
    lager.sortableChildren = true;
    const rita = (y: number) => {
      let i = 0; hogO.start();
      const ny = (x: number, y: number, vad: string, skikt: 'bild' | 'kod' | 'marke') => { const b = bitar[i] ??= { c: lager.addChild(new Container()), x, y, vad }; i++; Object.assign(b, { x, y, vad }); b.c.zIndex = hogO.ta(x, y, skikt); };
      for (let r = y - 3; r <= y; r++) for (let x = 0; x < W; x++) if (r !== y || x !== KX) for (let q = 0; q < 6; q++) ny(x, r, 'hög', 'bild');
      ny(KX, y, 'kruka', 'bild'); ny(KX, y, 'vätska', 'kod'); ny(KX, y, 'glans', 'kod'); ny(KX, y, 'skick', 'marke');
      lager.sortChildren();
      const plats = new Map(lager.children.map((c, j) => [c as Container, j]));
      return [...bitar].sort((a, b) => plats.get(a.c)! - plats.get(b.c)!);
    };
    rita(Y + 3); const ritat = rita(Y), paKrukan = ritat.filter(q => q.x === KX && q.y === Y).map(q => q.vad).join(', ');
    const rader = ritat.every((q, i) => !i || q.y > ritat[i - 1]!.y || q.y === ritat[i - 1]!.y && q.x >= ritat[i - 1]!.x), langst = Math.max(...bitar.map(q => q.c.zIndex));
    const iRaden = [1, 2, 100, 20000].map(n => radZ(Y * RUTA, n)), radOk = iRaden.every((z, i) => z > (iRaden[i - 1] ?? Y * RUTA) && z < Y * RUTA + 1); // möblerna och stationerna i pileLayer
    // en möbel som är en ruta bred och 26 punkter hög, på raden rad: söder om högen ligger den framför från sin överkant, norr om den bakom
    const kr = { x: 5 * RUTA + korn.x, y: Y * RUTA + korn.y, w: korn.w, h: korn.h }, mobel = (rad: number, x = 5) => skymdFran(kr, Y, [{ x: x * RUTA, y: rad * RUTA - 26, w: RUTA, h: 26, rad }]);
    return [
      [`alla högar står med foten i rutan, i full storlek och inte bredare än rutan när de är flera bilder (${n} prövade${fel.length ? ': ' + fel.slice(0, 6).join(' | ') : ''})`, n > 50 && !fel.length],
      [`de stora valda bilderna ritas i den storlek de valdes (${STORA_HOGAR.length} prövade${stora.length ? ', fel: ' + stora.join(', ') : ''})`, !stora.length],
      [`en hög hög når över rutan bakom med foten kvar på rutans nederkant (${hog.map(r => `${r.bild} ${r.y} till ${r.y + r.h}`).join(', ')})`, hog.length >= 4 && hog.every(r => r.y < -OVER && r.y + r.h === RUTA)],
      [`några och många lökar ritas med sina egna bilder (${lok.map(r => `${r.bild} ${r.w} × ${r.h}`).join(' och ')})`, lok[0]!.bild === 'lok_nagra' && lok[1]!.bild === 'lok_manga'],
      [`kontrollen larmar för ${larm.map(q => q[0]).join(', ')}${stumma.length ? '; larmar inte: ' + stumma.join(', ') : ''}`, !stumma.length],
      ['den som står i högens ruta eller söder om den ritas efter högen, och den som står norr om den före', framfor && bakom],
      ['en hög längre söderut ritas efter en längre norrut', soder],
      [`med ${bitar.length} bilder på högarna ritas krukans delar i ordning (${paKrukan}), och högarna rad för rad från väster till öster`, bitar.length > 2000 && paKrukan === 'kruka, vätska, glans, skick' && rader],
      ['den som står i rutan ritas efter allt på högarna på raden, hur bred kartan än är', [5, 3.8, 2.8].every(r => personFot(Y + 0.5, r) > langst)],
      ['möblerna och stationerna på en rad ritas i den ordning de läggs till och aldrig in på nästa rad', radOk],
      [`en möbel söder om högen ligger framför den från sin överkant (${mobel(Y + 2)}), en på samma rad också, och en norr om den eller vid sidan inte`, mobel(Y + 2) === (Y + 2) * RUTA - 26 && mobel(Y + 1) < Infinity && mobel(Y) === Infinity && mobel(Y + 2, 9) === Infinity],
    ];
  },
};

// steg 16.1.168: lagrens sorter. Det som saknar plats får lagerplatser med sin sort, och maten hamnar inte bland veden eller materialet
SCENARIER.lagersort = {
  lang: true,
  text: 'Steg 16.1.168: en by med mat, ved, material och redskap utan plats får lagerplatser med olika sorter (LAGERSORT), och efter två timmar (30 dygn i spelet) ligger ingen mat i ett vedlager eller ett materiallager',
  kor: () => {
    const s = SIM.createState(9, START);
    setFood(s, 700); SIM.setAmount(s, 'ved', 300); SIM.setAmount(s, 'grenar', 200); SIM.setAmount(s, 'sten', 120); SIM.setAmount(s, 'lera', 60); SIM.setAmount(s, 'flinta', 30); s.fire.ring = true;
    kor(s, 720);
    const zs = SIM.zonesOf(s), sorter = new Set(zs.map(z => z.slag).filter(Boolean));
    const fel = SIM.pilesOf(s).filter(p => p.zone >= 0 && (zs[p.zone].slag === 'bransle' || zs[p.zone].slag === 'material') && SIM.isFood(p.k)).length;
    return [
      [`lagerplatserna har olika sorter (${zs.map(z => `${z.namn}${z.slag ? '' : ' (allt)'}`).join(', ')})`, sorter.size >= 2],
      [`ingen mat ligger i ett vedlager eller materiallager (${fel} högar)`, fel === 0],
      [`varje hög i en lagerplats med sort är av den sorten (${SIM.pilesOf(s).filter(p => p.zone >= 0 && !SIM.allows(zs[p.zone], p.k)).length} fel)`, SIM.pilesOf(s).filter(p => p.zone >= 0 && !SIM.allows(zs[p.zone], p.k)).length <= 4],
    ];
  },
};

// steg 16.1.169: ordningen i lagret. Lika saker står i grupper, och det som hämtas oftast ligger närmast byns mitt
SCENARIER.lagerordning = {
  text: 'Steg 16.1.169 och 16.3.51: en tom lagerplats på 6 × 5 rutor fylls med fyra slag i blandad ordning. Varje hög som inte är ensam av sitt slag har en granne av samma slag, och det slag som förbrukas mest ligger närmast mitten. Två slag med olika stora högar (flinta, 20 på en ruta, och virke, 2) kommer i samma ordning inne i lagret som när lagret väljs (oftaHamtas, per hög)',
  kor: () => {
    // en by med en tom lagerplats på 6 × 5 rutor vid sidan av byns mitt, förbrukningen f och högarna i ordningen ks. Medelavståndet för
    // varje slag till den ruta i lagret som är närmast byns mitt
    const fyll = (f: Record<string, number>, STACK: Record<string, number>, ks: string[]) => {
      const s = SIM.createState(1, START);
      const fri = (x: number, y: number) => { for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) if (!SIM.inMap(x + i, y + j) || !SIM.usable(s, x + i, y + j, true) || SIM.stationAt(s, x + i, y + j)) return false; return true; };
      const at = iRing(SIM.omrade(s).mitt, 8, 24, 24, (x, y) => fri(x, y) && { x, y }); // vid sidan av byns mitt, som en lagerplats som läggs till
      if (!at) return undefined;
      s.lagren = [{ x: at.x, y: at.y, w: 6, h: 5, prio: 1 }];
      s.stackar = []; s.ting = SIM.tingOf(s).filter(t => !((t.x ?? -1) >= at.x && (t.x ?? -1) < at.x + 6 && (t.y ?? -1) >= at.y && (t.y ?? -1) < at.y + 5));
      SIM.touch(s);
      s.forbruk = { ...f };
      for (const k of ks) SIM.put(s, k, STACK[k]);
      const ps = SIM.pilesOf(s).filter(p => p.zone === 0), m = SIM.omrade(s).mitt; // byns mitt med den nya lagerplatsen
      let mx = at.x, my = at.y, md = Infinity;
      for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { const d = Math.hypot(at.x + i - m.x, at.y + j - m.y); if (d < md) { md = d; mx = at.x + i; my = at.y + j; } }
      const avst = (k: string) => { const q = ps.filter(p => p.k === k); return q.reduce((a, p) => a + Math.hypot(p.x - mx, p.y - my), 0) / Math.max(1, q.length); };
      return { s, at, ps, avst };
    };
    const ordning = ['lera', 'virke', 'sten', 'flinta', 'sten', 'virke', 'lera', 'flinta', 'sten', 'lera', 'virke', 'flinta', 'sten', 'lera', 'virke', 'flinta', 'sten', 'virke'];
    const a = fyll({ sten: 10, lera: 5, flinta: 2, virke: 1 }, { sten: 10, lera: 10, flinta: 20, virke: 2 }, ordning);
    if (!a) return [['en fri plats på 6 × 5 rutor', false]];
    const { ps, at, avst } = a;
    const grannar = (p: SIM.Pile) => ps.some(q => q !== p && q.k === p.k && Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y)) === 1); // grannrutan, också på snedden
    const ensamma = ps.filter(p => ps.filter(q => q.k === p.k).length > 1 && !grannar(p));
    const rad = ['sten', 'lera', 'flinta', 'virke'].map(k => `${k} ${avst(k).toFixed(1)}`).join(', ');
    // steg 16.3.51: flintan tas mer av i hela saker (10 mot 2) men virket i högar (2 / 2 = 1 hög mot 10 / 20 = en halv). Valet av lager
    // (oftaHamtas, som zonVarde läser) säger att virket hämtas oftare, och då ligger virket närmare mitten också inne i lagret
    const b = fyll({ flinta: 10, virke: 2 }, { flinta: 20, virke: 2 }, ['flinta', 'virke', 'flinta', 'virke', 'flinta', 'virke', 'flinta', 'virke']);
    if (!b) return [['en fri plats på 6 × 5 rutor', false]];
    const ov = SIM.oftaHamtas(b.s, 'virke'), of = SIM.oftaHamtas(b.s, 'flinta');
    return [
      [`alla ${ordning.length} högar ligger i lagerplatsen (${ps.length})`, ps.length === ordning.length],
      [`varje hög som inte är ensam av sitt slag har en granne av samma slag (${ensamma.length} utan: ${ensamma.map(p => `${p.k} ${p.x - at.x},${p.y - at.y}`).join(', ')})`, ensamma.length === 0],
      [`stenen, som förbrukas mest, ligger närmast mitten (medelavstånd ${rad})`, ['lera', 'flinta', 'virke'].every(k => avst('sten') < avst(k))],
      [`valet av lager räknar virket som oftare hämtat än flintan (oftaHamtas ${ov.toFixed(2)} mot ${of.toFixed(2)})`, ov > of],
      [`alla 8 högar av flinta och virke ligger i lagerplatsen (${b.ps.length})`, b.ps.length === 8],
      [`inne i lagret ligger virket också närmare mitten än flintan (medelavstånd virke ${b.avst('virke').toFixed(1)}, flinta ${b.avst('flinta').toFixed(1)})`, b.avst('virke') < b.avst('flinta')],
    ];
  },
};

SCENARIER.skylt = {
  text: 'Steg 16.1.170: lagerSkylt ger en skylt med sortens symbol för varje lagerplats med sort och ingen för en utan sort, och skylten står inom lagerplatsen, i hörnet närmast byns mitt',
  kor: () => {
    const s = SIM.createState(1, START), z0 = SIM.zonesOf(s)[0], m = SIM.omrade(s).mitt;
    const zs: SIM.Zone[] = [{ ...z0, slag: undefined }, ...SIM.LAGERSORT_LIST.map((k, i) => ({ x: z0.x + 8 * (i + 1), y: z0.y, w: 3, h: 2, slag: k }))];
    const sk = zs.map(z => SIM.lagerSkylt(s, z));
    const hörn = (z: SIM.Zone, q: { x: number; y: number }) => [[z.x, z.y], [z.x + z.w - 1, z.y], [z.x, z.y + z.h - 1], [z.x + z.w - 1, z.y + z.h - 1]].every(([x, y]) => Math.hypot(q.x - m.x, q.y - m.y) <= Math.hypot(x - m.x, y - m.y) + 1e-9);
    return [
      ['ingen skylt för en lagerplats utan sort', sk[0] === undefined],
      [`rätt symbol för varje sort (${sk.slice(1).map(q => q?.ikon).join(' ')})`, zs.slice(1).every((z, i) => sk[i + 1]?.ikon === SIM.LAGERSORT[z.slag!].ikon)],
      ['skylten står inom lagerplatsen', zs.slice(1).every((z, i) => { const q = sk[i + 1]; return !!q && SIM.inZone(z, q.x, q.y); })],
      ['skylten står i hörnet närmast byns mitt', zs.slice(1).every((z, i) => hörn(z, sk[i + 1]!))],
      [`texten säger namnet och vad lagret tar emot (${sk[2]?.text})`, sk.slice(1).every(q => !!q && q.text.includes(':'))],
    ];
  },
};

SCENARIER.stationshylla = {
  text: 'Steg 16.1.171: i en verkstad med en slöjdbänk ligger inget på hyllan som slöjdbänkens arbete inte använder, ett hus med ett örtkök får en hylla med det örtköket använder, och en garvningsställning ute får en lagerruta bredvid sig med skinn',
  kor: () => {
    const bygg = (s: SIM.State, k: SIM.StationSlag) => {
      const p = s.people[0]; p.skill[SIM.kunnaSkill('station')] = SIM.KUNTAL.mitt;
      for (const [m, n] of Object.entries((SIM.STATIONER[k] as SIM.StationDef).av ?? {})) SIM.setAmount(s, m, SIM.amountOf(s, m) + n);
      const tk = (): SIM.Task => ({ act: 'station', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '', tool: k });
      let t: SIM.Station | undefined;
      for (let n = 0; n < 4; n++) { const q = tk(); SIM.startStation(s, p, q); t = SIM.stationById(s, q.ref); if (!t) break; SIM.workStation(s, p, q, (q.until - s.now) / 1000 + 1); SIM.finishStation(s, p, q); if (SIM.isKlar(t)) break; }
      return t && SIM.isKlar(t) ? t : undefined;
    };
    const hyllan = (s: SIM.State, id?: number) => SIM.zonesOf(s).find(z => z.hus === id && z.w * z.h <= 1);
    // en verkstad med en slöjdbänk, där arbetet vid bänken har tagit grenar och hö, och grillen kött
    const s = SIM.createState(1, START); const hus = medHus(s); if (hus) { hus.fn = 'verkstad'; SIM.touch(s); }
    const bank = bygg(s, 'flatarbank');
    s.actForbruk = { korg: { grenar: 4 }, tvinna: { torrgras: 3 }, grilla: { kott: 5 } };
    SIM.stepByggnader(s);
    const h1 = hyllan(s, hus?.id), b1 = h1?.bara ?? [];
    SIM.setAmount(s, 'ved', SIM.amountOf(s, 'ved') + 40); SIM.setAmount(s, 'kott', SIM.amountOf(s, 'kott') + 10); SIM.setAmount(s, 'grenar', SIM.amountOf(s, 'grenar') + 10);
    kor(s, 24);
    const h1b = hyllan(s, hus?.id), anv = SIM.stationAnv(s, 'flatarbank');
    const pa = h1b ? SIM.pilesOf(s).filter(p => SIM.inZone(h1b, p.x, p.y) && p.n > 1e-9) : [];
    // ett hus med ett örtkök, där kokandet av salva har tagit talg och rölleka
    const s2 = SIM.createState(1, START); const hus2 = medHus(s2); if (hus2) { hus2.fn = 'verkstad'; SIM.touch(s2); }
    const ort = bygg(s2, 'ortkok');
    s2.actForbruk = { koka_salva: { talg: 2, rolleka: 3 } };
    SIM.stepByggnader(s2);
    const h2 = hyllan(s2, hus2?.id);
    // en garvningsställning ute, där garvandet har tagit skinn
    const s3 = SIM.createState(1, START), { w, h } = SIM.storlekAv({ k: 'garvning' } as SIM.Station);
    const fri = (x: number, y: number) => { for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if (!SIM.inMap(x + i, y + j) || !SIM.usable(s3, x + i, y + j, true) || SIM.stationAt(s3, x + i, y + j) || SIM.roomAt(s3, x + i, y + j)) return false; return true; };
    const ute = iRing(SIM.bynsMitt(s3), 5, 30, 24, (x, y) => fri(x, y) && { x, y });
    if (!ute) return [['en plats ute för garvningsställningen', false]];
    const g: SIM.Station = { id: (s3.nextStation = (s3.nextStation ?? 0) + 1), k: 'garvning', x: ute.x, y: ute.y, kvar: 0 };
    (s3.stationer ??= []).push(g); s3.byggV = (s3.byggV ?? 0) + 1;
    s3.actForbruk = { [SIM.GARVA_ACTS[0]]: { skinn: 3 } };
    SIM.stepByggnader(s3);
    const z3 = SIM.zonesOf(s3).find(z => z.stn === g.id);
    const bredvid = !!z3 && z3.x >= g.x - 1 && z3.x <= g.x + w && z3.y >= g.y - 1 && z3.y <= g.y + h && !(z3.x >= g.x && z3.x < g.x + w && z3.y >= g.y && z3.y < g.y + h);
    return [
      ['slöjdbänken och örtköket byggs', !!bank && !!ort],
      [`verkstadens hylla tar emot det slöjdbänken använder (${b1.join(', ')})`, b1.includes('grenar') && b1.includes('torrgras')],
      ['verkstadens hylla tar inte emot ved eller kött', !b1.includes('ved') && !b1.includes('kott')],
      [`efter ett dygn ligger inget på hyllan som slöjdbänken inte använder (${pa.map(p => p.k).join(', ') || 'tom'})`, !!h1b && pa.every(p => anv.includes(p.k))],
      [`hyllan med örtköket tar emot det örtköket använder (${h2?.bara?.join(', ')})`, !!h2?.bara?.includes('talg') && !!h2.bara.includes('rolleka')],
      [`garvningsställningen ute får en lagerruta bredvid sig (${z3 ? `${z3.x - g.x},${z3.y - g.y}` : 'ingen'})`, bredvid],
      [`lagerrutan tar emot skinn (${z3?.bara?.join(', ')})`, !!z3?.bara?.includes('skinn')],
      ['lagerrutan ligger inte på ett gångstråk', !!z3 && !SIM.strakI(s3, z3.x, z3.y, 1, 1)],
    ];
  },
};

SCENARIER.hyllautanplanka = {
  lang: true,
  text: 'Steg 16.1.172: en by som kan göra hyllor och har ett fullt förrådshus, rep och virke men ingen planka planerar en hylla, gör en planka vid klyvplatsen och ställer hyllan innan ett nytt förrådshus börjar byggas',
  kor: () => {
    const s = SIM.createState(6, START);
    klockan(s); byggare(s);
    for (let i = 0; i < 4 && !SIM.housesOf(s).some(h => h.fn === 'forrad' && h.klar); i++) {
      for (const k of ['ved', 'grenar', 'sten', 'torrgras', 'bar', 'rotter', 'kantarell', 'abborre', 'flinta', 'kanin']) SIM.put(s, k, 60);
      SIM.planBuild(s); byggKlart(s);
    }
    const h = SIM.housesOf(s).find(q => q.fn === 'forrad' && q.klar), z = SIM.zonesOf(s).find(q => q.hus === h?.id);
    if (!h || !z) return [['byn har ett förrådshus', false]];
    for (const k of ['ved', 'sten', 'torrgras', 'bar', 'rotter', 'kantarell', 'abborre', 'flinta', 'kanin']) SIM.setAmount(s, k, 0);
    SIM.setAmount(s, 'virke', 20); SIM.setAmount(s, 'plankor', 0); SIM.setAmount(s, 'rep', 4);
    SIM.setAmount(s, 'grenar', SIM.rutaOf('grenar') * (z.w * z.h + 12));
    // byn har mat och elden brinner (steg 16.3.190): utan mat svälter den lilla byn, blir arg och slåss, och då byggs inget. Scenariot
    // ställer upp en by där hyllan är det som prövas
    setMat(s, { torkat: 60, bar: 40 }); tandEld(s);
    for (const p of s.people) p.tek = { ...p.tek, hylla: 1, klyvplats: 1 };
    // en klyvplats ute, där plankorna klyvs
    const { w, h: hh } = SIM.storlekAv({ k: 'klyvplats' } as SIM.Station);
    const hogar = new Set(SIM.pilesOf(s).map(p => p.y * SIM.W + p.x));
    const fri = (x: number, y: number) => { for (let j = -1; j <= hh + 1; j++) for (let i = -1; i <= w; i++) if (!SIM.inMap(x + i, y + j) || !SIM.usable(s, x + i, y + j, true) || SIM.stationAt(s, x + i, y + j) || SIM.roomAt(s, x + i, y + j) || SIM.zoneAt(s, x + i, y + j) >= 0 || hogar.has((y + j) * SIM.W + x + i)) return false; return true; };
    const ute = iRing(SIM.bynsMitt(s), 4, 30, 24, (x, y) => fri(x, y) && { x, y });
    if (!ute) return [['en plats ute för klyvplatsen', false]];
    (s.stationer ??= []).push({ id: (s.nextStation = (s.nextStation ?? 0) + 1), k: 'klyvplats', x: ute.x, y: ute.y, kvar: 0 }); s.byggV = (s.byggV ?? 0) + 1;
    SIM.touch(s);
    for (let i = 0; i < 4 && !s.hyllPlan && !SIM.housesOf(s).some(q => !q.klar); i++) SIM.planBuild(s);
    const hp = s.hyllPlan, nyttFore = () => SIM.housesOf(s).some(q => !q.klar && q.fn === 'forrad');
    const utanRovdjur = (q: SIM.State) => { q.vargar = []; q.bjornFalld = SIM.yearNo(q); }; // ingen björn och inga vargar: en björn dödade två av de fyra vuxna
    utanRovdjur(s);
    let t = 0, plankaGjord = false, nytt = nyttFore();
    const hylla = () => SIM.stationerOf(s).find(q => q.k === 'hylla' && SIM.isKlar(q));
    while (t < 240 && !hylla() && !nytt) { kor(s, 1, utanRovdjur); t++; plankaGjord ||= (s.stat?.['gjort_plankor'] ?? 0) > 0 || SIM.amountOf(s, 'plankor') > 0 || !!hylla(); nytt = nyttFore(); }
    return [
      [`utan planka planerar byggplanen en hylla i förrådshuset (${JSON.stringify(hp)})`, !!hp && SIM.inZone(z, hp.x, hp.y)],
      ['byn gör en planka', plankaGjord],
      [`hyllan står efter ${t} timmar`, !!hylla()],
      ['inget nytt förrådshus börjar byggas innan dess', !nytt],
    ];
  },
};

SCENARIER.lagerutevag = {
  text: 'Steg 16.1.173: en by som kan göra hyllor och har ett fullt förrådshus ställer en hylla i stället för att göra lagret ute större, en by utan tekniken och utan förrådshus gör lagret ute större, och en tom lagerplats ute försvinner efter ett dygn',
  kor: () => {
    const ute = (s: SIM.State) => SIM.zonesOf(s).filter(z => !SIM.fastZon(z)).reduce((n, z) => n + z.w * z.h, 0);
    // en by med ett förrådshus fullt av skinn, och fler skinn utan plats
    const s = SIM.createState(6, START);
    klockan(s); byggare(s);
    for (let i = 0; i < 4 && !SIM.housesOf(s).some(h => h.fn === 'forrad' && h.klar); i++) {
      for (const k of ['ved', 'grenar', 'sten', 'torrgras', 'bar', 'rotter', 'kantarell', 'abborre', 'flinta', 'kanin']) SIM.put(s, k, 60);
      SIM.planBuild(s); byggKlart(s);
    }
    const h = SIM.housesOf(s).find(q => q.fn === 'forrad' && q.klar), z = SIM.zonesOf(s).find(q => q.hus === h?.id);
    if (!h || !z) return [['byn har ett förrådshus', false]];
    for (const k of ['ved', 'grenar', 'sten', 'torrgras', 'bar', 'rotter', 'kantarell', 'abborre', 'flinta', 'kanin']) SIM.setAmount(s, k, 0);
    SIM.setAmount(s, 'plankor', 4); SIM.setAmount(s, 'rep', 4);
    const fyll = (v: SIM.State, n: number) => { SIM.setAmount(v, 'skinn', SIM.rutaOf('skinn') * n); v.utanPlats = { v: 5, f: SIM.utanPlatsSkadas(v).reduce((m, a) => m + SIM.forlustPerTim(v, a), 0), t: v.now }; }; // skinnen har legat ute utan plats en tid och tar skada (steg 16.3.123)
    const allaRutor = SIM.zonesOf(s).reduce((n, q) => n + q.w * q.h, 0);
    fyll(s, allaRutor + 12);
    for (const p of s.people) p.tek = { ...p.tek, hylla: 1 };
    const fore = ute(s); SIM.planLager(s);
    const medHylla = !!s.hyllPlan, vaxte = ute(s) - fore;
    // en by utan tekniken, utan förrådshus och utan någon som bygger
    const b = SIM.createState(6, START);
    klockan(b);
    for (const p of b.people) p.tek = { ...p.tek, hylla: 0, timmervagg: 0 };
    const rutorB = SIM.zonesOf(b).reduce((n, q) => n + q.w * q.h, 0);
    fyll(b, rutorB + 6);
    const foreB = ute(b), antalB = SIM.zonesOf(b).length; SIM.planLager(b);
    const vaxteB = ute(b) - foreB;
    // en tom lagerplats ute bredvid byns första
    const t = SIM.createState(6, START), z0 = SIM.zonesOf(t)[0];
    const fri = (x: number, y: number) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) if (!SIM.inMap(x + i, y + j) || !SIM.usable(t, x + i, y + j, true) || SIM.zoneAt(t, x + i, y + j) >= 0 || SIM.pilesOf(t).some(p => p.x === x + i && p.y === y + j)) return false; return true; };
    const at = iRing({ x: z0.x, y: z0.y }, 6, 20, 24, (x, y) => fri(x, y) && { x, y });
    if (!at) return [['en plats för en tom lagerplats', false]];
    SIM.zonesOf(t).push({ x: at.x, y: at.y, w: 2, h: 2, namn: 'Lagerplats 2' }); SIM.changed(t);
    SIM.tidyStore(t);
    const kvarForst = SIM.zonesOf(t).length === 2;
    t.now += SIM.LAGER.tomBort * SIM.DAY + SIM.HOUR;
    SIM.tidyStore(t);
    const bort = SIM.zonesOf(t).length === 1 && SIM.zonesOf(t)[0] === z0;
    return [
      [`med tekniken och ett fullt förrådshus planerar byn en hylla (${JSON.stringify(s.hyllPlan)}) och gör inte lagret ute större (${vaxte} rutor till)`, medHylla && vaxte === 0],
      [`utan tekniken och förrådshuset gör byn lagret ute större (${vaxteB} rutor till, ${SIM.zonesOf(b).length - antalB} nya lagerplatser)`, vaxteB > 0],
      ['den tomma lagerplatsen står kvar först', kvarForst],
      ['efter ett dygn är den tomma lagerplatsen borta, och byns första står kvar', bort],
    ];
  },
};

SCENARIER.agarhog = {
  text: 'Steg 16.1.174: det en familj äger helt läggs i familjens kista. En familj som äger sex redskap och har en kista med plats får redskapen i kistan, en hög som familjen äger läggs i kistan och en hög som familjen äger i byns lager bärs hem dit, och en hög som ägs av två familjer ligger kvar i byns lager',
  kor: () => {
    const s = createState(6, START); klockan(s); tandEld(s); medHus(s);
    const [p, q] = living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen), r = living(s).find(x => x !== p && x !== q && !SIM.isFamily(p, x) && !SIM.isFamily(q, x));
    p.partner = q.id; q.partner = p.id;
    // en kista i rummet där p sover, på en ledig ruta
    const b = SIM.bedTile(s, p), rum = b !== undefined ? SIM.roomAt(s, b % SIM.W, Math.floor(b / SIM.W)) : undefined;
    const fri = rum?.tiles.find(i => i !== b && !SIM.stationAt(s, i % SIM.W, Math.floor(i / SIM.W)) && !SIM.living(s).some(x => SIM.bedTile(s, x) === i));
    if (fri === undefined) return [[`p sover i ett rum med en ledig ruta för kistan (säng ${b}, ${p.name} ${SIM.ageOf(p, s.now).toFixed(0)} år, ${living(s).length} bybor)`, false]];
    const kista: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'kista', x: fri % SIM.W, y: Math.floor(fri / SIM.W), kvar: 0, inne: 1, ag: p.id };
    const fri2 = rum!.tiles.find(i => i !== b && i !== fri && !SIM.stationAt(s, i % SIM.W, Math.floor(i / SIM.W)) && !SIM.living(s).some(x => SIM.bedTile(s, x) === i));
    SIM.stationerOf(s).push(kista); s.byggV = (s.byggV ?? 0) + 1;
    // q har också en kista i samma rum: familjens kistor tar emot det familjen äger
    const kista2: SIM.Station | undefined = fri2 === undefined ? undefined : { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'kista', x: fri2 % SIM.W, y: Math.floor(fri2 / SIM.W), kvar: 0, inne: 1, ag: q.id };
    if (kista2) { SIM.stationerOf(s).push(kista2); s.byggV = (s.byggV ?? 0) + 1; }
    const iEnKista = (a?: { x: number; y: number }) => !!a && [kista, kista2].some(t => t && t.x === a.x && t.y === a.y);
    // sex redskap: tre är p:s och tre är q:s
    const egna = [...['yxa', 'kniv', 'yxa'].map(k => SIM.newTing(s, k, 1, p.id)), ...['kniv', 'yxa', 'kniv'].map(k => SIM.newTing(s, k, 1, q.id))];
    SIM.placeTools(s); SIM.stepStationer(s); SIM.placeTools(s);
    const iKistan = egna.filter(t => t.vid === kista.id || t.vid === kista2?.id).length;
    // en hög skinn som familjen äger läggs i kistan, en hög ben som p och r (en annan familj) äger i byns lager
    SIM.put(s, 'skinn', 2, { [p.id]: 1, [q.id]: 1 });
    const skinn0 = SIM.stacksOf(s).find(a => a.k === 'skinn' && a.n > 0 && !!a.ag?.[p.id]), skinn = skinn0 && { ...skinn0, ag: skinn0.ag && { ...skinn0.ag } };
    const benDel = r ? { [p.id]: 1, [r.id]: 1 } : { [p.id]: 1 };
    SIM.put(s, 'ben', 2, benDel);
    const ben = SIM.stacksOf(s).find(a => a.k === 'ben' && a.n > 0 && !!a.ag?.[p.id]);
    // en hög läder som familjen äger ligger i byns lager: den bärs hem
    const z0 = SIM.zonesOf(s)[0], lz = { x: z0.x + z0.w - 1, y: z0.y + z0.h - 1 };
    SIM.stacksOf(s).push({ k: 'lader', n: 1, c: 1, x: lz.x, y: lz.y, ag: { [q.id]: 1 } }); SIM.changed(s);
    const lader = () => SIM.stacksOf(s).find(a => a.k === 'lader' && a.n > 0);
    const fore = SIM.haulJob(s);
    let h = 0; while (h < 24 && !iEnKista(lader())) { kor(s, 1); h++; }
    const benNu = SIM.stacksOf(s).find(a => a.k === 'ben' && a.n > 0 && !!a.ag?.[p.id]);
    return [
      [`familjens sex redskap ligger i kistan (${iKistan} av 6)`, iKistan === 6],
      [`skinnet som familjen äger läggs i en av familjens kistor`, iEnKista(skinn)],
      [`benen som två familjer äger ligger i byns lager (${r ? r.name : 'ingen annan familj'}; ${ben ? `${ben.x},${ben.y}` : 'inga'} då, ${benNu ? `${benNu.x},${benNu.y}` : 'inga'} nu)`, !!r && !!ben && SIM.isStored(s, ben.x, ben.y) && !iEnKista(ben) && (!benNu || !iEnKista(benNu))],
      [`lädret i byns lager bärs hem till en av familjens kistor (${h} timmar; bärlistan: ${fore?.why ?? 'inget'})`, !!kista2 && iEnKista(lader())],
    ];
  },
};

SCENARIER.fullkista = {
  text: 'Steg 16.1.174 och 2.10.18: en kista full av redskap tar inte emot fler. Redskapet som inte ryms ligger kvar i byns lager och bärs inte fram och tillbaka, och när kistan får plats kommer det dit',
  kor: () => {
    const s = createState(6, START); klockan(s); tandEld(s); medHus(s);
    const p = living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    const b = SIM.bedTile(s, p), rum = b !== undefined ? SIM.roomAt(s, b % SIM.W, Math.floor(b / SIM.W)) : undefined;
    const fri = rum?.tiles.find(i => i !== b && !SIM.stationAt(s, i % SIM.W, Math.floor(i / SIM.W)) && !living(s).some(x => SIM.bedTile(s, x) === i));
    if (fri === undefined) return [['p sover i ett rum med en ledig ruta för kistan', false]];
    const kista: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'kista', x: fri % SIM.W, y: Math.floor(fri / SIM.W), kvar: 0, inne: 1, ag: p.id };
    SIM.stationerOf(s).push(kista); s.byggV = (s.byggV ?? 0) + 1;
    // slagträn: ingen arbetar med dem, så att de ligger där de lagts. Kistan är full, och ett till ligger i lagret
    const egna = Array.from({ length: SIM.STATION.kistaTing + 1 }, () => SIM.newTing(s, 'slagtra', 1, p.id));
    SIM.placeTools(s); SIM.stepStationer(s); SIM.placeTools(s);
    const iKistan = () => egna.filter(t => t.vid === kista.id).length, over = egna.find(t => t.vid === undefined);
    const full = iKistan(), iLagret = !!over && over.x !== undefined && SIM.isStored(s, over.x, over.y!);
    const forslag = SIM.haulJob(s)?.why ?? 'inget';
    const sett = new Set<unknown>(); let tagna = 0;
    kor(s, 4, () => { for (const q of living(s)) { const tk = q.task; if (tk?.act !== 'bara' || sett.has(tk)) continue; sett.add(tk); if (tk.why?.includes('ägarens kista')) tagna++; } });
    const kvar = iKistan();
    // ett av dem i kistan blir byns: då finns det plats för det som låg i lagret
    const ut = egna.find(t => t.vid === kista.id); if (ut) ut.agare = SIM.BYN;
    SIM.stepStationer(s); SIM.placeTools(s);
    return [
      [`kistan är full (${full} av ${SIM.STATION.kistaTing}), och slagträet som inte ryms ligger i byns lager`, full === SIM.STATION.kistaTing && iLagret],
      [`ingen ska bära det till den fulla kistan (bärlistan: ${forslag})`, !forslag.includes('ägarens kista')],
      [`det bärs inte fram och tillbaka (${tagna} gånger på fyra timmar), och kistan är full (${kvar})`, tagna === 0 && kvar <= SIM.STATION.kistaTing],
      ['när kistan får plats kommer det dit', !!over && over.vid === kista.id],
    ];
  },
};

SCENARIER.fylltlager = {
  text: 'Steg 10.2.44 och 12.1.190: lagret fylls medan bärlistan gäller. Kniven som ligger på marken ska bäras in när det finns plats, men inte när lagren och ringen runt dem har fyllts sedan listan räknades: då skulle den läggas tillbaka där den låg och lyftas igen, om och om igen. När det blir plats igen bärs den in',
  kor: () => {
    const s = createState(6, START); klockan(s); tandEld(s);
    // kniven ligger alldeles utanför ringen runt lagret
    const z0 = SIM.zonesOf(s)[0], ring = (z: SIM.Zone, x: number, y: number, r: number) => x >= z.x - r && x < z.x + z.w + r && y >= z.y - r && y < z.y + z.h + r;
    let at: { x: number; y: number } | undefined;
    for (let r = SIM.LAGER.bredvid + 1; r < 12 && !at; r++) for (let y = z0.y - r; y < z0.y + z0.h + r && !at; y++) for (let x = z0.x - r; x < z0.x + z0.w + r && !at; x++)
      if (SIM.usable(s, x, y) && !SIM.isStored(s, x, y) && !SIM.nagotPa(s, x, y) && !SIM.zonesOf(s).some(z => ring(z, x, y, SIM.LAGER.bredvid))) at = { x, y };
    if (!at) return [['en ledig ruta utanför lagret', false]];
    const kniv = SIM.newTing(s, 'kniv', 1, SIM.BYN); kniv.x = at.x; kniv.y = at.y; SIM.changed(s);
    for (const t of SIM.lying(s)) if (t !== kniv && !SIM.isStored(s, t.x!, t.y!)) t.x = t.y = undefined; // bara kniven ligger ute
    SIM.placeTools(s);
    const vill = () => { const h = SIM.haulJob(s); return !!h && Math.floor(h.x) === at!.x && Math.floor(h.y) === at!.y; };
    const plats = vill();
    // lagren och ringen fylls med sten inom samma timme: listan är densamma
    const fyllt: { x: number; y: number }[] = [], r = SIM.LAGER.bredvid;
    for (const z of SIM.zonesOf(s)) for (let y = z.y - r; y < z.y + z.h + r; y++) for (let x = z.x - r; x < z.x + z.w + r; x++)
      if (!(x === at.x && y === at.y) && !SIM.nagotPa(s, x, y)) { SIM.stacksOf(s).push({ k: 'sten', n: SIM.rutaOf('sten'), c: 1, x, y }); fyllt.push({ x, y }); }
    SIM.changed(s);
    const fullt = vill(), p = living(s)[0], t = { act: 'bara', phase: 'back', tx: at.x + 0.5, ty: at.y + 0.5, until: s.now, carry: 0, why: '', ting: [kniv.id] } as SIM.Task;
    kniv.x = kniv.y = undefined; kniv.lass = p.id; // lyft
    const b = SIM.backSpot(s, t), dit = Math.hypot(Math.floor(b.x) - at.x, Math.floor(b.y) - at.y);
    kniv.lass = undefined; kniv.x = at.x; kniv.y = at.y;
    s.stackar = SIM.stacksOf(s).filter(a => !fyllt.some(q => q.x === a.x && q.y === a.y)); SIM.changed(s);
    return [
      ['kniven på marken ska bäras in när det finns plats', plats],
      [`när lagret har fyllts bärs den inte: den skulle hamna ${dit.toFixed(0)} rutor från där den låg`, !fullt && dit <= SIM.LAGER.barFullt],
      ['när det finns plats igen ska den bäras in', vill()],
    ];
  },
};

SCENARIER.tillbakaruta = {
  text: 'Steg 10.2.44 och 12.1.190: allt är fullt i och runt lagren, och bandet ligger på den lediga ruta som är närmast lagret. En ruta längre bort från lagret men närmare byn är också ledig. Den som lyfter bandet skulle lägga det på samma ruta igen, så ingen bär det. Är rutan närmare byn också närmast lagret bärs bandet dit',
  kor: () => {
    const s = createState(6, START); klockan(s); tandEld(s);
    const k = 'tecken_benband', z = SIM.zonesOf(s)[0], ring = (x: number, y: number) => Math.max(z.x - x, x - (z.x + z.w - 1), z.y - y, y - (z.y + z.h - 1));
    const fri = (x: number, y: number) => SIM.usable(s, x, y) && !SIM.isStored(s, x, y) && !SIM.nagotPa(s, x, y) && !SIM.stubbeOn(s, x, y);
    for (const t of SIM.lying(s)) if (!SIM.isStored(s, t.x!, t.y!)) t.x = t.y = undefined;
    SIM.placeTools(s);
    const rutor: { x: number; y: number; r: number; d: number }[] = [];
    for (let y = z.y - 16; y < z.y + z.h + 16; y++) for (let x = z.x - 16; x < z.x + z.w + 16; x++) if (SIM.inMap(x, y) && fri(x, y) && ring(x, y) > SIM.LAGER.bredvid) rutor.push({ x, y, r: ring(x, y), d: SIM.utanforByn(s, x, y) });
    // rutan utanför byn (langt) och en ruta i byn som ligger längre från lagret (langre) eller närmare det (narmare)
    const par = rutor.filter(q => q.d >= 3).sort((a, b) => a.r - b.r).map(langt => ({ langt, langre: rutor.find(q => q.d === 0 && q.r > langt.r), narmare: rutor.find(q => q.d === 0 && q.r < langt.r) })).find(q => q.langre && q.narmare);
    if (!par) return [['två lediga rutor, en utanför byn och en i byn', false]];
    const band = SIM.newTing(s, k, 1, SIM.BYN); band.x = par.langt.x; band.y = par.langt.y;
    const prova = (ledig: { x: number; y: number }) => {
      const c = SIM.cloneState(s), R = SIM.LAGER.bredvid, g = SIM.tingOf(c).find(t => t.id === band.id)!;
      const fyll = (x: number, y: number) => { if (SIM.inMap(x, y) && !SIM.nagotPa(c, x, y) && !(x === ledig.x && y === ledig.y)) SIM.stacksOf(c).push({ k: 'sten', n: SIM.rutaOf('sten'), c: 1, x, y }); };
      for (const q of SIM.zonesOf(c)) for (let y = q.y - R; y < q.y + q.h + R; y++) for (let x = q.x - R; x < q.x + q.w + R; x++) fyll(x, y);
      for (const q of rutor) fyll(q.x, q.y);
      SIM.changed(c);
      const h = SIM.haulJob(c), vill = !!h && h.k === k;
      const t = { act: 'bara', phase: 'back', tx: g.x! + 0.5, ty: g.y! + 0.5, until: c.now, carry: 0, why: '', ting: [g.id] } as SIM.Task;
      g.x = g.y = undefined; g.lass = living(c)[0].id; SIM.changed(c); // lyft
      const b = SIM.backSpot(c, t);
      return { vill, x: Math.floor(b.x), y: Math.floor(b.y) };
    };
    const kvar = prova(par.langre!), in_ = prova(par.narmare!);
    return [
      [`bandet skulle läggas på samma ruta igen (${kvar.x}, ${kvar.y}), och ingen lyfter det`, kvar.x === par.langt.x && kvar.y === par.langt.y && !kvar.vill],
      [`är rutan i byn närmast lagret bärs bandet dit (${in_.x}, ${in_.y})`, in_.x === par.narmare!.x && in_.y === par.narmare!.y && in_.vill],
    ];
  },
};

SCENARIER.utlager = {
  text: 'Steg 16.1.175: en by med fulla lager nära mitten, mat som äts varje dag och frön som sås en gång om året får ett utlager minst LAGER.utMin från mitten, och fröna ligger där medan maten ligger nära mitten',
  kor: () => {
    const s = createState(6, START); klockan(s); tandEld(s);
    // maten (bär) hämtas varje dag, fröna nästan aldrig
    // det andra i lagret hämtas lika ofta som maten (per hög), så att fröna är det enda som hämtas sällan. Hålls så varje timme
    const slag = SIM.SAK_LIST;
    s.founded = s.now - SIM.FORRAD.forbrukDygn * SIM.DAY; // byn har levt så länge att den vet vad som hämtas sällan (oftaHamtas)
    const anvand = () => { s.forbruk = { bar: 20, rovfron: 0.01 }; for (const k of slag) if (k !== 'bar' && k !== 'rovfron') s.forbruk[k] = 20 / SIM.rutaOf('bar') * SIM.rutaOf(k); };
    anvand();
    // lagren nära mitten fylls med bär, och fröna får ingen plats
    for (const z of SIM.zonesOf(s)) for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) {
      const a = SIM.stacksOf(s).find(q => q.x === x && q.y === y && q.n > 0);
      if (!a) SIM.stacksOf(s).push({ k: 'bar', n: SIM.rutaOf('bar'), c: 1, x, y }); else a.n = Math.max(a.n, SIM.rymdPa(s, x, y, a.k));
    }
    SIM.changed(s);
    SIM.put(s, 'rovfron', SIM.rutaOf('rovfron') * 4);
    const fore = SIM.zonesOf(s).length, ny = SIM.lagerNy(s), ut = SIM.zonesOf(s).find(z => z.slag === 'utlager');
    const m = SIM.omrade(s).mitt, avst = ut ? Math.hypot(ut.x + ut.w / 2 - m.x - 0.5, ut.y + ut.h / 2 - m.y - 0.5) : 0;
    // fyra rutor nära mitten blir lediga (bären äts): det nya byn samlar (maten, och tändmaterialet till elden som hämtas lika ofta)
    // får plats där, och fröna bärs ändå till utlagret
    let tomma = 0; for (const a of SIM.stacksOf(s)) if (tomma < 4 && a.k === 'bar' && SIM.zoneAt(s, a.x, a.y) === 0) { a.n = 0; tomma++; }
    SIM.tidy(s);
    anvand(); SIM.put(s, 'bar', 1); // den första nya maten läggs in medan det finns plats: annars hinner annat fylla rutorna, och då är utlagret enda platsen för den
    // ett par timmar: fröna bärs till utlagret
    const iUt = (a: { x: number; y: number }) => SIM.zonesOf(s).some(z => z.slag === 'utlager' && SIM.inZone(z, a.x, a.y)); // utlagret eller ett till som byn gjort
    let h = 0;
    const fron = () => SIM.stacksOf(s).filter(a => a.k === 'rovfron' && a.n > 0);
    while (h < 24 && !(fron().length && fron().every(iUt))) { anvand(); kor(s, 1); h++; }
    anvand(); // förbrukningen som provet utgår från (byn räknar om den medan den går)
    // ny mat läggs nära mitten, inte i utlagret, när det finns plats där
    const bar = SIM.stacksOf(s).filter(a => a.k === 'bar' && a.n > 0);
    const nara: SIM.Zone = { ...SIM.zonesOf(s)[0], slag: undefined, prio: 0 }; // ett lager nära mitten med samma prioritet som utlagret
    return [
      [`byn gör ett utlager för fröna (${fore} lager före, ${ny ? 'nytt' : 'inget nytt'}: ${ut?.namn ?? 'inget utlager'})`, ny && !!ut],
      [`utlagret ligger minst ${SIM.LAGER.utMin} rutor från mitten (${avst.toFixed(1)})`, avst >= SIM.LAGER.utMin],
      [`fröna ligger i utlagret efter ${h} timmar (${fron().filter(iUt).length} av ${fron().length} högar)`, fron().length > 0 && fron().every(iUt)],
      [`maten ligger nära mitten (${bar.filter(iUt).length} av ${bar.length} högar i utlagret)`, bar.length > 0 && !bar.some(iUt)],
      [`det som hämtas ofta har högre värde i lagret nära mitten än i utlagret, fröna tvärtom (bär ${SIM.zonVarde(s, nara, 'bar').toFixed(2)} mot ${ut ? SIM.zonVarde(s, ut, 'bar').toFixed(2) : '-'}, frön ${ut ? SIM.zonVarde(s, ut, 'rovfron').toFixed(2) : '-'} mot ${SIM.zonVarde(s, nara, 'rovfron').toFixed(2)})`, !!ut && SIM.zonVarde(s, nara, 'bar') > SIM.zonVarde(s, ut, 'bar') && SIM.zonVarde(s, ut, 'rovfron') > SIM.zonVarde(s, nara, 'rovfron')],
    ];
  },
};

SCENARIER.tankestapel = {
  text: 'Steg 16.1.176: tankar av samma slag läggs inte ihop fullt. Tio tankar Grälade med olika personer drar humöret högst dubbelt så mycket som en, och en tanke av ett annat slag räknas fullt',
  kor: () => {
    const s = createState(6, START), p = living(s)[0], namn = ['Ada', 'Bo', 'Cia', 'Dan', 'Eva', 'Fia', 'Gun', 'Hal', 'Ida', 'Jon'];
    const nu = s.now, rent = () => { p.thoughts = []; p.hunger = 0.5; p.rest = 0.5; p.social = 0.5; p.morkT = undefined; p.forv = undefined; p.angr = undefined; };
    const humor = () => SIM.moodOf(p, nu);
    rent(); const utan = humor();
    SIM.tanke(p, 'gralade', nu, { namn: namn[0], v: -0.1, tid: 24 * HOUR }); const en = utan - humor();
    for (const n of namn.slice(1)) SIM.tanke(p, 'gralAndra', nu, { namn: n, v: -0.1, tid: 24 * HOUR });
    const tio = utan - humor();
    SIM.tanke(p, 'fryser', nu);
    const delar: { namn: string; v: number }[] = []; SIM.moodOf(p, nu, delar);
    const fryser = -(delar.find(d => d.namn === SIM.tankeText('fryser'))?.v ?? 0);
    const gral = delar.filter(d => d.namn.startsWith('Grälade')).map(d => d.v);
    return [
      [`tio gräl drar humöret ${tio.toFixed(3)}, en ${en.toFixed(3)}: högst dubbelt så mycket`, en > 0 && tio <= 2 * en + 1e-9 && tio > en],
      [`en tanke av ett annat slag (Fryser) räknas fullt i summan (${fryser.toFixed(3)} av ${(-SIM.TANKAR.fryser.v!).toFixed(3)})`, Math.abs(fryser + SIM.TANKAR.fryser.v!) < 1e-9],
      [`rutan visar varje gräl med den del det ger (${gral.map(v => v.toFixed(3)).join(' ')})`, gral.length === 10 && Math.abs(gral[0] + 0.1) < 1e-9 && Math.abs(gral[1] + 0.05) < 1e-9],
    ];
  },
};

SCENARIER.humorbotten = {
  text: 'Steg 16.1.177: botten på humöret är ett extremt tillstånd. Den som bara är naken har humöret 0,40, och den som är naken och har slitna kläder, smuts och tre gräl har mer än 0,1',
  kor: () => {
    const s = createState(6, START), p = living(s)[0], nu = s.now;
    const rent = () => { p.thoughts = []; p.hunger = 0.5; p.rest = 0.5; p.social = 0.5; p.morkT = undefined; p.forv = undefined; p.angr = undefined; };
    rent(); SIM.tanke(p, 'naken', nu, { v: SIM.KLADER.naken });
    const naken = SIM.moodOf(p, nu);
    SIM.tanke(p, 'slitnaKlader', nu);
    SIM.tanke(p, 'akelSmuts', nu, { v: SIM.SMUTS.akelHumor, tid: SIM.SMUTS.akelTim * HOUR });
    for (const n of ['Ada', 'Bo', 'Cia']) SIM.tanke(p, 'gralAndra', nu, { namn: n, v: -SIM.SAMTAL.gralTankeAndra, tid: SIM.SAMTAL.gralTim * HOUR });
    const mycket = SIM.moodOf(p, nu);
    const delar: { namn: string; v: number }[] = []; SIM.moodOf(p, nu, delar); const ra = SIM.HUMOR.bas + delar.reduce((a, d) => a + d.v, 0);
    return [
      [`den som bara är naken har humöret ${naken.toFixed(2)}`, Math.abs(naken - 0.4) < 0.005],
      [`naken, slitna kläder, smuts och tre gräl ger ${mycket.toFixed(3)} (råhumöret ${ra.toFixed(2)}), mer än 0,1`, mycket > 0.1 && ra < SIM.HUMOR.mjuk],
    ];
  },
};

SCENARIER.humorgral = {
  text: 'Steg 16.1.178: två vänner där den ena har humöret 0,1 grälar i färre än 1 av 10 samtal, och ett gräl som bara kom av humöret sänker relationen med mindre än 3',
  kor: () => {
    const s = createState(6, START), [a, b] = living(s).filter(p => SIM.ageOf(p, s.now) >= 20);
    a.pot.aggression = 10; b.pot.aggression = 10; // vanlig aggression
    const r = SIM.getRel(s, a, b);
    let gral = 0, fall = 0;
    const N = 400;
    for (let i = 0; i < N; i++) {
      a.thoughts = []; a.hunger = 0.5; a.rest = 0.5; a.social = 0.5; a.forv = undefined; a.angr = undefined;
      // humöret 0,1: en tanke som drar ner det dit
      a.thoughts = [{ text: 'Mår uselt', v: SIM.HUMOR.mjuk * Math.log(0.1 / SIM.HUMOR.mjuk) + SIM.HUMOR.mjuk - SIM.HUMOR.bas, until: s.now + HOUR }];
      r.op = 50; r.rom = 0;
      const ev: SIM.TalkEvent[] = [];
      SIM.converse(s, a, [b], ev);
      if (ev[0]?.kind === 'gräl') { gral++; fall += 50 - r.op; }
    }
    const humor = (() => { a.thoughts = [{ text: 'Mår uselt', v: SIM.HUMOR.mjuk * Math.log(0.1 / SIM.HUMOR.mjuk) + SIM.HUMOR.mjuk - SIM.HUMOR.bas, until: s.now + HOUR }]; return SIM.moodOf(a, s.now); })();
    return [
      [`humöret är ${humor.toFixed(2)}`, Math.abs(humor - 0.1) < 0.01],
      [`de grälar i ${gral} av ${N} samtal, färre än 1 av 10`, gral > 0 && gral < N / 10],
      [`ett gräl sänker relationen med ${(fall / Math.max(1, gral)).toFixed(2)} i snitt, mindre än 3`, gral > 0 && fall / gral < 3],
      [`grälet sparas med tiden (gralT)`, r.gralT !== undefined || gral === 0],
    ];
  },
};

SCENARIER.botten = {
  text: 'Steg 16.1.179: en vuxen med humöret 0 och inga behov får ett utbrott av grad 4 eller högre inom två timmar (30 dygn i spelet) i nio av tio försök med olika slump, och rasera river en möbel i rummet där hen är',
  kor: () => {
    const usel = (q: SIM.Person, nu: number) => { q.thoughts = [{ text: 'Mår uselt', v: -2, until: nu + SIM.DAY }]; q.hunger = 0.5; q.rest = 0.5; q.social = 0.5; q.forv = undefined; q.angr = undefined; };
    // utbrottet: tio byar, en vuxen i varje med humöret 0
    let hog = 0; const grader: string[] = [];
    for (let seed = 1; seed <= 10; seed++) {
      const u = createState(seed, START); klockan(u, 10);
      const r = living(u).find(x => SIM.ageOf(x, u.now) >= SIM.ALDER.vuxen)!;
      r.pot.empati = 10; r.pot.aggression = 10; r.ubr = undefined; r.utb = undefined; usel(r, u.now);
      let g = 0;
      for (let h = 0; h < 2 && !g; h++) {
        SIM.utbrottRisk(u, r, true, 3600);
        if (!living(u).includes(r)) g = 4; // flyttade ut (grad 4)
        else if (r.ubr) g = (SIM.UTBROTT as Record<string, { grad: number }>)[(r.ubr as { k: string }).k].grad;
      }
      grader.push(String(g)); if (g >= 4) hog++;
    }
    const humor0 = (() => { const u = createState(1, START), r = living(u)[0]; usel(r, u.now); return SIM.moodOf(r, u.now); })();
    // rasera: ett bord i ett rum, och den som mår uselt står bredvid
    const s = createState(6, START); klockan(s, 10); const hus = medHus(s);
    const fri = (x: number, y: number) => !!SIM.roomAt(s, x, y) && !SIM.stationAt(s, x, y) && !SIM.blocked(s, x + 0.5, y + 0.5);
    let at: { x: number; y: number } | undefined, rum = 0;
    if (hus) for (let y = hus.y; y < hus.y + hus.h; y++) for (let x = hus.x; x < hus.x + hus.w; x++) { if (SIM.roomAt(s, x, y)) rum++; if (!at && fri(x, y) && fri(x + 1, y) && fri(x, y + 1) && fri(x + 1, y + 1)) at = { x, y }; }
    let rivet = false, iRum = false, namn = at ? '' : `ingen golvruta (hus ${!!hus}, ${rum} rutor under tak)`;
    if (at) {
      const bord = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'bord', x: at.x, y: at.y, kvar: 0, inne: 1 } as SIM.Station;
      (s.stationer ??= []).push(bord); SIM.touch(s);
      const p = living(s).find(x => SIM.ageOf(x, s.now) >= SIM.ALDER.vuxen)!, v = SIM.vidStation(bord);
      p.x = v.x; p.y = v.y; p.task = undefined; usel(p, s.now);
      iRum = !!SIM.roomAt(s, Math.floor(p.x), Math.floor(p.y));
      const valt = SIM.utbStation(s, p); namn = valt ? valt.k : 'ingen';
      p.ubr = { k: 'rasera', t: s.now };
      korTills(s, () => !SIM.stationerOf(s).includes(bord), 2 * 3600, () => usel(p, s.now));
      rivet = !SIM.stationerOf(s).includes(bord);
    }
    return [
      [`humöret är ${humor0.toFixed(3)}`, humor0 < 0.01],
      [`utbrott av grad 4 eller högre inom två timmar i ${hog} av 10 byar (graderna ${grader.join(' ')})`, hog >= 9],
      [`den som mår uselt står i ett rum (${iRum}) och väljer att slå sönder ${namn}`, iRum && namn === 'bord'],
      [`bordet i rummet är sönderslaget inom två timmar`, rivet],
    ];
  },
};

// två vuxna utan släktskap och utan att vara ett par i by seed, osams på -60 och på gott humör; slag = gånger de slagits.
// Spelet går i tolv timmar (180 dygn i spelet), och svaret är om de kommit över -25 och hur många gånger de försonats
function osamsPar(seed: number, slag: number, fejd?: number) {
  const s = createState(seed, START); klockan(s, 8);
  if (fejd !== undefined) s.seder.v.fejd = fejd;
  const vuxna = living(s).filter(x => SIM.ageOf(x, s.now) >= SIM.ALDER.vuxen);
  let a: SIM.Person | undefined, b: SIM.Person | undefined;
  for (const x of vuxna) for (const y of vuxna) if (!a && x !== y && x.partner !== y.id && !SIM.isKin(x, y)) { a = x; b = y; }
  if (!a || !b) return { ok: false, ggr: 0, fanns: false };
  const r = SIM.getRel(s, a, b); r.op = -60; r.gralT = s.now - 3 * HOUR; if (slag) (r.minns ??= {}).slag = slag;
  const glad = () => { for (const q of [a!, b!]) if (!q.thoughts.some(t => t.text === 'Gott humör')) q.thoughts.push({ text: 'Gott humör', v: 0.2, until: s.now + 12 * HOUR }); };
  glad();
  let ok = false;
  kor(s, 12, () => { glad(); if (r.op > -25) ok = true; });
  return { ok, ggr: r.minns?.forson ?? 0, fanns: true };
}

SCENARIER.forsoning = {
  text: 'Steg 16.1.180: två vuxna på -60 med gott humör och inget gräl på tre timmar kommer över -25 inom tolv timmar (180 dygn i spelet) i de flesta försöken, och två som slagits nyligen gör det mer sällan',
  kor: () => {
    const fria = [1, 2, 3, 4, 5].map(seed => osamsPar(seed, 0)), slagna = [1, 2, 3, 4, 5].map(seed => osamsPar(seed, 3));
    const nf = fria.filter(x => x.ok).length, ns = slagna.filter(x => x.ok).length;
    const gf = fria.reduce((a, x) => a + x.ggr, 0), gs = slagna.reduce((a, x) => a + x.ggr, 0);
    return [
      [`paren finns i alla byar`, fria.every(x => x.fanns)],
      [`de osams kommer över -25 i ${nf} av 5 byar (försonades ${gf} gånger)`, nf >= 3],
      [`de som slagits tre gånger gör det i ${ns} av 5 (försonades ${gs} gånger), mer sällan`, ns < nf || (ns === nf && gs < gf)],
    ];
  },
};

SCENARIER.forsonsed = {
  text: 'Steg 16.1.181: samma par försonas oftare med seden åt Förlikning än åt Fejd',
  kor: () => {
    const forlik = [1, 2, 3, 4, 5].map(seed => osamsPar(seed, 0, -1)), fejd = [1, 2, 3, 4, 5].map(seed => osamsPar(seed, 0, 1));
    const gf = forlik.reduce((a, x) => a + x.ggr, 0), ge = fejd.reduce((a, x) => a + x.ggr, 0);
    return [
      [`försoningar på tolv timmar i fem byar: ${gf} åt Förlikning, ${ge} åt Fejd`, gf > ge],
    ];
  },
};
