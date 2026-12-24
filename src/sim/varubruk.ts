// Varorna utan eget förrådsmål som ett system använder (steg 16.3.459, Handelsvarorna i fliken Människan): systemet säger själv hur
// många byn har bruk för, bredvid förrådsmålen och det projekten saknar. Fröna som går att så (odling.ts), saltet till det som ska
// saltas (matlagning.ts) och det bryggden tar (brygg.ts). Byns värdering av en vara (bynNytta i behov.ts) frågar här, aldrig handeln
import type { State } from './typer';
const VARUBRUK: Record<string, ((s: State) => number)[]> = {};
export const nyttVarubruk = (k: string, f: (s: State) => number) => { (VARUBRUK[k] ??= []).push(f); };
export const varubruk = (s: State, k: string) => { let n = 0; for (const f of VARUBRUK[k] ?? []) n = Math.max(n, f(s)); return n; };
