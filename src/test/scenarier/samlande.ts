// Samlandet, en gång för alla (steg 9.2.53–9.2.57): sakerna på rutan och samlarens mål
import { readFileSync } from 'node:fs';
import { vidArbetet } from '../../ui/stalle';
import { createState, step, living, W, H, inMap, takenOf, bynsMitt, getMap, T, areaOf, type State, type Person } from '../../sim';
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, klockan, nyInvanare, samlarTur, setFood, tandEld, tandOchFlinta } from './hjalp';

// det samlaren bär i hela saker (bördan är alltid hela saker, helaIBordan)
const bars = (p: Person) => (p.task?.carry ?? 0) + Object.values(p.task?.items ?? {}).reduce((a, n) => a + Math.floor(n + 1e-9), 0);

SCENARIER.rutsaker = {
  text: 'Steg 9.2.53: varje ruta har ett helt antal saker, bilden visar det antalet (sakerPaMarken), och den som plockar tar en sak från en ruta som har saker, så att rutan får en mindre. Tändmaterialet plockas likadant (steg 16.3.261): av den som gått ut efter det och i förbifarten bredvid bären, och räknas med',
  kor: () => {
    let hela = true, rutor = 0, medSaker = 0, plock = 0, franTom = 0, enMindre = 0;
    for (const seed of [42, 7]) {
      const s = createState(seed, START);
      for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) for (const slag of ['samla', 'grenar'] as const) {
        const n = SIM.sakerPaMarken(s, slag, x, y).reduce((a, q) => { if (!Number.isInteger(q.n) || q.n < 0) hela = false; return a + q.n; }, 0);
        rutor++; if (n > 0) medSaker++;
      }
      // samlarna följs i steg om två sekunder i sex timmar: varje gång bördan växer var rutan hen stod på inte tom, och den fick en mindre
      for (let i = 0; i < 6 * 1800; i++) {
        // det som ligger på rutan för den som plockar: turens mål (tändmaterialet), annars det bilden visar, och för bärplockaren
        // tändmaterialet och de vilda örterna (steg 16.3.262) som kan tas i förbifarten
        const pa = (t: SIM.Task, x: number, y: number) => (SIM.turMal(t) ? 0 : SIM.sakerPaMarken(s, t.act === 'samla' ? 'samla' : 'grenar', x, y).reduce((a, q) => a + q.n, 0)) + (t.act === 'samla' ? (SIM.turMal(t) ?? SIM.tandSlag()).reduce((a, k) => a + SIM.tandPaRutan(s, k, x, y), 0) + (SIM.turMal(t) ? 0 : SIM.VILDA_ORTER.reduce((a, v) => a + SIM.ortPaRutan(s, v, x, y), 0)) : 0);
        const fore = new Map<number, { x: number; y: number; t: SIM.Task; c: number; b: number }>();
        for (const p of living(s)) {
          const t = p.task;
          if (!t || t.phase !== 'do' || t.hopp || t.sok || t.fron /* de vilda fröna hittas med en chans per plock och är inga saker på rutan (steg 16.3.262) */ || (t.act !== 'samla' && t.act !== 'ved')) continue;
          const x = Math.floor(t.tx), y = Math.floor(t.ty);
          fore.set(p.id, { x, y, t, c: pa(t, x, y), b: bars(p) });
        }
        const dag = Math.floor(s.now / SIM.DAY);
        step(s, 2);
        for (const p of living(s)) {
          const f = fore.get(p.id);
          if (!f || !p.task || bars(p) <= f.b) continue;
          plock++;
          if (f.c <= 0) franTom++;
          if (Math.floor(s.now / SIM.DAY) === dag && pa(f.t, f.x, f.y) < f.c) enMindre++;
        }
      }
    }
    return [
      [`varje ruta har ett helt antal saker (${medSaker} av ${rutor} rutor har saker)`, hela && medSaker > 0 && medSaker < rutor],
      [`ingen plockar från en ruta som ritas tom (${franTom} av ${plock} plock)`, plock > 50 && franTom <= plock * 0.02],
      [`rutan har en sak mindre efter plocket (${enMindre} av ${plock} plock)`, enMindre >= plock * 0.95],
    ];
  },
};

// en ruta i ett område utan saker runt omkring, och ett område längre bort åt ett håll
function tomPlats(s: State) {
  const c = bynsMitt(s), m = getMap(s.seed);
  for (let d = 6; d < 30; d++) for (let k = 0; k < 16; k++) {
    const x = Math.floor(c.x + Math.cos(k / 16 * 6.283) * d), y = Math.floor(c.y + Math.sin(k / 16 * 6.283) * d);
    if (inMap(x - 16, y - 16) && inMap(x + 16, y + 16) && m.tiles[y * W + x] !== T.Vatten) return { x, y };
  }
  return undefined;
}
SCENARIER.samlarmal = {
  text: 'Steg 9.2.54: samlaren som inte ser något mer att plocka väljer en plats hen hört om före okänd mark',
  kor: () => {
    // samma läge utan och med en hörsaga om ett område åt ett av fyra håll, där hen tror mer än på målet utan hörsagan:
    // med hörsagan blir målet i det området
    let hort = 0, forsok = 0;
    for (const seed of [42, 7, 3, 1]) for (let v = 0; v < 4; v++) {
      const s = createState(seed, START), at = tomPlats(s);
      if (!at) continue;
      for (const k of [...SIM.lagren('samla'), 'kantarell', 'giftsvamp'] as const) for (let dy = -16; dy <= 16; dy++) for (let dx = -16; dx <= 16; dx++) if (inMap(at.x + dx, at.y + dy)) takenOf(s)[k]![SIM.tileOf(at.x + dx, at.y + dy)] = 1; // också svampen: allt samlaren plockar
      const p = living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!, ang = v * Math.PI / 2, hx = Math.floor(at.x + Math.cos(ang) * 10), hy = Math.floor(at.y + Math.sin(ang) * 10);
      Object.assign(p, { x: at.x + 0.5, y: at.y + 0.5, lardomar: [] });
      p.task = { act: 'samla', phase: 'do', tx: at.x + 0.5, ty: at.y + 0.5, until: s.now + 2 * SIM.HOUR, carry: 0, why: 'prov' };
      const m0 = SIM.nastaMal(s, p, p.task, at.x, at.y, () => 0);
      if (!m0 || areaOf(m0.x, m0.y) === areaOf(hx, hy)) continue;
      const fore = SIM.trorOm(s, p, 'samla')(m0.x, m0.y);
      p.lardomar = [{ k: 'samla', a: areaOf(hx, hy), v: 3, c: 1, t: s.now, led: 0, src: living(s).find(q => q !== p)!.id }];
      const tror = SIM.trorOm(s, p, 'samla');
      let bast = -Infinity;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (areaOf(hx + dx, hy + dy) === areaOf(hx, hy)) bast = Math.max(bast, tror(hx + dx, hy + dy));
      if (!(bast > fore * 2)) continue; // marken där är inte bättre än målet utan hörsagan (vatten eller kal mark)
      const m = SIM.nastaMal(s, p, p.task, at.x, at.y, () => 0);
      forsok++;
      if (m && areaOf(m.x, m.y) === areaOf(hx, hy)) hort++;
    }
    return [[`målet blir platsen hen hört om (${hort} av ${forsok} gånger)`, forsok >= 4 && hort >= forsok * 0.75]];
  },
};

