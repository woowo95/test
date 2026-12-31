import { antal, iMening, slaktOrd } from './ord';
// ---------- arv och flytt ----------
// När någon dör går allt hen ägde till partnern. Finns ingen partner delas det på barnen, annars på föräldrarna, annars
// på syskonen, och finns ingen av dem blir det byns. Delningen är så jämn som möjligt efter värdet (`grundvarde` i varde.ts),
// utan hänsyn till vad arvingarna behöver: redskapen, som inte går att dela, ges ett i taget (det mest värda först) till
// den som hittills fått minst, och resten (mat, ved, material) delas så att alla får lika mycket i värde. Ett arv är
// inget man skaffat, så delningen efter byns rikedom (delning.ts) gäller inte. Arvet syns i loggen och krönikan men ger
// inga känslor. Ingen sed styr arvet; längre fram kan religionen ge kyrkan en del (steg 10.1.3) och skattelagar staten
// en del (steg 9.5.3). Ett familjehus (byggnader.ts) har ett värde: materialet och arbetet att bygga det (husVarde i varde.ts).
// Husen delas ut först, det mest värda först, även till en arvinge som redan har ett hus, och får den nya ägarens namn
// (steg 2.12.5). Den som inte vill ha sitt kan längre fram byta bort, sälja eller riva det (steg 7.2.5).
// Den som flyttar tar med sig så mycket av sitt eget som hen orkar bära, det mest värda för vikten först; resten blir byns.
// Det någon annan bär åt den som dör eller flyttar ligger inte i någon stack: det ärvs när det läggs ner (arvDelare).
//
// Ur den långa kodkartan (steg 16.1.47):
// Delningen efter rikedom och arvingarnas behov gäller inte.
import { arvKrok } from './arvkrok';
import { husNytt } from './byggnad';
import { annansI, iAndras, innehallKrok, tingOf, type Ting } from './agande';
const BYN = 0; // byns (egendom.ts); egendom.ts importeras inte här, det ändrar ordningen modulerna laddas i
import { alive, byId, count, isKin, isParent, living, log } from './folk';
import { kronikaBer } from './historik';
import { tingNas, ownedNar, capacity, carryOff, helt, ownedAll, ownMove, passOn, put } from './lager';
import { SAKER, sakNamn, tingNamn, viktOf } from './saker';
import { agtVarde, grundvarde, husVarde, tingVarde, varuVarde } from './varde';
import { housesOf } from './byggnad';
import { husNamn } from './byggnader';
import { Person, State } from './typer';
import { tamArt, tamdjurOf, tamVarde } from './tamdjur';
import { stationDef, stationerOf } from './stationer';
import { BIN } from './bin';

// arvingarna, i tur och ordning: partnern, barnen, föräldrarna, syskonen
export function heirsOf(s: State, p: Person): Person[] {
  const lev = living(s).filter(q => q !== p);
  const partner = lev.find(q => q.id === p.partner);
  if (partner) return [partner];
  const led = [(q: Person) => isParent(p, q), (q: Person) => isParent(q, p), (q: Person) => isKin(p, q)];
  for (const f of led) { const h = lev.filter(f); if (h.length) return h; }
  return [];
}

// Det som läggs ner och är någons som dött eller flyttat (arvKrok, som lager.ts anropar): delen går till arvingarna, en hel sak i taget till
// den som hittills fått minst i värde, räknat över allt samma delare får. Finns ingen arvinge är delen kvar som den är och blir byns
// (cleanDel i lager.ts)
export function arvDelare(s: State) {
  const arv = new Map<number, { h: Person[]; v: number[] }>();
  return (k: string, ag: Record<number, number> | undefined) => {
    let ut: Record<number, number> | undefined;
    for (const o in ag) {
      const p = +o > BYN ? byId(s, +o) : undefined;
      if (!p || alive(p)) continue;
      let a = arv.get(p.id);
      if (!a) { const h = heirsOf(s, p); arv.set(p.id, a = { h, v: h.map(() => 0) }); }
      if (!a.h.length) continue;
      ut ??= { ...ag }; delete ut[+o];
      for (let n = ag[+o]; n > 1e-9; n--) {
        const i = a.v.indexOf(Math.min(...a.v)), m = Math.min(1, n), id = a.h[i].id;
        ut[id] = (ut[id] ?? 0) + m; a.v[i] += m * grundvarde(k);
      }
    }
    return ut ?? ag;
  };
}
arvKrok.delare = arvDelare;

const lista = (d: string[]) => d.length > 1 ? `${d.slice(0, -1).join(', ')} och ${d[d.length - 1]}` : d[0];

