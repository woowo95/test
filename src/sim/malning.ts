import { Person, State, Task, W } from './typer';
import { malKrok, maladNu } from './malnlatt';
import { type Bit, bitsOf, gridOf, husById } from './byggnad';
import { annanGor, count, forstaGang, log, ova } from './folk';
import { finBrist } from './forvantan';
import { prydSidor } from './prydnad';
import { farBygga } from './stationer';
import { medVatska, taVatskaFran } from './vatskor';

// ---------- att måla väggarna (steg 16.3.18, Byggsystemet: Rummens finhet) ----------
// En vuxen målar en väggruta med 1 del målarfärg på MALNING.min minuter där rummets brist på finhet är störst. Färgen sitter på
// biten (b.mal), så att en vägg mellan två rum räknas i båda, och den bleknar jämnt på MALNING.dygn dygn. Den målade väggen höjer
// rummets finhet (raden malat i FINHET_DELAR, rum.ts). Husets utsida räknas och ritas aldrig som målad
export { MALNING, maladNu } from './malnlatt';

export interface MalaPlats { b: Bit; brist: number; hus: number; spot: { x: number; y: number }; pryd?: true } // pryd = prydnaden på biten målas (steg 16.3.21)
// väggrutorna i färdiga hus som kan målas: brist = den största bristen på finhet bland rummen väggen gränsar till, gånger den
// del av färgen som har bleknat; bara när den är över 0, och inte det någon annan (än p) redan målar
export function malaPlatser(s: State, p?: Person): MalaPlats[] {
  const g = gridOf(s), ut = new Map<number, MalaPlats>();
  for (const r of g.rooms) {
    const h = husById(s, r.hus);
    if (!h?.klar || !r.tiles.length) continue;
    const fb = finBrist(s, r);
    if (fb <= 0) continue;
    const golv = new Set(r.tiles);
    for (const i of r.walls) {
      const b = g.at.get(i);
      if (!b || b.k !== 'vagg' || b.b < 1) continue;
      const brist = fb * (1 - maladNu(s, b.mal));
      if (brist <= 0 || (ut.get(b.id)?.brist ?? 0) >= brist) continue;
      if (annanGor(s, p as Person, 'mala', b.id)) continue;
      const x = i % W, y = Math.floor(i / W);
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => (y + dy) * W + x + dx).find(j => golv.has(j));
      if (n === undefined) continue;
      ut.set(b.id, { b, brist, hus: h.id, spot: { x: n % W + 0.5, y: Math.floor(n / W) + 0.5 } });
    }
  }
  // prydnaderna på huset (steg 16.3.21): husets utsida målas bara här. ref är bitens id med minustecken
  for (const b of bitsOf(s)) {
    if (!b.pryd || !husById(s, b.hus)?.klar) continue;
    const sid = prydSidor(s, b), brist = sid ? finBrist(s, sid.r) * (1 - maladNu(s, b.pryd.mal)) : 0;
    if (!sid || brist <= 0 || annanGor(s, p as Person, 'mala', -b.id)) continue;
    ut.set(-b.id, { b, brist, hus: b.hus!, spot: { x: sid.ute.x + 0.5, y: sid.ute.y + 0.5 }, pryd: true });
  }
  return [...ut.values()];
}
// den med störst brist bland husen där p får bygga; med egna bara hus med en ägare (familjens hus)
export function malaPlats(s: State, p?: Person, egna = false) {
  let bast: MalaPlats | undefined;
  for (const m of malaPlatser(s, p)) {
    const h = husById(s, m.hus);
    if (!farBygga(s, h, p) || egna && h?.ag === undefined) continue;
    if (m.brist > (bast?.brist ?? 0)) bast = m;
  }
  return bast;
}
// när arbetet är klart: rutan målas om den finns kvar och har brist, och 1 del tas ur krukan (som blir kvar tom när den är slut)
export function malaKlar(s: State, p: Person, tk: Task) {
  const pryd = (tk.ref ?? 0) < 0, b = bitsOf(s).find(q => q.id === Math.abs(tk.ref ?? 0));
  if (!b || !(pryd ? b.pryd : b.k === 'vagg' && b.b >= 1)) return;
  if (!malaPlatser(s, p).some(m => m.b === b && !!m.pryd === pryd)) return;
  const k = medVatska(s, 'malarfarg');
  if (!k?.inne) { count(s, 'malaMiste'); return; }
  const f = k.inne.f ?? '';
  if (taVatskaFran(s, 'malarfarg', 1, k) < 1) return;
  if (pryd) b.pryd!.mal = { f, t: s.now }; else b.mal = { f, t: s.now };
  ova(s, p, 'hantverk', 0.02); count(s, 'malat');
  if (forstaGang(s, 'forstaMalning')) log(s, `${p.name} målade en vägg för första gången. Rummet blir finare tills färgen bleknat.`, 'world', [p.id]);
}
malKrok.vill = s => malaPlatser(s).length > 0;
