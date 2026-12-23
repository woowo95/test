// symbolerna över huvudet (steg 16.3.392, Kartbilden och panelerna: Symbolerna över huvudet): var de står. Ritningen av varje figur
// (byborna och gästerna i ui/manniskor.ts) säger var figurens översta punkt är (stallFigur), och varje symbol frågar symbolOver(id):
// aktivitetens symbol, pratbubblan och handslaget (ui/handel.ts). Symbolen växer uppåt därifrån (symbolRuta), så att ansiktet syns på
// vuxna och barn hur hög symbolen än är. En ny symbol är en rad i SYMBOLER. Ingen ritning här, så att scenariot symbolhojd prövar samma
// regler som bilden
import { ALDER, BYTE, SEC, actIkon, radByte, utbIkon, type State, type Task } from '../sim';
import { vidNyBy } from './lage';

export const SYMBOL_LUFT = 3; // så många av världens punkter mellan figurens översta punkt och symbolens nederkant
export const GUPP = 0.6; // så långt upp och ner symbolen gungar
// symbolernas storlek i världens punkter, med kanten; bubblan med sin spets ner mot den som pratar
export const SYMBOLER = { arbete: { w: 10, h: 10 }, prat: { w: 12, h: 16 }, handslag: { w: 10, h: 10 } };
export type Symbol = keyof typeof SYMBOLER;
export type Ruta = { x: number; y: number; w: number; h: number };

// aktivitetens symbol: utbrottets egen, annars handlingens (actIkon), medan man gör den på platsen. Samma för byborna och gästerna (steg 16.3.394)
export const uppgiftIkon = (t: Task | undefined): string | undefined => t?.phase === 'do' ? utbIkon(t) ?? actIkon(t.act) : undefined;

// figurernas mitt och översta punkt i bildrutan, av den som har en figur
const figurer = new Map<number, { x: number; topp: number }>();
vidNyBy.push(() => figurer.clear());
export const tomFigurer = () => figurer.clear(); // varje bildruta börjar om, så att den som gått inte lämnar en symbol efter sig
export const stallFigur = (id: number, x: number, topp: number) => { figurer.set(id, { x, topp }); };
export const figurTopp = (id: number) => figurer.get(id);
// symbolens plats över figuren: mitten och nederkanten; undefined för den som inte har någon figur i bilden
export function symbolOver(id: number): { x: number; y: number } | undefined {
  const f = figurer.get(id);
  return f && { x: f.x, y: f.topp - SYMBOL_LUFT };
}
// det symbolen täcker när den står på platsen (utan guppet). m: symbolens egen storlek, när den är större än radens (vakten, markRuta i ui/manniskor.ts)
export const symbolRuta = (k: Symbol, o: { x: number; y: number }, m: { w: number; h: number } = SYMBOLER[k]): Ruta => ({ x: o.x - m.w / 2, y: o.y - m.h, w: m.w, h: m.h });

// den stående figuren: måttet r efter åldern (fötterna står 0,9 r under punkten där personen är), och översta punkten för en
// figur som är h punkter hög
export const figurR = (ar: number) => ar < ALDER.smabarn ? 2.8 : ar < ALDER.vuxen ? 3.8 : 5;
export const staTopp = (y: number, r: number, h: number) => y + r * 0.9 - h + 1;

// de tomma raderna överst i en figurs bild (-1 = ingen färg)
export function tommaRader(B: { w: number; h: number; px: ArrayLike<number> }) {
  let i = 0;
  while (i < B.w * B.h && B.px[i]! < 0) i++;
  return Math.floor(i / B.w);
}

// de två i varje byte som godkändes nyss (BYTE.handslagSek, steg 4.5.4.17): de skakar hand, och handslaget är deras symbol så länge
export function skakarHand(s: State, nu: number): number[] {
  const ut: number[] = [];
  for (let i = s.log.length - 1; i >= 0; i--) {
    const e = s.log[i], d = nu - e.t;
    if (d >= BYTE.handslagSek * SEC) break;
    const b = d >= 0 ? radByte(s, e) : undefined;
    if (b) ut.push(b.a, b.b);
  }
  return ut;
}
