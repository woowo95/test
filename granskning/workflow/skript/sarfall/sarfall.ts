// Sökningen efter särfall (workflow-chatten): kandidater till regler som är för specifika för en sak, handling eller annan rad,
// och till gaffatejp. Läser registren ur koden (alla exporterade objekt i stora bokstäver med många rader), och letar i src/sim
// efter (1) jämförelser med ett radnamn ur ett register, (2) fält som bara en rad i ett register har, (3) rader vars namn är
// ett annat radnamn plus något (elda och eldaFryser), och (4) kommentarer som låter som
// gaffatejp. Skriver JSON till filen i argumentet (inget ändras). Körs från repots rot: npx tsx src/test/sarfall.ts ut.json
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import * as SIM from '../sim';

const ut = process.argv[2] ?? 'sarfall.json';
const DIR = new URL('../sim/', import.meta.url).pathname;
type Reg = { namn: string; rader: Map<string, Record<string, unknown>> };
const reg: Reg[] = [];
const arObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
for (const [namn, v] of Object.entries(SIM as Record<string, unknown>)) {
  if (!/^[A-ZÅÄÖ][A-ZÅÄÖ0-9_]+$/.test(namn)) continue;
  const rader = new Map<string, Record<string, unknown>>();
  if (Array.isArray(v)) { for (const r of v) if (arObj(r) && typeof r.id === 'string') rader.set(r.id, r); }
  else if (arObj(v)) { const e = Object.entries(v); if (e.filter(([, x]) => arObj(x)).length >= 0.6 * e.length) for (const [k, x] of e) if (arObj(x)) rader.set(k, x); }
  if (rader.size >= 4) reg.push({ namn, rader });
}
// registren för spelets saker, handlingar, hus och tekniker: deras radnamn är det som jämförs i koden (andra register har
// radnamn som också är vanliga ord, by, strid, mat, och ger mest brus)
const SAKREG = new Set(['ACTS', 'SAKER', 'STATIONER', 'PLAGG', 'TEKNIK', 'BYGGNADER', 'DJUR', 'ARBETEN', 'FRITID', 'RECEPT', 'PROJEKT', 'MATERIAL', 'VATSKOR', 'FYND', 'TILLVERKA', 'VILDA', 'TAMDJUR', 'DJURARTER']);
const idReg = new Map<string, string[]>();
for (const r of reg) if (SAKREG.has(r.namn)) for (const id of r.rader.keys()) (idReg.get(id) ?? idReg.set(id, []).get(id)!).push(r.namn);

// (2) fält som bara en rad har (bara register med minst 6 rader, och inte fält med text)
const ettFalt: { reg: string; falt: string; rad: string; varde: string }[] = [];
for (const r of reg) {
  if (r.rader.size < 6) continue;
  const n = new Map<string, string[]>();
  for (const [id, x] of r.rader) for (const f of Object.keys(x)) (n.get(f) ?? n.set(f, []).get(f)!).push(id);
  for (const [f, ids] of n) if (ids.length === 1) {
    const v = r.rader.get(ids[0])![f];
    if (typeof v === 'string' && /\s/.test(v)) continue; // text
    ettFalt.push({ reg: r.namn, falt: f, rad: ids[0], varde: typeof v === 'function' ? 'funktion' : JSON.stringify(v)?.slice(0, 80) ?? String(v) });
  }
}
// (3) rader som heter som en annan rad plus något
const parNamn: { reg: string; bas: string; rad: string }[] = [];
for (const r of reg) if (SAKREG.has(r.namn)) for (const a of r.rader.keys()) for (const b of r.rader.keys()) if (a !== b && a.length >= 3 && b.startsWith(a) && /^[A-Z_]/.test(b.slice(a.length))) parNamn.push({ reg: r.namn, bas: a, rad: b });

// (1), (4) och (5) i källkoden
const jamfor: { fil: string; rad: number; id: string; reg: string[]; kod: string }[] = [];
const kommentar: { fil: string; rad: number; text: string }[] = [];
const LIT = /(?:===|!==)\s*'([A-Za-z0-9_]+)'|'([A-Za-z0-9_]+)'\s*(?:===|!==)|\.includes\(\s*'([A-Za-z0-9_]+)'\s*\)|case\s+'([A-Za-z0-9_]+)'\s*:/g;
const TEJP = /(så att [^.]{0,60}\binte\b|för att rätta|undantag|särfall|annars skulle|bara för att|specialfall|utom för)/i;
for (const f of readdirSync(DIR).filter(f => f.endsWith('.ts'))) {
  const rader = readFileSync(DIR + f, 'utf8').split('\n');
  rader.forEach((l, i) => {
    const kod = l.replace(/\/\/.*$/, '');
    for (const m of kod.matchAll(LIT)) { const id = m[1] ?? m[2] ?? m[3] ?? m[4]; const r = idReg.get(id); if (r) jamfor.push({ fil: f, rad: i + 1, id, reg: r, kod: l.trim().slice(0, 200) }); }
    const c = l.match(/\/\/(.*)$/)?.[1];
    if (c && TEJP.test(c)) kommentar.push({ fil: f, rad: i + 1, text: c.trim().slice(0, 200) });
  });
}
// per radnamn: hur många jämförelser och i hur många filer
const perId = new Map<string, { n: number; filer: Set<string> }>();
for (const j of jamfor) { const e = perId.get(j.id) ?? perId.set(j.id, { n: 0, filer: new Set() }).get(j.id)!; e.n++; e.filer.add(j.fil); }
const topp = [...perId].map(([id, e]) => ({ id, reg: idReg.get(id), n: e.n, filer: e.filer.size })).sort((a, b) => b.filer - a.filer || b.n - a.n);
writeFileSync(ut, JSON.stringify({ register: reg.map(r => ({ namn: r.namn, rader: r.rader.size })), topp, jamfor, ettFalt, parNamn, kommentar }, null, 1));
console.log(`${reg.length} register, ${jamfor.length} jämförelser med ${perId.size} radnamn, ${ettFalt.length} fält som bara en rad har, ${parNamn.length} radpar, ${kommentar.length} kommentarer`);
