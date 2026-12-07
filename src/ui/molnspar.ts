// Byn i artefaktens databas (steg 16.1.15): varje del av byn (serializeParts) i ett eller flera dokument om högst BIT tecken
// (ett dokument rymmer 256 KB), och sist dokumentet "byn" som säger vilken uppsättning (a eller b) som är hel. Alla delar,
// också historiken (en del per vecka, historik.ts), heter del-<uppsättning>-<del>-<i>, så att historiken alltid hör till samma
// sparning som folket. En sparning som avbryts halvvägs lämnar den förra uppsättningen orörd. En gammal vecka som inte ändrats
// skrivs inte om: skrivet är en karta per uppsättning, så varje vecka skrivs högst en gång i a och en gång i b, och kartan för
// uppsättningen som skrevs töms om sparningen kastar fel. Historiken som förut låg utanför uppsättningarna (historik-N-i) läses
// som reserv när den nya delen saknas. Ingen grafik här, så att scenariot sparning kan pröva det med en falsk databas
export const BIT = 80000;
export const isHist = (d: string) => d.startsWith('historik-');
export const delNamn = (sl: string, d: string, i: number) => `del-${sl}-${d}-${i}`;
const gammaltNamn = (d: string, i: number) => `${d}-${i}`; // historiken före steg 16.1.15
// databasen som claude.use('db') ger: bara det som används här
export interface MolnDb { doc(vag: string): { get(): Promise<{ exists: boolean; data(): any }>; set(v: object): Promise<unknown> } }
const docOf = (d: MolnDb, id: string, namn: string) => d.doc(`data/users/${id}/${namn}`);
export interface Moln { slot: string; skrivet: Map<string, Map<string, string>> }
export const nyttMoln = (): Moln => ({ slot: 'a', skrivet: new Map() });

// sparar delarna i den andra uppsättningen och pekar ut den i "byn". Kastar om något inte gick att skriva
export async function sparaMoln(d: MolnDb, id: string, delarTxt: Record<string, string>, m: Moln) {
  const ny = m.slot === 'a' ? 'b' : 'a', delar: Record<string, number> = {};
  const sk = m.skrivet.get(ny) ?? new Map<string, string>(); m.skrivet.set(ny, sk);
  try {
    for (const [del, txt] of Object.entries(delarTxt)) {
      const n = Math.max(1, Math.ceil(txt.length / BIT));
      delar[del] = n;
      if (isHist(del) && sk.get(del) === txt) continue;
      for (let i = 0; i < n; i++) await docOf(d, id, delNamn(ny, del, i)).set({ t: txt.slice(i * BIT, (i + 1) * BIT) });
      if (isHist(del)) sk.set(del, txt);
    }
    await docOf(d, id, 'byn').set({ slot: ny, delar });
  } catch (e) { m.skrivet.delete(ny); throw e; }
  m.slot = ny;
}

// det som står i molnet: delarnas texter i uppsättningen som "byn" pekar ut, eller den gamla sparningen i ett dokument
// (save), eller ingenting. Saknas en del kastas ett fel: då gick byn inte att läsa, och den får inte skrivas över
export type MolnText = { delar: Record<string, string>; slot: string; hist: [string, string][] } | { gammal: string } | null;
export async function lasMoln(d: MolnDb, id: string): Promise<MolnText> {
  const m = await docOf(d, id, 'byn').get();
  if (m.exists) {
    const { slot: sl, delar } = m.data() as { slot: string; delar: Record<string, number> };
    const namn = Object.keys(delar);
    const las = (f: (i: number) => string, del: string) => Promise.all(Array.from({ length: delar[del] }, (_, i) => docOf(d, id, f(i)).get()));
    const texter = await Promise.all(namn.map(async del => {
      let bs = await las(i => delNamn(sl, del, i), del);
      if (isHist(del) && bs.some(b => !b.exists)) bs = await las(i => gammaltNamn(del, i), del);
      if (bs.some(b => !b.exists)) throw new Error(`delen ${del} saknas i molnet`);
      return bs.map(b => String(b.data()?.t ?? '')).join('');
    }));
    return { delar: Object.fromEntries(namn.map((k, i) => [k, texter[i]])), slot: sl, hist: namn.map((k, i): [string, string] => [k, texter[i]]).filter(([k]) => isHist(k)) };
  }
  const snap = await docOf(d, id, 'save').get();
  return snap.exists ? { gammal: String(snap.data()?.state ?? '') } : null;
}
// molnet är läst: historiken som står i uppsättningen räknas som skriven där
export function lastMoln(m: Moln, r: MolnText) {
  if (!r || !('slot' in r)) return;
  m.slot = r.slot; m.skrivet = new Map([[r.slot, new Map(r.hist)]]);
}
