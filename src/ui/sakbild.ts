// Sakerna på kartan i hel skala (steg 5.1.2.1 och 16.3.488): varje sak ritas i sin naturliga storlek var den än syns, i en station, i
// handen, på en filt, i luften och när den lämnas över. sakVid är enda vägen: kartbilden (kartbilder.ts) om saken har en, annars
// sakens egen bild (ikoner.ts). Bara var och vilken bild, ingen bildmotor, så att scenariot helskala prövar samma väg som spelet
import { PAL, PIX, kartbild } from '../ikoner';

export const HEL = 1; // en färdig bild förstoras eller förminskas aldrig
// det en bild läggs i: Ikoner i ui/scen.ts, eller provets lista. x, y = bildens övre vänstra hörn
export interface Ritare { add(k: string, x: number, y: number, sc: 1 | 2): void }

export const sakIkon = (k: string) => kartbild(k) ?? k; // bilden saken har på kartan
const matt = (bild: string) => ({ w: PIX[bild]?.[0]?.length ?? 8, h: PIX[bild]?.length ?? 8 });
// rita saken med mitten i (cx, cy), på hela punkter
export function sakVid(ik: Ritare, k: string, cx: number, cy: number) {
  const b = sakIkon(k), { w, h } = matt(b);
  ik.add(b, Math.round(cx - w / 2), Math.round(cy - h / 2), HEL);
}

// ---------- var sakerna är ----------
// det som ligger på en station, från ytans hörn (YTA i foremal.ts): sida vid sida, på den stående (v) under varandra
export const STATION_MAX = 3;
export const paStation = (ik: Ritare, saker: string[], x: number, y: number, v: boolean) => saker.slice(0, STATION_MAX).forEach((k, i) => sakVid(ik, k, x + 4 + (v ? 0 : i * 6), y + 4 + (v ? i * 7 : 0)));
// det någon har i händerna, med handen i (x, y) och fram = 1 åt höger och -1 åt vänster: två slag syns i var sin hand, ett slag framför
export function iHanden(ik: Ritare, hoger: string | undefined, vanster: string | undefined, x: number, y: number, fram: number) {
  if (hoger && vanster && hoger !== vanster) { sakVid(ik, hoger, x + 2.5 * fram, y); sakVid(ik, vanster, x - 2.5 * fram, y); return; }
  const k = hoger ?? vanster;
  if (k) sakVid(ik, k, x, y);
}
// det som går från den ena filten till den andra när ett byte godkänts: andelen f av vägen från a till b (världens punkter), i en båge
export const iLuften = (ik: Ritare, varor: string[], a: { x: number; y: number }, b: { x: number; y: number }, f: number) => varor.forEach((k, j) =>
  sakVid(ik, k, a.x + (b.x - a.x) * f + (j % 4) * 7 - 8, a.y + (b.y - a.y) * f - 4 - Math.sin(f * Math.PI) * 6 + Math.floor(j / 4) * 7));
// det som går från hand till hand i ett litet byte eller en gåva
export const overlamnas = (ik: Ritare, k: string, a: { x: number; y: number }, b: { x: number; y: number }, f: number) =>
  sakVid(ik, k, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f - 6 - Math.sin(f * Math.PI) * 4);

