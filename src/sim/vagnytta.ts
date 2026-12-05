import { balans } from './balans';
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
