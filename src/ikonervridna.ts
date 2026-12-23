// De valda bilderna av stationer och möbler (steg 16.3.410) när de står vridna, och i sina andra lägen. Inget är ritat här: allt är
// de valda bilderna i kartbilder.ts, vända, delade i sina delar eller fyllda med en annan vald bilds färg. laggTillVridna anropas i
// ikoner.ts med dess register och lägger in dem som kb_<id>_v (regeln Det som kan vridas) och kb_<id>_<läge>; ui/foremal.ts väljer
import { KARTBILDER } from './kartbilder';
type Rader = string[];
// bilden vänd längs diagonalen: ljuset uppifrån kommer från vänster, och framkanten hamnar till höger
const vand = (r: Rader): Rader => Array.from({ length: r[0]!.length }, (_, x) => r.map(rad => rad[x]).join(''));
const bit = (r: Rader, x: number, y: number, w: number, h: number): Rader => r.slice(y, y + h).map(rad => rad.slice(x, x + w));
// delar lagda på en tom bild, den första underst: [raderna, x, y]
function lagda(w: number, h: number, delar: [Rader, number, number][]): Rader {
  const ut = Array.from({ length: h }, () => Array<string>(w).fill('.'));
  for (const [r, x, y] of delar) r.forEach((rad, j) => [...rad].forEach((c, i) => { if (c !== '.' && ut[y + j]?.[x + i] !== undefined) ut[y + j]![x + i] = c; }));
  return ut.map(r => r.join(''));
}
// bilden utan den tomma kanten
function trimma(r: Rader): Rader {
  const y = r.flatMap((rad, i) => /[^.]/.test(rad) ? [i] : []), x0 = Math.min(...r.map(rad => (rad.search(/[^.]/) + 1 || 99) - 1)), x1 = Math.max(...r.map(rad => rad.replace(/\.+$/, '').length));
  return bit(r, x0, y[0]!, x1 - x0, y[y.length - 1]! - y[0]! + 1);
}
// det som hänger på torkställningen (Björns val f8_tork, steg 16.3.414): sakens egen bild ur lagret, hängd nedåt, köttet i ett snöre
// och fisken i stjärten, och färgerna byts steg för steg mot det torra: färskt, halvtorrt och torrt. En rad per slag: vridningen och
// färgbytet i vart steg
const HALV: Record<string, string> = {
  '#521100': '#3f2415', '#742a01': '#521100', '#a14808': '#5e3c24', '#bd753e': '#7d5b40', '#dad0bb': '#bdb39b', '#bdb39b': '#a0947d', '#a0947d': '#987e62', '#898b4c': '#647025', '#647025': '#4b4f00',
};
const TORR: Record<string, string> = {
  '#521100': '#3f2415', '#742a01': '#3f2415', '#a14808': '#5e3c24', '#bd753e': '#7d5b40', '#dad0bb': '#bdb39b', '#bdb39b': '#987e62', '#a0947d': '#7e7362',
  '#898b4c': '#987e62', '#647025': '#7d5b40', '#353204': '#5e3c24', '#21290d': '#3f2415',
};
const HANG = {
  kott: { hoger: true, byt: [{}, HALV, { ...TORR, '#742a01': '#5e3c24', '#a14808': '#7d5b40', '#bd753e': '#987e62' }] }, // det torra köttet har det torkade köttets bruna färger i lagret
  fisk: { hoger: false, byt: [{}, HALV, TORR] },
};
export type HangSlag = keyof typeof HANG;
// bilden av saken k när den hänger: raderna och färgerna, eller undefined när saken inte har någon kartbild
export function hangande(k: string, slag: HangSlag, steg: number): { rader: Rader; pal: Record<string, string> } | undefined {
  const b = KARTBILDER[k]; if (!b) return undefined;
  const { hoger, byt } = HANG[slag], r = b.rader, H = r.length, B = r[0]!.length;
  return { rader: Array.from({ length: B }, (_, y) => Array.from({ length: H }, (_, x) => hoger ? r[H - 1 - x]![y] : r[x]![B - 1 - y]).join('')), pal: Object.fromEntries(Object.entries(b.pal).map(([c, f]) => [c, byt[steg]![f] ?? f])) };
}
const SLACKT: Record<string, string> = { '#906f0f': '#694902', '#b2921b': '#694902', '#d8b25f': '#906f0f', '#bd753e': '#906f0f' }; // lågan och skenet genom hornet i en släckt lykta
export function laggTillVridna(PIX: Record<string, Rader>, PAL: Record<string, Record<string, string>>) {
  const lagg = (k: string, rader: Rader, pal: Record<string, string>) => { PIX['kb_' + k] = rader; PAL['kb_' + k] = pal; };
  // sängen, disken och varubordet är två rutor långa
  for (const k of ['sang', 'disk', 'varubord']) { const b = KARTBILDER[k]; if (b) lagg(k + '_v', vand(b.rader), b.pal); }
  // kudden och ylletäcket (steg 16.3.411) är ritade i den liggande halmbädden. I den stående är de vända, och i sängen ligger de innanför
  // dess ram: [bädden, bredd, höjd, kudden x, y, täcket x, y], kb_<sak><_v>_<bädden> när bädden inte är halmbädden
  for (const [v, badd, w, h, ...at] of [['_v', '', 16, 36, 1, 3, 1, 11], ['', '_sang', 32, 19, 2, 1, 10, 1], ['_v', '_sang', 19, 32, 1, 2, 1, 9]] as const)
    ['kudde', 'ylletacke'].forEach((k, i) => { const b = KARTBILDER[k]; if (b) lagg(k + v + badd, lagda(w, h, [[v ? vand(trimma(b.rader)) : trimma(b.rader), at[2 * i]!, at[2 * i + 1]!]]), b.pal); });
  // kuddens symbol är kudden utan bädden runt om
  if (KARTBILDER.kudde) { const r = trimma(KARTBILDER.kudde.rader); PIX.kudde = lagda(16, 16, [[r, (16 - r[0]!.length) >> 1, (16 - r.length) >> 1]]); PAL.kudde = KARTBILDER.kudde.pal; }
  // det som är bredare än rutan ligger vridet ett kvarts varv i en hög (vrid, hogRam i ui/hogram.ts)
  for (const [k, b] of Object.entries(KARTBILDER)) if (b.vrid) lagg(k + '_v', vand(b.rader), b.pal);
  // oljelyktan på bordet och hyllan: den valda bilden brinner, och släckt har rutorna sin mörkaste senap
  const ly = KARTBILDER.oljelampa;
  if (ly) for (const v of ['1', '2']) { lagg('oljelampa' + v + '_tand', ly.rader, ly.pal); lagg('oljelampa' + v, ly.rader, Object.fromEntries(Object.entries(ly.pal).map(([c, f]) => [c, SLACKT[f] ?? f]))); }
  // smedjan står på två gånger tre rutor med samma delar: ässjan överst, bälgen vänd med pipen in i glöden och städet till höger om den
  const sm = KARTBILDER.smedja;
  if (sm) {
    const kant = bit(sm.rader, 21, 12, 7, 5); // ässjans högra kant, där pipen gick in i den liggande
    lagg('smedja_v', lagda(32, 39, [[bit(sm.rader, 0, 0, 28, 21), 2, 0], [kant, 23, 6], [vand(bit(sm.rader, 22, 3, 24, 9)), 5, 14], [bit(sm.rader, 28, 13, 18, 18), 14, 21]]), sm.pal);
  }
  // stenhuggarplatsen, ritad för två gånger tre rutor; den står mitt på sina 3 × 4 (ui/foremal.ts) tills den har en egen stående bild: bocken med stenen överst, de råa stenarna och de färdiga blocken framför den
  const hu = KARTBILDER.stenhuggarplats;
  if (hu) lagg('stenhuggarplats_v', lagda(40, 52, [[bit(hu.rader, 11, 0, 40, 25), 0, 0], [bit(hu.rader, 0, 10, 11, 26), 0, 26], [bit(hu.rader, 11, 28, 40, 8), 11, 44], [bit(hu.rader, 51, 8, 12, 26), 27, 26]]), hu.pal);
  // bryggkaret med drycken i, stående: karets stående bild och ytan ur den liggande bilden med drycken
  const kar = KARTBILDER.bryggkar_v;
  for (const d of ['vin', 'ol', 'svagdricka', 'mjod', 'cider']) {
    const b = KARTBILDER['bryggkar_' + d];
    if (!kar || !b) continue;
    const X = (c: string) => c.toUpperCase(), yta = vand(bit(b.rader, 8, 6, 32, 6)).map(r => [...r].map(X).join('')); // dryckens tecken i versaler, så att de inte krockar med karets
    lagg(`bryggkar_v_${d}`, fyllKar(kar.rader, yta), { ...kar.pal, ...Object.fromEntries(Object.entries(b.pal).map(([c, f]) => [X(c), f])) });
  }
  // bolmörtsölet är öl
  for (const v of ['', '_v']) if (PIX[`kb_bryggkar${v}_ol`]) lagg(`bryggkar${v}_bolmortsol`, PIX[`kb_bryggkar${v}_ol`]!, PAL[`kb_bryggkar${v}_ol`]!);
  // härden som inte brinner: samma härd där lågorna, glöden och röken fått kolets färger
  const ha = KARTBILDER.harden;
  if (ha) {
    const kol = new Set(['#474138', '#372f25', '#2f261d', '#24201d']), varm = new Set(['#742a01', '#a14808', '#b2921b', '#d8b25f', '#dad0bb', '#bdb39b']);
    const t = Object.entries(ha.pal), kall = t.filter(([, f]) => kol.has(f)).map(([c]) => c), het = new Set(t.filter(([, f]) => varm.has(f)).map(([c]) => c));
    lagg('harden_kall', ha.rader.map((r, y) => [...r].map((c, x) => !het.has(c) ? c : y >= 5 && y <= 13 ? kall[(x * 7 + y * 5) % kall.length]! : r[x - 1]!).join('')), ha.pal);
  }
}
// karets insida (8 × 30 punkter innanför kanten i den stående bilden) fylld med ytan; ytans sista kolumn, utan bubblor, fyller ut bredden
const INSIDA = { x: 8, y: 3, w: 8, h: 30 };
const fyllKar = (kar: Rader, yta: Rader): Rader => kar.map((r, y) => [...r].map((c, x) => {
  const i = x - INSIDA.x, j = y - INSIDA.y;
  return i >= 0 && i < INSIDA.w && j >= 0 && j < INSIDA.h ? yta[j]![Math.min(i, yta[j]!.length - 1)]! : c;
}).join(''));
