// Kontrollerna på allt som ritas, före publiceringen (Björn efter bildstil v235): samma kontroller som valkorten och
// API-skripten (kontroll.js), på alla kort i valdelen och alla API:ts bilder, oavsett varifrån de kommer.
//
//   node bildstil/kontrollera.mjs              alla kort och bilder; felkoden är 1 om något bryter mot reglerna
//   node bildstil/kontrollera.mjs id …         bara de korten (id i VAL, eller bild:<id>)
//   node bildstil/kontrollera.mjs --bilder id … sparar dessutom kortens versioner och sammanhang som PNG i
//                                               bildstil/kontroll-ut/, som Claude tittar på innan sidan publiceras
//
// Kör node bildstil/bygg.cjs först.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
const HAR = path.dirname(fileURLToPath(import.meta.url)), html = path.join(HAR, 'bildstil.html'), UT = path.join(HAR, 'kontroll-ut');
if (!fs.existsSync(html)) { console.error('Bygg sidan först: node bildstil/bygg.cjs'); process.exit(1); }
const args = process.argv.slice(2), bilder = args.includes('--bilder'), ids = args.filter(a => !a.startsWith('--'));
const pw = createRequire(import.meta.url)('playwright');
const b = await pw.chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}), sida = await b.newPage();
const sidfel = []; sida.on('pageerror', e => sidfel.push(e.message));
await sida.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
await sida.goto('file://' + html); await sida.waitForFunction(() => window.KONTROLL && window.BILDERNA);
const res = (await sida.evaluate(() => window.KONTROLL.allt())).filter(r => !ids.length || ids.includes(r.id));
let antalFel = 0;
for (const r of res) {
  if (!r.fel.length) continue;
  antalFel++;
  console.log(`⚠ ${r.id} (${r.namn}${r.slag?.length ? ', ' + r.slag.join(', ') : ''})`);
  for (const f of r.fel) console.log(`    ${f.version ? 'version ' + f.version + ': ' : ''}${f.kontroll}: ${f.text}`);
}
// högarna (steg 16.1.167 och 16.3.438): en bild för några eller många, och spelets kartbild för en sak som ligger i högar, ritas i den
// storlek den har i bilder/<id>.json och aldrig förminskad. Den får vara större än rutan (16 × 16 punkter) och sticker då ut ur den, men
// den står med foten i rutan: spelet ställer bilden mitt på rutan (hogRam i src/ui/hogram.ts), så mitten av det som är ritat ligger inom 8 punkter från
// bildens mitt
{
  const rot = path.join(HAR, '..'), kb = fs.readFileSync(path.join(rot, 'src/kartbilder.ts'), 'utf8'), sk = fs.readFileSync(path.join(rot, 'src/sim/saker.ts'), 'utf8');
  const stack = new Map([...sk.matchAll(/^  ([a-z_0-9]+): \{[^\n]*?\bstack: (\d+)/gm)].map(m => [m[1], +m[2]]));
  for (const [id, b] of Object.entries(JSON.parse(kb.match(/^export const KARTBILDER.*? = (\{.*\});$/m)[1]))) {
    if (!(/_(nagra|manga)$/.test(id) || stack.has(id)) || ids.length && !ids.includes('bild:' + id)) continue;
    const { rader } = JSON.parse(fs.readFileSync(path.join(HAR, 'bilder', id + '.json'), 'utf8')), w = rader[0].length, h = rader.length, fel = [];
    if (b.w !== w || b.h !== h || b.rader.length !== h || b.rader.some(r => r.length !== w)) fel.push(`${b.w} × ${b.h} punkter i spelet och ${w} × ${h} i bilder/${id}.json; en färdig bild förminskas aldrig (kör tillspelet.cjs)`);
    const xs = rader.flatMap(r => [...r].flatMap((c, x) => c === '.' ? [] : [x])), mitt = (xs.reduce((a, x) => Math.min(a, x), w) + xs.reduce((a, x) => Math.max(a, x), 0) + 1) / 2;
    if (Math.abs(mitt - w / 2) > 8) fel.push(`foten hamnar utanför rutan: det ritade har sin mitt ${Math.abs(mitt - w / 2)} punkter från bildens`);
    if (!fel.length) continue;
    antalFel++;
    console.log(`⚠ bild:${id} (kartbild)\n    högen: ${fel.join('; ')}`);
  }
}
console.log(`${res.length} kort och bilder, ${antalFel} med fel.`);
if (bilder) {
  fs.mkdirSync(UT, { recursive: true });
  for (const r of res.filter(r => !r.id.startsWith('bild:'))) {
    const png = await sida.evaluate(id => window.KONTROLL.kortPng(id), r.id);
    if (png) fs.writeFileSync(path.join(UT, r.id + '.png'), Buffer.from(png, 'base64'));
  }
  console.log(`Versionerna och sammanhanget som bilder i ${path.relative(process.cwd(), UT)}/: titta på dem innan sidan publiceras.`);
}
if (sidfel.length) console.log('Fel på sidan: ' + [...new Set(sidfel)].slice(0, 5).join('; '));
await b.close();
process.exitCode = antalFel ? 1 : 0;