// ---------- filten ----------
// de färgade punkterna i en bild: rutan runt dem, och var och en räknad från rutans hörn
interface Form { x: number; y: number; w: number; h: number; px: Uint8Array; py: Uint8Array }
const former = new Map<string, Form>();
export function formAv(bild: string): Form {
  let f = former.get(bild);
  if (!f) {
    const p: [number, number][] = [];
    (PIX[bild] ?? []).forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.' && PAL[bild]?.[c]) p.push([x, y]); }));
    const x = Math.min(...p.map(q => q[0])), y = Math.min(...p.map(q => q[1]));
    former.set(bild, f = { x, y, w: Math.max(...p.map(q => q[0])) + 1 - x, h: Math.max(...p.map(q => q[1])) + 1 - y, px: Uint8Array.from(p, q => q[0] - x), py: Uint8Array.from(p, q => q[1] - y) });
  }
  return f;
}
export const FILT_SKALA = 2; // filtens bild är ritad med 8 punkter per ruta
// filtens synliga del, räknad från bildens hörn i världens punkter
export function filtYta(filt: string) { const f = formAv(filt); return { x: f.x * FILT_SKALA, y: f.y * FILT_SKALA, w: f.w * FILT_SKALA, h: f.h * FILT_SKALA }; }
// så stor del av varje sak som syns minst när sakerna ligger på varandra: täcks de mer än så är filten full
export const FILT_SYNS = 0.4;
export interface Lagd { k: string; nr: number; x: number; y: number; w: number; h: number } // k = bilden, nr = dess plats i raderna, rutan = dess färgade punkter från filtytans hörn
// sakerna i rader rader, jämnt fördelade från kant till kant, och den främre raden sist; syns = den minsta delen som syns av någon.
// undefined så fort någon sak syns mindre än minst
const jamnt = (i: number, m: number) => m > 1 ? i / (m - 1) : 0.5;
let tagen = new Uint32Array(0), prov = 0; // vilken läggning som senast tog punkten
function lagg(saker: string[], rader: number, W: number, H: number, minst: number): { ut: Lagd[]; syns: number } | undefined {
  const n = saker.length, ut: Lagd[] = [];
  for (let r = 0, i = 0; r < rader; r++) {
    const till = Math.floor(((r + 1) * n) / rader), m = till - i;
    for (let c = 0; c < m; c++, i++) { const k = saker[i]!, { w, h } = formAv(k); ut.push({ k, nr: i, w, h, x: Math.round((W - w) * jamnt(c, m)), y: Math.round((H - h) * jamnt(r, rader)) }); }
  }
  ut.sort((a, b) => a.y + a.h - b.y - b.h || a.x - b.x); // den främre över den bakre
  if (tagen.length < W * H) tagen = new Uint32Array(W * H);
  prov++;
  let syns = 1;
  for (let j = n - 1; j >= 0; j--) { // framifrån och bakåt: en punkt syns när ingen sak framför redan ligger där
    const q = ut[j]!, { px, py } = formAv(q.k), n = px.length, horn = q.y * W + q.x; let dolda = 0, tak = Math.floor(n * (1 - minst)); // tak: så många får vara dolda
    while (tak < n && (n - tak - 1) / n >= minst) tak++;
    for (let i = 0; i < n; i++) { const t = horn + py[i]! * W + px[i]!; if (tagen[t] !== prov) tagen[t] = prov; else if (++dolda > tak && (n - dolda) / n < minst) return undefined; }
    syns = Math.min(syns, (n - dolda) / n);
  }
  return { ut, syns };
}
interface Lage { saker: string[]; ut: Lagd[]; syns: number }
const TOM: Lage = { saker: [], ut: [], syns: 1 };
// den läggning i rader där mest syns av varje sak; undefined om någon sak syns mindre än minst i alla
export function bastLagg(saker: string[], W: number, H: number, minst: number): Lage | undefined {
  let bast: Lage | undefined, punkter = 0;
  for (const k of saker) punkter += formAv(k).px.length;
  if (punkter * minst > W * H + 1e-6) return undefined; // fler punkter måste synas än filten har
  for (let r = 1; r <= saker.length; r++) { const q = lagg(saker, r, W, H, bast?.syns ?? minst); if (q && (!bast || q.syns > bast.syns)) bast = { saker, ...q }; }
  return bast;
}
// lägg en sak till bland dem som ligger där, på den plats i ordningen där mest syns; undefined om någon sak då syns för lite
function laggTill(saker: string[], k: string, W: number, H: number): Lage | undefined {
  let bast: Lage | undefined;
  for (let i = saker.length; i >= 0; i--) { const q = bastLagg([...saker.slice(0, i), k, ...saker.slice(i)], W, H, bast?.syns ?? FILT_SYNS); if (q && (!bast || q.syns > bast.syns)) bast = q; }
  return bast;
}
// lägg till sakerna en i taget och hoppa över dem som inte går in, varv efter varv tills ingen av dem går in längre
function fyll(lage: Lage, saker: string[], W: number, H: number): Lage {
  const ko = [...saker], nej = new Set<string>(); // nej = de som inte går in bland dem som ligger där nu
  for (const k of lage.saker) if (ko.includes(k)) ko.splice(ko.indexOf(k), 1);
  for (let utan = 0; ko.length && utan < ko.length;) {
    const k = ko.shift()!, q = nej.has(k) ? undefined : laggTill(lage.saker, k, W, H);
    if (q) { lage = q; nej.clear(); utan = 0; } else { nej.add(k); ko.push(k); utan++; }
  }
  return lage;
}
const lagda = new Map<string, Lagd[]>();
// sakerna på en filt i full storlek (steg 16.3.488): de får täcka varandra som i en hög men sticker aldrig ut utanför filtens sidor,
// och är de för många visas så många slag som får plats. En sak som är större än hela filten visas bara när inget annat ligger där, mitt på den
export function filtLagg(varor: string[], filt: string): Lagd[] {
  const nyckel = filt + '|' + varor.join(), fanns = lagda.get(nyckel);
  if (fanns) return fanns;
  const { w: W, h: H } = filtYta(filt), alla = varor.map(sakIkon).filter(k => PIX[k]), ryms = alla.filter(k => formAv(k).w <= W && formAv(k).h <= H);
  const slag = [...new Set(ryms)], rest = [...ryms]; for (const k of slag) rest.splice(rest.indexOf(k), 1);
  // varje slag en gång först, sedan fler av samma. Vad som får plats beror på vad som redan ligger där: börja både med en tom filt och
  // med så många av de första som går in på en gång, och ta den som visar flest
  let forsta = TOM;
  for (let n = slag.length; n && forsta === TOM; n--) forsta = bastLagg(slag.slice(0, n), W, H, FILT_SYNS) ?? TOM;
  const [a, b] = [TOM, forsta].map(l => fyll(l, slag, W, H)) as [Lage, Lage], lage = b.saker.length > a.saker.length ? b : a;
  const { ut } = !ryms.length && alla[0] ? lagg([alla[0]], 1, W, H, 0)! : rest.length ? fyll(lage, [...slag, ...rest], W, H) : lage;
  if (lagda.size > 200) lagda.clear();
  lagda.set(nyckel, ut);
  return ut;
}
// sakerna på filten vars bild har sitt hörn i (x, y)
export function paFilten(ik: Ritare, varor: string[], filt: string, x: number, y: number) {
  const Y = filtYta(filt);
  for (const q of filtLagg(varor, filt)) { const f = formAv(q.k); ik.add(q.k, Math.round(x) + Y.x + q.x - f.x, Math.round(y) + Y.y + q.y - f.y, HEL); }
}
