// namnskyltarna (steg 12.1.157 och 16.3.62, Kartbilden och panelerna: Namnskyltarna): alla på kartan, byborna och gästerna, har
// sitt namn i liten text vid figuren, i färgen för sidan personen står på (registret SIDOR), och den som har en roll i byn en
// liten symbol vid namnet ur registret ROLLSYMBOLER. När kartan är utzoomad eller många står tätt göms namnen så att de inte
// täcker varandra. Ingen ritning här, så att scenariot namnskyltar prövar samma regler som bilden (ui/manniskor.ts ritar)
//
// Ur den långa kodkartan (steg 16.1.47):
// Namnen vid alla på kartan (steg 12.1.157): registret `ROLLSYMBOLER` (ledaren, prästen; en roll till är en rad till)
// och `synligaSkyltar`, som säger vilka namn som syns: inga när texten blir mindre än `SKYLT.minSkarm` punkter på
// skärmen, och annars inga som täcker ett annat namn, rollerna först.
import { GASTSORTER, byId, kartStrider, ledareOf, living, prastOf, rovarFlockar, troOf, type GastSortDef, type Person, type State } from '../sim';
import { PIX } from '../ikoner';

// rollernas symboler, en rad per roll: har = om personen har rollen, ikon = bildens nyckel i ikoner.ts, namn = det som står
// vid musen. En roll till är en rad till; den första raden personen har ger symbolen. Namnets färg kommer ur sidan (SIDOR)
export const ROLLSYMBOLER: { id: string; namn: string; ikon: string; har: (s: State, p: Person) => boolean }[] = [
  { id: 'ledare', namn: 'Byns ledare', ikon: 'roll_ledare', har: (s, p) => ledareOf(s)?.id === p.id },
  { id: 'prast', namn: 'Prästen', ikon: 'roll_prast', har: (s, p) => { const tr = troOf(s, p.tro); return !!tr && prastOf(s, tr)?.id === p.id; } },
  // fienden: ett gäng som byn sett har skylten redan före striden (steg B.62)
  { id: 'rovare', namn: 'Rövare', ikon: 'roll_rovare', har: (s, p) => !!p.gast && rovarFlockar(s).some(f => f.sedd !== undefined && f.folk.includes(p.id)) },
];
export const rollAv = (s: State, p: Person) => ROLLSYMBOLER.find(r => r.har(s, p));

// bybo = den som bor i byn (inte en gäst)
const bybo = (s: State, pid: number | undefined) => { const q = byId(s, pid); return !!q && !q.gast; };
// slåss personen på sidan mot byn i en strid på kartan: hens sida har ingen bybo, och den andra sidan har det
const motByn = (s: State, p: Person) => kartStrider(s).some(g => {
  const k = g.st.kampar.find(o => o.pid === p.id);
  return !!k && !g.fri?.includes(p.id) && !g.st.kampar.some(o => o.sida === k.sida && bybo(s, o.pid)) && g.st.kampar.some(o => o.sida !== k.sida && bybo(s, o.pid));
});
// sidorna (steg 16.3.62): namnets färg visar vilken sida personen står på, en rad per sida, prövade i tur och ordning; den
// första raden personen hör till gäller. farg = färgen i paletten, forst = hur mycket namnet går före de andra bland dem utan
// roll som inte slåss (byborna före gästerna, så att en stor marknad inte gömmer byns namn). En sida till är en rad till
export const SIDOR: { id: string; namn: string; farg: [string, number]; forst: number; har: (s: State, p: Person) => boolean }[] = [
  // den som anfaller byn: en gäst av en sort som kommer för att anfalla (GASTSORTER.anfaller, rövaren) eller den som slåss på sidan mot byn
  { id: 'anfallare', namn: 'Anfaller byn', farg: ['rost', 3], forst: 0, har: (s, p) => (!!p.gast && !!(GASTSORTER[p.gast.sort] as GastSortDef).anfaller) || motByn(s, p) },
  { id: 'gast', namn: 'Gäst', farg: ['senap', 3], forst: 0, har: (_s, p) => !!p.gast }, // varje annan gäst, också fången
  { id: 'bybo', namn: 'Bybo', farg: ['ben', 3], forst: 1, har: () => true }, // den som bor i byn
];
export const sidaAv = (s: State, p: Person) => SIDOR.find(r => r.har(s, p))!;
// alla som kan ha ett namn på kartan: byborna och varje gäst (steg 16.3.62); bilden visar namnet vid dem som har en figur
export const skyltFolk = (s: State): Person[] => [...living(s), ...s.people.filter(q => q.gast)];
// hur mycket namnet går före de andra (Skylt.forst): den som slåss, sedan den som har en roll och sist sidans forst
export const skyltForst = (s: State, p: Person, slass: boolean) => slass ? 3 : rollAv(s, p) ? 2 : sidaAv(s, p).forst;

