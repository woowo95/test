// ---------- världen bredvid byn (steg 11.2.7, Flera samhällen: Världen i tal: var världen ligger) ----------
// Världen är en egen del bredvid byn (s.varld): marken nu, och senare platserna, byarnas rader, lederna, sällskapen och
// världens krönika. Den sparas med byn, i samma ögonblick, som en egen del av sparfilen (varlden i DELAR, steg.ts), och varje
// sparad by har sin egen värld. Världens frö räknas ur byns frö med en hash, så att inget i världen drar ur byns slumpföljder
// och byn utvecklas exakt som utan värld. Marken sparas som den räknades fram, med generatorns version, så att en sparad värld
// inte flyttar sig när generatorn ändras. Byn får sin värld när den grundas (medVarld, från nyaGrannbyar i grannbyar.ts, steg
// 11.2.15), en sparad by när den laddas (uppgradering 56).
//
// Ur den långa kodkartan (steg 16.1.47):
// Världens frö är `varldFro(byns frö)`, en hash, så världen drar aldrig ur byns slumpföljder. Marken sparas packad
// (base64) med generatorns version; `varldMark(s)` packar upp den en gång per värld.
import { hash3 } from './slump';
import { VarldMark, skapaVarldMark } from './varldmark';
import { State } from './typer';
import { laggByar, laggHuvudby, laggOvriga } from './placering';
import { laggGruvor, varldMarkKrok } from './gruva';
import { laggGrannat } from './grannat';

export interface Varlden {
  nod?: import('./utlysa').Nod[]; // det byn förlorat som styret kan utlysa (steg 11.8.12, utlysa.ts)
  fro: number; // världens frö
  mark: { gen: number; delfro: number; w: number; h: number; mark: string; flod: string; ned: string }; // marken packad (base64)
  platser?: import('./landmarken').VarldPlats[]; nastaPlats?: number; // platserna i världen (steg 11.2.8, landmarken.ts)
  minnesplatser?: import('./landmarken').VarldPlats[]; // platser som tagits bort ur världen men som byn ännu tror finns (steg 12.1.146, ort.ts)
  rader?: import('./radtal').VarldRad[]; nastaRad?: number; huvud?: number; // byarnas rader och huvudbyns nummer (steg 11.2.9, radtal.ts)
  borjan?: number; perioder?: Record<import('./varldslag').PeriodId, number>; // världens början och perioderna som räknats (steg 11.2.17, varldslag.ts)
  ko?: import('./varldslag').KoPost[]; nastaKo?: number; // det som händer vid en känd tid, sorterat på tiden
  vagar?: import('./vagval').VarldVag[]; // de vägar som räknats (steg 11.2.20, vagval.ts)
  tommaGruvor?: number[]; // rutorna där en silvergruva tömts: ingen ny läggs där (steg 15.1.10, gruva.ts)
  jarnLagd?: 1; // järngruvorna har lagts ut (steg 12.2.13, gruva.ts)
  frusen?: true; // istiden: sjö, myr och floder går att korsa (steg 11.11.8, leder.ts)
  leder?: Record<number, import('./leder').LedSlitage>; ledVer?: number; vagVatten?: number; /* vattnets version i vägvalet: de sparade vägarna räknas om en gång när den ändrats (steg 15.1.217, vagval.ts) */ sallskap?: import('./resa').Sallskap[]; nastaSallskap?: number; gommor?: import('./resa').Gomma[]; gravar?: import('./resa').VagGrav[]; // det sällskap släppt vid vägen (steg 11.5.17) // sällskapen (steg 11.5.2, resa.ts); // slitaget per ruta och kostnadernas version (steg 11.5.1, leder.ts)
  kronika?: import('./varldkronika').VarldHandelse[]; nastaHandelse?: number; // världens krönika (steg 11.2.19, varldkronika.ts)
  stat?: Record<string, number>; // världens statistik: hur många gånger varje rad i världens register hänt, och krönikans slag (steg 15.7.2, varldRakna i varldslag.ts)
  rel?: Record<string, number>; lage?: Record<string, { k: import('./byrel').ByLageId; t: number }>; ovanligt?: Record<string, number>; dodade?: Record<string, number> /* så många av byns folk en annan by dödat, blekt med tiden (steg 16.3.271, byrel.ts) */; slakt?: Record<string, number>; tillHuvud?: number[]; tillHuvudMat?: Record<number, number>; /* portionerna den i:te i tillHuvud har kvar av flyttens packning (steg 16.3.590) */ folkTillHuvud?: { fard: number; i: number }[] /* den i:te på färden går in som gäst hos oss för att maten inte räcker hem (steg 16.3.558, gastmat.ts) */; budTillHuvud?: { fran: number; fard?: number; vem?: { namn: string; sex: 'm' | 'k'; fodd?: number }; ton: import('./byhandling').BeskedTon; gava?: import('./handel').HVara[] }[]; bud?: { mot: number; ton: import('./byhandling').BeskedTon; av: 'staten' | 'kyrkan'; t: number }; // sändebuden (steg 11.6.23)
  farder?: import('./byhandling').RadFard[]; nastaFard?: number; // byarnas handelsfärder (steg 11.6.6, byhandling.ts)
  uppdrag?: import('./uppdrag').Utlyst[]; nastaUppdrag?: number; // de utlysta uppdragen (steg 11.8.1, uppdrag.ts)
  // relationerna "a>b", släktbanden "a-b" (steg 11.3.4, byrel.ts); de som flyttat till huvudbyn och väntar på att komma in, numret på byn de kom ifrån (steg 11.3.5, byflytt.ts)
}
export const varldFro = (seed: number) => Math.floor(hash3(seed, 0x5741524c, 0x11207) * 2 ** 31);

