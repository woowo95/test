// ---------- nattlogi, stall och djurhandel (steg 14.1.12, Ekonomi och handel: Företagen, i fliken Människan) ----------
// Tre verksamheter som alla säljs vid disken (kassa.ts) men inte är saker i förrådet: raderna i VERKSAMHETER med en egen vara
// (egen). Nattlogit säljer en ledig bädd i företagets rum åt gästen som är trött av vägen. Stallet tar emot gästens riddjur vid
// krubban, och djuret får ett av ägarens foder. Djurhandeln säljer ägarens djur, så att ett par alltid är kvar: en bybos djur
// byter ägare, och gästen leder hem sitt. Ett företag lägger till en verksamhet som man startar ett nytt (bastaUtok i foretag.ts)
import { balans } from './balans';
import type { Person, State } from './typer';

import { byId, count, hushall, living } from './folk';
import { BYN } from './egendom';
import { knows } from './teknik';
import { ALLAS_ARBETEN, foretagare, foretagOf, foretagRum, gastFlode, VERKSAMHETER, type Foretag } from './foretag';
import { foretagBord, iRummet, isKlar, stationDef, stationerOf, stationRum, type Station } from './stationer';
import { grundvarde } from './varde';
import { behovAv, DELA } from './behov';
import { iHelaForradet, ownsId, use } from './lager';
import { TAM_LIST, TAMDJUR, arHona, tamAlder, tamArt, tamdjurOf, tamVarde, type TamArtId, type Tamdjur } from './tamdjur';
import { radPaslag } from './priser';
import { gastRad } from './klaner';
import { skick } from './foretag';
import { FGAST } from './foretagsgast';
import { kanSkaffaVaror } from './foretagsvaror';