// en tom hörsaga (steg 16.3.308, En tom hörsaga i fliken Människan): samlaren har hört av samma person om tre platser längre ut
// från byn, som alla är tomma på riktigt. Utan att ha varit där väljer hen en av dem som nästa mål. Kommer hen till de två andra
// och finner dem tomma (lookAround, som när platsen är färdig) litar hen mindre på den personen och lite mindre på andra, och går
// i stället till marken närmare byn som hen sett själv; tilliten växer sedan tillbaka på två dygn (raden i TAKTER)
SCENARIER.horsagatom = {
  text: 'Steg 16.3.308: efter två tomma hörsagor från samma person går samlaren till mark närmare byn i stället för till nästa plats den personen berättat om, litar minst på den som berättade och litar fullt igen efter två dygn',
  kor: () => {
    let fall = 0, narmare = 0, minst = 0, tillbaka = 0, halvvags = 0;
    const lager = [...SIM.lagren('samla'), 'kantarell', 'giftsvamp'] as const;
    for (const seed of [42, 7, 3, 1, 5, 11, 13, 17, 23, 29]) {
      const s = createState(seed, START), at = tomPlats(s);
      if (!at) continue;
      const bm = bynsMitt(s), ut = Math.atan2(at.y + 0.5 - bm.y, at.x + 0.5 - bm.x), tiles = getMap(s.seed).tiles;
      const [p, x, y] = living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen);
      // tre platser utåt (rakt ut och 60 grader åt var sida), elva rutor bort: bortom synvidden och inom det nästa mål söks bland
      const omr: number[] = [];
      for (const v of [0, -Math.PI / 3, Math.PI / 3]) {
        const hx = Math.floor(at.x + 0.5 + Math.cos(ut + v) * 11), hy = Math.floor(at.y + 0.5 + Math.sin(ut + v) * 11), a = areaOf(hx, hy);
        if (!inMap(hx, hy) || tiles[hy * W + hx] === T.Vatten || a === areaOf(at.x, at.y) || omr.includes(a)) continue;
        omr.push(a);
      }
      // och mark närmare byn som hen själv sett (en egen lärdom, värd hälften så mycket som hörsagorna), nio rutor inåt
      const nx = Math.floor(at.x + 0.5 - Math.cos(ut) * 9), ny = Math.floor(at.y + 0.5 - Math.sin(ut) * 9), na = areaOf(nx, ny);
      if (omr.length < 3 || !inMap(nx, ny) || tiles[ny * W + nx] === T.Vatten || na === areaOf(at.x, at.y) || omr.includes(na)) continue;
      // platserna är tomma på riktigt: allt samlaren plockar är taget där
      for (const a of omr) { const c = SIM.areaCenter(a); for (let dy = -SIM.AREA; dy <= SIM.AREA; dy++) for (let dx = -SIM.AREA; dx <= SIM.AREA; dx++) if (inMap(c.x + dx, c.y + dy) && areaOf(c.x + dx, c.y + dy) === a) for (const k of lager) takenOf(s)[k]![SIM.tileOf(c.x + dx, c.y + dy)] = 1; }
      Object.assign(p, { x: at.x + 0.5, y: at.y + 0.5, lardomar: [...omr.map(a => ({ k: 'samla' as const, a, v: 3, c: 0.8, t: s.now, led: 1, src: x.id })), { k: 'samla' as const, a: na, v: 1.5, c: 0.8, t: s.now, led: 0 }], horTillit: undefined });
      p.task = { act: 'samla', phase: 'do', tx: at.x + 0.5, ty: at.y + 0.5, until: s.now + 2 * SIM.HOUR, carry: 0, why: 'prov' };
      const m0 = SIM.nastaMal(s, p, p.task, at.x, at.y, () => 0);
      if (!m0 || !omr.includes(areaOf(m0.x, m0.y))) continue; // hörsagan vann inte ens från början (vatten eller kal mark)
      fall++;
      // hen kommer till de två andra platserna och finner dem tomma
      for (const a of omr.filter(a => a !== areaOf(m0.x, m0.y))) { const c = SIM.areaCenter(a); Object.assign(p, { x: c.x, y: c.y }); SIM.lookAround(s, p, c.x, c.y); }
      Object.assign(p, { x: at.x + 0.5, y: at.y + 0.5 });
      const m = SIM.nastaMal(s, p, p.task, at.x, at.y, () => 0);
      if (m && !omr.includes(areaOf(m.x, m.y)) && Math.hypot(m.x + 0.5 - bm.x, m.y + 0.5 - bm.y) < Math.hypot(m0.x + 0.5 - bm.x, m0.y + 0.5 - bm.y)) narmare++;
      if (SIM.litarPa(p, x.id) < SIM.litarPa(p, y.id) && SIM.litarPa(p, y.id) < 1) minst++;
      SIM.tillitVaxer(s, 24);
      if (SIM.litarPa(p, x.id) < 1) halvvags++;
      SIM.tillitVaxer(s, 24);
      if (SIM.litarPa(p, x.id) === 1 && SIM.litarPa(p, y.id) === 1 && p.horTillit === undefined) tillbaka++;
    }
    return [
      [`efter två tomma hörsagor går samlaren till mark närmare byn i stället för till den tredje platsen (${narmare} av ${fall} gånger)`, fall >= 3 && narmare >= fall * 0.75],
      [`hen litar minst på den som berättade och mindre på andra (${minst} av ${fall})`, fall >= 3 && minst === fall],
      [`tilliten växer tillbaka: inte full efter ett dygn (${halvvags} av ${fall}), full efter två (${tillbaka} av ${fall})`, fall >= 3 && halvvags === fall && tillbaka === fall],
      ['tilliten växer i en rad i TAKTER', SIM.TAKTER.some(t => t.namn === 'tilliten till hörsagor')],
    ];
  },
};

// samlare i klunga (steg 12.1.33): fem samlare som börjar på samma ruta vid en strand med bärbuskar, följda sekund för sekund.
// Orsaken till klungan: inom synvidden valde var och en sin sträcka (strackaFran) bara efter avståndet, utan att se vart de andra
// gick, så alla fem gick samma väg och stod på samma ruta, buske för buske; bara nästa mål längre bort (nastaMal) räknade de andra
SCENARIER.samlarklunga = {
  lang: true,
  text: 'Samlare i klunga (steg 12.1.33, strackaFran i steg.ts och bilden i ui/manniskor.ts): fem samlare som börjar på samma ruta vid en strand med bärbuskar sprider sig, i stället för att stå på samma ruta, och ingen står kvar på en tom ruta; den som står på samma ruta som en annan ritas bredvid',
  kor: () => {
    let samSek = 0, delad = 0, tomStill = 0, langstTom = 0, fall = 0;
    // bären och rötterna är glesa i världen (FYND saker: några hundradelar av en sak på en full ruta), och med en enda sak inom
    // synhåll går alla dit. Här har en full ruta en hel sak, så att det finns rutor att sprida sig mellan
    const LAG = ['bar', 'rotter'] as const, saker0 = LAG.map(j => SIM.FYND[j].saker);
    for (const j of LAG) SIM.FYND[j].saker = 1;
    try { for (const seed of [42, 7, 3, 1, 2, 4, 5, 6, 8, 9, 10, 11, 12]) { // många stränder: på tre blev det bara ett par minuters plockande, och en enda klunga avgjorde
      const s = createState(seed, START), tiles = getMap(s.seed).tiles, m = bynsMitt(s);
      for (let k = 0; k < 24 * 60 && Math.floor(SIM.hourOf(s.now)) !== 9; k++) step(s, 60); // på förmiddagen
      // stranden närmast byn med flest bär och rötter inom tre rutor (det samlaren ser och plockar)
      const prov: SIM.Task = { act: 'samla', phase: 'do', tx: 0, ty: 0, until: 0, carry: 0 };
      let bast = -1, bv = 0;
      for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) {
        const i = y * W + x;
        if (tiles[i] === T.Vatten || Math.hypot(x - m.x, y - m.y) > 40 || ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => tiles[(y + dy) * W + x + dx] === T.Vatten)) continue;
        let n = 0;
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) n += SIM.sakerPaRutan(s, prov, x + dx, y + dy).reduce((a, q) => a + q.n, 0);
        if (n > bv) { bv = n; bast = i; }
      }
      if (bast < 0 || bv < 5) continue;
      fall++;
      if (process.env.KLUNGA) console.log('strand', seed, bast % W, Math.floor(bast / W), bv, SIM.hourOf(s.now));
      const x0 = bast % W, y0 = Math.floor(bast / W), fem = living(s).filter(q => SIM.ageOf(q, s.now) >= 14).slice(0, 5);
      const forsta = new Map<number, SIM.Task>(); // varje samlare följs så länge hen har kvar sin första uppgift
      for (const p of fem) { Object.assign(p, { x: x0 + 0.5, y: y0 + 0.5 }); p.task = { act: 'samla', phase: 'do', tx: x0 + 0.5, ty: y0 + 0.5, until: s.now + SIM.HOUR, carry: 0, dark: false, why: 'prov' }; forsta.set(p.id, p.task); }
      const still = new Map<number, number>(), lamnat = new Set<number>();
      for (let k = 0; k < 1800; k++) {
        step(s, 1);
        for (const p of fem) if (Math.floor(p.x) !== x0 || Math.floor(p.y) !== y0) lamnat.add(p.id);
        // startrutan delas av alla fem från början; det som räknas är var de står sedan
        const pa = new Map<number, number>(), st = fem.filter(p => p.task && p.task === forsta.get(p.id) && p.task.phase === 'do' && !p.task.hopp && lamnat.has(p.id));
        for (const p of st) { const i = Math.floor(p.y) * W + Math.floor(p.x); pa.set(i, (pa.get(i) ?? 0) + 1); }
        if (process.env.KLUNGA && k % 30 === 0 && k < 600) console.log(seed, k, fem.map(p => `${p.task === forsta.get(p.id) ? '*' : ''}${p.task?.act}/${p.task?.phase}${p.task?.hopp ? 'h' : ''}@${Math.floor(p.x)},${Math.floor(p.y)}`).join(' '));
        for (const p of st) {
          const i = Math.floor(p.y) * W + Math.floor(p.x), tom = SIM.sakerPaRutan(s, p.task!, Math.floor(p.x), Math.floor(p.y)).reduce((a, q) => a + q.n, 0) <= 0 && !p.task!.plock;
          samSek++; if (pa.get(i)! > 1) delad++;
          const n = tom ? (still.get(p.id) ?? 0) + 1 : 0; still.set(p.id, n);
          if (n > 3) tomStill++; langstTom = Math.max(langstTom, n);
        }
      }
    } } finally { LAG.forEach((j, n) => { SIM.FYND[j].saker = saker0[n]; }); }
    // två som fäller samma träd ritas på var sin sida om det (vidArbetet med samRuta, ui/stalle.ts), och bilden skickar med samRuta
    const kod = readFileSync(new URL('../../ui/manniskor.ts', import.meta.url), 'utf8');
    const s2 = createState(42, START), m2 = bynsMitt(s2), samRuta = new Set<number>(), fri = (x: number, y: number) => !SIM.blocked(s2, x + 0.5, y + 0.5);
    let tx = Math.floor(m2.x) + 6, ty = Math.floor(m2.y);
    for (let k = 0; k < 40 && ![[0, 1], [-1, 0], [1, 0]].every(([dx, dy]) => fri(tx + dx, ty + dy)); k++) tx++;
    const a = vidArbetet(s2, 'falla', tx + 0.5, ty + 0.5, samRuta), b = vidArbetet(s2, 'falla', tx + 0.5, ty + 0.5, samRuta);
    return [
      [`samlarna står var för sig (${(delad / Math.max(1, samSek) * 100).toFixed(0)} % av ${samSek} sekunder med en annan samlare på samma ruta, ${fall} stränder)`, fall >= 2 && samSek > 60 && delad < samSek * 0.25],
      [`ingen står kvar på en tom ruta (${tomStill} sekunder längre än 3 s, som längst ${langstTom} s)`, tomStill < samSek * 0.01],
      ['den som står på samma ruta som en annan ritas bredvid', !!a && !!b && (a.x !== b.x || a.y !== b.y) && /figurLage\([^)]*\)[^)]*samRuta\)/.test(kod) && /vidArbetet\([^)]*samRuta\)/.test(readFileSync(new URL('../../ui/stalle.ts', import.meta.url), 'utf8'))],
    ];
  },
};