// bytes som text och tillbaka (sparfilen är JSON)
const tillText = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
const urText = (t: string) => { const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
// vattnets väg som en riktning per ruta: 0 ingen, 1 väster, 2 öster, 3 norr, 4 söder
const RIKT = (w: number) => [0, -1, 1, -w, w];
function packaNed(ned: Int32Array, w: number) {
  const b = new Uint8Array(ned.length), r = RIKT(w);
  for (let i = 0; i < ned.length; i++) b[i] = ned[i] < 0 ? 0 : r.indexOf(ned[i] - i);
  return tillText(b);
}
function lasNed(t: string, w: number) {
  const b = urText(t), r = RIKT(w), ned = new Int32Array(b.length);
  for (let i = 0; i < b.length; i++) ned[i] = b[i] ? i + r[b[i]] : -1;
  return ned;
}
export function packaVarld(fro: number, v: VarldMark): Varlden {
  return { fro, mark: { gen: v.gen, delfro: v.delfro, w: v.w, h: v.h, mark: tillText(v.mark), flod: tillText(v.flod), ned: packaNed(v.ned, v.w) } };
}

// byn får sin värld, räknad ur byns frö (en gång; en by som har en värld behåller den)
// fore: det som görs före huvudbyn (förhistorien, forhistoria.ts, steg 11.3.13)
export function medVarld(s: State, fore?: (s: State, vl: Varlden, v: VarldMark) => void) {
  if (s.varld) return s.varld;
  const fro = s.varldFro ?? varldFro(s.seed), v = skapaVarldMark(fro); // en ny värld i testläget har ett eget frö (steg 12.3.1, nyvarld.ts)
  s.varld = packaVarld(fro, v);
  uppackad.set(s.varld, v);
  laggByar(s.varld, v); // byarna, de övriga platserna och sist huvudbyn med samma regler (placering.ts, steg 11.2.13–11.2.14)
  laggOvriga(s.varld, v);
  fore?.(s, s.varld, v);
  laggHuvudby(s);
  laggGrannat(s.varld, v, s.founded); // varje bys närmaste grannar med väg och restid (grannat.ts, steg 11.2.21)
  laggGruvor(s.varld, v); // silvergruvorna sist, som i en värld från före gruvorna (gruva.ts, steg 11.10.1)
  return s.varld;
}
// världens mark som rutnät, packad upp en gång per värld
const uppackad = new WeakMap<Varlden, VarldMark>();
export function varldMark(s: State): VarldMark | undefined {
  const vl = s.varld;
  if (!vl) return undefined;
  let v = uppackad.get(vl);
  if (!v) {
    const m = vl.mark;
    v = { gen: m.gen, fro: vl.fro, delfro: m.delfro, w: m.w, h: m.h, mark: urText(m.mark), flod: urText(m.flod), ned: lasNed(m.ned, m.w) };
    uppackad.set(vl, v);
  }
  return v;
}

// järngruvorna i en värld som sparats före dem (steg 12.2.13, gruva.ts)
varldMarkKrok.f = varldMark;
