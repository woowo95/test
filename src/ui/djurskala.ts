// andelen av artens bästa för ett tamdjurs egenskaper i djurfliken (steg 16.1.27), utan DOM så att scenarierna kan läsa den.
import { INDIVID } from '../sim';
// djurets egenskaper mot artens bästa (steg 16.1.27): min(1, värdet / artens bästa), där artens bästa mod är högst 1 (tamEg
// begränsar modet till 1). Utan DOM här, så att scenariot kan pröva skalan
export type Eg = { styrka: number; snabbhet: number; talighet: number; mod: number; tamhet: number };
export const egAndel = (e: Eg, bas: Eg, k: keyof Eg) => Math.min(1, e[k] / (k === 'mod' ? Math.min(1, bas.mod * (1 + INDIVID.spann)) : bas[k] * (1 + INDIVID.spann)));