SCENARIER.samlarfynd = {
  lang: true,
  text: 'Steg 16.3.262: örterna, fröna och äggen räknas per plock. Två samlare med lika många plock hittar i snitt lika många frön, fast den ena har gått dubbelt så långt. Den som hämtar rölleka plockar den som saker på rutan, en i taget, och kommer hem med hela knippen. Den som samlar bär och rötter tar röllekan på rutan i förbifarten, och äggen på våren hittas när hen plockar, aldrig medan hen går',
  kor: () => {
    const ut: [string, boolean][] = [];
    const by = (alder: number) => { const s = createState(4, START); s.kal = SIM.nyKalender(s.now, alder); klockan(s, 9); setFood(s, 400); tandEld(s); for (const k of SIM.tandSlag()) SIM.setAmount(s, k, 400); SIM.touch(s); return s; };
    const vuxen = (s: State) => living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    // fröna: hen går till samma rika ruta från två ställen, det ena dubbelt så långt bort, och gör lika många plock där
    const s = by(2), N = 6, PROV = 60;
    for (const q of living(s)) q.tek = { ...q.tek, odling: 1 };
    for (const k of SIM.FALTFRO) SIM.setAmount(s, k, 0);
    SIM.touch(s);
    const at = SIM.vildFronPlats(s), p0 = vuxen(s), m = getMap(s.seed), vag = (r: number) => { // ett ställe r rutor bort med land hela den raka vägen dit
      for (let v = 0; at && v < 64; v++) {
        const pa = (d: number) => ({ x: Math.floor(at.x + Math.cos(v / 64 * 6.283) * d) + 0.5, y: Math.floor(at.y + Math.sin(v / 64 * 6.283) * d) + 0.5 });
        let fri = true;
        for (let d = 1; d <= r && fri; d++) { const q = pa(d), x = Math.floor(q.x), y = Math.floor(q.y); fri = inMap(x, y) && m.tiles[y * W + x] !== T.Vatten && !SIM.blocked(s, q.x, q.y); }
        if (fri) return pa(r);
      }
      return undefined;
    };
    const prov = (fran: { x: number; y: number } | undefined) => {
      let fron = 0, gang = 0, plock = 0;
      for (let n = 0; fran && n < PROV; n++) {
        const b = SIM.cloneState(s), p = living(b).find(q => q.id === p0.id)!;
        for (const q of living(b)) if (q !== p) q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: b.now + 5 * SIM.HOUR, carry: 0, why: '' } as SIM.Task;
        Object.assign(p, { rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: 1, x: fran.x, y: fran.y });
        p.rngs = { ...p.rngs, arbete: Math.imul(n * 2 + (fran === lang ? 1 : 0) + 1, 0x9e3779b1) | 0 }; // en egen slump i varje prov
        const t = p.task = { act: 'samla', phase: 'do', hopp: true, fron: true, tx: at!.x, ty: at!.y, until: b.now + 90 * SIM.MIN, carry: 0, why: 'Provet', dark: false } as SIM.Task;
        const st = (k: string) => (b.stat?.[k] ?? 0) as number, pl = st('runda_plock_fron'), g = st('runda_gang_fron');
        for (let i = 0; i < 300 && p.task === t && st('runda_plock_fron') - pl < N * SIM.RUNDA.plock - 1e-6; i++) step(b, 1);
        for (const k of SIM.vildaFro()) fron += t.items?.[k] ?? 0;
        plock += (st('runda_plock_fron') - pl) / SIM.RUNDA.plock; gang += st('runda_gang_fron') - g;
      }
      return { fron: fron / PROV, gang: gang / PROV, plock: plock / PROV };
    };
    const kort = vag(9), lang = vag(18), a = prov(kort), b = prov(lang);
    ut.push([`den ena har gått dubbelt så långt (${a.gang.toFixed(1)} mot ${b.gang.toFixed(1)} sekunder) och plockat lika mycket (${a.plock.toFixed(1)} mot ${b.plock.toFixed(1)} plock)`, a.gang > 0 && b.gang > a.gang * 1.8 && Math.abs(a.plock - b.plock) < a.plock * 0.05 && a.plock >= N - 0.01]);
    ut.push([`de hittar i snitt lika många frön (${a.fron.toFixed(2)} mot ${b.fron.toFixed(2)}, ${(a.fron / a.plock).toFixed(2)} mot ${(b.fron / b.plock).toFixed(2)} per plock)`, a.fron > 0.5 && Math.abs(a.fron / a.plock - b.fron / b.plock) < a.fron / a.plock * 0.2]);
    // röllekan: saker på rutan, en per plock, och hela knippen hem
    const r = by(2), rp = vuxen(r), rolleka = SIM.VILDA_ORTER.find(v => v.k === 'rolleka')!, ra = SIM.malStalle(r, rp, { act: 'samla', hamtar: 'rolleka' }, 60);
    const h = ra && samlarTur(r, rp.id, { hamtar: 'rolleka' }, 1800, ra), hn = h?.med.rolleka ?? 0;
    ut.push([`den som hämtar rölleka kommer hem med hela knippen och inget annat (${JSON.stringify(h?.med)})`, hn >= 2 && Number.isInteger(hn) && Object.keys(h!.med).filter(k => h!.med[k] > 0).length === 1]);
    ut.push([`varje knippe kommer efter ett plock (${h?.plock.toFixed(1)} sekunders plockande), inget under gången (${h?.underGang} på ${h?.gang.toFixed(0)} sekunder)`, !!h && Math.abs(h.plock - hn * SIM.RUNDA.plock) < SIM.RUNDA.plock && h.gang > 0 && h.underGang === 0]);
    // i förbifarten: den som samlar bär och rötter på en ruta där röllekan står
    let bade: { x: number; y: number } | undefined;
    for (let y = 0; y < H && !bade; y++) for (let x = 0; x < W && !bade; x++) if (SIM.ortPaRutan(r, rolleka, x, y) > 0 && SIM.sakerPaMarken(r, 'samla', x, y).some(q => q.n > 0 && q.k !== 'honung')) bade = { x: x + 0.5, y: y + 0.5 };
    const f = bade && samlarTur(r, rp.id, {}, 60, bade);
    ut.push([`den som samlar bär och rötter tar röllekan på rutan i förbifarten, också den med ett plock (${JSON.stringify(f?.med)}, ${f?.underGang} under gången)`, !!f && (f.med.rolleka ?? 0) >= 1 && f.underGang === 0]);
    // äggen: några på många turer, efter antalet plock, och inget medan hen går
    const v = by(1), vp = vuxen(v), sum = { agg: 0, plock: 0, gang: 0, underGang: 0 };
    v.bjornFalld = SIM.yearNo(v, v.now); // ingen björn i år: möter samlaren den lägger hen ifrån sig bördan och går, och då syns inte vad plocken gav
    for (let n = 0; n < 200; n++) { // så många att ett fåtal ägg inte avgör
      vp.rngs = { ...vp.rngs, arbete: Math.imul(n + 1, 0x9e3779b1) | 0 };
      const g = samlarTur(v, vp.id, {}, 300);
      sum.agg += g.med.agg ?? 0; sum.plock += g.plock / SIM.RUNDA.plock; sum.gang += g.gang; sum.underGang += g.underGang;
    }
    const vant = sum.plock * SIM.FAGEL.agg;
    ut.push([`äggen hittas per plock: ${sum.agg} hela ägg på ${sum.plock.toFixed(0)} plock (väntat ${vant.toFixed(1)}), och ${sum.underGang} saker under ${sum.gang.toFixed(0)} sekunders gång`, sum.agg > 0 && Number.isInteger(sum.agg) && sum.agg < vant * 2.5 && sum.agg > vant / 2.5 && sum.gang > 0 && sum.underGang === 0]);
    return ut;
  },
};