export const VERK = balans('verksamheter', {
  natt: 6, // en natt i en bädd är värd så många silver för den som är helt utmattad
  trott: 0.5, // så stor del av gästerna räknar man med är trötta
  stall: 5, // så många silver är det värt för gästen att djuret får foder och vila
  par: 2, // så många av en djurart behåller ägaren
  djurlust: 0.4, // efterfrågans snitt: så stor del av djurets värde en kund väntas vinna (snitt nedan; kunden själv: BRUK_DJUR)
  djurDygn: 0.05, // så ofta per dygn (år i spelet) köper man ett djur
});
// vad ett verksamhetens rum har: stationerna av sorten
const iRum = (s: State, f: Foretag, ok: (t: Station) => boolean, halv = false): Station[] => { const rum = foretagRum(s, f); return rum.length ? stationerOf(s).filter(t => ok(t) && (halv || isKlar(t)) && rum.includes(stationRum(s, t)!)) : []; };
const arBadd = (t: Station) => !!stationDef(t.k)?.sover, arKrubba = (t: Station) => !!stationDef(t.k)?.fahus;
// ---------- nattlogiet ----------
const mitt = (t: Station) => ({ x: t.x + 0.5, y: t.y + 0.5 });
const ligger = (p: Person, t: Station) => p.gast?.gor === 'sover' && Math.floor(p.gast.vx ?? -1) === t.x && Math.floor(p.gast.vy ?? -1) === t.y;
export const ledigaBaddar = (s: State, f: Foretag): Station[] => iRum(s, f, arBadd).filter(t => !s.people.some(p => ligger(p, t)));
const login = (s: State, v: string) => foretagOf(s).filter(f => f.verk.includes(v) && foretagRum(s, f).length);
// inget tak (steg 16.3.305): en bädd till behövs när alla i logiet är upptagna av gäster som sover där, och rummet sätter gränsen
// när ingen bädd till får plats (som borden, bordVal i stationer.ts)
const villBadd = (s: State, f: Foretag) => { const n = iRum(s, f, arBadd, true).length; return (!n || n === iRum(s, f, arBadd).length && !ledigaBaddar(s, f).length) && !!iRummet(s, VERKSAMHETER.nattlogi.sak!, foretagRum(s, f)[0]); }; // logiets sak (raden nedan)
foretagBord.baddRum = s => { const f = login(s, 'nattlogi').find(q => villBadd(s, q)); return f && foretagRum(s, f)[0]; };
foretagBord.baddBrist = s => Math.min(1, login(s, 'nattlogi').filter(f => villBadd(s, f)).length / Math.max(1, hushall(s))); // som ett hushåll som saknar en bädd (steg 16.1.156)
foretagBord.baddEgen = (s, fam) => login(s, 'nattlogi').some(f => villBadd(s, f) && fam.some(q => q === foretagare(s, f.ag))) ? 1 : 0; // ägarens familj saknar bädden i sitt nattlogi
// ---------- stallet och djurhandeln ----------
const utanKrubba = (s: State) => [...new Set([...login(s, 'stall'), ...login(s, 'djurhandel')])].filter(f => !iRum(s, f, arKrubba, true).length);
foretagBord.krubbaRum = s => utanKrubba(s).flatMap(f => foretagRum(s, f)); // stallföretagens rum utan krubba, i tur och ordning (steg 15.1.141)
foretagBord.krubbaBrist = s => Math.min(1, utanKrubba(s).length / Math.max(1, hushall(s))); // som ett hushåll som saknar en krubba (steg 16.1.156)
foretagBord.krubbaEgen = (s, fam) => utanKrubba(s).some(f => fam.some(q => q === foretagare(s, f.ag))) ? 1 : 0;
const FODER = TAMDJUR.hast.foder;
export const foderAv = (s: State, ag: number) => FODER.find(k => ownsId(s, ag, k) >= 1);
// fodret stallet kan ge (steg 16.3.442): det ägaren ag har, eller som en person kan samla själv, och utan ägare det som finns i byn
function foderFinns(s: State, ag?: number) {
  if (ag === undefined) return FODER.some(k => s.stackar?.some(a => a.k === k));
  const p = ag > 0 ? byId(s, ag) : undefined;
  return iHelaForradet(() => foderAv(s, ag)) !== undefined || !!p && kanSkaffaVaror(s, p, FODER).length > 0;
}
// djuren ägaren säljer av arten: vuxna, och ett par behålls
const agda = (s: State, ag: number, art: TamArtId): Tamdjur[] => tamdjurOf(s).filter(d => d.art === art && (d.agare ?? BYN) === ag);
export function tillSalu(s: State, ag: number, art: TamArtId): Tamdjur | undefined {
  const d = agda(s, ag, art), honor = d.filter(arHona).length;
  if (d.length <= VERK.par) return undefined;
  // ett par behålls: en hona säljs bara när det finns fler än en hona, och en hane bara när det finns fler än en hane
  return d.filter(q => tamAlder(s, q) >= tamArt(art).vuxen && (arHona(q) ? honor > 1 : d.length - honor > 1)).sort((a, b) => a.born - b.born || a.id - b.id)[0];
}
// arterna som går att sälja (steg 16.3.442): av ägaren ag de hen har ett djur över av, och utan ägare de som någon har över
const arter = (s: State, ag?: number) => TAM_LIST.filter(a => ag !== undefined ? tillSalu(s, ag, a) !== undefined : tamdjurOf(s).some(d => d.art === a && tillSalu(s, d.agare ?? BYN, a) !== undefined));
// ---------- raderna ----------
VERKSAMHETER.nattlogi = {
  namn: 'Nattlogi', sym: '🛏️', rum: ['sovrum', 'sovsal'], sak: 'halmbadd', arbeten: ALLAS_ARBETEN,
  varor: s => living(s).some(p => knows(p, 'halmbadd')) ? ['natt'] : [],
  noje: (_s, p) => p.gast ? VERK.natt * (1 - p.rest) : 0, // byborna sover hemma
  snitt: () => VERK.natt * 0.5, grund: () => 0,
  perDygn: () => 0, gaster: (s, pris) => gastFlode.reduce((a, g) => a + g(s, pris), 0) * VERK.trott,
  kunnande: p => skick(p.skill.handel),
  egen: {
    har: (s, f) => ledigaBaddar(s, f).length ? ['natt'] : [],
    ge: (s, f, p) => {
      const t = ledigaBaddar(s, f)[0], g = p.gast;
      if (!t || !g) return;
      const m = mitt(t); g.gor = 'sover'; g.vx = m.x; g.vy = m.y; g.path = undefined; g.pk = undefined;
    },
  },
};
VERKSAMHETER.stall = {
  namn: 'Stall', sym: 'krubba', rum: 'fahus', sak: 'krubba', arbeten: ALLAS_ARBETEN,
  varor: (s, ag) => living(s).some(p => knows(p, 'snickarbank')) && foderFinns(s, ag) ? ['djurvard'] : [],
  noje: (_s, p) => p.gast?.riddjur ? VERK.stall : 0,
  snitt: () => VERK.stall, grund: () => grundvarde(FODER[0]),
  perDygn: () => 0, gaster: (s, pris) => gastFlode.reduce((a, g) => a + g(s, pris), 0) * FGAST.ridande, // samma andel som gästerna kommer med (steg 15.1.170)
  kunnande: p => skick((p.skill.skotsel + p.skill.handel) / 2),
  egen: {
    har: (s, f) => iHelaForradet(() => foderAv(s, f.ag)) ? ['djurvard'] : [],
    ge: (s, f, p) => { const k = foderAv(s, f.ag); if (k) use(s, undefined, k, 1, true, f.ag); if (p.gast) { p.gast.riddjur = undefined; p.gast.rodd = 1; } count(s, 'djurvard'); },
  },
};
VERKSAMHETER.djurhandel = {
  namn: 'Djurhandel', sym: 'radjur', rum: 'fahus', sak: 'krubba', arbeten: ALLAS_ARBETEN,
  varor: arter,
  noje: (s, p, k) => {
    const a = tamArt(k as TamArtId);
    if (p.gast) { const r = gastRad(s, p); return r && a.lev ? tamVarde(k as TamArtId) * Math.max(0, radPaslag(s, r, a.lev) - 1) : 0; } // det hembyn betalar mer
    return a.lev ? tamVarde(k as TamArtId) * Math.max(0, behovAv(s, p, a.lev) - DELA.over) : 0; // som en sak i affären: det djuret ger mot det hen saknar (BRUK_DJUR, steg 15.1.164)
  },
  snitt: k => tamVarde(k as TamArtId) * VERK.djurlust * 0.25, grund: k => tamVarde(k as TamArtId),
  perDygn: (_s, p) => p.gast ? 0 : VERK.djurDygn,
  kunnande: p => skick((p.skill.skotsel + p.skill.handel) / 2),
  egen: {
    har: (s, f) => TAM_LIST.filter(a => tillSalu(s, f.ag, a)),
    ge: (s, f, p, k) => {
      const d = tillSalu(s, f.ag, k as TamArtId);
      if (!d) return;
      count(s, 'djurSalt');
      if (!p.gast) { d.agare = p.id; d.lojal = undefined; d.matad = undefined; return; }
      const lev = tamArt(d.art).lev; // gästen leder hem det
      s.tamdjur = (s.tamdjur ?? []).filter(q => q !== d);
      if (lev) (p.gast.kop ??= {})[lev] = (p.gast.kop[lev] ?? 0) + 1;
    },
  },
};
