// ---------- de fasta personerna i den väckta byn (steg 11.13.13, Flera samhällen: Den väckta byn i tal) ----------
// Byn byggs med de fasta personerna först: de huvudbyn känner (personerna i förbindelsen, r.syn: hövdingen, handlarna och de
// som kommit därifrån) och radens fasta personer (r.fasta: ledaren och de sällskapet mött). Den som har hela sin person sparad
// (kropp, gast.ts) kommer som den är; de andra byggs med sitt namn, kön och födelsedag, och ledaren med egenskaperna ur sin
// nyckel (fastEgenskaper). Den som är borta (i huvudbyn som gäst) eller död är inte där. När bybor från huvudbyn kommer på
// besök har de sina relationer med de fasta (KlanPerson.rel, gastrel.ts), och när de går hem följer det som hänt med tillbaka
import type { GastRel } from './gastrel';
import { hemmaLiv } from './gast';
import { dodI, hemmaI, iHuvudbyn, type KlanPerson } from './klaner';
import { fastEgenskaper, radLedare } from './radperson';
import type { FastPerson, VarldRad } from './radtal';
import { alive, newPerson, nyPerson, relKey } from './folk';
import { freeNear } from './byggnad';
import { eldPlats } from './karta';
import { DAY, Person, State } from './typer';
import { balans } from './balans';

const VACKTFASTA = balans('vacktfasta', {
  alder: 35, // år i spelet, för den som saknar födelsedag
});
// egenskaperna (1–20) hos den som leder: färdens första i färdfolket, eller byns ledare när ingen namnges (handelslägret,
// steg 16.1.114), bland de fasta i byn r vid tiden t
export function ledEg(r: VarldRad | undefined, t: number, namn = r ? radLedare(r)?.namn : undefined) {
  const l = r && namn !== undefined ? fastaI(r, t).find(p => p.namn === namn) : undefined;
  return l?.fp ? fastEgenskaper(l.fp) : undefined;
}
// de fasta i raden som lever (dodI i klaner.ts), hemma eller inte: personerna i förbindelsen, sedan radens fasta som inte redan finns där
export function fastaI(r: VarldRad, t: number): { namn: string; kon: 'm' | 'k'; fodd?: number; roll: string; kp?: KlanPerson; fp?: FastPerson }[] {
  const ut: ReturnType<typeof fastaI> = [];
  const dod = dodI(r.syn, r.fasta, t);
  for (const kp of r.syn?.personer ?? []) if (!dod(kp)) ut.push({ namn: kp.namn, kon: kp.sex, fodd: kp.fodd, roll: kp.roll, kp });
  for (const fp of r.fasta) {
    if (dod({ namn: fp.namn, sex: fp.kon })) continue;
    const q = ut.find(x => x.namn === fp.namn && x.kon === fp.kon);
    if (q) q.fp = fp; // (hövdingen är radens ledare: egenskaperna ur nyckeln)
    else ut.push({ namn: fp.namn, kon: fp.kon, fodd: fp.fodd, roll: fp.roll, fp });
  }
  return ut;
}
// byggaren: de fasta först, så att folket fylls på runt dem (byggFolk i vackt.ts), och radens ledare allra först bland dem:
// är de fasta fler än radens folk har byn ändå sin ledare (steg 16.3.362). Den som är gäst i huvudbyn (s) eller på färd är inte
// hemma och byggs inte in (hemmaI i klaner.ts, steg 16.3.433)
export function byggFasta(b: State, s: State, r: VarldRad) {
  const hemma = hemmaI(s, r.nr, r.syn);
  const f0 = eldPlats(b), led = radLedare(r), leder = (q: { fp?: FastPerson }) => Number(!!led && q.fp === led);
  for (const q of fastaI(r, b.now).filter(q => hemma({ namn: q.namn, sex: q.kon })).sort((a, c) => leder(c) - leder(a)).slice(0, Math.max(0, Math.round(r.tal.folk)))) {
    let p: Person;
    if (q.kp?.kropp) {
      p = nyPerson({ ...JSON.parse(JSON.stringify(q.kp.kropp)), id: b.nextId++, x: f0.x, y: f0.y } as Person);
      p.mother = undefined; p.father = undefined; p.partner = undefined; // släkten finns i den andra byn
      p.fran = undefined; // hen är hemma
      hemmaLiv(p, b.now); // såren och sjukdomen från besöket har gått över, som när gästen kommer igen
      for (const id in p.tek) if (!r.tek.includes(id)) delete p.tek[id]; // hen kan bara det byn kan: det raden tappat kommer inte tillbaka genom hen (steg 16.3.356)
      const at = freeNear(b, f0.x + 1, f0.y + 1); p.x = at.x; p.y = at.y;
    } else {
      p = newPerson(b, q.kon, q.fodd ?? b.now - VACKTFASTA.alder * DAY);
      p.name = q.namn;
    }
    const eg = q.fp && fastEgenskaper(q.fp); // en fast person med nyckel har alltid egenskaperna ur den, också den som kommer med hela sin person
    if (eg) p.pot = { ...eg };
    p.fastRoll = q.roll;
    b.people.push(p);
  }
}
// den fasta personen i byn som är kp (samma namn och fast)
const fastAv = (b: State, kp: KlanPerson) => b.people.find(p => p.fastRoll !== undefined && p.died === undefined && p.name === kp.namn);
// besökarna kommer in: relationerna mellan de fasta och var och en (par: huvudbyns id och gästens id i byn)
export function fastaRelIn(b: State, r: VarldRad | undefined, par: [number, number][]) {
  for (const kp of r?.syn?.personer ?? []) {
    const f = fastAv(b, kp);
    if (!f || !kp.rel) continue;
    for (const [mid, gid] of par) {
      const g: GastRel | undefined = kp.rel[mid];
      if (g) b.rels[relKey(f.id, gid)] = { chem: g.chem, op: g.op, rom: 0, talks: g.n, flags: 0 };
    }
  }
}
// besökarna går hem: det som hänt mellan de fasta och var och en följer med tillbaka
export function fastaRelUt(b: State, r: VarldRad | undefined, par: [number, number][]) {
  for (const kp of r?.syn?.personer ?? []) {
    const f = fastAv(b, kp);
    if (!f) continue;
    for (const [mid, gid] of par) {
      const rel = b.rels[relKey(f.id, gid)];
      if (!rel) continue;
      const g = (kp.rel ??= {})[mid];
      kp.rel[mid] = { ...(g ?? { irr: 0 }), chem: rel.chem, op: rel.op, n: rel.talks } as GastRel;
    }
  }
}