// krönikan och sammanfattningen (steg 9.2.127): det värdefullaste arvingen fick och resten som ett värde, t.ex. "Randhild ärvde
// byxor av harskinn och saker värda fyrtio silver efter Kamar"; händelseloggen behåller hela listan
export function arvKort(fick: string[], varde: number[]) {
  if (fick.length <= 1) return lista(fick);
  const b = varde.indexOf(Math.max(...varde)), rest = Math.round(varde.reduce((a, v, i) => a + (i === b ? 0 : v), 0));
  return rest >= 1 ? `${fick[b]} och saker värda ${antal(rest, 'silver')}` : `${fick[b]} och några småsaker`;
}
// p har dött: arvingarna får det hen ägde. Anropas innan delarna blir byns (releaseOwner)
export function inherit(s: State, p: Person) {
  const heirs = heirsOf(s, p);
  if (!heirs.length) return;
  const val = heirs.map(() => 0), fick: string[][] = heirs.map(() => []), varde: number[][] = heirs.map(() => []); // varde: vad varje del av arvet är värd
  const st: Record<string, [n: number, v: number]>[] = heirs.map(() => ({})); // vanliga saker räknas ihop per slag: "tre träspjut" (steg 12.1.119)
  const lagg = (i: number, k: string, n: number, v: number) => { const x = (st[i][k] ??= [0, 0]); x[0] += n; x[1] += v; };
  const hus = housesOf(s).filter(q => q.ag === p.id).sort((a, b) => husVarde(s, b) - husVarde(s, a) || a.id - b.id);
  // en del av arvet till den som hittills fått minst: namnet, värdet och bytet av ägare (stack: en vanlig sak som räknas ihop per slag)
  const ge = (namn: string, v: number, byt: (id: number) => void, stack?: string) => { const i = val.indexOf(Math.min(...val)); if (stack) lagg(i, stack, 1, v); else { fick[i].push(namn); varde[i].push(v); } byt(heirs[i].id); val[i] += v; return heirs[i]; };
  for (const h of hus) {
    const arvinge = ge(iMening(h.namn), husVarde(s, h), id => { h.ag = id; });
    husNytt(s, h, 'ag', `Nyss ärvt av ${arvinge.name}.`);
    if (h.namn === husNamn(p.name)) h.namn = husNamn(arvinge.name);
  }
  const tools = tingOf(s).filter(t => t.agare === p.id).sort((a, b) => agtVarde(b, p.id) - agtVarde(a, p.id) || a.id - b.id);
  for (const t of tools) ge(tingNamn(t).toLowerCase(), agtVarde(t, p.id), id => { t.agare = id; }, tingNamn(t) === sakNamn(t.k) ? t.k : undefined); // vanliga saker räknas ihop per slag
  // det hen hade i andras krukor (steg 16.3.443) ärvs för sig, och krukan är kvar hos sin ägare
  const drycker = iAndras(s, p.id);
  for (const t of drycker) ge(`${t.inne!.n} ${innehallKrok.namn(t.inne!.v)}`, agtVarde(t, p.id), id => { t.inne!.ag = id; });
  // djuren (steg 9.8.1) ärvs som redskapen, ett i taget till den som hittills fått minst. Det trogna djuret (fältet lojal, hunden) ärvs inte: det går till den som matat det mest (steg 9.8.3 och 16.3.141, tamdjur.ts)
  for (const d of tamdjurOf(s).filter(d => d.agare === p.id && !tamArt(d.art).lojal).sort((a, b) => a.id - b.id)) ge(`${tamArt(d.art).ord[0]} ${tamArt(d.art).ord[1]}`, tamVarde(d.art), id => { d.agare = id; });
  // bikupan (steg 10.10.16) ärvs som djuren, en kupa i taget till den som hittills fått minst
  for (const t of stationerOf(s).filter(t => t.ag === p.id && stationDef(t.k)?.agd).sort((a, b) => a.id - b.id)) ge(stationDef(t.k)!.namn.toLowerCase(), varuVarde(stationDef(t.k)!.av) + (t.bi !== undefined ? BIN.varde : 0), id => { t.ag = id; }, t.k); // räknas ihop per slag: "två bikupor"
  const eget = ownedAll(s, p.id);
  const rest = varuVarde(eget);
  if (Object.keys(eget).length) {
    // resten delas så att alla kommer så nära samma värde som det går
    const mal = (val.reduce((a, b) => a + b, 0) + rest) / heirs.length, d = val.map(v => Math.max(0, mal - v)), sd = d.reduce((a, b) => a + b, 0);
    const f: Record<number, number> = {};
    heirs.forEach((h, i) => { f[h.id] = sd > 1e-9 ? d[i] / sd : 1 / heirs.length; });
    const fore = heirs.map(h => ownedAll(s, h.id));
    passOn(s, p.id, f);
    // varje stack delas i hela saker för sig, och avrundningen kan lägga sig åt samma håll: jämna ut efteråt, en sak i taget
    // från den som fick mest till den som fick minst, så länge skillnaden blir mindre
    const fatt = (i: number) => { const nu = ownedAll(s, heirs[i].id); let v = val[i]; for (const k in eget) v += ((nu[k] ?? 0) - (fore[i][k] ?? 0)) * grundvarde(k); return v; };
    for (let varv = 0; varv < 100 && heirs.length > 1; varv++) {
      const v = heirs.map((_, i) => fatt(i)), hi = v.indexOf(Math.max(...v)), lo = v.indexOf(Math.min(...v)), gap = v[hi] - v[lo];
      const nu = ownedAll(s, heirs[hi].id);
      const k = Object.keys(eget).filter(k => (nu[k] ?? 0) - (fore[hi][k] ?? 0) >= 1 && grundvarde(k) < gap - 1e-9).sort((a, b) => grundvarde(b) - grundvarde(a) || (a < b ? -1 : 1))[0];
      if (!k || !ownMove(s, k, 1, heirs[hi].id, heirs[lo].id)) break;
    }
    heirs.forEach((h, i) => { const nu = ownedAll(s, h.id); for (const k in eget) { const n = Math.round((nu[k] ?? 0) - (fore[i][k] ?? 0)); if (n >= 1) lagg(i, k, n, n * grundvarde(k)); } }); // det som delades ut (hela saker)
  }
  heirs.forEach((_h, i) => { for (const [k, [n, v]] of Object.entries(st[i])) { fick[i].push(antal(n, k)); varde[i].push(v); } });
  heirs.forEach((h, i) => {
    if (!fick[i].length) return;
    const text = `${h.name} ärvde ${lista(fick[i])} efter ${p.name}.`;
    log(s, text, 'death', [h.id, p.id]); kronikaBer(s, 'k_arv', h.id, { arvinge: h.name, arv: arvKort(fick[i], varde[i]), dod: p.name, rel: h.partner === p.id || p.partner === h.id ? (p.sex === 'k' ? 'hustru' : 'man') : slaktOrd(h, p) });
  });
  if (tools.length || drycker.length || hus.length || Object.keys(eget).length) count(s, 'arv'); // bara när något gick till en arvinge
}

