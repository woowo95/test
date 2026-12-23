// Högbilderna som Björn sagt ja till (steg 16.1.167): node bildstil/hogtillspelet.cjs byggsten kalke
// Flyttar bilden från hogbilder.json till bilder/<id>.json, rättar storleken i bilder.json och tar bort den ur hogbilder.json,
// så att kortet försvinner ur valdelen. Kör sedan tillspelet.cjs, som skriver src/kartbilder.ts
const fs = require('fs'), las = f => fs.readFileSync(f, 'utf8'), H = __dirname + '/hogbilder.json', R = __dirname + '/bilder.json';
const hog = JSON.parse(las(H)); let reg = las(R);
for (const id of process.argv.slice(2)) {
  const b = hog[id]; if (!b) throw new Error(`${id} finns inte i hogbilder.json`);
  const w = b.rader[0].length, h = b.rader.length, f = `${__dirname}/bilder/${id}.json`, d = JSON.parse(las(f));
  if (w > 16 || h > 19 || b.rader.some(r => r.length !== w || [...r].some(c => c !== '.' && !b.pal[c]))) throw new Error(`${id}: ryms inte i rutan, eller fel i raderna`);
  const rad = reg.split('\n').find(r => r.includes(`{"id": "${id}",`)), ritad = d.ritad + 1;
  if (!rad) throw new Error(`${id} finns inte i bilder.json`);
  reg = reg.replace(rad, rad.replace(/"w": \d+, "h": \d+/, `"w": ${w}, "h": ${h}`).replace(/"ritad": \d+/, `"ritad": ${ritad}`));
  fs.writeFileSync(f, JSON.stringify({ ...d, ritad, w, h, ...b }, null, 1) + '\n');
  delete hog[id]; console.log(`${id}: ${w} × ${h}`);
}
fs.writeFileSync(R, reg); fs.writeFileSync(H, JSON.stringify(hog, null, 1) + '\n');
