// Bakåtknappens minne (steg 6.9.5 och 16.3.330): panelerna minns vad man tittat på. Det som bestämmer vad panelerna visar sparas när
// det ändras, och ← (bredvid krysset) går tillbaka ett steg, till personen, fliken eller saken man såg, med det man hade valt i
// fliken. En vy är fälten VY i ui och det egna valet i varje flik som anmäler ett (`valNu` och `valSatt` i flikens rad, panel.ts)
import { ui, vidNyBy } from './lage';
import type { Flik } from './panel';

const VY = ['tab', 'hoger', 'selected', 'styreDel', 'omvDel', 'personDel', 'eld', 'husId', 'stationId', 'sjoNr', 'faltId', 'faltRuta', 'hogAt', 'filtAt', 'framNr', 'matchNr', 'resaNr', 'byteNr', 'djurId', 'sak', 'lagerNr'] as const;
const BAKAT_MAX = 30;

export function bakatMinne(flikar: Record<string, Flik>) {
  const bakat: string[] = [];
  let vyNu = '';
  vidNyBy.push(() => { bakat.length = 0; vyNu = ''; }); // en ny by har inget att gå tillbaka till
  const vyAv = () => JSON.stringify({ ui: VY.map(k => ui[k]), val: Object.fromEntries(Object.entries(flikar).map(([id, f]) => [id, f.valNu?.()])) });
  return {
    // anropas när panelerna ritas: har vyn ändrats blir den förra ett steg bakåt
    minns() {
      const v = vyAv();
      if (v === vyNu) return;
      if (vyNu) { bakat.push(vyNu); if (bakat.length > BAKAT_MAX) bakat.shift(); }
      vyNu = v;
    },
    finns: () => bakat.length > 0,
    // ställer tillbaka den förra vyn; false = det finns ingen
    tillbaka() {
      const v = bakat.pop();
      if (!v) return false;
      const x = JSON.parse(v) as { ui: unknown[]; val: Record<string, unknown> };
      VY.forEach((k, i) => { (ui as Record<string, unknown>)[k] = x.ui[i] ?? undefined; });
      for (const [id, f] of Object.entries(flikar)) f.valSatt?.(x.val[id]); // också när inget var valt (undefined står inte i JSON)
      vyNu = v;
      return true;
    },
  };
}
