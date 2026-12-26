// npm run foljder -- [--antal 4] [--fran 0] namn namn …
// Samma scenario i flera slumpföljder (steg 16.3.596). Följd 0 är den vanliga, och de andra ger andra slumptal också i byar som är sparade
// (testBy), där ett annat frö inte ändrar något: varje tal som dras skiftas (slumpSkift i slump.ts, SLUMP i scenarier/storlek.ts).
// Det som räknas ur en blandning av fröet och tiden (hash3: vädret, världens slag och färder) är detsamma i alla följder, liksom provets
// egen slump. Varnar när två följder ger exakt samma svar: då går de inte att skilja åt. Vakterna räknas inte som skillnad
import './utc';
import { korSkript, pool } from './pool';

const arg = process.argv.slice(2), tal = (flagga: string, annars: number) => { const i = arg.indexOf(flagga); const v = i < 0 ? annars : Number(arg.splice(i, 2)[1]); if (!Number.isInteger(v)) { console.log(`${flagga} ska vara ett heltal`); process.exit(1); } return v; };
const antal = tal('--antal', 4), fran = tal('--fran', 0), samtidigt = tal('--samtidigt', 2);
const namnen = [...new Set(arg)];
if (!arg.length || !(antal > 0)) { console.log('npm run foljder -- [--antal 4] [--fran 0] [--samtidigt 2] namn …'); process.exit(1); }
const ut = await pool(namnen.flatMap(namn => Array.from({ length: antal }, (_, i) => async () => {
  const f = fran + i, u = await korSkript('scenario.ts', [namn], { SLUMP: String(f), ALLA: '1' });
  const rader = u.out.split('\n').filter(r => /^ {5}[✓✗] /.test(r)), rott = rader.filter(r => r.startsWith('     ✗'));
  console.log(`${namn} följd ${f}: ${u.code ? rader.length ? 'röd' : 'kraschade' : 'grön'}${rott.length ? '\n' + rott.join('\n') : u.code ? '\n' + (u.out + u.err).slice(0, 600) : ''}`);
  return { namn, f, gron: !u.code, svar: rader.filter(r => !/^ {5}[✓✗] vakten: /.test(r)).join('\n') };
})), samtidigt);
console.log('');
for (const namn of namnen) {
  const r = ut.filter(x => x.namn === namn), lika = r.filter((x, i) => x.svar && r.findIndex(y => y.svar === x.svar) < i);
  const svar = r.filter(x => x.svar), olika = new Set(svar.map(x => x.svar)).size;
  console.log(`${namn}: ${r.filter(x => x.gron).length} av ${r.length} gröna, ${olika} olika svar${lika.length ? `. VARNING: följd ${lika.map(x => x.f).join(', ')} gav exakt samma svar som en annan. Antingen är det samma körning, eller så drar provet ingen slump eller skriver inte ut något tal. Räkna dem inte som egna` : ''}`);
}
if (ut.some(x => !x.gron)) process.exitCode = 1;
