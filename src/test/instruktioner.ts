// Vakten för instruktionerna (steg 16.1.48): instruktionsfilerna hålls små. Registret INSTRUKTIONER har en rad per fil med
// gränsen i ord och filens jobb; vakten räknar orden som wc -w (allt mellan blanktecken) och larmar när en fil är över sin
// gräns. Då kortas filen, gränsen höjs inte (CLAUDE.md, Instruktionerna hålls små). Larmar i npm test (kor.ts) och prövas
// i scenariot instruktioner.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export interface Instruktion { fil: string; grans: number; jobb: string }

export const INSTRUKTIONER: Instruktion[] = [
  { fil: 'CLAUDE.md', grans: 2500, jobb: 'det som gäller vid varje prompt' },
  { fil: 'ARKITEKTUR.md', grans: 3000, jobb: 'kodkartan: en rad per fil och reglerna som håller ihop koden' },
  { fil: 'TESTER.md', grans: 4000, jobb: 'hur spelet testas och alla testkommandon' },
];

/** orden i en text (allt mellan blanksteg; wc -w räknar inte ett ensamt tankstreck) */
export const ordI = (text: string) => text.split(/\s+/).filter(Boolean).length;

const ROT = fileURLToPath(new URL('../../', import.meta.url));

/** larmen: en rad per fil över sin gräns. `las` ger filens text (scenariot prövar med en påhittad) */
export function forLangaInstruktioner(las: (fil: string) => string = f => readFileSync(ROT + f, 'utf8')): string[] {
  const ut: string[] = [];
  for (const r of INSTRUKTIONER) {
    const n = ordI(las(r.fil));
    if (n > r.grans) ut.push(`${r.fil} har ${n} ord, över gränsen ${r.grans} (${r.jobb}): korta filen`);
  }
  return ut;
}
