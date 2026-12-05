import { DAY, State } from './typer';
import { balans } from './balans';
import { clamp } from './slump';
import type { Bit } from './byggnad';

// målningens tal och blekningen (steg 16.3.18, malning.ts), utan beroenden så att rummets finhet (rum.ts) kan läsa dem
export const MALNING = balans('malning', { min: 3, dygn: 20 });
// hur mycket av färgen som är kvar (1 nymålad, 0 bleknad eller omålad)
export const maladNu = (s: State, m: Bit['mal']) => m ? clamp(1 - (s.now - m.t) / (MALNING.dygn * DAY), 0, 1) : 0;
// finns det en vägg som vill målas (satt i malning.ts): förrådsmålet för målarfärgen (TILLVERKVILL, forradsmal.ts) läser den
export const malKrok = { vill: (_s: State) => false };