SCENARIER.frotur = {
  lang: true,
  text: 'Steg 16.3.262: när utsädet fattas går någon en egen tur efter vilda frön, också på våren när de växer glest. Byn väljer själv, ingen tur sätts. Den som går kommer hem med frön av en sort som fattas. När den första har tömt sin ruta går nästa till en annan ruta och kommer också hem med frön',
  kor: () => {
    const ut: [string, boolean][] = [], vilda = SIM.vildaFro(), hela = (t: SIM.Task, k: string) => Math.floor((t.items?.[k] ?? 0) + 1e-9);
    type Tur = { p: Person; t: SIM.Task; at: { x: number; y: number }; fattas: string[]; fr: number; hem: number };
    // byn lever tills någon annan än inte har gått en egen tur efter frön och lagt dem i förrådet (hen kan plocka annat på vägen hem), högst tim timmar
    const nastaTur = (s: State, tim: number, inte?: Person): Tur | undefined => {
      let r: Tur | undefined, klar = 0;
      const fore = new Map(vilda.map(k => [k, SIM.amountOf(s, k)]));
      for (let i = 0; i < tim * 360; i++) {
        step(s, 10);
        const p = r?.p ?? living(s).find(q => q !== inte && q.task?.fron), t = p?.task;
        if (!r && p && t) r = { p, t, at: { x: t.tx, y: t.ty }, fattas: vilda.filter(k => SIM.utsade(s, k) > SIM.amountOf(s, k)), fr: 0, hem: 0 };
        for (const k of vilda) { const n = SIM.amountOf(s, k); if (r?.fattas.includes(k)) r.hem += Math.max(0, n - fore.get(k)!); fore.set(k, n); }
        if (r && t === r.t) r.fr = Math.max(r.fr, r.fattas.reduce((a, k) => a + hela(t, k), 0));
        else if (r && (r.hem >= r.fr || ++klar > 6 * 360)) return r;
      }
      return r;
    };
    for (const seed of [4, 5, 7]) {
      const s = createState(seed, START), tomt = () => { for (const k of SIM.FALTFRO) SIM.setAmount(s, k, 0); SIM.touch(s); };
      s.kal = SIM.nyKalender(s.now, 1); klockan(s, 7); setFood(s, 400); tandEld(s); // våren, och mat, ved, flinta och sten i förrådet
      for (const k of [...SIM.tandSlag(), 'ved', 'flinta', 'sten']) SIM.setAmount(s, k, 400);
      for (const q of living(s)) if (SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen) q.tek = { ...q.tek, odling: 1 };
      tomt();
      const a = nastaTur(s, 10);
      ut.push([`by ${seed}: allt utsäde fattas (${a?.fattas.join()}), och ${a?.p.name} väljer själv en egen tur efter vilda frön på våren`, !!a && SIM.ageIndex(s) === 1 && a.fattas.length > 0]);
      if (!a) continue;
      ut.push([`by ${seed}: hen kommer hem med ${a.fr} frön av sorten som fattas (${a.hem} in i förrådet)`, a.fr >= 3 && a.hem >= a.fr]);
      // utsädet fattas igen, och den första sover: en annan får gå. Rutan den första gick till är tömd
      tomt(); a.p.task = { act: 'sova', phase: 'do', tx: a.p.x, ty: a.p.y, until: s.now + 48 * SIM.HOUR, carry: 0, why: '' } as SIM.Task;
      const vaxer = SIM.vildaFronVaxer(s, a.at.x, a.at.y), nu = SIM.vildFronPlats(s);
      ut.push([`by ${seed}: rutan är tömd, och byn vet genast en annan ruta där det växer`, !vaxer && !!nu && (nu.x !== a.at.x || nu.y !== a.at.y) && SIM.vildaFronVaxer(s, nu.x, nu.y)]);
      const b = nastaTur(s, 48, a.p);
      ut.push([`by ${seed}: ${b?.p.name} går efter den första till en annan ruta och kommer hem med ${b?.fr} frön av sorten som fattas (${b?.hem} in i förrådet)`, !!b && (b.at.x !== a.at.x || b.at.y !== a.at.y) && b.fr > 0 && b.hem >= b.fr]);
    }
    return ut;
  },
};

SCENARIER.trampadvaxt = {
  text: 'Steg 16.3.490: växten står kvar när gräset trampas ner. Någon har gått över ängen en gång, så att det höga gräset är kort. Den som sedan går till en ruta med vild rova, vild lök eller måra där kommer hem med den. På bar mark växer ingen av dem. Ingen rad i FYND förlorar en ruta där något växer för att någon går över den en gång',
  kor: () => {
    const ut: [string, boolean][] = [], { FYND, FYND_IDS, vaxerAt, markslag, groundOf } = SIM;
    // det turen går efter och det som läggs i förrådet: lökarna är också utsädet, och rovan ger rovfrön
    const VAXT = { vildrova: { sak: SIM.GRODOR[SIM.VILDA.vildrova.groda].fro, tur: { fron: true } }, vildlok: { sak: SIM.GRODOR[SIM.VILDA.vildlok.groda].fro, tur: { fron: true } }, mara: { sak: 'mara', tur: { hamtar: 'mara' } } } as const;
    // på våren, när också löken hinner växa klart på fältet och därför sås
    const by = (seed: number) => { const s = createState(seed, START); s.kal = SIM.nyKalender(s.now, 1); klockan(s, 9); setFood(s, 60); tandEld(s); return s; };
    for (const k of Object.keys(VAXT) as (keyof typeof VAXT)[]) {
      const { sak, tur } = VAXT[k]; let turer = 0, trampade = 0, kvar = 0, hem = 0; const antal: number[] = [];
      for (const seed of [4, 5, 7]) {
        const s = by(seed), p = living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!, g = groundOf(s);
        for (const f of SIM.FALTFRO) SIM.setAmount(s, f, 0);
        SIM.setAmount(s, sak, 0);
        if ('fron' in tur) { for (const q of living(s)) q.tek = { ...q.tek, odling: 1 }; SIM.laggIn(s, sak, 1, p.id); } // familjen vill odla just den sorten, och utsädet fattas
        SIM.touch(s);
        // den närmaste jordrutan i högt gräs där den växer rikt, minst fem rutor bort
        let at: { x: number; y: number } | undefined, bd = Infinity;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const d = Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y);
          if (d < 5 || d >= bd || markslag(g, y * W + x) !== 'hog' || SIM.blocked(s, x + 0.5, y + 0.5) || SIM.rikNu(s, k, x + 0.5, y + 0.5) < 0.6) continue;
          if ('hamtar' in tur && !(SIM.ortPaRutan(s, SIM.VILDA_ORTER.find(o => o.k === tur.hamtar)!, x, y) > 0)) continue;
          bd = d; at = { x: x + 0.5, y: y + 0.5 };
        }
        if (!at) continue;
        turer++;
        for (let j = 0; j < W * H; j++) SIM.wear(g, j, 1e-6); // någon har gått över varje ruta en gång
        const i = Math.floor(at.y) * W + Math.floor(at.x), fore = SIM.amountOf(s, sak);
        for (const q of living(s)) if (q !== p) q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: s.now + 9 * SIM.HOUR, carry: 0, why: '' } as SIM.Task;
        Object.assign(p, { rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: 1 });
        const t = p.task = { act: 'samla', phase: 'go', tx: at.x, ty: at.y, until: s.now + 3 * SIM.HOUR, carry: 0, dark: false, why: 'Provet', ...tur } as SIM.Task;
        if (markslag(g, i) === 'kort') trampade++;
        if (SIM.richness(s, k, at.x, at.y) > 0) kvar++;
        for (let n = 0; n < 3 * 3600 && p.task === t; n++) step(s, 1);
        const n = SIM.amountOf(s, sak) - fore; antal.push(n); if (n > 0) hem++;
      }
      ut.push([`${FYND[k].namn}: gräset på rutan är nedtrampat till kort (${trampade} av ${turer}), och växten står kvar (${kvar})`, turer === 3 && trampade === turer && kvar === turer]);
      ut.push([`${FYND[k].namn}: den som går dit kommer hem med den (${antal.join(', ')} ${sak})`, hem === turer]);
    }
    // en ny by: allt gräs är högt, så det finns lika många rika rutor runt byn som när växterna bara växte i högt gräs
    let rika = 0, rikaHog = 0, kort = 0;
    for (const seed of [4, 5, 7]) {
      const s = by(seed), g = groundOf(s), m = bynsMitt(s);
      for (let y = Math.floor(m.y - SIM.PLATS.dagY); y < m.y + SIM.PLATS.dagY; y++) for (let x = Math.floor(m.x - SIM.PLATS.dagX); x < m.x + SIM.PLATS.dagX; x++) {
        if (!inMap(x, y) || !SIM.isSoil(g.tiles[y * W + x])) continue;
        const slag = markslag(g, y * W + x); if (slag === 'kort') kort++;
        for (const k of Object.keys(VAXT) as (keyof typeof VAXT)[]) if (SIM.rikNu(s, k, x + 0.5, y + 0.5) >= SIM.ODLING.froLeta) { rika++; if (slag === 'hog') rikaHog++; }
      }
    }
    ut.push([`runt en ny by finns lika många rika rutor som när växterna bara växte i högt gräs (${rika} mot ${rikaHog}, ${kort} rutor kort gräs)`, rika > 0 && rika === rikaHog]);
    // alla rader i FYND: någon går över varje jordruta en gång, och det som växte där står kvar
    const s = by(4), t = SIM.cloneState(s), g = groundOf(t), steg = FYND_IDS.map(() => ({ fore: 0, borta: 0 }));
    for (const b of [s, t]) SIM.orortOf(b); // nött mark räknas en gång om dygnet
    for (let i = 0; i < W * H; i++) SIM.wear(g, i, 1e-6);
    FYND_IDS.forEach((k, n) => { for (let i = 0; i < W * H; i++) if (vaxerAt(s, k, i) > 0) { steg[n].fore++; if (!(vaxerAt(t, k, i) > 0)) steg[n].borta++; } });
    const fel = FYND_IDS.filter((_, n) => steg[n].borta);
    ut.push([`ett steg på varje jordruta tar inte bort något i någon rad (${fel.map(k => `${k} ${steg[FYND_IDS.indexOf(k)].borta} av ${steg[FYND_IDS.indexOf(k)].fore}`).join(', ') || `${FYND_IDS.length} rader`})`, fel.length === 0 && Object.keys(VAXT).every(k => steg[FYND_IDS.indexOf(k as SIM.FyndId)].fore > 0)]);
    // bar mark: samma karta med all jord nött till bar mark (vildlöken i sanden vid vattnet står kvar)
    for (let i = 0; i < W * H; i++) g.cover[i] = 0;
    for (const k of Object.keys(VAXT) as (keyof typeof VAXT)[]) {
      let bar = 0; for (let i = 0; i < W * H; i++) if (markslag(g, i) === 'bar' && SIM.isSoil(g.tiles[i])) bar += vaxerAt(t, k, i);
      ut.push([`${FYND[k].namn}: på bar mark växer ingen (${bar.toFixed(2)})`, bar === 0]);
    }
    return ut;
  },
};