// figurens ram i bildrutan (steg 12.1.262): mitten, översta och nedersta punkten, ur hur figuren ritas: platsen, ankaret (0 =
// övre vänstra hörnet, 0,5 = mitten), vridningen (0 eller en kvarts varv, den stående sängen) och spegelvändningen (sx = -1,
// den liggande sängen). Bilden ställer namnskylten och symbolen ur samma ram, så att den som ligger i en säng får namnet mitt
// under sig. Scenariot namnskyltar prövar den
export type FigurRitad = { x: number; y: number; ax: number; ay: number; rot: number; sx: number; w: number; h: number };
export function figurRam(f: FigurRitad): { x: number; topp: number; botten: number } {
  const lx = (0.5 - f.ax) * f.w * f.sx, ly = (0.5 - f.ay) * f.h, c = Math.cos(f.rot), sn = Math.sin(f.rot);
  const cx = f.x + lx * c - ly * sn, cy = f.y + lx * sn + ly * c;
  const hojd = Math.abs(f.h * c) + Math.abs(f.w * sn);
  return { x: cx, topp: cy - hojd / 2, botten: cy + hojd / 2 };
}

export const SKYLT = {
  hojd: 7, // textens höjd i världens punkter (en ruta är 16)
  minSkarm: 9, // namnen syns bara när texten blir minst så här många punkter hög på skärmen; annars är kartan för utzoomad
  kvar: 60, // ett namn i en strid byter plats när den nya platsen täcker så här många kvadratpunkter mindre av figurerna
  luft: 1, // så många punkter i världen mellan två namn
  // platserna ett namn på den som slåss får stå på, i tur och ordning: åt sidan (-1 vänster, 1 höger om figuren, 0 mitt för) och
  // hur långt från platsen under fötterna (världens punkter): under, över huvudet, bredvid figuren och sedan snett bredvid
  flytt: [[0, 0], [0, -29], [-1, -8], [1, -8], [-1, -18], [1, -18], [-1, 2], [1, 2], [-1, -26], [1, -26], [0, 8], [0, -37]] as [number, number][],
  figur: [5, 18], // en figur som slåss: halva bredden och höjden, som namnen helst inte täcker
  avstand: 2, // så många punkter i världen mellan figuren och namnet, lika under fötterna som ovanför huvudet (steg 13.10.5)
};
// rollsymbolens storlek i världens punkter (steg 16.3.414): bildens egen, i hel skala, och en punkts luft till namnet (plats)
export function skyltIkon(ikon: string | undefined): { w: number; h: number; plats: number } {
  const r = ikon ? PIX[ikon] : undefined;
  return r ? { w: r[0]!.length, h: r.length, plats: r[0]!.length + 1 } : { w: 0, h: 0, plats: 0 };
}
// det skylten täcker när mitten av namnets nederkant står i (x, y): namnet, och symbolen till vänster om det, mitt för namnet i höjd. De är
// var sin del: en symbol som är högre än namnet stänger inte platsen över och under
// själva namnet, så att namnen bredvid i en tät strid inte trängs undan av tomma punkter (steg 16.3.414)
export type Ruta = { x: number; y: number; w: number; h: number };
export function skyltDelar(k: Pick<Skylt, 'w' | 'ikon'>, x: number, y: number): Ruta[] {
  const i = skyltIkon(k.ikon), x0 = x - (k.w + i.plats) / 2, namn = { x: x0 + i.plats, y: y - SKYLT.hojd, w: k.w, h: SKYLT.hojd };
  return i.h ? [namn, { x: x0, y: y - SKYLT.hojd / 2 - i.h / 2, w: i.w, h: i.h }] : [namn];
}
// var namnet står: nederkanten på namnet under figuren (fot = figurens nedersta punkt), och nederkanten på namnet ovanför den
// valda (topp = det översta som ritas över hen: huvudet, det hen bär där eller symbolen över huvudet)
export const skyltUnder = (fot: number) => fot + SKYLT.avstand + SKYLT.hojd;
export const skyltOver = (topp: number) => topp - SKYLT.avstand;

