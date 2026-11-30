import { clamp } from './slump';
import { Person } from './typer';

// Kunskap är det en person kan, till exempel att skilja kantarellen från spindlingen.
// Den är alltid rätt och glöms bara långsamt om den inte används (se minne.ts).
// Registret: namn = det som står i personens lista, larAv = texten i loggen när någon lärt sig det av en annan
// ("X har lärt sig av Y att …"; minne.ts). Att lära sig själv står i systemet som ger kunskapen (svampen i fynd.ts)
// ikon = symbolen i samtalets pratbubbla (annars kunskapens id, som svampen)
// kropp = lärs med kroppen och inte med ord: sprids inte i samtalen (de svåra slagen i ANFALL, strid.ts, steg 15.5.6)
export const KUNSKAPER: Record<string, { namn: string; larAv?: string; ikon?: string; kropp?: true } | undefined> = {
  svamp: { namn: 'Skilja kantarellen från den giftiga orangea spindlingen', larAv: 'skilja kantarellen från den giftiga spindlingen' },
  motvind: { namn: 'Smyga på djuren i motvind', larAv: 'smyga på djuren i motvind' },
  renahander: { namn: 'Rena händer: tvätta händerna och redskapen innan man vårdar ett sår', larAv: 'tvätta händerna och redskapen innan man vårdar ett sår', ikon: 'kb_sym_smitta' }, // steg 9.5.25, halsa.ts
  fukt: { namn: 'Fukten: varje gröda vill ha sin fukt i jorden', larAv: 'vattna varje gröda till rätt fukt', ikon: 'vattensack' }, // steg 9.7.3, odling.ts
  vinterhonung: { namn: 'Vinterhonungen: bina behöver honung kvar över istiden', larAv: 'lämna honung åt bina över istiden', ikon: 'honung' }, // steg 10.10.21, bin.ts
  flugsvamp: { namn: 'Flugsvampen: torka den rätt och ta lagom, så förgiftar den inte', larAv: 'torka flugsvampen rätt och ta lagom av den', ikon: 'flugsvamp' }, // steg 15.6.1, syner.ts
  smitta: { namn: 'Smittan: de sjuka hålls för sig', larAv: 'hålla de sjuka för sig, eftersom sjukdomar smittar', ikon: 'kb_sym_smitta' }, // steg 9.5.5, sjukdom.ts
  krok: { namn: 'Krokhugget: dra ner skölden med yxans skägg', kropp: true, ikon: 'jarnyxa' }, // ett svårt slag i ANFALL (strid.ts, steg 15.5.6)
  avvapna: { namn: 'Avväpna: slå vapnet ur handen på motståndaren', kropp: true, ikon: 'svard' }, // steg 15.5.7
  finte: { namn: 'Finten: låtsas slå så att nästa slag kommer igenom', kropp: true, ikon: 'svard' }, // steg 15.5.8
};
export const kn = (p: Person, k: string) => p.kunskap?.[k]?.v ?? 0;
export function learnK(p: Person, k: string, dv: number, now: number) {
  const e = ((p.kunskap ??= {})[k] ??= { v: 0, t: now });
  e.v = clamp(e.v + dv, 0, 1); e.t = now;
  return e.v;
}
export function useK(p: Person, k: string, now: number) { const e = p.kunskap?.[k]; if (e) e.t = now; }