// samlaren vet när bären är slut (steg 16.3.539, Samlandet, en gång för alla i fliken Människan), på spelets karta: en by med antal vuxna
// klockan 10, med ved, eld och redskapens material, och maten på delen del av bufferten
export const byMedMat = (fro: number, antal: number, del: number) => {
  const s = createState(fro, START);
  while (living(s).length < antal) nyInvanare(s, living(s).length % 2 ? 'k' : 'm', 30);
  klockan(s, 10); tandEld(s); tandOchFlinta(s); setFood(s, 600);
  forradTill(s, 'ved', 2); forradTill(s, 'mat', del);
  s.arbBehov = undefined; SIM.arbetsTimme(s); // byns arbetare räknas om efter förrådet
  for (const p of living(s)) p.task = undefined;
  return s;
};
// förrådet r på delen del av bufferten (den växer med det som ligger där, så svaret söks)
function forradTill(s: State, r: 'mat' | 'ved', del: number) {
  let n = 600;
  for (let i = 0; i < 6; i++) {
    if (r === 'mat') setFood(s, Math.round(n)); else SIM.setAmount(s, r, Math.round(n));
    n = Math.max(1, n * del * SIM.buffert(s, r) / Math.max(1e-6, SIM.FORRADSMAL[r].haller(s)));
  }
}
// hela kartans saker för den som samlar
const allaSaker = (s: State) => { const f = SIM.sakerFor(s, 'samla'); let n = 0; for (let i = 0; i < W * H; i++) n += f(i); return n; };
// det som ligger kvar på kartan för den som samlar tas ur alla lager och maten sätts på hälften av bufferten: bären är slut medan byn behöver
// mat. En mätt by plockar inte kartan tom av sig själv (steg 16.3.585)
export function barenSlut(s: State) {
  const d = takenOf(s), finns = SIM.sakerFor(s, 'samla');
  for (let i = 0; i < W * H; i++) if (finns(i) > 0) { SIM.takeFrom(s, 'samla', i % W + 0.5, Math.floor(i / W) + 0.5, 0.01); for (const j of SIM.lagrenPa('samla')) if (d[j]) { d[j]![i] = 1; SIM.tagits(s, j, i); } }
  forradTill(s, 'mat', 0.5);
}
// samlarturerna efter bär och rötter följs i tim timmar: de vuxnas arbetstid och turerna som slutade utan något i bördan, räknat för tiden då
// färre än 20 saker låg kvar på kartan (sakerna räknas var tionde minut), och vad de vuxna gjorde då
export function foljTurer(s: State, tim: number) {
  const turer = new Map<number, { t: SIM.Task; fran: number; bar: number }>(), gor: Record<string, number> = {};
  let tomt = 0, arbete = 0, turMed = 0, nasta = 0, slut = false;
  korTillsSlut(s, tim, dt => {
    if (s.now >= nasta) { nasta = s.now + 10 * SIM.MIN; slut = allaSaker(s) < 20; }
    for (const p of living(s)) {
      if (SIM.ageOf(p, s.now) < SIM.ALDER.vuxen) continue;
      const t = p.task, o = turer.get(p.id);
      if (slut) { arbete += dt; gor[t?.act ?? '-'] = (gor[t?.act ?? '-'] ?? 0) + dt; }
      if (o && o.t !== t) { turer.delete(p.id); if (o.bar) turMed++; else if (slut) tomt += (s.now - o.fran) / SIM.MIN; }
      if (t?.act === 'samla' && !SIM.rundMal(t) && !t.sok && !t.fron && !turer.has(p.id)) turer.set(p.id, { t, fran: s.now, bar: 0 });
      const n = turer.get(p.id); if (n) n.bar = Math.max(n.bar, bars(p));
    }
  });
  return { tomt, arbete, turMed, gor };
}
// korta slag, så att varje tur syns
export function korTillsSlut(s: State, tim: number, varje: (min: number) => void) {
  for (const till = s.now + tim * SIM.HOUR; s.now < till;) { const f = s.now; step(s, Math.min(5, SIM.nastaSteg(s))); varje((s.now - f) / SIM.MIN); }
}
SCENARIER.bartomt = {
  text: 'Steg 16.3.539: samlaren vet när bären är slut. På spelets karta med 50 invånare och maten på hälften av bufferten gör folk annat när färre än 20 saker ligger kvar (bartombyar mäter de tomma turerna); ett dygn senare, när det vuxit, samlar de igen. En orörd trakt är värd lika mycket som förut, den som väljer räknar med de andra. Den som inte sett eller hört om ett tömt snår går dit, den som sett det gör det inte',
  env: { BALANS: 'karta.bredd=240,karta.hojd=240' }, lang: true, // spelets karta: på testernas mindre karta ligger färre saker
  kor: () => {
    const ut: [string, boolean][] = [];
    // orörd trakt: rutorna, värdet nära byn, tron och delen som ligger kvar är som när rikedomen räknades utan sakerna
    {
      let rutor = 0, fel = 0, nara = 0, naraFel = 0;
      for (const fro of [1, 2, 3, 4]) {
        const s = byMedMat(fro, 40, 0.5), p = living(s)[0]!, v = SIM.platsVarde(s, p, 'samla');
        for (let y = 0; y < H; y += 5) for (let x = 0; x < W; x += 5) {
          const rik = SIM.richness(s, 'samla', x + 0.5, y + 0.5);
          if (rik > 0) { rutor++; if (Math.abs(v(x + 0.5, y + 0.5) - rik) > 1e-9) fel++; }
        }
        // nära byn: snittet av de bästa rutorna, som före steget
        const m = bynsMitt(s), lager = SIM.bynsAvstand(s), top: number[] = [];
        for (let y = Math.max(0, m.y - SIM.PLATS.dagY); y <= Math.min(H - 1, m.y + SIM.PLATS.dagY); y++) for (let x = Math.max(0, m.x - SIM.PLATS.dagX); x <= Math.min(W - 1, m.x + SIM.PLATS.dagX); x++) {
          const d = lager.at(y * W + x), q = SIM.richness(s, 'samla', x + 0.5, y + 0.5) - d * SIM.PLATS.avstandPris;
          if (d <= SIM.FANGST.syn && q > 0) top.push(q);
        }
        top.sort((a, b) => b - a); const n = Math.min(SIM.PLATS.toppProspekt, top.length), snitt = n ? top.slice(0, n).reduce((a, b) => a + b, 0) / n : 0;
        nara++; if (Math.abs(SIM.prospect(s, 'samla') - snitt) > 1e-9 || SIM.kvarFor(s, p, 'samla') !== 1) naraFel++;
      }
      ut.push([`en orörd trakt är värd lika mycket som före steget, också där ingen sak låg den dagen (${fel} av ${rutor} rutor och ${naraFel} av ${nara} byars närområde skiljer)`, rutor > 100 && fel === 0 && nara === 4 && naraFel === 0]);
    }
    // nio tömda trakter utanför byn: den som själv plockat dem tomma och den som funnit dem så tror mindre på resten än den som inte sett
    // något, och tron stiger igen när det vuxit (samma person med tre minnen, så att nyfikenheten är lika)
    {
      let lagre = 0, stiger = 0, n = 0; const text: string[] = [];
      for (const fro of [1, 2]) {
        const s = byMedMat(fro, 14, 0.5), p = living(s)[0]!, m = bynsMitt(s), finns = SIM.sakerFor(s, 'samla');
        const saker = new Map<number, number[]>();
        for (let i = 0; i < W * H; i++) if (finns(i) > 0) { const a = areaOf(i % W, Math.floor(i / W)); saker.set(a, [...(saker.get(a) ?? []), i]); }
        const langt = [...saker].map(([a, l]) => ({ a, l, x: l[0]! % W, y: Math.floor(l[0]! / W) })).filter(o => SIM.utanforByn(s, o.x, o.y) > SIM.FANGST.syn);
        langt.sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y));
        const nio = langt.slice(0, 9), nya = langt.filter(o => !nio.some(q => Math.abs(q.x - o.x) <= 2 * SIM.AREA && Math.abs(q.y - o.y) <= 2 * SIM.AREA)), tionde = nya[0]!;
        const bast = (l: SIM.Lardom[]) => { p.lardomar = l; return SIM.bestKnown(s, p, 'samla'); }; // det bästa hen tror finns bortom närområdet
        const tron = (l: SIM.Lardom[]) => { p.lardomar = l; return SIM.trorOm(s, p, 'samla', 'osedda')(tionde.x, tionde.y); }; // tron på en trakt hen inget vet om
        // allt i trakten tas: området och de åtta runt det, det man ser
        const tom = () => { SIM.takeFrom(s, 'samla', nio[0]!.x + 0.5, nio[0]!.y + 0.5, 0.01); const A = SIM.AREA, d = takenOf(s); for (const o of nio) for (let y = (Math.floor(o.y / A) - 1) * A; y < (Math.floor(o.y / A) + 2) * A; y++) for (let x = (Math.floor(o.x / A) - 1) * A; x < (Math.floor(o.x / A) + 2) * A; x++) if (inMap(x, y)) for (const j of SIM.lagrenPa('samla')) if (d[j]) { d[j]![y * W + x] = 1; SIM.tagits(s, j, y * W + x); } };
        // hen kommer till de orörda trakterna, plockar dem tomma och ser att inget är kvar
        p.lardomar = []; for (const o of nio) SIM.observe(s, p, 'samla', o.x + 0.5, o.y + 0.5);
        tom(); for (const o of nio) SIM.plockad(s, p, 'samla', o.x + 0.5, o.y + 0.5);
        const sjalv = p.lardomar!;
        p.lardomar = []; for (const o of nio) SIM.observe(s, p, 'samla', o.x + 0.5, o.y + 0.5);
        const funnit = p.lardomar!, bk = [bast([]), bast(sjalv), bast(funnit)] as const, fore = [tron([]), tron(sjalv), tron(funnit)] as const;
        s.now += 3 * SIM.DAY; SIM.growFynd(s, 72, SIM.ageIndex(s));
        const efter = [tron([]), tron(sjalv), tron(funnit)] as const;
        n++; if (nio.length === 9 && bk[1] < bk[0] && bk[2] < bk[0] && fore[1] < fore[0] / 2 && fore[2] < fore[0] / 2) lagre++;
        if (efter[1] / efter[0] > fore[1] / fore[0] && efter[2] / efter[0] > fore[2] / fore[0]) stiger++;
        text.push(`by ${fro}: bästa ${bk.map(v => v.toFixed(2)).join('/')}, den tionde ${fore.map(v => v.toFixed(3)).join('/')}, tre dygn senare ${efter.map(v => v.toFixed(3)).join('/')}`);
      }
      ut.push([`den som själv tömt nio trakter, och den som funnit dem tömda, tror mindre på resten än den som inget sett (inget sett/tömt/funnit: ${text.join('; ')})`, lagre === n]);
      ut.push(['och tron stiger igen när det vuxit', stiger === n]);
    }
    // var och en har sitt eget minne: varje ruta bortom synhåll (från byn och från henne själv) töms i en kopia av byn. För den som inte sett
    // eller hört om det är allt som i den orörda byn, och hen går till de tömda snåren. Sedan är snåren i synhåll plockade, och snåret längre
    // bort som hen oftast går till då: den som varit där, eller hört om det, tror mindre om resten, och den som varit där går inte dit igen (en hörsaga är hen inte säker på)
    {
      let lika = 0, sjunker = 0, nara = 0, n = 0; const text: string[] = [];
      for (const fro of [1, 2, 3, 4]) {
        const s0 = byMedMat(fro, 14, 0.5), hon = living(s0)[0]!, lager = SIM.bynsAvstand(s0), m = bynsMitt(s0); Object.assign(hon, { x: m.x + 0.5, y: m.y + 0.5, lardomar: [] });
        const bort = Array.from({ length: W * H }, (_, i) => lager.at(i) > SIM.FANGST.syn && !SIM.sees(s0, hon, i % W, Math.floor(i / W)));
        const by = (tom: (i: number) => boolean) => { const s = SIM.cloneState(s0), d = takenOf(s); for (let i = 0; i < W * H; i++) if (tom(i)) for (const j of SIM.lagrenPa('samla')) if (d[j]) { d[j]![i] = 1; SIM.tagits(s, j, i); } return { s, p: living(s).find(q => q.id === hon.id)! }; };
        // hundra val av den första platsen, och vad hen vet och tror: det som syns från byn, det bästa längre bort och tron på varje ruta
        const val = ({ s, p }: { s: State; p: Person }) => Array.from({ length: 100 }, (_, k) => { p.rngs = { ...p.rngs, val: Math.imul(k + 1, 0x9e3779b1) | 0 }; const q = SIM.spotFor(s, 'samla', p); return SIM.tileOf(q.x, q.y); });
        const vet = (b: { s: State; p: Person }) => {
          const { s, p } = b, tror = SIM.trorOm(s, p, 'samla'), osedda = SIM.trorOm(s, p, 'samla', 'osedda'); let sum = 0, tO = 0;
          for (let i = 0; i < W * H; i++) { sum += tror(i % W, Math.floor(i / W)); if (bort[i]) tO += osedda(i % W, Math.floor(i / W)); }
          return { nara: SIM.prospect(s, 'samla'), del: SIM.naraKvar(s, 'samla'), kvar: SIM.kvarFor(s, p, 'samla'), bast: SIM.bestKnown(s, p, 'samla'), sum, tO, mal: val(b) };
        };
        // vad hen ser där hen står säger inget om snåren hen inte ser
        const ser = ({ s, p }: { s: State; p: Person }) => { SIM.observe(s, p, 'samla', p.x, p.y); const v = p.lardomar![0]!.v; p.lardomar = []; return v; };
        const ororda = by(() => false), tomda = by(i => bort[i]!), a = vet(ororda), b = vet(tomda), dit = b.mal.filter(i => bort[i]).length;
        if (JSON.stringify(a) === JSON.stringify(b) && ser(ororda) === ser(tomda) && dit > 0) lika++;
        // snåren i synhåll plockade: det vet alla
        const runt = by(i => !bort[i]), c = vet(runt); if (a.del !== 0 && a.kvar === 1 && (c.del === 0 ? c.nara === 0 : c.nara <= a.nara)) nara++;
        const langt = c.mal.filter(i => bort[i]), ggr = (i: number) => langt.filter(j => j === i).length, oftast = langt.reduce((x, y) => ggr(y) > ggr(x) ? y : x, langt[0]!), ox = oftast % W, oy = Math.floor(oftast / W);
        const plockat = by(i => !bort[i] || Math.hypot(i % W - ox, Math.floor(i / W) - oy) <= 12), till = (l: number[]) => l.filter(i => areaOf(i % W, Math.floor(i / W)) === areaOf(ox, oy)).length;
        const ovetande = vet(plockat); SIM.observe(plockat.s, plockat.p, 'samla', ox + 0.5, oy + 0.5);
        const varit = vet(plockat); plockat.p.lardomar = plockat.p.lardomar!.map(l => ({ ...l, src: living(plockat.s)[1]!.id, led: 1, c: l.c * 0.8 })); const hort = vet(plockat);
        if (JSON.stringify(ovetande) === JSON.stringify(c) && till(ovetande.mal) > 0 && [varit, hort].every(q => q.bast <= ovetande.bast && q.sum < ovetande.sum && q.tO < ovetande.tO) && till(varit.mal) <= till(ovetande.mal) / 4) sjunker++;
        n++; text.push(`by ${fro}: bästa ${[ovetande, varit, hort].map(q => q.bast.toFixed(2)).join('/')}, dit ${[ovetande, varit, hort].map(q => till(q.mal)).join('/')}`);
      }
      ut.push([`den som inte sett eller hört om de tömda snåren vet och tror samma sak och går dit som i en orörd by (${lika} av ${n} byar)`, lika === n]);
      ut.push([`den som varit där eller hört om det tror mindre om resten, och den som varit där går inte dit igen (${sjunker} av ${n} byar; ovetande/varit där/hört av hundra val: ${text.join('; ')})`, sjunker === n]);
      ut.push([`och när snåren i synhåll från byn är plockade syns det därifrån (${nara} av ${n} byar)`, nara === n]);
    }
    // låg inga saker i synhåll från byn den dagen syns bara att det växer där: värdet nära byn är som i en orörd by för den som inget vet,
    // också när allt bortom synhåll är plockat, lägre för den som själv sett eller hört om nio tömda trakter, och stiger igen när det vuxit
    {
      const kanda = (p: Person, s: State, o: number[], src?: number) => { // det nära byn är värt för den som just sett områdena o, eller hört om dem av src
        p.lardomar = []; for (const a of o) { const q = SIM.areaCenter(a); SIM.observe(s, p, 'samla', q.x, q.y); } if (src !== undefined) p.lardomar = p.lardomar!.map(l => ({ ...l, src, led: 1, c: l.c * 0.8 }));
        return SIM.prospectFor(s, p, 'samla');
      };
      let ratt = 0, n = 0; const text: string[] = [];
      for (let fro = 1; fro <= 60 && n < 3; fro++) {
        const s = byMedMat(fro, 14, 0.5), p = living(s)[0]!, nara = SIM.prospect(s, 'samla'); p.lardomar = [];
        if (SIM.naraKvar(s, 'samla') !== undefined || !(nara > 0) || SIM.bestKnown(s, p, 'samla') > nara / 2) continue; // det nära byn är det bästa hen vet om
        const orord = SIM.prospectFor(s, p, 'samla'), t0 = SIM.cloneState(s), q0 = living(t0)[0]!, omr = Array.from({ length: (W / SIM.AREA) * (H / SIM.AREA) }, (_, a) => a), rika = omr.filter(a => { kanda(q0, t0, [a]); return (q0.lardomar![0]!.g ?? 0) > 0.5; }).slice(0, 9); // i en kopia, för områdets värde sparas en timme
        SIM.takeFrom(s, 'samla', p.x, p.y, 0.01);
        const d = takenOf(s), avst = SIM.bynsAvstand(s); for (const j of SIM.lagrenPa('samla')) if (d[j]) for (let i = 0; i < W * H; i++) if (avst.at(i) > SIM.FANGST.syn) { d[j]![i] = 1; SIM.tagits(s, j, i); }
        const inget = kanda(p, s, []), hort = kanda(p, s, rika, living(s)[1]!.id), sett = kanda(p, s, rika);
        s.now += 3 * SIM.DAY; SIM.growFynd(s, 72, SIM.ageIndex(s)); const sen = SIM.prospectFor(s, p, 'samla') / kanda(p, s, []);
        n++; if (rika.length === 9 && orord === nara && inget === nara && sett < nara / 4 && hort < nara / 4 && sen > sett / inget) ratt++;
        text.push(`by ${fro}: ${[orord, inget, sett, hort].map(v => v.toFixed(2)).join('/')}, tre dygn senare ${(100 * sen).toFixed(0)} % av det värde den som inget vet ger det`);
      }
      ut.push([`låg inga saker i synhåll från byn är det nära byn värt som orört för den som inget vet, och mindre för den som sett eller hört om nio tömda trakter (orört/allt bortom synhåll plockat och inget vet/sett/hört: ${text.join('; ')})`, n === 3 && ratt === n]);
    }
    // 40 väljer samtidigt: flest till samma snår (inom synvidden av varandra), när var och en räknar med dem som redan är på väg och när
    // ingen syns för de andra, som före steget
    {
      const flest = (l: { x: number; y: number }[]) => Math.max(...l.map(a => l.filter(b => Math.hypot(a.x - b.x, a.y - b.y) < SIM.RUNDA.syn).length));
      let med = 0, utan = 0;
      for (const fro of [1, 2, 3, 4]) for (const ser of [true, false]) {
        const s = byMedMat(fro, 40, 0.5), mal: { x: number; y: number }[] = [];
        for (const p of living(s)) {
          const m = SIM.spotFor(s, 'samla', p); mal.push(m);
          if (ser) p.task = { act: 'samla', phase: 'go', tx: m.x, ty: m.y, until: s.now + SIM.HOUR, carry: 0, why: 'prov' } as SIM.Task;
        }
        if (ser) med += flest(mal) / 4; else utan += flest(mal) / 4;
      }
      ut.push([`av 40 som väljer samtidigt går ${med.toFixed(1)} till samma snår, mot ${utan.toFixed(1)} när ingen räknar med de andra`, med <= utan / 2]);
    }
    // 50 invånare: byn plockar det mesta tills förrådet är fullt (steg 16.3.585). Resten tas ur alla lager, så att bären är slut medan byn behöver mat (maten på hälften av
    // bufferten). Hur många strödda bär en mätt by låter ligga mäts inte
    {
      const s = byMedMat(1, 50, 0.5), start = allaSaker(s), hem = foljTurer(s, 2), efter = allaSaker(s);
      barenSlut(s); const a = foljTurer(s, 2), kvar = allaSaker(s);
      const arbeten = new Set(['odla', 'bygga', 'hantverk']); // och allt som är ett arbete med sin egen färdighet (fisket, jakten, veden)
      const annat = Object.entries(a.gor).filter(([k]) => { const d = SIM.ACTS[k as SIM.Act]; return k !== 'samla' && !!d && (!!d.arbete || arbeten.has(d.slag ?? '')); }).sort((x, y) => y[1] - x[1]);
      ut.push([`byn plockar det mesta (${start} från början, ${efter} efter två timmar, ${hem.turMed} turer med något hem), och sedan är sakerna slut (${kvar})`, start > 100 && efter < start / 2 && hem.turMed > 0 && kvar < 20 && a.arbete > 0]);
      ut.push([`då gör folk annat arbete (${annat.slice(0, 5).map(([k, m]) => `${k} ${m.toFixed(0)} min`).join(', ')}), och högst en tiondel av arbetstiden går till turer som slutar tomma (${a.tomt.toFixed(0)} av ${a.arbete.toFixed(0)} min)`, annat.reduce((n, [, m]) => n + m, 0) >= 60 && a.tomt <= a.arbete / 10]);
      // ett dygn senare: det som plockats växer åter i takt med klockan, och maten är på hälften igen
      for (let h = 0; h < 24; h++) { s.now += SIM.HOUR; SIM.growFynd(s, 1, SIM.ageIndex(s)); }
      forradTill(s, 'mat', 0.5); s.arbBehov = undefined; SIM.arbetsTimme(s);
      for (const p of living(s)) { p.task = undefined; Object.assign(p, { hunger: 1, torst: 1, rest: 1, somn: 1, warm: 1, toa: 1, social: 1 }); }
      const nu = allaSaker(s), b = foljTurer(s, 0.5);
      ut.push([`ett dygn senare ligger ${nu} saker där, och de samlar igen (${b.turMed} turer med något hem på en halvtimme)`, nu >= 20 && b.turMed >= 10]);
    }
    return ut;
  },
};

