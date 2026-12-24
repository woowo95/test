// Vakten för den som väljer samma sak om och om igen: valet säger att något går att göra, och något annat avslutar det genast, så att hen
// väljer det igen i nästa ögonblick (en hög som lyfts och läggs tillbaka). Det syns inte i byn men kan ta det mesta av datortiden.
// Räknas per person och timme i spelet, för samma handling på samma ruta. Bara val där spelet självt avslutade uppgiften räknas: ett prov
// som sätter p.task för hand får hen att välja om varje gång
import type { Person, State, Task } from '../sim/typer';
import { HOUR } from '../sim/typer';

export const VAL_FLEST = 200; // så många gånger på en timme är en slinga: var artonde sekund i spelet
export function valRaknare(larm: (text: string) => void) {
  const byar = new WeakMap<State, { timme: number; n: Map<string, number> }>(), valda = new WeakMap<Person, Task>();
  let flest = 0;
  const lyss = (s: State, p: Person, fore: Task | undefined) => {
    const t = p.task, egen = !fore || valda.get(p) === fore;
    if (!t) return;
    valda.set(p, t);
    if (!egen) return;
    const timme = Math.floor(s.now / HOUR);
    let b = byar.get(s);
    if (!b || b.timme !== timme) byar.set(s, b = { timme, n: new Map() });
    const k = `${p.id} ${t.act} ${Math.floor(t.tx)},${Math.floor(t.ty)}`, n = (b.n.get(k) ?? 0) + 1;
    b.n.set(k, n); flest = Math.max(flest, n);
    if (n === VAL_FLEST) larm(`${p.name} väljer ${t.act} på samma ruta ${n} gånger på en timme ("${t.why ?? ''}")`);
  };
  return { lyss, flest: () => flest };
}