// p flyttar: hen tar med sig det mest värda för vikten av sitt eget, så mycket hen orkar bära (redskapen efter vad de
// väger, viktOf i saker.ts, sedan steg 2.3.1). Anropas innan resten blir byns (releaseOwner). Ger det hen packat (steg 15.1.192),
// så att det följer med dit hen flyttar; tingen själva hålls i PACKADE_TING, så att de kan läggas tillbaka (laggTillbaka)
export type Packat = Record<string, number>;
const PACKADE_TING = new WeakMap<Packat, Ting[]>();
// Det som ligger i en översvämning eller bakom den kan hen inte ta med sig (garAttNa i lager.ts)
export function packUp(s: State, p: Person): Packat {
  const ut: Packat = {}, ting: Ting[] = [];
  PACKADE_TING.set(ut, ting);
  let kvar = capacity(s, p);
  const eget = ownedNar(s, p.id);
  const saker = [
    ...tingOf(s).filter(t => t.agare === p.id && !annansI(t) && tingNas(s, t)).map(t => ({ k: t.k, ting: t.id, n: 1, per: tingVarde(t) / viktOf(t.k), bord: viktOf(t.k) })),
    ...Object.keys(eget).map(k => ({ k, ting: undefined, n: eget[k], per: grundvarde(k) / viktOf(k), bord: viktOf(k) })),
  ].sort((a, b) => b.per - a.per || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0)); // inte localeCompare: ordningen får inte bero på språket
  for (const x of saker) {
    if (kvar <= 1e-9) break;
    if (x.ting !== undefined) {
      if (kvar < x.bord - 1e-9) continue;
      const t = tingOf(s).find(q => q.id === x.ting);
      if (t) ting.push(t);
      s.ting = tingOf(s).filter(t => t.id !== x.ting); kvar -= x.bord;
      ut[x.k] = (ut[x.k] ?? 0) + 1;
    } else {
      const n = helt(Math.min(x.n, kvar / x.bord)); // bara hela saker: det som inte ryms tar inget av bärförmågan
      if (n < 1) continue;
      carryOff(s, p.id, x.k, n); kvar -= n * x.bord;
      ut[x.k] = (ut[x.k] ?? 0) + n;
    }
  }
  return ut;
}
// det flera packat, tillsammans
export function packatSumma(alla: Packat[]): Packat {
  const ut: Packat = {}, ting: Ting[] = [];
  for (const a of alla) { for (const k in a) ut[k] = (ut[k] ?? 0) + a[k]; ting.push(...PACKADE_TING.get(a) ?? []); }
  PACKADE_TING.set(ut, ting);
  return ut;
}
// de som flyttade har inget mål (steg 15.1.192): det packade blir kvar i byn, och det är byns
export function laggTillbaka(s: State, bar: Packat) {
  const ting = PACKADE_TING.get(bar) ?? [];
  for (const t of ting) { t.agare = BYN; t.hos = t.bar = t.krok = t.lass = undefined; tingOf(s).push(t); }
  const tk = new Set(ting.map(t => t.k));
  for (const k in bar) if (!tk.has(k) && bar[k] >= 1 && !SAKER[k]?.redskap && !SAKER[k]?.klad) put(s, k, bar[k]); // ett ting utan sin förteckning (en färd som vänt hem) läggs inte i en stack
  PACKADE_TING.delete(bar);
}