// det tomma berättas (steg 16.3.569): en person får se ett rikt snår och själv plocka ett annat, lika rikt, tomt, eller finna det tomt utan att
// veta något om det. Allt berättas i vanliga samtal (share). Snåret är det lyssnaren oftast går till, så att verkan syns i vart hen går
SCENARIER.tomtprat = {
  text: 'Steg 16.3.569: den som plockat ett snår tomt, eller funnit det tomt, berättar det ungefär lika ofta som om ett rikt snår; lyssnaren minns när det sågs och går dit mer sällan, den som inget hört vet inget, och ett snår som vuxit tillbaka berättas inte som tomt. Det som sågs senast gäller, det hen själv sett eller det hen hör',
  env: { BALANS: 'karta.bredd=240,karta.hojd=240' }, // spelets karta, som bartomt
  kor: () => {
    const slag = SIM.SAMTALSSLAG['berättelse'], N = 1500, lager = SIM.lagrenPa('samla');
    let lika = 0, minns = 0, sallan = 0, ovetande = 0, vuxit = 0, n = 0; const text: string[] = [], textV: string[] = [], textD: string[] = [];
    for (let fro = 1; fro <= 12 && n < 5; fro++) {
      const s = byMedMat(fro, 14, 0.5), [a, b, c] = living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen) as [Person, Person, Person], m = bynsMitt(s), avst = SIM.bynsAvstand(s);
      for (const p of [a, b, c]) Object.assign(p, { x: m.x + 0.5, y: m.y + 0.5, lardomar: [], horTillit: undefined });
      const rel = () => ({ op: 60 }) as never;
      const val = (p: Person) => Array.from({ length: 100 }, (_, k) => { p.rngs = { ...p.rngs, val: Math.imul(k + 1, 0x9e3779b1) | 0 }; const q = SIM.spotFor(s, 'samla', p); return SIM.tileOf(q.x, q.y); });
      const dit = (l: number[], o: number) => l.filter(i => areaOf(i % W, Math.floor(i / W)) === o).length;
      // hur ofta a berättar om vart och ett av snåren på N samtal, varje gång för en som inget vet
      const berattat = (A: number[]) => { const ggr = A.map(() => 0), l0 = structuredClone(a.lardomar!); for (let i = 0; i < N; i++) { b.lardomar = []; a.lardomar = structuredClone(l0); SIM.share(s, a, b, rel(), slag); A.forEach((o, j) => { if (SIM.findL(b, 'samla', o)) ggr[j]!++; }); } a.lardomar = l0; return ggr; };
      // snåret med saker i dag som lyssnaren oftast går till, bortom det som syns från byn och från hen själv, och ett rikt snår långt från det som är värt ungefär lika mycket
      const ggr = new Map<number, number>();
      const finns = SIM.sakerFor(s, 'samla'), saker = Array.from({ length: W * H }, (_, i) => i).filter(i => finns(i) > 0);
      for (const i of val(b)) if (avst.at(i) > SIM.FANGST.syn && saker.some(j => Math.hypot(j % W - i % W, Math.floor(j / W) - Math.floor(i / W)) <= 4) && !SIM.sees(s, b, i % W, Math.floor(i / W))) ggr.set(i, (ggr.get(i) ?? 0) + 1);
      if (!ggr.size) continue; // inga saker låg vid snåren hen väljer den dagen
      const [i0] = [...ggr].sort((x, y) => y[1] - x[1])[0]!, tx = i0 % W, ty = Math.floor(i0 / W), T0 = areaOf(tx, ty);
      const prov = (x: number, y: number) => { a.lardomar = []; SIM.observe(s, a, 'samla', x, y); return a.lardomar[0]!; }, g0 = prov(tx + 0.5, ty + 0.5).g!;
      let rik: { x: number; y: number; d: number } | undefined;
      for (let o = 0; o < (W / SIM.AREA) * (H / SIM.AREA); o++) { const q = SIM.areaCenter(o); if (Math.hypot(q.x - tx, q.y - ty) < 4 * SIM.AREA) continue; const l = prov(q.x, q.y), d = Math.abs(l.v - g0); if (l.v === l.g && (!rik || d < rik.d)) rik = { x: q.x, y: q.y, d }; }
      const R0 = areaOf(rik!.x, rik!.y);
      a.lardomar = []; SIM.observe(s, a, 'samla', tx + 0.5, ty + 0.5); SIM.observe(s, a, 'samla', rik!.x, rik!.y);
      const rikt = structuredClone(SIM.findL(a, 'samla', T0)!);
      // snåret plockas tomt, med trakten runt det
      SIM.takeFrom(s, 'samla', tx + 0.5, ty + 0.5, 0.01);
      const d = takenOf(s); for (let i = 0; i < W * H; i++) if (Math.hypot(i % W - tx, Math.floor(i / W) - ty) <= 14) for (const j of lager) if (d[j]) { d[j]![i] = 1; SIM.tagits(s, j, i); }
      SIM.plockad(s, a, 'samla', tx + 0.5, ty + 0.5);
      const plockat = berattat([T0, R0]); // hen har själv plockat det tomt
      a.lardomar = a.lardomar!.filter(l => l.a !== T0); SIM.observe(s, a, 'samla', tx + 0.5, ty + 0.5);
      const funnet = berattat([T0, R0]), nyhet = !!SIM.findL(a, 'samla', T0)!.ny; // hen fann det tomt och visste inget om det
      const jamn = ([t, r]: number[]) => r! >= 60 && t! > r! * 0.7 && t! < r! * 1.4;
      if (jamn(plockat) && jamn(funnet) && !nyhet) lika++;
      // verkan: c har inget hört, b hör om det en timme senare
      const sett = s.now; s.now += SIM.HOUR;
      b.lardomar = []; const fore = dit(val(b), T0); c.rngs = structuredClone(b.rngs); const cFore = val(c);
      a.lardomar = a.lardomar!.filter(l => l.a === T0);
      for (let i = 0; i < 500 && !SIM.findL(b, 'samla', T0); i++) SIM.share(s, a, b, rel(), slag);
      const lb = SIM.findL(b, 'samla', T0), efter = dit(val(b), T0);
      if (lb && lb.t === sett && lb.src === a.id && lb.led === 1 && lb.v < 0.1 && lb.c < a.lardomar[0]!.c) minns++;
      if (fore > 0 && efter < fore) sallan++;
      if (!c.lardomar!.length && JSON.stringify(val(c)) === JSON.stringify(cFore) && dit(cFore, T0) > 0) ovetande++;
      textD.push(`by ${fro}: ${fore} till ${efter}`);
      // snåret växer tillbaka: a har inte varit där sedan dess, och det rika är det enda som är värt att berätta
      const tom = a.lardomar[0]!; let dygn = 0;
      while (SIM.hoped(s, tom) < 0.95 * tom.g! && dygn < 60) { s.now += SIM.DAY; dygn++; }
      a.lardomar = [tom, { ...rikt, a: R0, c: tom.c, t: s.now }];
      const sen = berattat([T0, R0]);
      SIM.tell(s, a, b, tom, rel()); const hor = SIM.hoped(s, SIM.findL(b, 'samla', T0)!) / tom.g!;
      if (dygn > 0 && sen[1]! >= 60 && sen[0]! < sen[1]! * 0.2 && hor > 0.9) vuxit++;
      n++; text.push(`by ${fro}: ${plockat.join('/')} och ${funnet.join('/')}`); textV.push(`by ${fro}: ${sen.join('/')} efter ${dygn} dygn`);
    }
    // alla slag av fynd: ett tomt jaktområde och fiskevatten väger som ett rikt, och lika mycket som förut när det är rikt
    const s = byMedMat(1, 14, 0.5), [a, b] = living(s) as [Person, Person], h = SIM.HOUR, L = (k: SIM.LKind, v: number, t: number, o: Partial<SIM.Lardom> = {}): SIM.Lardom => ({ k, a: 5, v, g: 1.2, c: 1, t, led: 0, ...o });
    const slagen = (Object.keys(SIM.LARDOMAR) as SIM.LKind[]).filter(k => SIM.LARDOMAR[k].fynd);
    const alla = slagen.every(k => SIM.berattVikt(s, L(k, 0, s.now)) === 1.2 && SIM.berattVikt(s, L(k, 1.2, s.now)) === 1.2 && SIM.berattVikt(s, L(k, 0, s.now - 100 * SIM.DAY)) < 0.2);
    // det som sågs senast gäller, och det berättade med sin säkerhet
    const hor = (egen: SIM.Lardom, hort: SIM.Lardom) => { a.lardomar = [hort]; b.lardomar = [egen]; SIM.tell(s, a, b, hort, { op: 60 } as never); return SIM.findL(b, 'samla', 5)!; };
    const t = s.now, nyEgen = [0.05, 1].map(c => hor(L('samla', 1.2, t - h, { c }), L('samla', 0, t - 3 * h, { ny: t - 3 * h }))), gamEgen = [0.05, 1].map(c => hor(L('samla', 1.2, t - 3 * h, { c }), L('samla', 0, t - h)));
    // och detsamma när lyssnaren inte sett platsen utan hört om den av någon annan (c), åt båda hållen: tomt mot rikt och rikt mot tomt
    const c = living(s)[2]!, hord = (v: number, tt: number, sak: number) => L('samla', v, tt, { c: sak, src: c.id, led: 1 });
    const par = [[0, 1.2], [1.2, 0]].flatMap(([v, w]) => [0.05, 0.5, 1].map(sak => ({ v: v!, w: w!, sak })));
    const nyHord = par.map(({ v, w, sak }) => ({ v, sak, l: hor(hord(v, t - h, sak), L('samla', w, t - 10 * h, { ny: t - 10 * h })) }));
    const gamHord = par.map(({ v, w, sak }) => ({ w, l: hor(hord(v, t - 10 * h, sak), L('samla', w, t - h)) }));
    const igen = [0.05, 0.5].map(sak => ({ sak, l: hor(hord(0, t - h, sak), L('samla', 0, t - h)) }));
    const visa = (l: SIM.Lardom) => `${l.v.toFixed(2)} med säkerheten ${l.c.toFixed(2)}, sett för ${((t - l.t) / h).toFixed(1)} timmar sedan`;
    return [
      [`det tomma snåret berättas ungefär lika ofta som det rika, också när det inte är en nyhet (tomt/rikt på ${N} samtal, när hen själv plockat det och när hen funnit det: ${text.join('; ')})`, n === 5 && lika === n],
      [`lyssnaren minns det som tomt, med tiden det sågs, den som berättade och mindre säkert (${minns} av ${n} byar)`, n === 5 && minns === n],
      [`och går dit mer sällan (av hundra val: ${textD.join('; ')})`, n === 5 && sallan === n],
      [`den som inte hört om det vet inget och går dit som förut (${ovetande} av ${n} byar)`, n === 5 && ovetande === n],
      [`ett snår som vuxit tillbaka berättas inte som tomt (det som var tomt/det rika: ${textV.join('; ')})`, n === 5 && vuxit === n],
      [`det gäller alla slag av fynd (${slagen.join(', ')})`, slagen.length >= 3 && alla],
      ['det hen själv sett senare gäller före det hen hör, hur säker hen än är', nyEgen.every(l => l.v === 1.2 && l.t === t - h && l.src === undefined && l.ny === undefined)],
      ['det hen hör som är nyare än det hen själv sett gäller, med sin säkerhet', gamEgen.every(l => l.v === 0 && l.t === t - h && l.src === a.id && l.led === 1 && l.c < 0.85)],
      [`det hen hört som är nyare gäller före en äldre berättelse, åt båda hållen (hört tomt, hör rikt: ${visa(nyHord[1]!.l)}; hört rikt, hör tomt: ${visa(nyHord[4]!.l)})`, nyHord.every(({ v, sak, l }) => l.v === v && l.t === t - h && l.c === sak && l.g === 1.2 && l.src === c.id && l.led === 1 && l.ny === undefined)],
      [`och det hen hör som är nyare ersätter det hen hört förut, med sin säkerhet och den som berättade (hört tomt, hör rikt: ${visa(gamHord[1]!.l)}; hört rikt, hör tomt: ${visa(gamHord[4]!.l)})`, gamHord.every(({ w, l }) => (w ? l.v > 0.8 : l.v === 0) && l.t === t - h && l.src === a.id && l.led === 1 && l.c === gamHord[0]!.l.c && l.c > 0.2 && l.c < 0.85)],
      ['samma iakttagelse hörd igen gör det hen hört säkrare, med samma tid', igen.every(({ sak, l }) => l.v === 0 && l.t === t - h && l.c > sak)],
    ];
  },
};

