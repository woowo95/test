// npm run undantag (steg B.79): räknaren för särfallen i simuleringen. Ett särfall är ett ställe i en fil under src/sim där
// koden jämför något med namnet på en viss rad i ett register (===, !==, ==, != eller case med en sträng som är en nyckel i
// registret), utanför radens egen definition. Registren är de som steget nämner (SAKER, ACTS, STATIONER, TAMDJUR, DJUR,
// BYGGNADER, TEKNIK) och de som ARKITEKTUR.md nämner inom `…`; ett balansblock är inget register.
// Listan test/undantag.json har talet per fil och namn och delen godkanda (fil, namn och varför) med de särfall Björn sagt ja
// till; de räknas inte. Felkoden är 1 när ett par av fil och namn fått fler träffar än i listan eller är nytt. Blir träffarna
// färre sänks listan med `npm run undantag -- --spara` (den höjs aldrig), och koll gör det själv när allt är grönt.
// Ingenting i spelet ändras här; särfallen bara mäts. Scenariot undantag prövar räkningen på en påhittad text.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROT = fileURLToPath(new URL('../../', import.meta.url));
const LISTA = ROT + 'test/undantag.json';
/** registren som steget nämner; resten läses ur ARKITEKTUR.md */
const NAMNDA = ['SAKER', 'ACTS', 'STATIONER', 'TAMDJUR', 'DJUR', 'BYGGNADER', 'TEKNIK'];

export interface Godkand { fil: string; namn: string; varfor: string }
export interface Lista { summa: number; tal: Record<string, Record<string, number>>; godkanda: Godkand[] }
export interface Traff { namn: string; rad: number }

/** nycklarna i ett register: ett objekts nycklar, eller id (namn, k) på raderna i en lista */
export function nycklarI(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(x => typeof x === 'string' ? x : x && typeof x === 'object' ? (x.id ?? x.namn ?? x.k) : undefined).filter((x): x is string => typeof x === 'string');
  if (v && typeof v === 'object') return Object.keys(v);
  return [];
}

/** alla registrens nycklar ur simuleringen (laddas bara här, så att scenariot kan pröva räkningen utan dem) */
export async function registerNycklar(): Promise<Set<string>> {
  const SIM = await import('../sim') as unknown as Record<string, unknown> & { balansTal: () => Record<string, unknown> };
  const balansblock = new Set(Object.values(SIM.balansTal()));
  const ark = readFileSync(ROT + 'ARKITEKTUR.md', 'utf8');
  const namn = new Set([...NAMNDA, ...[...ark.matchAll(/`([A-Z][A-Z_0-9]+)`/g)].map(m => m[1])]);
  const ut = new Set<string>();
  for (const n of namn) {
    const v = SIM[n];
    if (!v || typeof v !== 'object' || balansblock.has(v)) continue;
    for (const k of nycklarI(v)) ut.add(k);
  }
  return ut;
}

interface Strang { start: number; slut: number; varde: string }

/** koden utan kommentarer och med strängarnas innehåll blankat (samma längd, så att platserna stämmer), och strängarna */
function lex(text: string): { kod: string; strangar: Strang[] } {
  const kod = text.split(''), strangar: Strang[] = [];
  const blanka = (a: number, b: number) => { for (let j = a; j < b; j++) if (kod[j] !== '\n') kod[j] = ' '; };
  const forra = (i: number) => { let j = i - 1; while (j >= 0 && /\s/.test(kod[j])) j--; return j < 0 ? '' : kod[j]; };
  const mallar: number[] = []; // klamrarnas djup i varje ${ … } i en mallsträng
  let djup = 0, i = 0;
  // en mallsträng från i (efter ` eller }): till nästa ` eller ${
  const mall = (fran: number) => {
    let j = fran, ren = true;
    while (j < text.length && text[j] !== '`') {
      if (text[j] === '\\') { j += 2; continue; }
      if (text[j] === '$' && text[j + 1] === '{') { ren = false; break; }
      j++;
    }
    return { j, ren };
  };
  while (i < text.length) {
    const c = text[i], d = text[i + 1];
    if (c === '/' && d === '/') { const e = text.indexOf('\n', i); const s = e < 0 ? text.length : e; blanka(i, s); i = s; continue; }
    if (c === '/' && d === '*') { const e = text.indexOf('*/', i + 2); const s = e < 0 ? text.length : e + 2; blanka(i, s); i = s; continue; }
    if (c === "'" || c === '"') {
      let j = i + 1;
      while (j < text.length && text[j] !== c && text[j] !== '\n') j += text[j] === '\\' ? 2 : 1;
      strangar.push({ start: i, slut: j + 1, varde: text.slice(i + 1, j) });
      blanka(i + 1, j); i = j + 1; continue;
    }
    if (c === '`' || (c === '}' && mallar.length && mallar[mallar.length - 1] === djup)) {
      if (c === '}') mallar.pop();
      const { j, ren } = mall(i + 1);
      if (c === '`' && ren) strangar.push({ start: i, slut: j + 1, varde: text.slice(i + 1, j) });
      blanka(i + 1, j);
      if (j < text.length && text[j] === '$') { mallar.push(djup); i = j + 2; } else i = j + 1;
      continue;
    }
    if (c === '/' && (forra(i) === '' || '(,=:[!&|?{};+-*%<>~^'.includes(forra(i)) || /\b(return|typeof|case|in|of)\s*$/.test(text.slice(Math.max(0, i - 8), i)))) {
      let j = i + 1, klass = false;
      while (j < text.length && text[j] !== '\n' && (text[j] !== '/' || klass)) { if (text[j] === '\\') j++; else if (text[j] === '[') klass = true; else if (text[j] === ']') klass = false; j++; }
      blanka(i + 1, j); i = j + 1; continue;
    }
    if (c === '{') djup++;
    else if (c === '}') djup--;
    i++;
  }
  return { kod: kod.join(''), strangar };
}

