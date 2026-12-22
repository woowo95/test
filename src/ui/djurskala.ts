// raderna med staplar i djurens rutor: andelen av artens bästa för ett tamdjurs egenskaper (steg 16.1.27) och tamdjurets mättnad
// (steg 16.3.336), utan DOM så att scenarierna kan läsa dem.
import { INDIVID, TamArtId, tamArt } from '../sim';
import { hasIcon, iconImg } from '../ikoner';
import { bar, condBar, esc } from './hjalp';

// djurets egenskaper mot artens bästa (steg 16.1.27): min(1, värdet / artens bästa), där artens bästa mod är högst 1 (tamEg
// begränsar modet till 1). Utan DOM här, så att scenariot kan pröva skalan
export type Eg = { styrka: number; snabbhet: number; talighet: number; mod: number; tamhet: number };
export const egAndel = (e: Eg, bas: Eg, k: keyof Eg) => Math.min(1, e[k] / (k === 'mod' ? Math.min(1, bas.mod * (1 + INDIVID.spann)) : bas[k] * (1 + INDIVID.spann)));
// egenskapernas symboler (steg 11.14.1): styrkan musklen, snabbheten tassen, tåligheten skölden, modet svärdet och tamheten sin egen
const EG_SYM: Record<string, string> = { Styrka: 'kb_sym_muskel', Snabbhet: 'kb_sym_tass', Tålighet: 'kb_sym_skold', Mod: 'kb_sym_svard', Tamhet: 'tamhet' };
export const rad = (namn: string, andel: number, varde: string, text: string, cls = '', sym = false) =>
  `<dt title="${esc(text)}">${sym ? namn : EG_SYM[namn] && hasIcon(EG_SYM[namn]) ? `<span aria-label="${esc(namn)}">${iconImg(EG_SYM[namn], 16)}</span>` : esc(namn)}</dt><dd title="${esc(text)}">${cls === 'cond' ? condBar(andel) : bar(andel, cls)}<span>${varde}</span></dd>`;
export const pr = (v: number) => `${Math.round(v * 100)} %`;
// ett tamt djurs mättnad, på ett ställe för djurets egen ruta (flikar/djur.ts) och hagens (flikar/sak.ts): andelen, full när djuret
// är mätt, och talet som visas. Den som letar mat själv (sjalv på artens rad) blir inte hungrig och har ingen
export function tamMattnad(d: { art: TamArtId; hunger: number }): { andel: number; tal: string } | undefined {
  return tamArt(d.art).sjalv ? undefined : { andel: 1 - d.hunger, tal: pr(1 - d.hunger) };
}
// raden i djurets egen ruta
export function tamMattnadRad(d: { art: TamArtId; hunger: number }) {
  const m = tamMattnad(d);
  return m ? rad('Mättnad', m.andel, m.tal, d.hunger >= 1 ? 'Svälter' : d.hunger >= 0.5 ? 'Hungrig: behöver mat' : 'Mätt', d.hunger > 0.6 ? 'low' : '') : '';
}