// flera byar, var och en i en egen process (bymat.ts), för en enda by skiljer upp till en tredjedel åt endera hållet
// maten i byar med 14 invånare efter sju timmar (dygn den räcker), mätt med bymat.ts på koden före steget (frö: dygn)
const MAT_FORE: Record<number, number> = { 1: 12.21, 2: 15.97, 3: 18.37, 4: 16.68, 5: 18.26, 6: 16.30, 7: 17.28, 8: 18.24, 9: 16.34, 10: 16.42, 11: 15.67, 12: 12.34, 13: 18.02, 14: 15.74, 15: 16.68, 16: 14.54 };
SCENARIER.bartombyar = {
  text: 'Steg 16.3.539: på spelets karta går i byar med 50 invånare högst en tiondel av arbetstiden till tomma turer när färre än 20 saker ligger kvar, och byar med 14 invånare har inte mindre mat efter sju timmar än före steget (högst en tiondel)',
  env: { BALANS: 'karta.bredd=240,karta.hojd=240' }, lang: true,
  kor: async () => {
    const { korJson, pool } = await import('../pool');
    const liten = Object.keys(MAT_FORE).map(Number), stor = [1, 2, 3, 4], jobb = [...stor.map(f => [50, f]), ...liten.map(f => [14, f])];
    const svar: Record<string, { mat: number; tomt: number; arbete: number }> = {};
    await pool(jobb.map(([antal, fro]) => async () => { svar[`${antal} ${fro}`] = await korJson('bymat.ts', [String(antal), String(fro)], `byn med ${antal} invånare (frö ${fro})`); }), 4);
    const S = stor.map(f => svar[`50 ${f}`]), L = liten.map(f => ({ f, nu: svar[`14 ${f}`].mat })), summa = (l: number[]) => l.reduce((a, n) => a + n, 0);
    const tomt = summa(S.map(q => q.tomt)), arbete = summa(S.map(q => q.arbete)), nu = summa(L.map(q => q.nu)), fore = summa(L.map(q => MAT_FORE[q.f]!));
    return [
      [`50 invånare: ${(100 * tomt / Math.max(1, arbete)).toFixed(1)} % av arbetstiden går till tomma turer när färre än 20 saker ligger kvar (${S.map(q => (100 * q.tomt / Math.max(1, q.arbete)).toFixed(1)).join(', ')})`, S.every(q => q.arbete > 0) && tomt <= arbete / 10],
      [`14 invånare: maten räcker ${(nu / liten.length).toFixed(1)} dygn efter sju timmar, mot ${(fore / liten.length).toFixed(1)} före steget (${L.map(q => `by ${q.f}: ${q.nu.toFixed(1)} mot ${MAT_FORE[q.f]!.toFixed(1)}`).join(', ')})`, nu >= fore * 0.9],
    ];
  },
};
