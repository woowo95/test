import { balans } from './balans';
import { r3 } from './slump';
import { DAY, State } from './typer';

// ---------- vägnyttans minne (steg 16.3.24, Byggsystemet: det som ska byggas, Stockvägen) ----------
// Byn minns per ruta hur mycket gångtid en färdig väg sparar där (eller skulle spara, där ingen väg ligger), som ledernas slitage
// på världskartan (leder.ts): sekunderna läggs till när någon går där (walk i steg.ts, genom vagSparar i gang.ts) och halveras på
// VAGNYTTA.halvDygn dygn, räknat ur tiden sedan rutan senast ändrades. Så vet byn hur många som går där och i vilket väder.
// Ingen rad i TAKTER: minnet räknas när någon går där och när Byggplanen läser det (nyttaRutor)
export const VAGNYTTA = balans('vagnytta', {
  halvDygn: 10, // dygn tills minnet är hälften (tio år i spelet)
  minst: 1, // sekunder under detta glöms när Byggplanen läser minnet
});
export type Nytta = [number, number];
// sekunderna i e vid tiden t
export const nyttaNu = (e: Nytta, t: number) => e[0] * Math.pow(0.5, Math.max(0, t - e[1]) / (VAGNYTTA.halvDygn * DAY));
// sek sekunder till på rutan i
export function nyttaLagg(s: State, i: number, sek: number) {
  if (!(sek > 0)) return;
  const m = (s.vagnytta ??= {}), e = m[i];
  if (e) { e[0] = nyttaNu(e, s.now) + sek; e[1] = s.now; } else m[i] = [sek, s.now];
}
// sekunder per dygn som en väg sparar på rutan i: minnet är summan av det som lagts till, halverat, så flödet är minnet · ln 2 / halvDygn
export const nyttaPerDygn = (s: State, i: number) => { const e = s.vagnytta?.[i]; return e ? nyttaNu(e, s.now) * Math.LN2 / VAGNYTTA.halvDygn : 0; };
// rutorna i minnet med sekunder per dygn; rutor under VAGNYTTA.minst glöms (Byggplanen, steg 16.3.25)
export function nyttaRutor(s: State) {
  const ut = new Map<number, number>(), m = s.vagnytta;
  if (!m) return ut;
  for (const k of Object.keys(m)) {
    const i = +k, nu = nyttaNu(m[i]!, s.now);
    if (nu < VAGNYTTA.minst) { delete m[i]; continue; }
    ut.set(i, nu * Math.LN2 / VAGNYTTA.halvDygn);
  }
  return ut;
}

// ---------- minnet i sparfilen (steg 16.3.573) ----------
// Minnet har en rad per ruta där någon gått, och kan täcka hela kartan. I sparfilen skrivs det som en text i stället för en lista
// per ruta, ungefär en tredjedel så lång: rutorna i ordning, och för varje ruta steget från rutan före, sekunderna i tusendelar och
// tiden före den senaste ändringen. Talen är exakt de som sparfilen annars hade skrivit (tre decimaler, avrunda i steg.ts), så en
// inläst by har samma minne som med listan. Varje tal skrivs med fem bitar per tecken, det lägsta först
const TECKEN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', HALV = 500_000; // tiderna är oftast hela halva sekunder (500 000 mikrosekunder)
const VARDE = new Map([...TECKEN].map((c, i) => [c, i]));
const skriv = (n: number) => { let ut = ''; do { const r = Math.floor(n / 32), l = n - r * 32; ut += TECKEN[l + (r > 0 ? 32 : 0)]; n = r; } while (n > 0); return ut; };
const tusen = (v: number) => Math.round((v < 1 && r3(v) >= 1 ? 0.999 : r3(v)) * 1000); // som avrunda
export function packaVagnytta(m: Record<number, Nytta>): string {
  const rutor = Object.keys(m).map(Number); // i ordning: heltalsnycklar
  let bas = 0; for (const i of rutor) bas = Math.max(bas, tusen(m[i]![1]));
  const ut = [skriv(bas)]; let fore = -1;
  for (const i of rutor) {
    const d = bas - tusen(m[i]![1]);
    ut.push(skriv(i - fore - 1), skriv(tusen(m[i]![0])), skriv(d % HALV === 0 ? d / HALV * 2 : d * 2 + 1)); fore = i;
  }
  return ut.join('');
}
export function lasVagnytta(t: string): Record<number, Nytta> {
  const ut: Record<number, Nytta> = {}; let k = 0, i = -1;
  const las = () => { let n = 0, f = 1; for (;;) { const v = VARDE.get(t[k++]!) ?? 0; n += (v & 31) * f; f *= 32; if (v < 32) return n; } };
  const bas = las();
  while (k < t.length) { i += las() + 1; const sek = las(), d = las(); ut[i] = [sek / 1000, (bas - (d % 2 === 0 ? d / 2 * HALV : (d - 1) / 2)) / 1000]; }
  return ut;
}