/** klamrarna { … } runt platsen p, innerst först, som [start, slut] */
function omkring(kod: string, p: number): [number, number][] {
  const ut: [number, number][] = [];
  let d = 0;
  for (let i = p - 1; i >= 0; i--) {
    if (kod[i] === '}') d++;
    else if (kod[i] === '{') { if (d) d--; else { let e = 0, j = i; for (; j < kod.length; j++) { if (kod[j] === '{') e++; else if (kod[j] === '}' && --e === 0) break; } ut.push([i, j]); } }
  }
  return ut;
}

/** står ett fält som matchar re direkt i klammern [a, b] (djup ett i objektet, inte i en inre klammer, hakparentes eller parentes)? */
function paDjupEtt(kod: string, text: string, a: number, b: number, re: RegExp): boolean {
  const bit = text.slice(a, b + 1);
  re.lastIndex = 0;
  for (let m = re.exec(bit); m; m = re.exec(bit)) {
    let d = 0;
    for (let i = a + 1; i < a + m.index; i++) { const c = kod[i]; if (c === '{' || c === '[' || c === '(') d++; else if (c === '}' || c === ']' || c === ')') d--; }
    if (d === 0) return true;
  }
  return false;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** särfallen i en text: varje jämförelse med en sträng som är en nyckel, utanför radens egen definition */
export function sarfallI(text: string, nycklar: Set<string>): Traff[] {
  const { kod, strangar } = lex(text), ut: Traff[] = [];
  for (const s of strangar) {
    if (!nycklar.has(s.varde)) continue;
    const fore = kod.slice(Math.max(0, s.start - 12), s.start), efter = kod.slice(s.slut, s.slut + 6);
    const jamfor = /(?:[!=]==?|\bcase)\s*$/.test(fore) || /^\s*[!=]==?/.test(efter);
    if (!jamfor) continue;
    // radens egen definition: en klammer som är värdet under nyckeln (namn: { … }) eller har id: 'namn'
    // (id-, namn- eller k-fältet räknas bara när det står direkt i just den klammern, inte i ett inre objekt)
    const n = esc(s.varde), egen = new RegExp(`(?:^|[^\\w$])['"]?${n}['"]?\\s*:\\s*(?:[\\w$.]+\\()?\\s*$`), idRad = new RegExp(`\\b(?:id|namn|k)\\s*:\\s*['"\`]${n}['"\`]`, 'g');
    if (omkring(kod, s.start).some(([a, b]) => egen.test(kod.slice(Math.max(0, a - 60), a)) || paDjupEtt(kod, text, a, b, idRad))) continue;
    ut.push({ namn: s.varde, rad: text.slice(0, s.start).split('\n').length });
  }
  return ut;
}

/** talet per namn, utan de godkända */
export function talPerNamn(traffar: Traff[], fil: string, godkanda: Godkand[]): Record<string, number> {
  const ut: Record<string, number> = {};
  for (const t of traffar) if (!godkanda.some(g => g.fil === fil && g.namn === t.namn)) ut[t.namn] = (ut[t.namn] ?? 0) + 1;
  return ut;
}

/** larmen: ett par av fil och namn med fler träffar än i listan, eller som är nytt */
export function larmMot(lista: Lista, nu: Record<string, Record<string, number>>): string[] {
  const ut: string[] = [];
  for (const [fil, per] of Object.entries(nu)) for (const [namn, n] of Object.entries(per)) {
    const f = lista.tal[fil]?.[namn] ?? 0;
    if (n > f) ut.push(f ? `${fil}: '${namn}' ${n} gånger, listan säger ${f}` : `${fil}: '${namn}' är ett nytt särfall (${n} gånger)`);
  }
  return ut;
}

/** listan sänkt till dagens tal (aldrig höjd, och inga nya par) */
export function sankt(lista: Lista, nu: Record<string, Record<string, number>>): Lista {
  const tal: Lista['tal'] = {};
  for (const [fil, per] of Object.entries(lista.tal)) for (const [namn, f] of Object.entries(per)) {
    const n = Math.min(f, nu[fil]?.[namn] ?? 0);
    if (n > 0) (tal[fil] ??= {})[namn] = n;
  }
  return { summa: summaAv(tal), tal, godkanda: lista.godkanda };
}

export const summaAv = (tal: Lista['tal']) => Object.values(tal).reduce((a, per) => a + Object.values(per).reduce((b, n) => b + n, 0), 0);

function simFiler(mapp = ROT + 'src/sim/'): string[] {
  const ut: string[] = [];
  for (const f of readdirSync(mapp, { withFileTypes: true })) {
    if (f.isDirectory()) ut.push(...simFiler(mapp + f.name + '/'));
    else if (f.name.endsWith('.ts')) ut.push(mapp + f.name);
  }
  return ut.sort();
}

export const lasLista = (): Lista => existsSync(LISTA) ? JSON.parse(readFileSync(LISTA, 'utf8')) : { summa: 0, tal: {}, godkanda: [] };
const skrivLista = (l: Lista) => writeFileSync(LISTA, JSON.stringify(l, null, 2) + '\n');

/** räkna hela src/sim: talet per fil och namn, och raderna för varje par */
export async function rakna(godkanda: Godkand[]) {
  const nycklar = await registerNycklar();
  const tal: Lista['tal'] = {}, rader: Record<string, Record<string, number[]>> = {};
  for (const fil of simFiler()) {
    const rel = fil.slice(ROT.length), tr = sarfallI(readFileSync(fil, 'utf8'), nycklar);
    const per = talPerNamn(tr, rel, godkanda);
    if (Object.keys(per).length) tal[rel] = per;
    for (const t of tr) ((rader[rel] ??= {})[t.namn] ??= []).push(t.rad);
  }
  return { tal, rader };
}

async function main() {
  const spara = process.argv.includes('--spara'), forsta = !existsSync(LISTA) || process.argv.includes('--forsta');
  const lista = lasLista(), { tal, rader } = await rakna(lista.godkanda);
  const summa = summaAv(tal);
  if (forsta) { skrivLista({ summa, tal, godkanda: lista.godkanda }); console.log(`Listan test/undantag.json skriven: ${summa} särfall.`); return; }
  const larm = larmMot(lista, tal), skillnad = summa - lista.summa;
  console.log(`Särfall i src/sim: ${summa} (listan: ${lista.summa}, ${skillnad > 0 ? '+' : ''}${skillnad}), ${lista.godkanda.length} godkända räknas inte.`);
  const perNamn: Record<string, number> = {}, perFil: [string, number][] = [];
  for (const [fil, per] of Object.entries(tal)) { let s = 0; for (const [n, k] of Object.entries(per)) { perNamn[n] = (perNamn[n] ?? 0) + k; s += k; } perFil.push([fil, s]); }
  console.log('De tjugo vanligaste namnen: ' + Object.entries(perNamn).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 20).map(([n, k]) => `${n} ${k}`).join(', ') + '.');
  console.log('De tio filerna med flest: ' + perFil.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10).map(([f, k]) => `${f.replace('src/sim/', '')} ${k}`).join(', ') + '.');
  if (larm.length) {
    console.log(`UNDANTAG: ${larm.length} par av fil och namn har fler särfall än listan. Bygg det genom registret, eller be Björn om ett ja på ett frågekort (godkanda i test/undantag.json):`);
    for (const l of larm) { const [fil, rest] = l.split(': '), namn = /'([^']+)'/.exec(rest)?.[1] ?? ''; console.log(`  ${l} (rad ${(rader[fil]?.[namn] ?? []).join(', ')})`); }
    process.exitCode = 1;
  }
  if (spara) {
    const ny = sankt(lista, tal);
    if (ny.summa < lista.summa) { skrivLista(ny); console.log(`Listan sänkt till ${ny.summa}.`); } else console.log('Listan är oförändrad.');
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