// en skylt att placera: mitten av nederkanten (x, y) i världens punkter, bredden på texten och om den har en symbol. forst = går
// före de andra (den valda har sin stora skylt; därefter rollerna). flytt = platserna namnet får stå på (SKYLT.flytt), för dem som slåss (steg B.19)
export type Skylt = { id: number; x: number; y: number; w: number; ikon?: string; forst?: number; flytt?: [number, number][] };
// vilka skyltar som syns: inga när texten blir för liten på skärmen (skala = världens punkter till skärmens), annars i tur och
// ordning (forst, sedan id, så att samma namn står kvar från bild till bild) de som inte täcker en skylt som redan står. forra =
// platsen i flytt som var och en hade i förra bilden: namnet står kvar där så länge platsen är ledig och inte täcker mycket mer av
// figurerna än den bästa (SKYLT.kvar, steg B.35)
export function synligaSkyltar(skyltar: Skylt[], skala: number, upptaget: Ruta[] = [], forra?: Map<number, number>): Set<number> {
  const ut = new Set<number>();
  if (SKYLT.hojd * skala < SKYLT.minSkarm) return ut;
  const tagna = [...upptaget], L = SKYLT.luft, [fb, fh] = SKYLT.figur;
  // figurerna som slåss, där de står (innan namnen flyttas)
  const figurer = skyltar.filter(k => k.flytt).map(k => ({ id: k.id, x: k.x - fb, y: k.y - SKYLT.hojd - SKYLT.avstand - fh, w: 2 * fb, h: fh }));
  for (const k of [...skyltar].sort((a, b) => (b.forst ?? 0) - (a.forst ?? 0) || a.id - b.id)) {
    const w = k.w + skyltIkon(k.ikon).plats;
    const krock = (r: Ruta, o: Ruta) => r.x < o.x + o.w + L && o.x < r.x + r.w + L && r.y < o.y + o.h + L && o.y < r.y + r.h + L;
    const fria = (k.flytt ?? [[0, 0] as [number, number]]).map(([sida, dy], i) => { const x = k.x + sida * (w / 2 + fb + 1), y = k.y + dy; return { i, x, y, delar: skyltDelar(k, x, y) }; })
      .filter(r => !r.delar.some(d => tagna.some(o => krock(d, o))));
    type Plats = (typeof fria)[number];
    if (!fria.length) continue;
    // den första lediga platsen som täcker minst av figurerna
    const tackt = (p: Plats) => p.delar.reduce((n, r) => n + figurer.reduce((a, o) => a + Math.max(0, Math.min(r.x + r.w, o.x + o.w) - Math.max(r.x, o.x)) * Math.max(0, Math.min(r.y + r.h, o.y + o.h) - Math.max(r.y, o.y)), 0), 0);
    const bast = k.flytt ? fria.reduce((a, b) => (tackt(b) < tackt(a) ? b : a)) : fria[0]!, hade = k.flytt && forra ? fria.find(r => r.i === forra.get(k.id)) : undefined;
    const r = hade && tackt(hade) <= tackt(bast) + SKYLT.kvar ? hade : bast;
    if (k.flytt) forra?.set(k.id, r.i);
    tagna.push(...r.delar); ut.add(k.id); k.x = r.x; k.y = r.y;
  }
  return ut;
}