// de fasta som dött i byn eller flyttat därifrån medan den var väckt är borta också i raden (steg 16.3.354): den huvudbyn känner får
// sin tid i förbindelsens döda, som när en by krymper (kandaKrymper i rad.ts), och ingen av dem är kvar bland radens fasta. Var hen
// ledare har raden ingen, tills byns nya skrivs (skrivLedare i vacktsomna.ts) eller raden får en som andra byar (radperson.ts).
// Den som inte byggdes in i byn, eller är på besök i huvudbyn, rörs inte
function fastaBorta(s: State, b: State, r: VarldRad) {
  const k = r.syn, led = radLedare(r);
  for (const p of b.people) {
    if (p.fastRoll === undefined || alive(p) || k && iHuvudbyn(s, k, p.name, p.sex)) continue;
    if (k?.personer.some(q => q.namn === p.name && q.sex === p.sex) && !k.doda?.some(d => d.namn === p.name)) (k.doda ??= []).push({ namn: p.name, av: -1, t: p.died ?? p.left! });
    r.fasta = r.fasta.filter(f => f.namn !== p.name || f.kon !== p.sex);
  }
  const i = led ? r.fasta.indexOf(led) : -1; // listan kan ha blivit kortare
  if (i >= 0) r.ledare = i; else delete r.ledare;
  if (k) k.folk = r.tal.folk; // de som dog i byn är redan borta med namn: kandaKrymper drar inte lika många till bland dem som lever
}
// ---------- nya fasta personer (steg 11.13.14) ----------
// När byn somnar blir de som besökarna mött (pratat med) fasta personer i förbindelsen, med hela sin person och sina relationer
// med huvudbyns folk, så att de finns där nästa gång och kan komma på besök själva. De fasta som redan fanns sparas som de är nu
const kroppAv = (p: Person) => { const k = JSON.parse(JSON.stringify(p)) as Record<string, unknown>; for (const f of ['id', 'x', 'y', 'task', 'gast', 'fastRoll', 'path', 'pk']) delete k[f]; return k as KlanPerson['kropp']; };
export function nyaFasta(s: State, b: State, r: VarldRad) {
  fastaBorta(s, b, r);
  const bes = b.besokare ?? {}, gids = Object.keys(bes).map(Number);
  if (!gids.length && !r.syn) return;
  for (const p of b.people) {
    if (!alive(p)) continue; // de döda, de som flyttat och besökarna själva
    const rel: Record<number, GastRel> = {};
    for (const gid of gids) { const q = b.rels[relKey(p.id, gid)]; if (q && q.talks > 0) rel[bes[gid]] = { chem: q.chem, op: q.op, irr: 0, n: q.talks }; }
    const kp = r.syn?.personer.find(q => q.namn === p.name && p.fastRoll !== undefined);
    if (kp) { kp.kropp = kroppAv(p); kp.fodd = p.born; for (const [m, g] of Object.entries(rel)) (kp.rel ??= {})[+m] = { ...(kp.rel?.[+m] ?? {}), ...g }; continue; }
    if (!Object.keys(rel).length || p.fastRoll !== undefined) continue;
    if (r.syn) r.syn.personer.push({ namn: p.name, sex: p.sex, roll: 'mott', fodd: p.born, rel, kropp: kroppAv(p) });
    else if (!r.fasta.some(q => q.namn === p.name)) r.fasta.push({ namn: p.name, kon: p.sex, fodd: p.born, roll: 'mott' });
    p.fastRoll = 'mott';
  }
}
