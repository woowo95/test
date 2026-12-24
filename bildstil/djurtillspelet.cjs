// Djuren på kartan till spelet (steg 5.1.11): kör bildstil/djur.js och skriver src/djurbilder.ts med Björns valda
// ritningar (vargen version 1, haren version 2 och 3) och pälsarna. Kör från repots rot: node bildstil/djurtillspelet.cjs.
const fs = require('fs'), path = require('path'), vm = require('vm');
const BS = __dirname, ctx = { window: {}, VAL: [] };
vm.runInNewContext(fs.readFileSync(path.join(BS, 'djur.js'), 'utf8'), ctx);
const { VARG, KANIN, PALS, FAST } = ctx.window.DJURBILD;
// rådjuret (steg 6.6.2): hinden och bocken ur den förra fas6.js (f6_radjur och f6_radjur_hall), plockade ut i bildstil/radjur.json
const RAD = JSON.parse(fs.readFileSync(path.join(BS, 'radjur.json'), 'utf8'));
// fåglarna (steg 6.6.3): orren, ripan och skogsduvan ur den förra fas6.js (f6_fagel version 2 och f6_fagel_hall), i bildstil/fagel.json; varje
// ritning har sin egen palett (ritning v har palett v)
const FAG = JSON.parse(fs.readFileSync(path.join(BS, 'fagel.json'), 'utf8'));
// björnen (steg 6.6.4) och björnungen (steg 6.6.5): Björns egna ritningar från sidan, framifrån och bakifrån ur den förra fas6.js (BJ_RITAD och UNGE_RITAD, f6_bjorn_hall och f6_bjornunge_hall), i bildstil/bjorn.json, i den mörkbruna färgläggningen (f10_djurstorlek version 2)
const BJ = JSON.parse(fs.readFileSync(path.join(BS, 'bjorn.json'), 'utf8'));
const VALDA = { varg: [VARG[0]], kanin: [KANIN[0], KANIN[1]], radjur: RAD.rit, fagel: FAG.rit, bjorn: BJ.rit, bjornunge: BJ.unge }; // bildstilens beslut (djur_varg val 1; djur_kanin version 2 och 3; hinden och bocken)
// hållet varje ritning är ritad åt från sidan (steg 16.3.439), som djuretsHall i src/djurhall.ts läser: alla här har huvudet åt höger
const VAND = { varg: 'ost', kanin: 'ost', radjur: 'ost', fagel: 'ost', bjorn: 'ost', bjornunge: 'ost' };
const ut = { ritningar: Object.fromEntries(Object.entries(VALDA).map(([art, r]) => [art, r.map(q => ({ vand: VAND[art], ...q }))])), pals: { varg: PALS.varg.map(p => p[1]), kanin: PALS.kanin.map(p => p[1]), radjur: [RAD.pal], fagel: FAG.pals, bjorn: [BJ.pal], bjornunge: [BJ.pal] }, fast: FAST };
const text = `// GENERERAD av bildstil/djurtillspelet.cjs ur bildstil/djur.js (steg 5.2.4.6 och 5.1.11). Ändra inte här: rita om i
// bildstilen och kör node bildstil/djurtillspelet.cjs. Varje ritning har tre håll: sida (vand säger åt vilket håll
// huvudet är ritat, och djuretsHall i djurhall.ts speglar den åt det andra), fram
// (söderut) och bak (norrut). Bokstäverna är pälsens toner (o kontur, d mörk, m mellan, l ljus, c gräddvit, b vit) och
// fasta färger (FAST: k svart, r rosa, a gul), som [ramp, ton] i paletten (src/palett.ts).
export type Hall = 'sida' | 'fram' | 'bak';
export type Ton = [string, 0 | 1 | 2 | 3];
export const DJURBILDER: { ritningar: Record<'varg' | 'kanin' | 'radjur' | 'fagel' | 'bjorn' | 'bjornunge', (Record<Hall, string[]> & { vand: 'ost' | 'vast' })[]>; pals: Record<'varg' | 'kanin' | 'radjur' | 'fagel' | 'bjorn' | 'bjornunge', Record<string, Ton>[]>; fast: Record<string, Ton> } = ${JSON.stringify(JSON.parse(JSON.stringify(ut)))};
`;
fs.writeFileSync(path.join(BS, '..', 'src', 'djurbilder.ts'), text);
console.log(`src/djurbilder.ts: ${Object.values(VALDA).flat().length} ritningar, ${Math.round(text.length / 1024)} KB`);
