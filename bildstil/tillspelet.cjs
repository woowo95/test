// Bildstilens godkända bilder till spelet (fas 5): läser bilder.json och bilder/<id>.json och skriver src/kartbilder.ts,
// registret KARTBILDER som spelet ritar ur. Kör från repots rot: node bildstil/tillspelet.cjs. Bara godkända bilder kommer med.
const fs = require('fs'), path = require('path');
const BS = __dirname, reg = JSON.parse(fs.readFileSync(path.join(BS, 'bilder.json'), 'utf8'));
const sorter = Object.fromEntries(reg.sorter.map(s => [s.id, s]));
const ut = {};
for (const b of reg.bilder) {
  if (!b.godkand) continue;
  const fil = path.join(BS, 'bilder', b.id + '.json');
  if (!fs.existsSync(fil)) continue;
  const d = JSON.parse(fs.readFileSync(fil, 'utf8'));
  const rad = { sort: b.sort, w: d.rader[0].length, h: d.rader.length, rader: d.rader, pal: d.pal };
  // ensam: false på raden går före sortens (pilarna ligger en och en i handen men som knippe i förrådet, steg 15.7.1)
  if (b.ensam || (b.ensam !== false && sorter[b.sort]?.ensam)) rad.ensam = true;
  if (b.utseendeAv) rad.utseendeAv = b.utseendeAv; // ett av flera utseenden av en station: stationen väljer bland dem (stationBild i ui/foremal.ts)
  if (b.vrid) rad.vrid = true; // ligger vriden ett kvarts varv i en hög, för att rymmas i rutan (hogRam i ui/hogram.ts)
  if (b.vand) rad.vand = b.vand; // djuret från sidan: hållet huvudet är ritat åt, ost (höger) eller vast (djuretsHall i src/djurhall.ts)
  ut[b.id] = rad;
}
// emojierna som symbolerna ersätter (steg 5.3.2.1): tecknet (utan variantväljare) till symbolens id. Där samma emoji delats i
// flera betydelser (5.2.4.2) tar emojin standardbetydelsen här; de andra betydelserna skrivs {sym_id} i koden
const STANDARD = { '☠': 'sym_dodskalle', '💧': 'sym_droppe', '🦷': 'sym_tand', '🦴': 'sym_ben_knota', '🪨': 'sym_sten', '💨': 'sym_vind', '🔪': 'sym_kniv', '💪': 'sym_muskel' };
const tecken = {}, namn = {};
for (const b of reg.bilder) if (ut[b.id] && b.id.startsWith('sym_')) {
  namn[b.id] = b.namn;
  for (const e of b.tecken ?? []) { const k = e.replace(/\uFE0F/g, ''); (tecken[k] ??= []).includes(b.id) || tecken[k].push(b.id); }
}
const symTecken = {};
for (const [k, ids] of Object.entries(tecken)) {
  if (ids.length > 1 && !ids.includes(STANDARD[k])) throw new Error(`${k} betyder ${ids.join(', ')}: skriv standardbetydelsen i STANDARD`);
  symTecken[k] = ids.length > 1 ? STANDARD[k] : ids[0];
}
const text = `// GENERERAD av bildstil/tillspelet.cjs ur bildstilens godkända bilder (bildstil/bilder.json och bilder/<id>.json, steg 5.2.4).
// Ändra inte här: rita om i bildstilen och kör node bildstil/tillspelet.cjs. En bild per id, 16 punkter per ruta, i sakens
// naturliga storlek (beslut, Björn efter v272): w och h är punkter, rader och pal som PIX och PAL i ikoner.ts. ensam: ligger
// en och en på en ruta (ingen hög). vrid: ligger vriden ett kvarts varv i högen, för att rymmas i rutan.
// utseendeAv: ett utseende till av den stationen, som väljs efter stationens nummer. vand: ett djur från sidan, med huvudet åt
// öster (höger i bilden) eller väster; djuretsHall i djurhall.ts gör dess fyra håll.
//
// Ur den långa kodkartan (steg 16.1.47):
// Ändra inte i filen: rita om i bildstilen och kör \`node bildstil/tillspelet.cjs\`. ikoner.ts lägger in varje bild som
// \`kb_<id>\` (\`kartbild(k)\`, \`kartbildEnsam(k)\`); \`sakVid\` i ui/foremal.ts, \`hogRam\` i ui/hogram.ts och \`bar\` i ui/manniskor.ts
// ritar dem i skala 1.
export interface Kartbild { sort: string; w: number; h: number; rader: string[]; pal: Record<string, string>; ensam?: true; vrid?: true; utseendeAv?: string; vand?: 'ost' | 'vast' }
export const KARTBILDER: Record<string, Kartbild> = ${JSON.stringify(ut)};
// emojierna i spelets texter och den symbol de byts mot (steg 5.3.2.1, symboler.ts), och symbolernas namn
export const SYMTECKEN: Record<string, string> = ${JSON.stringify(symTecken)};
export const SYMNAMN: Record<string, string> = ${JSON.stringify(namn)};
`;
fs.writeFileSync(path.join(BS, '..', 'src', 'kartbilder.ts'), text);
console.log(`src/kartbilder.ts: ${Object.keys(ut).length} bilder, ${Math.round(text.length / 1024)} KB`);
