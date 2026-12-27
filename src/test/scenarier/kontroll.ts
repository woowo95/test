import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
// Scenarier. Kontroller av hela spelet: gränssnittet läser utan att ändra, ikoner, vakter och det som aldrig händer.
import { Person, createState, roomAt, step, living, serializeParts, serialize, isLight, ageOf, TEKNIK, FYND, FYND_IDS, GRUPPER, DJUR, tingOf, SEC, HOUR, MATERIAL, ACTS, SAKER, slagIkon } from '../../sim';
import * as SIM from '../../sim';
import { hasIcon, PAL } from '../../ikoner';
import { FARGER, MORKARE, PALETT, iPaletten, kornPa, rasterSteg } from '../../palett';
import { BEAT, START, halTidVid } from '../kor';
import { KARNA } from '../../portrattkarna';
import { KARTBILDER, SYMNAMN } from '../../kartbilder';
import { symDelar, symUtan } from '../../ui/symboler';
import { anvandsKant, skaffasKant } from '../../ui/skaffas';
import * as fs from 'fs';
import * as path from 'path';
import { ANSIKTSORD, drag, glomArv, skapad, skonNiva } from '../../ui/utseende';
import { Koll, kor, klockan, uiLas, fragaByn, byggare, testBy, SCENARIER, utanWebblasare, utanFarder } from './hjalp';
import { setByn, ui } from '../../ui/lage';
import { hallIhopText } from '../../ui/radbryt';
import { sak as sakFlik } from '../../ui/flikar/sak';
import { station as stationFlik } from '../../ui/flikar/station';
import { hus as husFlik } from '../../ui/flikar/hus';
import { lager as lagerFlik } from '../../ui/flikar/lager';
import { falt as faltFlik } from '../../ui/flikar/falt';
import { sjo as sjoFlik } from '../../ui/flikar/sjo';
import { person as personFlik } from '../../ui/flikar/person';
import { eld } from '../../ui/flikar/eld';
import { forrad } from '../../ui/flikar/forrad';
import { grannar } from '../../ui/flikar/grannar';
import { kronika } from '../../ui/flikar/kronika';
import { religion } from '../../ui/flikar/religion';
import { seder } from '../../ui/flikar/seder';
import { styre } from '../../ui/flikar/styre';
import { tal } from '../../ui/flikar/tal';
import { teknik, tekInfo } from '../../ui/flikar/teknik';
import { lagstBehov, hjalpKlick, stangAllaHjalp } from '../../ui/hjalp';
import { tipHtml, tipPlats } from '../../ui/portrattip';
import { byarHtml } from '../../ui/byar';
import { RADBRYT, RADBRYT_MATA, RadLarm } from '../radbryt';

// alla rutor och flikar i en testby, ritade som text: de som visar "//" (en kodkommentar som hamnat i en textmall)
function kodIRutorna() {
  const s = SIM.cloneState(testBy(30)); utanWebblasare(); setByn(s); // en by efter 30 dygn har stationer, fält och många saker att läsa
  const fel: string[] = [], iHuvudet: string[] = []; let n = 0, huvuden = 0;
  // huvudet i en ruta (.phead) håller bara symbolen, rubriken och ?-knappen, och styckena står under det i hela rutans bredd (steg 16.3.69).
  // Personrutan har ett eget huvud med porträttet och fakta bredvid (.phuvud) och räknas inte här
  const las = (namn: string, html: () => string, huvud = true) => {
    n++; const h = html();
    if (/(^|[^:])\/\/\s/.test(h)) fel.push(namn);
    if (huvud) for (const m of h.matchAll(/<div class="phead[^"]*"/g)) {
      let d = 0, j = m.index!;
      for (const x of h.slice(j).matchAll(/<(\/?)div\b[^>]*>/g)) { d += x[1] ? -1 : 1; if (!d) { j += x.index! + x[0].length; break; } }
      huvuden++; if (/<p[\s>]/.test(h.slice(m.index!, j))) iHuvudet.push(namn);
    }
  };
  for (const [namn, f] of Object.entries({ eld, forrad, grannar, kronika, religion, seder, styre, tal, teknik })) las(namn, () => f.html!());
  for (const st of SIM.stationerOf(s)) { ui.stationId = st.id; las(`station ${st.k}`, () => stationFlik.html!()); }
  for (const h of SIM.housesOf(s)) { ui.husId = h.id; las(`hus ${h.id}`, () => husFlik.html!()); }
  SIM.zonesOf(s).forEach((z, i) => { ui.lagerNr = i; las(`lager ${z.namn ?? i}`, () => lagerFlik.html!()); });
  for (const f of s.falt ?? []) for (const k of [-1, 0, f.n - 1]) { ui.faltId = f.id; ui.faltRuta = k; las(`fält ${f.id}${k < 0 ? '' : ` ruta ${k}`}`, () => faltFlik.html!()); }
  SIM.sjoarna(s.seed).rutor.forEach((_, i) => { ui.sjoNr = i; las(`sjö ${i}`, () => sjoFlik.html!()); });
  ui.sak = 'tornado'; las('tornadon', () => sakFlik.html!());
  for (const tg of tingOf(s).slice(0, 60)) { ui.sak = `t:${tg.id}`; las(`sak ${tg.k}`, () => sakFlik.html!()); }
  for (const p of living(s)) { ui.selected = p.id; las(`person ${p.name}`, () => personFlik.html!(), false); }
  return { n, fel: [...new Set(fel)], huvuden, iHuvudet: [...new Set(iHuvudet)] };
}
// förrådslistan slutar ovanför porträttraden (steg 16.3.63): mallens stilmall läses som webbläsaren läser den, med de regler som
// gäller på en skärm av en viss bredd och med mus eller finger, och en lång lista får den största höjd som reglerna tillåter.
// Listans nederkant jämförs med porträttradens överkant för porträttrader av olika höjd (--portHojd sätts av ui/portratt.ts)
type CssRegel = { media: string; sel: string[]; dekl: Record<string, string> };
function cssRegler(mall: string): CssRegel[] {
  const stil = mall.slice(mall.indexOf('<style>') + 7, mall.indexOf('</style>')).replace(/\/\*[\s\S]*?\*\//g, '');
  const ut: CssRegel[] = [];
  const las = (fran: number, till: number, media: string) => {
    let i = fran;
    while (i < till) {
      const o = stil.indexOf('{', i); if (o < 0 || o >= till) return;
      const huvud = stil.slice(i, o).trim();
      let d = 1, j = o + 1; while (d && j < till) { if (stil[j] === '{') d++; else if (stil[j] === '}') d--; j++; }
      if (huvud.startsWith('@media')) las(o + 1, j - 1, huvud.slice(6).trim());
      else if (!huvud.startsWith('@')) {
        const dekl: Record<string, string> = {};
        for (const del of stil.slice(o + 1, j - 1).split(';')) { const k = del.indexOf(':'); if (k > 0) dekl[del.slice(0, k).trim()] = del.slice(k + 1).trim(); }
        ut.push({ media, sel: huvud.split(',').map(x => x.trim()), dekl });
      }
      i = j;
    }
  };
  las(0, stil.length, '');
  return ut;
}
type Skarm = { namn: string; bredd: number; hojd: number; finger: boolean };
function mediaGaller(media: string, sk: Skarm) {
  if (!media) return true;
  return media.split(/\s+and\s+/).every(v => {
    const m = /^\(([\w-]+):\s*([^)]+)\)$/.exec(v.trim()); if (!m) return false;
    if (m[1] === 'pointer') return (m[2].trim() === 'coarse') === sk.finger;
    if (m[1] === 'max-width') return sk.bredd <= parseFloat(m[2]);
    if (m[1] === 'min-width') return sk.bredd >= parseFloat(m[2]);
    return false;
  });
}
function forradOvanforPortratten() {
  const regler = cssRegler(readFileSync(new URL('../../template.html', import.meta.url), 'utf8'));
  const varde = (sel: string, prop: string, sk: Skarm) => {
    let v: string | undefined; for (const r of regler) if (r.sel.includes(sel) && prop in r.dekl && mediaGaller(r.media, sk)) v = r.dekl[prop]; return v;
  };
  // ett tal i punkter ur ett värde: var() slås upp på elementet och dess föräldrar, 100 % är kartans höjd
  const tal = (uttr: string, sel: string, sk: Skarm, portHojd: number, H: number): number => {
    let x = uttr;
    for (let n = 0; n < 10 && x.includes('var('); n++) x = x.replace(/var\((--[\w-]+)(?:,\s*([^()]*))?\)/g, (_, namn: string, fb?: string) => {
      if (namn === '--portHojd') return `${portHojd}px`;
      for (const s2 of [sel, '.mapwrap', 'body', ':root']) { const v = varde(s2, namn, sk); if (v !== undefined) return v; }
      return fb ?? '0px';
    });
    x = x.replace(/calc\(/g, '(').replace(/100%/g, `${H}`).replace(/(\d+(\.\d+)?)px/g, '$1');
    if (!/^[\d\s.+\-*/()]+$/.test(x)) return NaN;
    return Function(`return (${x});`)() as number;
  };
  const SKARMAR: Skarm[] = [
    { namn: 'datorn', bredd: 1400, hojd: 800, finger: false },
    { namn: 'datorn, låg skärm', bredd: 1200, hojd: 520, finger: false },
    { namn: 'plattan med fingret', bredd: 1024, hojd: 700, finger: true },
    { namn: 'mobilen', bredd: 400, hojd: 640, finger: true },
  ];
  const fall: { namn: string; ok: boolean; text: string }[] = [];
  for (const sk of SKARMAR) {
    if (varde('.owned', 'display', sk) === 'none') { fall.push({ namn: sk.namn, ok: true, text: `${sk.namn}: listan visas inte` }); continue; }
    for (const ph of [96, 150, 220]) {
      const H = sk.hojd - 60; // kartan under sidhuvudet
      const topp = tal(varde('.owned', 'top', sk) ?? '0px', '.owned', sk, ph, H), maxH = tal(varde('.owned', 'max-height', sk) ?? 'none', '.owned', sk, ph, H);
      const pad = (varde('.owned', 'padding', sk) ?? '0px').split(/\s+/).map(v => parseFloat(v) || 0), padY = pad[0] + (pad[2] ?? pad[0]);
      const yttre = maxH + (varde('.owned', 'box-sizing', sk) === 'border-box' ? 0 : padY); // en lång lista får den största höjden
      const under = tal(varde('.ports', 'bottom', sk) ?? '0px', '.ports', sk, ph, H), radensTopp = H - under - ph;
      const nederkant = topp + yttre;
      fall.push({ namn: `${sk.namn} rad ${ph}`, ok: Number.isFinite(nederkant) && nederkant <= radensTopp, text: `${sk.namn}, porträttraden ${ph} punkter: listan slutar ${Math.round(nederkant)}, raden börjar ${Math.round(radensTopp)}` });
    }
  }
  return fall;
}
// en ruta (.panel.ruta) ritas med spelets stilmall i en webbläsare så bred som fönstret är, och värdena i .kv-listan som
// börjar med texterna mäts: raderna är värdets höjd delad med radhöjden (en rad i en lista, dd > div, mäts för sig).
// Rutans bredd och luften bredvid den (fönstret minus runstenarna, --stenar, minus rutan) mäts också: placeraRuta i
// ui/panel.ts lägger rutan med 8 punkter till vänster och 8 till runstenarna, så den ryms när luften är minst 16
type Ritad = { bredd: number; luft: number; varden: { rader: number; text: string }[] };
// html ritas i en ruta (.panel.ruta) med spelets stilmall i en webbläsare så bred som fönstret, och kod körs på sidan
async function iWebblasaren<T>(html: string, css: string, fonster: number, kod: string): Promise<T> {
  const stil = [...css.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
  const typsnitt = /<link rel="stylesheet" href="([^"]+)">/.exec(css)?.[1];
  const { chromium } = await import('playwright');
  const b = await chromium.launch(process.env.CLAUDE_CODE_REMOTE && fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  try {
    const pg = await b.newPage({ viewport: { width: fonster, height: 800 } });
    await pg.setContent(`<!doctype html><html><head><meta charset="utf-8">${typsnitt ? `<link rel="stylesheet" href="${typsnitt}">` : ''}<style>${stil}</style></head><body><div class="panel ruta" style="top:0;left:0"><div class="panelkropp">${html}</div></div></body></html>`, { waitUntil: 'load', timeout: 15000 }).catch(() => undefined);
    await pg.evaluate('document.fonts && document.fonts.ready');
    return await pg.evaluate(kod) as T;
  } finally { await b.close(); }
}
async function ritaRuta(html: string, borjar: string[], css: string, fonster = 1400): Promise<Ritad> {
  return iWebblasaren<Ritad>(html, css, fonster, `(() => {
      const ruta = document.querySelector('.panel.ruta'), stenar = parseFloat(getComputedStyle(document.body).getPropertyValue('--stenar')) || 0;
      const varden = ${JSON.stringify(borjar)}.map(t => {
        const el = [...document.querySelectorAll('.kv dd > div'), ...document.querySelectorAll('.kv dd')].find(d => (d.textContent || '').trim().startsWith(t));
        if (!el) return { rader: 0, text: '' };
        const lh = parseFloat(getComputedStyle(el).lineHeight) || 21;
        return { rader: Math.round(el.getBoundingClientRect().height / lh), text: (el.textContent || '').replace(/\\s+/g, ' ').trim() };
      });
      return { bredd: ruta.offsetWidth, luft: innerWidth - stenar - ruta.getBoundingClientRect().right, varden };
    })()`);
}
const kvRader = async (html: string, borjar: string, css: string) => (await ritaRuta(html, [borjar], css)).varden[0];
const MALLEN = () => readFileSync(new URL('../../template.html', import.meta.url), 'utf8');
// värdet i en .kv-lista är vanlig text (steg 16.3.66): i rutan för en benflöjt har värdet Görs av högst tre rader
export async function gorsAvRader(css = MALLEN()) {
  const s = createState(3, START); utanWebblasare(); setByn(s);
  const p0 = living(s)[0], fl = SIM.newTing(s, 'benflojt', 0, p0.id); fl.hos = p0.id; ui.sak = `t:${fl.id}`;
  return kvRader(sakFlik.html!(), 'Görs av', css);
}
// etikettkolumnen är så bred som den längsta etiketten, högst 100 punkter (steg 16.3.67): i rutan för en halmbädd, där
// etiketten är tillbehörets symbol, står "Fjäderkudde, saknas" på en rad
export async function kuddeRader(css = MALLEN()) {
  const s = createState(3, START); utanWebblasare(); setByn(s);
  const z0 = SIM.zonesOf(s)[0], st: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'halmbadd', x: z0.x, y: z0.y, kvar: 0 };
  (s.stationer ??= []).push(st); SIM.touch(s); ui.stationId = st.id;
  return kvRader(stationFlik.html!(), 'Fjäderkudde', css);
}
// de som funderar på en teknik (steg 16.3.70): i teknikens ruta har varje persons namn, stapel och procent samma överkant
// i rutnätet, också när någon har "lärling hos …" eller "halvminne" under stapeln. Rutan ritas för en teknik som ingen kan, där tre
// funderar: en lärling, en med halvminne och en utan något under
export async function tankRader(css = MALLEN()) {
  const s = createState(3, START); utanWebblasare(); setByn(s);
  const ppl = living(s), t = TEKNIK.find(x => !ppl.some(p => (p.tek?.[x.id] ?? 0) >= 1))!;
  const [a, b, c, mastare] = ppl;
  a.tek = { ...a.tek, [t.id]: 0.6 }; a.lar = { av: mastare.id, tek: t.id };
  b.tek = { ...b.tek, [t.id]: 0.4 }; b.halvminne = [t.id];
  c.tek = { ...c.tek, [t.id]: 0.2 }; delete c.lar; c.halvminne = undefined;
  const html = tekInfo(ppl, t.id);
  const rader = await iWebblasaren<{ namn: string; toppar: number[]; under: number | null }[]>(html, css, 1400, `(() => {
    const kids = [...document.querySelectorAll('.tinfo .tank > *')], ut = [];
    kids.forEach((k, i) => {
      if (!k.classList.contains('plink')) return;
      const delar = [k, kids[i + 1], kids[i + 2]], under = kids[i + 3] && kids[i + 3].matches('small.muted') ? kids[i + 3] : null;
      ut.push({ namn: k.textContent, toppar: delar.map(d => { if (!d) return -1; const r = d.getBoundingClientRect(); return Math.round(r.top); }),
        under: !under ? null : under.getBoundingClientRect().top < kids[i + 1].getBoundingClientRect().bottom ? -1 : Math.round(under.getBoundingClientRect().left - kids[i + 1].getBoundingClientRect().left) });
    });
    return ut;
  })()`);
  return { rader, medUnder: [a, b].map(p => p.name) };
}
// rutan från kartan är 360 punkter bred på datorn (steg 16.3.68): i rutan för en sten står Skaffas och Bygger på färre rader
// än i en ruta på 300 punkter, och i mobilen (390 punkter) ryms rutan bredvid runstenarna
export async function stenRutan(css = MALLEN()) {
  const s = createState(3, START); utanWebblasare(); setByn(s);
  const p0 = living(s)[0], tg = SIM.newTing(s, 'sten', 0, p0.id); tg.hos = p0.id; ui.sak = `t:${tg.id}`;
  const html = sakFlik.html!(), varden = ['Hittas när man samlar', 'Bygger'];
  return { dator: await ritaRuta(html, varden, css), smal: await ritaRuta(html, varden, css.replace(/(\.panel\.ruta \{[^}]*?)width: \d+px/, '$1width: 300px')), mobil: await ritaRuta(html, varden, css, 390) };
}
// Styre-fliken får plats (steg 12.1.26): varje rad i ledarlistan har lika många delar som listan har kolumner, så att ingen del
// hamnar på en egen rad utanför rutan, ingen text i den klipps, och rutorna står i en kolumn på en smal skärm
function styretFarPlats() {
  const s = SIM.cloneState(testBy(1, b => !!SIM.ledareOf(b))); utanWebblasare(); setByn(s); // en testby med en ledare: listan finns bara då
  const css = readFileSync(new URL('../../template.html', import.meta.url), 'utf8');
  const kol = /\.rels\.ledarlista \{ grid-template-columns: ([^;]+);/.exec(css)?.[1].trim().split(/\s+(?![^(]*\))/).length ?? 0;
  const smal = /@media \(max-width: \d+px\) \{ \.rutor \{ grid-template-columns: minmax\(0, 1fr\); \}/.test(css);
  const klipps = /\.rels\.ledarlista[^{]*\{[^}]*(nowrap|ellipsis)/.test(css);
  ui.styreDel = 'styre'; const html = styre.html!();
  const lista = /<ul class="rels ledarlista">([\s\S]*?)<\/ul>/.exec(html)?.[1] ?? '';
  const rader = [...lista.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m => {
    let d = 0, n = 0; for (const x of m[1].matchAll(/<(\/?)(\w+)[^>]*?(\/?)>/g)) { if (x[1]) d--; else if (!x[3] && !/^(img|br)$/.test(x[2])) { if (d === 0) n++; d++; } else if (d === 0) n++; } return n;
  });
  return { ledare: !!SIM.ledareOf(s), kol, rader, smal, klipps };
}

SCENARIER['ui-ren'] = {
  lang: true,
  text: 'Gränssnittet ändrar inte byn: två likadana byar i takt, den ena läser som gränssnittet varannan halvtimme, och sparfilerna blir lika',
  kor: async () => {
    const a = createState(21, START), b = createState(21, START), DYGN = 3;
    let lika = -1, n = 0, andrat = 0;
    for (let i = 0; i < DYGN * 24 * 12; i++) {
      step(a, BEAT); step(b, BEAT);
      // sparfilen före och efter läsningarna visar om gränssnittet skrev något i byn. Båda sparas lika ofta: sparningen
      // skriver kartorna i sparfilen (s.mark, s.skog, s.fynd), och då ändras ordningen i texten
      if (i % 6 === 5) {
        const fore = serialize(a);
        uiLas(a, a.now - 200 * SEC); fragaByn(a); n++; // och det ett mätskript frågar (steg 16.3.492)
        if (serialize(a) !== fore) andrat++;
        serializeParts(a); serializeParts(b);
      }
      if (i % (24 * 12) === 24 * 12 - 1 && lika < 0 && serialize(a) !== serialize(b)) lika = (i + 1) / (24 * 12);
    }
    const sa = serialize(a), sb = serialize(b);
    let d = 0; while (d < sa.length && sa[d] === sb[d]) d++;
    // ingen ruta eller flik visar kod (steg 12.1.12): varje station, hus, lager, fält, ting och person i en testby, och flikarna
    const kod = kodIRutorna(), st = styretFarPlats(), forr = forradOvanforPortratten(), gors = await gorsAvRader(), kudde = await kuddeRader(), tank = await tankRader();
    // talet och ordet samtal står ihop som de andra enheterna (steg 16.3.73), men "samtalet" är inget mått
    const sam = [...hallIhopText('12 samtal, 3 samtalet')].map(c => c === '\u00a0' ? '_' : c).join('');
    return [
      [`"12 samtal" står ihop med ett hårt mellanslag, "3 samtalet" bryts som förut (steg 16.3.73): ${sam}`, sam === '12_samtal, 3 samtalet'],
      [`i teknikens ruta har varje persons namn, stapel och procent samma överkant, och lärling eller halvminne står under stapeln (steg 16.3.70): ${tank.rader.map(r => `${r.namn} ${r.toppar.join('/')}${r.under === -1 ? ' (texten under står inte under stapeln)' : r.under !== null ? ` (texten under ${r.under} punkter från stapelns vänsterkant)` : ''}`).join('; ') || 'inga rader'}`,
        tank.rader.length === 3 && tank.rader.every(r => r.toppar.every(y => y === r.toppar[0]) && (tank.medUnder.includes(r.namn) ? r.under === 0 : r.under === null))],
      [`i rutan för en halmbädd står "${kudde.text}" på ${kudde.rader} rad${kudde.rader === 1 ? '' : 'er'}, en rad (steg 16.3.67: etikettkolumnen är så bred som etiketten)`, kudde.rader === 1 && kudde.text === 'Fjäderkudde, saknas'],
      [`värdet Görs av i rutan för en benflöjt står på ${gors.rader} rader, högst tre (steg 16.3.66): "${gors.text}"`, gors.rader >= 1 && gors.rader <= 3],
      [`förrådslistan slutar ovanför porträttraden med en lång lista (steg 16.3.63): ${forr.map(f => f.text).join('; ')}`, forr.length > 6 && forr.every(f => f.ok)],
      [`Styre-fliken får plats (steg 12.1.26): ledarlistan har ${st.kol} kolumner och raderna ${st.rader.join(', ') || 'inga'} delar${st.klipps ? ', texten klipps' : ''}; rutorna i en kolumn på en smal skärm: ${st.smal ? 'ja' : 'nej'}`, st.ledare && st.kol === 3 && st.rader.length > 0 && st.rader.every(n => n === st.kol) && !st.klipps && st.smal],
      [`i ${kod.huvuden} rutors huvud (.phead) står inga stycken, de står under huvudet i hela rutans bredd (steg 16.3.69)${kod.iHuvudet.length ? `; stycken i huvudet: ${kod.iHuvudet.slice(0, 8).join(', ')}` : ''}`, kod.huvuden > 50 && !kod.iHuvudet.length],
      [`ingen ruta eller flik visar en kodkommentar (${kod.n} rutor${kod.fel.length ? `; "//" i: ${kod.fel.slice(0, 6).join(', ')}` : ''})`, kod.n > 50 && !kod.fel.length],
      [`gränssnittet läste ${n} gånger under ${DYGN} dygn (${DYGN} år i spelet), med ${living(a).length} invånare`, n > 100],
      [`läsningarna skrev inget i byn (${andrat} av ${n} gånger ändrades sparfilen)`, andrat === 0],
      [sa === sb ? 'sparfilerna är lika tecken för tecken' : `sparfilerna skiljer sig${lika > 0 ? ` redan efter ${lika} dygn` : ''}, första skillnaden: …${sa.slice(Math.max(0, d - 60), d + 40)}… mot …${sb.slice(Math.max(0, d - 60), d + 40)}…`, sa === sb],
    ];
  },
};

// Den som frågar om byn ändrar den inte (steg 16.3.492, Klockan och slagen): byn räknas av klockan, och ingen fråga avgör när
const SLAG = 2; // sekunder, ett vanligt slag (KLOCKA.slag)
SCENARIER.fraganlaser = {
  lang: true,
  text: 'Steg 16.3.492: den som frågar om byn ändrar den inte. Två likadana byar i takt i tre dygn (tre år i spelet) där det byggs: i den ena frågas varje timme, mitt i timmen och direkt efter varje färdigt bygge värdet av alla projekt, matens och vedens dygn, buffertarna och det panelerna läser. Ingen fråga ändrar sparfilen, och byarna är lika tecken för tecken efteråt. Det gäller också den som flyttade in mitt i timmen: vad hen saknar räknas av den som frågar, men sparas av klockan när nästa timme börjar. Den som frågar efter ett bygge får bristen som den är då, och klockan sparar den i nästa slag',
  kor: async () => {
    const DYGN = 3, rader: [string, boolean][] = [], TIM = 3600 / SLAG;
    // en by som kan bygga och har virke, så att det byggs hela tiden. Den stegas ett slag i taget, så att frågan kommer i samma stund som bygget är färdigt
    const ny = () => { const s = createState(21, START); byggare(s); SIM.setStock(s, { ved: 40, virke: 60, grenar: 60, torrgras: 60, sten: 30, flinta: 10, yxa: 3 }); return s; };
    const a = ny(), b = ny(), klart = () => SIM.bitsOf(a).filter(q => q.b >= 1).length + SIM.stationerOf(a).filter(SIM.isKlar).length;
    let n = 0, andrat = 0, byggen = 0, fore0 = 0, olikEfter = -1, forra = a.byggV ?? 0, k0 = klart();
    const fraga = () => { const fore = serialize(a); fragaByn(a); uiLas(a, a.now - 200 * SEC); n++; if (serialize(a) !== fore) andrat++; serialize(b); }; // båda sparas lika ofta (som i ui-ren)
    for (let i = 1; i <= DYGN * 24 * TIM; i++) {
      step(a, SLAG); step(b, SLAG);
      const v = a.byggV ?? 0;
      if (v !== forra) { const k = klart(); if (k > k0) { byggen++; if (a.arbBehov && a.arbBehov.bv !== v) fore0++; fraga(); } forra = v; k0 = k; }
      if (i % TIM === TIM / 2) fraga(); // mitt i timmen: det som sparas för timmen räknades vid dess början
      if (i % TIM === 0 && olikEfter < 0 && serialize(a) !== serialize(b)) olikEfter = i / TIM;
    }
    const sa = serialize(a), sb = serialize(b);
    let d = 0; while (d < sa.length && sa[d] === sb[d]) d++;
    rader.push(
      [`byn frågades ${n} gånger, varav ${byggen} direkt efter ett färdigt bygge och ${fore0} av dem innan klockan räknat om bristen`, byggen > 20 && fore0 > 5 && n >= DYGN * 24 + byggen],
      [`ingen fråga ändrade sparfilen (${andrat} av ${n})`, andrat === 0],
      [sa === sb ? `byarna är lika tecken för tecken efter ${DYGN} dygn (${DYGN} år i spelet)` : `byarna skiljer sig${olikEfter > 0 ? ` efter ${olikEfter} timmar` : ''}: …${sa.slice(Math.max(0, d - 60), d + 40)}… mot …${sb.slice(Math.max(0, d - 60), d + 40)}…`, sa === sb],
    );
    // en vuxen flyttar in mitt i timmen i två likadana byar. Klockan har inte räknat vad hen saknar än: den som frågar får det för läget nu,
    // inget sparas, och klockan sparar det när nästa timme börjar
    {
      const x = SIM.cloneState(testBy(1)), y = SIM.cloneState(testBy(1)), tim = () => Math.floor(x.now / HOUR), t0 = tim();
      while (tim() === t0 || x.now % HOUR < HOUR / 2) { step(x, SLAG); step(y, SLAG); }
      const [nx, ny] = [x, y].map(s => SIM.simulera(() => SIM.immigrate(s, true))!);
      const lika0 = serialize(x) === serialize(y) && !nx.bruk && !ny.bruk, fore = serialize(x), sum = SIM.saknarNu(x, nx).length; SIM.handelslust(x); fragaByn(x);
      const efter = serialize(x); serialize(y);
      const nasta = tim() + 1, sparad = !!nx.bruk;
      while (x.now + SLAG * SEC < nasta * HOUR) { step(x, SLAG); step(y, SLAG); }
      const lika1 = serialize(x) === serialize(y);
      while (tim() < nasta || x.now % HOUR < 60 * SEC) { step(x, SLAG); step(y, SLAG); }
      rader.push(
        [`en vuxen (${nx.name}) flyttade in mitt i timmen i två likadana byar, och klockan har inte räknat vad hen saknar`, lika0 && ageOf(nx, x.now) >= SIM.ALDER.vuxen],
        [`den som frågar vad hen saknar (${sum} saker) och vad en marknad vore värd ändrar inte sparfilen`, efter === fore && !sparad],
        ['byarna är lika tecken för tecken i slutet av timmen', lika1],
        ['klockan räknar vad hen saknar när nästa timme börjar, och byarna är lika', nx.bruk?.t === nasta && serialize(x) === serialize(y)],
      );
    }
    // en station byn saknar står färdig mitt i timmen. Den som frågar ser det genast, inget sparas, och klockan sparar det i nästa slag
    const s = SIM.cloneState(testBy(1)); step(s, 60);
    const saknas = Object.keys(SIM.STATIONER).filter(k => SIM.PROJEKT[k] && SIM.bristNu(s, k) > 0), prov = saknas.flatMap(k => {
      const t = SIM.cloneState(s), forut = SIM.bristNu(t, k), at = SIM.stationSite(t, k, living(t)[0]);
      if (!at) return [];
      (t.stationer ??= []).push({ id: 90000, k, x: at.x, y: at.y, c: 1, kvar: 0, ...(at.rot ? { rot: 1 } : {}), ...(roomAt(t, at.x, at.y) ? { inne: 1 } : {}) } as SIM.Station); SIM.touch(t);
      const sparad = JSON.stringify(t.arbBehov), nu = SIM.bristNu(t, k), rord = JSON.stringify(t.arbBehov) !== sparad;
      step(t, SLAG);
      return [{ k, forut, nu, rord, efter: t.arbBehov!.brist![k] ?? 0, ikapp: t.arbBehov!.bv === (t.byggV ?? 0) }];
    });
    const mindre = prov.filter(r => r.nu < r.forut);
    rader.push(
      [`när en station byn saknar står färdig ser den som frågar det samma stund: ${mindre.map(r => `${r.k} ${r.forut} → ${r.nu}`).join(', ') || 'ingen'} (av ${prov.map(r => r.k).join(', ')})`, mindre.length > 0],
      ['frågan sparar inget i byns behov', prov.length > 0 && prov.every(r => !r.rord)],
      [`klockan sparar den nya bristen i nästa slag (${mindre.map(r => `${r.k} ${r.efter}`).join(', ')})`, mindre.length > 0 && mindre.every(r => r.efter < r.forut && r.ikapp)],
    );
    return rader;
  },
};

// rutan från kartan är 360 punkter bred på datorn (steg 16.3.68): långa värden bryts på färre rader, och i mobilen ryms rutan
SCENARIER.rutbredd = {
  text: 'Rutan från kartan är 360 punkter bred på datorn, så att långa värden i en sak inte bryts ord för ord, och ryms i mobilen',
  kor: async () => {
    const { dator, smal, mobil } = await stenRutan();
    const rader = (r: Ritad) => r.varden.map(v => v.rader).join(' och ');
    const farre = dator.varden.every((v, i) => v.rader > 0 && v.rader < smal.varden[i].rader);
    return [
      [`rutan är ${dator.bredd} punkter bred på datorn`, dator.bredd === 360],
      [`i rutan för en sten står Skaffas och Bygger på ${rader(dator)} rader (${rader(smal)} i en ruta på 300 punkter): "${dator.varden.map(v => v.text).join('", "')}"`, farre && dator.varden.every(v => v.rader <= 4)],
      [`i mobilen (390 punkter) är rutan ${mobil.bredd} punkter och har ${mobil.luft} punkter luft bredvid runstenarna, minst 16 för placeraRuta`, mobil.bredd < 360 && mobil.luft >= 16],
    ];
  },
};

// andligheten i byn i en smal panel (steg 16.3.71): listan i Tro-fliken ritas med spelets stilmall i webbläsaren, i mobilen
// (390 punkter) och i en bred panel. Två har en tro med ett långt namn och en tror inte på något (–). Per rad mäts namnets,
// stapelns och trons överkant och vänsterkant, och hur många rader tron står på (trons vänsterkant är textens, innanför indraget)
type AndRad = { namn: string; tro: string; namnTopp: number; namnV: number; stapelTopp: number; stapelBotten: number; troTopp: number; troV: number; troRader: number };
export async function andligRader(css = MALLEN()) {
  const s = SIM.cloneState(testBy(1, b => !!b.tron?.some(tr => tr.slut === undefined))); utanWebblasare(); setByn(s);
  const tr = s.tron!.find(x => x.slut === undefined)!; tr.namn = 'De drömmande seendes folk';
  const vuxna = living(s).filter(p => ageOf(p, s.now) >= SIM.UPPV.fran);
  vuxna.forEach((p, i) => { p.tro = i < 2 ? tr.id : undefined; });
  const html = religion.html!();
  const kod = `(() => [...document.querySelectorAll('.rels.andlista li')].map(li => {
    const [namn, stapel, tro] = [...li.children], rn = namn.getBoundingClientRect(), rs = stapel.getBoundingClientRect(), rt = tro.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(tro); const rtext = rg.getBoundingClientRect(); // texten, innanför indraget
    const lh = parseFloat(getComputedStyle(tro).lineHeight) || 21;
    return { namn: namn.textContent.trim(), tro: tro.textContent.trim(), namnTopp: Math.round(rn.top), namnV: Math.round(rn.left), stapelTopp: Math.round(rs.top), stapelBotten: Math.round(rs.bottom),
      troTopp: Math.round(rt.top), troV: Math.round(rtext.left), troRader: Math.round(rt.height / lh) };
  }))()`;
  return { mobil: await iWebblasaren<AndRad[]>(html, css, 390, kod), bred: await iWebblasaren<AndRad[]>(html, css.replace(/(\.panel\.ruta \{[^}]*?)width: \d+px/, '$1width: 600px'), 1400, kod) };
}
SCENARIER.andlista = {
  text: 'Andligheten i byn i en smal panel: tron står på en egen indragen rad under namnet och stapeln, och den som inte tror har sitt – på raden som förut',
  kor: async () => {
    const { mobil, bred } = await andligRader();
    const visa = (rs: AndRad[]) => rs.map(r => `${r.namn}: ${r.tro} (överkant ${r.troTopp - r.namnTopp} under namnet, ${r.troV - r.namnV} punkter in, ${r.troRader} rad${r.troRader === 1 ? '' : 'er'})`).join('; ');
    const troende = mobil.filter(r => r.tro !== '–'), utan = mobil.filter(r => r.tro === '–');
    return [
      [`i mobilen står tron på en egen rad under stapeln, indragen och på högst två rader: ${visa(troende)}`, troende.length === 2 && troende.every(r => r.troTopp >= r.stapelBotten && r.troV > r.namnV && r.troRader <= 2)],
      [`i mobilen står – på samma rad som namnet: ${visa(utan)}`, utan.length > 0 && utan.every(r => r.troTopp < r.stapelBotten && r.troV > r.namnV)],
      [`i en bred panel står tron på samma rad som namnet och stapeln: ${visa(bred.filter(r => r.tro !== '–'))}`, bred.length === mobil.length && bred.every(r => r.troTopp < r.stapelBotten)],
    ];
  },
};

// listorna med en text och ett värde (steg 16.3.72): personens behov ritas med spelets stilmall i webbläsaren, i mobilen
// (390 punkter) och på datorn, med alla behovens förklaringar utfällda. Per rad i .thoughts mäts hur många rader texten och
// värdet (span) står på. En person som sover har den långa texten "Behovet växer, långsammare i sömnen" vid Toa
type TankRad = { text: string; varde: string; textRader: number; vardeRader: number };
export async function tankeVarden(css = MALLEN()) {
  const s = SIM.cloneState(testBy(3)); utanWebblasare(); setByn(s);
  const p = living(s).find(x => ageOf(x, s.now) >= SIM.UPPV.fran) ?? living(s)[0];
  p.task = { ...(p.task ?? {}), act: 'sova', phase: 'do' } as Person['task'];
  ui.selected = p.id; ui.personDel = 'behov'; stangAllaHjalp();
  for (const k of ['torst', 'humor', 'hunger', 'rest', 'social', 'health', 'warm', 'toa']) hjalpKlick({ closest: () => ({ dataset: { hjalp: `b-${k}-${p.id}` } }) } as unknown as HTMLElement);
  const html = personFlik.html!(); stangAllaHjalp();
  const kod = `(() => [...document.querySelectorAll('.thoughts li')].filter(li => li.querySelector(':scope > span')).map(li => {
    const sp = li.querySelector(':scope > span'), rg = document.createRange(), rv = document.createRange(); rg.setStart(li, 0); rg.setEndBefore(sp); rv.selectNodeContents(sp); // texten, inte flexradens höjd
    const lh = parseFloat(getComputedStyle(li).lineHeight) || 21, rader = r => Math.round(r.height / lh);
    return { text: rg.toString().trim(), varde: sp.textContent.trim(), textRader: rader(rg.getBoundingClientRect()), vardeRader: rader(rv.getBoundingClientRect()) };
  }))()`;
  return { mobil: await iWebblasaren<TankRad[]>(html, css, 390, kod), dator: await iWebblasaren<TankRad[]>(html, css, 1400, kod) };
}
SCENARIER.tankevarden = {
  text: 'I listorna med en text och ett värde (humöret, behoven) står värdet på en rad och texten bryts i stället, också i mobilen',
  kor: async () => {
    const { mobil, dator } = await tankeVarden();
    const visa = (rs: TankRad[]) => rs.map(r => `"${r.text}" ${r.textRader}/"${r.varde}" ${r.vardeRader}`).join('; ');
    const lang = mobil.find(r => r.text.startsWith('Behovet växer, långsammare'));
    return [
      [`i mobilen står varje värde på en rad (text/värde, rader): ${visa(mobil)}`, mobil.length >= 5 && mobil.every(r => r.vardeRader === 1)],
      [`i mobilen bryts den långa texten och värdet "${lang?.varde}" står på en rad: ${lang ? `${lang.textRader} och ${lang.vardeRader} rader` : 'raden saknas'}`, !!lang && lang.textRader >= 2 && lang.vardeRader === 1],
      [`på datorn står varje värde på en rad: ${visa(dator)}`, dator.length === mobil.length && dator.every(r => r.vardeRader === 1)],
    ];
  },
};

// listan över skador och brister i Hälsa (steg 16.3.75): fliken Hälsa ritas med spelets stilmall i webbläsaren, i mobilen
// (390 punkter) och på datorn. En person med ett skärsår i högra armen, ett benbrott i vänstra benet och brist på fett
// ("äter helst något fett"). Per rad mäts mitten (namnet och den lilla texten): hur bred den står mot sin fulla bredd
// (max-content) och hur många rader namnet står på, och texten till höger (.gar): hur många rader den står på och hur
// långt dess högerkant står från radens
type SkadeRadMatt = { namn: string; gar: string; mitt: number; mittFull: number; namnRader: number; garRader: number; garLuft: number };
export async function skadeRader(css = MALLEN()) {
  const s = SIM.cloneState(testBy(3)); utanWebblasare(); setByn(s);
  const p = living(s).find(x => ageOf(x, s.now) >= SIM.UPPV.fran) ?? living(s)[0];
  SIM.skada(s, p, 'armH', 'skarsar', 0.6, 'olycka', 'i testet');
  SIM.skada(s, p, 'benV', 'benbrott', 0.5, 'olycka', 'i testet');
  const n = SIM.naringOf(p); n.fett = 0; p.hunger = SIM.mattnad(n);
  ui.selected = p.id; ui.personDel = 'halsa'; stangAllaHjalp();
  const html = personFlik.html!();
  const kod = `(() => [...document.querySelectorAll('.skador li')].map(li => {
    const mitt = li.children[1], gar = li.querySelector('.gar'), lh = parseFloat(getComputedStyle(li).lineHeight) || 21;
    const rn = document.createRange(); rn.selectNodeContents(mitt.firstChild); // namnet, utan den lilla texten under
    const rg = document.createRange(); rg.selectNodeContents(gar);
    const full = mitt.cloneNode(true); full.style.cssText = 'position:absolute;visibility:hidden;width:max-content'; li.appendChild(full);
    const mittFull = full.getBoundingClientRect().width; full.remove();
    return { namn: mitt.firstChild.textContent.trim(), gar: gar.textContent.trim(), mitt: mitt.getBoundingClientRect().width, mittFull,
      namnRader: Math.round(rn.getBoundingClientRect().height / lh), garRader: Math.round(rg.getBoundingClientRect().height / lh),
      garLuft: li.getBoundingClientRect().right - rg.getBoundingClientRect().right };
  }))()`;
  return { mobil: await iWebblasaren<SkadeRadMatt[]>(html, css, 390, kod), dator: await iWebblasaren<SkadeRadMatt[]>(html, css, 1400, kod) };
}
SCENARIER.skaderader = {
  text: 'I listan över skador och brister i Hälsa får mitten sin fulla bredd, och texten till höger tar resten och bryts inom sig',
  kor: async () => {
    const { mobil, dator } = await skadeRader();
    const visa = (rs: SkadeRadMatt[]) => rs.map(r => `"${r.namn}" ${Math.round(r.mitt)}/${Math.round(r.mittFull)} pt, ${r.namnRader} rad; "${r.gar}" ${r.garRader} rad, ${Math.round(r.garLuft)} pt luft`).join('; ');
    const hel = (r: SkadeRadMatt) => r.mitt >= r.mittFull - 1 && r.namnRader === 1, fett = mobil.find(r => r.gar.includes('något fett'));
    const kort = mobil.filter(r => r.namn.startsWith('Skärsår') || r.namn === 'Fryser lätt');
    return [
      [`på datorn har mitten sin fulla bredd och namnet en rad (mitt/full, rader; höger, rader, luft): ${visa(dator)}`, dator.length === 3 && dator.every(hel)],
      [`i mobilen har skärsåret och bristen mitten i full bredd och namnet på en rad, och inget namn bryts på fler än två rader: ${visa(mobil)}`, mobil.length === 3 && kort.length === 2 && kort.every(hel) && mobil.every(r => r.namnRader <= 2)],
      [`i mobilen bryts "${fett?.gar}" inom sig i stället för att trycka ihop mitten: ${fett ? `${fett.garRader} rader, mitten ${Math.round(fett.mitt)}/${Math.round(fett.mittFull)} pt` : 'raden saknas'}`, !!fett && fett.garRader >= 2 && hel(fett)],
      [`texten till höger står mot radens högerkant, i mobilen och på datorn`, [...mobil, ...dator].every(r => r.garLuft < 1)],
    ];
  },
};

// etiketten ovanför värdet i en smal ruta (steg 16.3.76): Styret ritas med legitimitetens delar utfällda och spelets stilmall i
// webbläsaren, på datorn (rutan från kartan, 360 punkter, där Legitimitet och Lyssnar står bredvid varandra) och i mobilen (390
// punkter, rutorna i en kolumn). En by med en ledare och ett påbud, så att båda rutorna finns. Per rad i .kv.smal mäts om
// etiketten står ovanför värdet, hur många rader värdets text står på och om något går ut över rutans kant
type SmalRad = { namn: string; ruta: number; ovanfor: boolean; rader: number; utanfor: number };
export async function smalaRutor(css = MALLEN()) {
  const s = SIM.cloneState(testBy(1, b => !!SIM.ledareOf(b))); utanWebblasare(); setByn(s);
  s.styre!.pabud ??= {}; // Lyssnar finns när byn har påbud
  ui.styreDel = 'styre'; stangAllaHjalp(); hjalpKlick({ closest: () => ({ dataset: { hjalp: 'styre' } }) } as unknown as HTMLElement);
  const html = styre.html!(); stangAllaHjalp();
  const kod = `(() => [...document.querySelectorAll('.rutor > .ruta .kv.smal > dt')].map(dt => {
    const dd = dt.nextElementSibling, ruta = dt.closest('.ruta'), v = dd.querySelector(':scope > span:not(.bar)') || dd;
    const lh = parseFloat(getComputedStyle(v).lineHeight) || 21, r = ruta.getBoundingClientRect(), d = dt.getBoundingClientRect(), e = dd.getBoundingClientRect();
    const rv = document.createRange(); rv.selectNodeContents(v); const vr = rv.getBoundingClientRect();
    return { namn: dt.textContent.trim(), ruta: r.width, ovanfor: e.top >= d.bottom - 1, rader: Math.round(vr.height / lh),
      utanfor: Math.max(0, e.right - r.right, vr.right - r.right, d.right - r.right) };
  }))()`;
  return { ledare: !!SIM.ledareOf(s), rutor: html.match(/class="ruta"/g)?.length ?? 0, dator: await iWebblasaren<SmalRad[]>(html, css, 1400, kod), mobil: await iWebblasaren<SmalRad[]>(html, css, 390, kod) };
}
SCENARIER.smalarutor = {
  text: 'I en smal ruta står etiketten ovanför värdet: legitimitetens delar i Styret går inte ut över grannrutan',
  kor: async () => {
    const { ledare, rutor, dator, mobil } = await smalaRutor();
    const visa = (rs: SmalRad[]) => rs.map(r => `"${r.namn}" ${r.ovanfor ? 'ovanför' : 'bredvid'}, ${r.rader} rad, ${Math.round(r.utanfor)} pt utanför (ruta ${Math.round(r.ruta)} pt)`).join('; ');
    return [
      [`byn har en ledare, och Legitimitet och Lyssnar står i var sin ruta (${rutor} rutor)`, ledare && rutor === 2],
      [`på datorn är rutan under 240 punkter, etiketten står ovanför värdet och värdet på högst två rader inom rutan: ${visa(dator)}`, dator.length >= 4 && dator.every(r => r.ruta < 240 && r.ovanfor && r.rader <= 2 && r.utanfor < 1)],
      [`i mobilen är rutan bredare än 240 punkter och etiketten står bredvid värdet som förut, inom rutan: ${visa(mobil)}`, mobil.length >= 4 && mobil.every(r => r.ruta > 240 && !r.ovanfor && r.utanfor < 1)],
    ];
  },
};

// rutan över porträttraden (steg 16.3.77): kartan ritas med spelets stilmall och sidans HTML (utan spelets kod) i webbläsaren,
// på datorn (1400 punkter) och i mobilen (390 punkter). Porträttraden fylls med 30 kort och rullas till slutet, och rutan för
// varje bybo läggs över det sista kortet, längst till höger, med tipHtml och tipPlats som showTip i ui/portratt.ts. Per ruta
// mäts bredden, hur många rader namnet står på, stycken som slutar med ett ensamt ord, och rutans och figurens högerkant mot
// knappkolumnens (runstenarnas, .tabs) vänsterkant
type TipMatt = { namn: string; bredd: number; namnRader: number; ensamma: string[]; luft: number; figurLuft: number };
export async function portrattRutan(css = MALLEN()) {
  const s = SIM.cloneState(testBy(3)); utanWebblasare(); setByn(s);
  const tips = living(s).map(p => ({ namn: p.name, html: tipHtml(p) }));
  const stil = [...css.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
  const typsnitt = /<link rel="stylesheet" href="([^"]+)">/.exec(css)?.[1];
  const sida = css.slice(css.indexOf('<div class="app">'), css.indexOf('<script'));
  const kod = `(() => {
    const plats = ${tipPlats.toString()};
    const ports = document.getElementById('ports'), tip = document.getElementById('portTip');
    ports.innerHTML = Array.from({ length: 30 }, () => '<button type="button" class="port"><img class="pf" alt="" width="64" height="64"><span class="pn">Namn</span><span class="pa">Vilar</span><span class="pbehov"></span></button>').join('');
    ports.scrollLeft = ports.scrollWidth;
    const el = ports.lastElementChild, tips = ${JSON.stringify(tips)};
    return tips.map(t => {
      tip.innerHTML = t.html;
      const wrap = ports.parentElement.getBoundingClientRect(), r = el.getBoundingClientRect(), stenar = document.querySelector('.tabs').getBoundingClientRect().left;
      tip.hidden = false;
      const tb = tip.getBoundingClientRect(), p = plats(wrap, r, stenar, tb.width, tb.height);
      tip.style.top = p.top + 'px'; tip.style.left = p.left + 'px';
      const h4 = tip.querySelector('h4'), lh = parseFloat(getComputedStyle(h4).lineHeight) || 19, rn = document.createRange(); rn.selectNodeContents(h4);
      const ensamma = [...tip.querySelectorAll('p')].filter(pp => {
        const noder = []; const w = document.createTreeWalker(pp, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (w.currentNode.textContent.trim()) noder.push(w.currentNode);
        const n = noder.at(-1); if (!n) return false;
        const txt = n.textContent.replace(/\s+$/, ''), sista = txt.search(/\S+$/), forra = txt.slice(0, sista).trimEnd().search(/\S+$/);
        if (forra < 0) return false;
        const a = document.createRange(), b = document.createRange(); a.setStart(n, forra); a.setEnd(n, forra + 1); b.setStart(n, sista); b.setEnd(n, sista + 1);
        return b.getBoundingClientRect().top - a.getBoundingClientRect().top > 4;
      }).map(pp => pp.textContent.trim());
      const tr = tip.getBoundingClientRect(), fig = tip.querySelector('.kortfigur')?.getBoundingClientRect() ?? tr;
      return { namn: t.namn, bredd: tr.width, namnRader: Math.round(rn.getBoundingClientRect().height / lh), ensamma, luft: stenar - tr.right, figurLuft: stenar - fig.right };
    });
  })()`;
  const { chromium } = await import('playwright');
  const b = await chromium.launch(process.env.CLAUDE_CODE_REMOTE && fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const mat = async (fonster: number) => {
    const pg = await b.newPage({ viewport: { width: fonster, height: 800 } });
    await pg.setContent(`<!doctype html><html><head><meta charset="utf-8">${typsnitt ? `<link rel="stylesheet" href="${typsnitt}">` : ''}<style>${stil}</style></head><body>${sida}</body></html>`, { waitUntil: 'load', timeout: 15000 }).catch(() => undefined);
    await pg.evaluate('document.fonts && document.fonts.ready');
    return await pg.evaluate(kod) as TipMatt[];
  };
  try { return { dator: await mat(1400), mobil: await mat(390) }; } finally { await b.close(); }
}
SCENARIER.portrattruta = {
  text: 'Rutan över porträttraden är bredare när texten behöver det och står till vänster om runstenarna, också över porträttet längst till höger',
  kor: async () => {
    const { dator, mobil } = await portrattRutan();
    const visa = (ts: TipMatt[]) => ts.map(t => `${t.namn}: ${Math.round(t.bredd)} pt, namnet ${t.namnRader} rad, ${Math.round(t.luft)} pt till stenarna (figuren ${Math.round(t.figurLuft)})${t.ensamma.length ? `, ensamt ord i "${t.ensamma.join('", "')}"` : ''}`).join('; ');
    const alla = [...dator, ...mobil];
    return [
      [`rutan är 210–290 punkter plus luften inuti, och bredare än 210 när texten behöver det (datorn): ${visa(dator)}`, dator.length >= 4 && alla.every(t => t.bredd >= 229 && t.bredd <= 311) && alla.some(t => t.bredd > 231)],
      [`namnet står på en rad bredvid porträttet, och inget stycke slutar med ett ensamt ord`, alla.every(t => t.namnRader === 1 && !t.ensamma.length)],
      [`på datorn står rutan och figuren till vänster om runstenarna med minst 8 punkters luft`, dator.every(t => t.luft >= 7.99 && t.figurLuft >= 8)],
      [`i mobilen står rutan och figuren till vänster om runstenarna med minst 8 punkters luft: ${visa(mobil)}`, mobil.length === dator.length && mobil.every(t => t.luft >= 7.99 && t.figurLuft >= 8)],
    ];
  },
};

// raden under grafen i Byns tal (steg 16.3.74): fliken ritas med spelets stilmall i webbläsaren, i mobilen (390 punkter) och
// på datorn. I den första grafens tidsrad (.grafaxlar: datumet, "tryck eller dra för värdet" och "nu") mäts varje dels överkant
// och hur många rader den står på
type AxelDel = { text: string; topp: number; rader: number };
export async function grafAxlar(css = MALLEN()) {
  const s = SIM.cloneState(testBy(3)); utanWebblasare(); setByn(s);
  const html = tal.html!();
  const kod = `(() => [...(document.querySelector('.grafaxlar')?.children ?? [])].map(sp => {
    const rg = document.createRange(); rg.selectNodeContents(sp); const r = rg.getBoundingClientRect(), lh = parseFloat(getComputedStyle(sp).lineHeight) || 13;
    return { text: sp.textContent.trim(), topp: Math.round(r.top), rader: Math.round(r.height / lh) };
  }))()`;
  return { mobil: await iWebblasaren<AxelDel[]>(html, css, 390, kod), dator: await iWebblasaren<AxelDel[]>(html, css, 1400, kod) };
}
SCENARIER.grafaxlar = {
  text: 'Raden under grafen i Byns tal bryts mellan datumet, tipset och nu i stället för inne i dem; på datorn står allt på en rad',
  kor: async () => {
    const { mobil, dator } = await grafAxlar();
    const visa = (ds: AxelDel[]) => ds.map(d => `"${d.text}" ${d.rader} rad${d.rader === 1 ? '' : 'er'}, överkant ${d.topp}`).join('; ');
    const tre = (ds: AxelDel[]) => ds.length === 3 && ds[1].text === 'tryck eller dra för värdet' && ds[2].text === 'nu';
    return [
      [`i mobilen står datumet, tipset och nu var för sig på en rad: ${visa(mobil)}`, tre(mobil) && mobil.every(d => d.rader === 1)],
      [`på datorn står allt på en rad som förut: ${visa(dator)}`, tre(dator) && dator.every(d => d.rader === 1 && d.topp === dator[0].topp)],
    ];
  },
};

// raden By ur testerna (steg 16.3.78): inställningarna ritas i testläget med spelets stilmall och sidans HTML (utan spelets
// kod) i webbläsaren, på datorn (1400 punkter) och i mobilen (390 punkter), med byarHtml i #byar. Per fält och knapp i
// .nyTestby mäts hur många rader texten står på, bredden och hur långt den går ut över panelens innerkant
type TestbyDel = { namn: string; rader: number; bredd: number; utanfor: number };
export async function testbyRaden(css = MALLEN()) {
  const fore = ui.testMode; ui.testMode = true;
  let html: string; try { html = byarHtml(); } finally { ui.testMode = fore; }
  const stil = [...css.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
  const typsnitt = /<link rel="stylesheet" href="([^"]+)">/.exec(css)?.[1];
  const sida = css.slice(css.indexOf('<div class="app">'), css.indexOf('<script'));
  const kod = `(() => {
    const inst = document.getElementById('installningar'); inst.hidden = false;
    document.getElementById('byar').innerHTML = ${JSON.stringify(html)};
    const cs = getComputedStyle(inst), r = inst.getBoundingClientRect(), inner = r.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth);
    return [...document.querySelectorAll('.nyTestby > *')].map(el => {
      const b = el.getBoundingClientRect(), lh = parseFloat(getComputedStyle(el).lineHeight) || 16;
      let rader = 1;
      if (el.tagName === 'BUTTON') { const rg = document.createRange(); rg.selectNodeContents(el); rader = Math.round(rg.getBoundingClientRect().height / lh); }
      return { namn: el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.textContent.trim(), rader, bredd: b.width, utanfor: Math.max(0, b.right - inner) };
    });
  })()`;
  const { chromium } = await import('playwright');
  const b = await chromium.launch(process.env.CLAUDE_CODE_REMOTE && fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const mat = async (fonster: number) => {
    const pg = await b.newPage({ viewport: { width: fonster, height: 800 } });
    await pg.setContent(`<!doctype html><html><head><meta charset="utf-8">${typsnitt ? `<link rel="stylesheet" href="${typsnitt}">` : ''}<style>${stil}</style></head><body>${sida}</body></html>`, { waitUntil: 'load', timeout: 15000 }).catch(() => undefined);
    await pg.evaluate('document.fonts && document.fonts.ready');
    return await pg.evaluate(kod) as TestbyDel[];
  };
  try { return { dator: await mat(1400), mobil: await mat(390) }; } finally { await b.close(); }
}
SCENARIER.testbyrad = {
  text: 'Raden By ur testerna i inställningarna bryts mellan fälten och knapparna i stället för inne i knappen, och allt står inne i panelen',
  kor: async () => {
    const { dator, mobil } = await testbyRaden();
    const visa = (ds: TestbyDel[]) => ds.map(d => `"${d.namn}" ${d.rader} rad, ${Math.round(d.bredd)} pt, ${Math.round(d.utanfor)} pt utanför`).join('; ');
    const hel = (ds: TestbyDel[]) => ds.length === 5 && ds.every(d => d.rader === 1 && d.utanfor < 1);
    const falt = (ds: TestbyDel[]) => ds.filter(d => d.namn === 'Frö' || d.namn === 'År');
    return [
      [`på datorn står varje knapp på en rad och allt inne i panelen: ${visa(dator)}`, hel(dator)],
      [`i mobilen står "+ By ur testerna" på en rad och knappen ⤒ inne i panelen: ${visa(mobil)}`, hel(mobil) && mobil.some(d => d.namn === 'Läs in en by ur en fil')],
      [`fälten för frö och år finns och är minst 2,5 tecken breda`, [...falt(dator), ...falt(mobil)].length === 4 && [...falt(dator), ...falt(mobil)].every(d => d.bredd >= 25)],
    ];
  },
};

// det stora porträttet i personens ruta (steg 16.3.79): sidan ritas med spelets stilmall och HTML (utan spelets kod) i
// webbläsaren, med personens ruta öppen i #vPanel, på datorn (1400 och 900 punkter) och i mobilen (390 och 418 punkter, 300 och 328 inuti).
// Per vy mäts panelkroppens innerbredd (det en @container-gräns mäter), porträttets storlek och hur många rader det hen gör
// står på bredvid porträttet, med texterna som bröts i mobilen: det hen gör ("Går avsides: på väg", .status) och skälet som
// ett tryck visar under det ("Måste gå på toa genast", .pskal)
type PortrattMatt = { fonster: number; kropp: number; portratt: number; bredvid: number; rader: number[] };
const STATUSPROV: [string, string][] = [['status', 'Går avsides: på väg'], ['muted small pskal', 'Måste gå på toa genast']];
export async function storaPortrattet(css = MALLEN()) {
  const s = SIM.cloneState(testBy(3)); utanWebblasare(); setByn(s);
  ui.selected = living(s)[0].id; const html = personFlik.html!();
  const stil = [...css.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
  const typsnitt = /<link rel="stylesheet" href="([^"]+)">/.exec(css)?.[1];
  const sida = css.slice(css.indexOf('<div class="app">'), css.indexOf('<script'));
  const kod = `(() => {
    const panel = document.getElementById('vPanel'), kropp = document.getElementById('vBody'); panel.hidden = false;
    kropp.innerHTML = ${JSON.stringify(html)};
    const cs = getComputedStyle(kropp), inner = kropp.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const pf = kropp.querySelector('.pf.stor'), hv = kropp.querySelector('.phuvud'), rg = document.createRange();
    const rader = ${JSON.stringify(STATUSPROV)}.map(([k, t]) => {
      const el = document.createElement('p'); el.className = k; el.style.display = 'block'; el.textContent = t; hv.append(el);
      rg.selectNodeContents(el); const n = Math.round(rg.getBoundingClientRect().height / (parseFloat(getComputedStyle(el).lineHeight) || 19)); el.remove(); return n;
    });
    return { fonster: innerWidth, kropp: inner, portratt: pf.getBoundingClientRect().width, bredvid: hv.getBoundingClientRect().width, rader };
  })()`;
  const { chromium } = await import('playwright');
  const b = await chromium.launch(process.env.CLAUDE_CODE_REMOTE && fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const mat = async (fonster: number) => {
    const pg = await b.newPage({ viewport: { width: fonster, height: 800 } });
    await pg.setContent(`<!doctype html><html><head><meta charset="utf-8">${typsnitt ? `<link rel="stylesheet" href="${typsnitt}">` : ''}<style>${stil}</style></head><body>${sida}</body></html>`, { waitUntil: 'load', timeout: 15000 }).catch(() => undefined);
    await pg.evaluate('document.fonts && document.fonts.ready');
    return await pg.evaluate(kod) as PortrattMatt;
  };
  try { return { dator: [await mat(1400), await mat(900)], mobil: [await mat(390), await mat(418)] }; } finally { await b.close(); }
}
SCENARIER.storaportrattet = {
  text: 'Det stora porträttet i personens ruta är 128 punkter i mobilen och 160 på datorn, så att det hen gör får plats bredvid i mobilen',
  kor: async () => {
    const { dator, mobil } = await storaPortrattet();
    const visa = (ms: PortrattMatt[]) => ms.map(m => `${m.fonster} pt: panelen ${Math.round(m.kropp)} pt inuti, porträttet ${Math.round(m.portratt)}, ${Math.round(m.bredvid)} pt bredvid, ${STATUSPROV.map(([, t], i) => `"${t}" ${m.rader[i]} rad`).join(', ')}`).join('; ');
    return [
      [`på datorn är porträttet 160 punkter som förut: ${visa(dator)}`, dator.length === 2 && dator.every(m => m.portratt === 160)],
      [`i mobilen är porträttet 128 punkter, två gånger bilden: ${visa(mobil)}`, mobil.length === 2 && mobil.every(m => m.portratt === 128)],
      [`i mobilen står "Går avsides: på väg" och "Måste gå på toa genast" på en rad bredvid porträttet`, mobil.every(m => m.rader.every(r => r === 1))],
      [`panelen är smalare inuti i mobilen än på datorn, så att gränsen kan stå mellan dem`, Math.max(...mobil.map(m => m.kropp)) < Math.min(...dator.map(m => m.kropp))],
    ];
  },
};

// föremålsrutan (steg 5.3.5.2): varje sak som syns har en rad om hur den skaffas och vad den används till
SCENARIER.sakruta = {
  text: 'Föremålsrutan säger för varje sak hur man skaffar den och vad den används till (ui/skaffas.ts)',
  kor: () => {
    const ks = Object.entries(SAKER).filter(([k, d]) => d && !d.dold && !d.mark && !d.i && k !== 'paborjat').map(([k]) => k);
    const utanSkaffa = ks.filter(k => !skaffasKant(k)), utanAnv = ks.filter(k => !anvandsKant(k));
    // sakens ruta (steg 11.1.58): skick och hur länge den håller på en rad, värdet med vågens symbol, och inget om det som kommer senare
    const s = createState(3, START); utanWebblasare(); setByn(s);
    const p0 = living(s)[0], yx = SIM.newTing(s, 'yxa', 0, p0.id); yx.hos = p0.id; ui.sak = `t:${yx.id}`; const sr = sakFlik.html!();
    const sakRuta = /Skick<\/dt><dd>[\s\S]*?\d+ %( · (håller|räcker) [^<]+ till)?<\/span>/.test(sr) && !/<dt>Slitage<\/dt>|<dt>Håller<\/dt>/.test(sr) && /Värde<\/dt><dd>(<img|<span|⚖)/.test(sr) && !/senare'/.test(readFileSync(new URL('../../ui/skaffas.ts', import.meta.url), 'utf8'));
    return [
      ['sakens ruta: skicket och hur länge den håller på en rad, värdet med vågens symbol, och inget om det som kommer senare (steg 11.1.58)', sakRuta],
      [`${ks.length} saker; hur de skaffas saknas för: ${utanSkaffa.join(', ') || 'ingen'}`, ks.length > 40 && !utanSkaffa.length],
      [`vad de används till saknas för: ${utanAnv.join(', ') || 'ingen'}`, !utanAnv.length],
    ];
  },
};

SCENARIER.ikoner = {
  text: 'Allt som gränssnittet visar med en symbol har en pixelbild i ikoner.ts: saker, tekniker, djur, grupperna i filtret, lagren, byggmaterial, slagen av arbete och relationstyperna',
  kor: () => {
    const saknas = (ks: (string | undefined)[]) => ks.filter((k): k is string => !!k && !hasIcon(k));
    const del: [string, string[]][] = [
      ['saker', saknas(Object.keys(SAKER).filter(k => !SAKER[k]!.dold))], // det dolda syns aldrig (giftig svamp bland svampen)
      ['tekniker', saknas(TEKNIK.map(t => t.id))],
      ['djur', saknas(Object.keys(DJUR))],
      ['grupper i filtret', saknas(Object.values(GRUPPER).map(g => g.ikon))],
      ['lager', saknas(FYND_IDS.map(k => FYND[k].ikon))],
      ['byggmaterial', saknas(Object.values(MATERIAL).map(m => m.ikon))],
      ['slag av arbete', saknas(Object.values(ACTS).map(a => a.slag && slagIkon(a.slag)))],
      ['påbörjat redskap', saknas(['paborjat'])],
      ['stationer', saknas(SIM.STATION_LIST.map(k => SIM.STATIONER[k].ikon))],
      ['relationstyper', saknas(Object.values(SIM.RELATIONER).map(t => t.ikon))],
      // det som kan stå vridet har en stående bild (steg 3.10.7): stationer som inte är kvadratiska (grillen och elden står
      // alltid likadant), tillbehören till dem och dörrarna
      // (kb_<ikon>_v ur bildstilen, annars <ikon>_karta_v, som ui/foremal.ts väljer)
      ['stående bilder', [...SIM.STATION_LIST.filter(k => SIM.STATIONER[k].w !== SIM.STATIONER[k].h && k !== 'grill' && !SIM.stationDef(k)?.eld).map(k => SIM.STATIONER[k].ikon), ...Object.values(SIM.DORRAR).map(d => d.ikon)].filter(k => !hasIcon(`kb_${k}_v`) && !hasIcon(k + '_karta_v'))],
      ['intryck', saknas(Object.keys(SIM.INTRYCK).map(k => 'i_' + k))], // pratbubblan och personrutan visar intrycket som pixelbild (steg 3.10.8)
    ];
    // tårtdiagrammet i personrutan: varje handling (utom sömnen) har slagets pixelbild, slagets tecken eller ett eget tecken
    const utan = (Object.keys(ACTS) as SIM.Act[]).filter(a => {
      const sl = ACTS[a].slag, px = sl && slagIkon(sl);
      return a !== 'sova' && !(px && hasIcon(px)) && !(sl ? SIM.SLAG_TECKEN[sl] : ACTS[a].tecken);
    });
    del.push(['handlingar i personens tid', utan]);
    // panelerna (steg 11.1.22): ingen emoji står kvar, och varje symbol som en panel ber om (tecknet('sym_…') eller {sym_…})
    // har en bild i spelet eller väntar på Björns val i bildstilens valdel (kortets sym)
    const filer = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? filer(path.join(d, e.name)) : /\.(ts|js)$/.test(e.name) ? [path.join(d, e.name)] : []);
    const bild = filer('bildstil').filter(f => !/kontroll-ut|[\\/](bilder|forslag|svar)[\\/]/.test(f)).map(f => fs.readFileSync(f, 'utf8')).join('\n');
    const emojier = new Set<string>(), vantar = new Set<string>();
    for (const f of filer('src/ui')) {
      const t = fs.readFileSync(f, 'utf8');
      for (const m of t.matchAll(/\p{Extended_Pictographic}\uFE0F?/gu)) if (!symDelar(m[0]).some(x => typeof x !== 'string')) emojier.add(m[0]);
      for (const m of t.matchAll(/tecknet\('(sym_[a-z0-9_]+)'|\{(sym_[a-z0-9_]+)\}/g)) { const id = m[1] ?? m[2]; if (!KARTBILDER[id] && !bild.includes(`'${id}'`)) vantar.add(id); }
    }
    del.push(['emojier i panelerna', [...emojier]], ['panelernas symboler (utan bild och utan kort i valdelen)', [...vantar]]);
    // matlagningen har matens symbol och slakten en kniv (steg 16.1.144)
    const egna = ([['grilla', 'a_gott'], ['koka_mat', 'a_gott'], ['slakta', 'a_kniv'], ['avliva', 'a_kniv']] as [SIM.Act, string][]).filter(([a, k]) => SIM.actIkon(a) !== k || !hasIcon(k)).map(([a]) => a);
    del.push(['matlagningen och slakten med egen symbol (a_gott, a_kniv)', egna]);
    return del.map(([namn, m]) => [m.length ? `${namn} utan symbol: ${m.join(', ')}` : `alla ${namn} har en symbol`, !m.length] as Koll);
  },
};

SCENARIER.symboler = {
  text: 'Emojierna blir pixelsymboler (steg 5.3.2.1): varje emoji i spelets kod har en symbol, och varje {sym_id} i koden finns i bildstilen',
  kor: () => {
    const filer = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? (e.name === 'test' ? [] : filer(path.join(d, e.name))) : e.name.endsWith('.ts') ? [path.join(d, e.name)] : []);
    const bilder = new Set(['kartbilder.ts', 'portrattkarna.ts', 'guibilder.ts', 'djurbilder.ts']), utan = new Map<string, string>(), okanda = new Set<string>();
    let antal = 0;
    for (const f of filer('src')) {
      if (bilder.has(path.basename(f))) continue;
      const t = fs.readFileSync(f, 'utf8');
      for (const m of t.matchAll(/\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*/gu)) {
        antal++;
        if (!symDelar(m[0]).some(x => typeof x !== 'string')) utan.set(m[0], path.relative('src', f));
      }
      for (const m of t.matchAll(/\{(sym_[a-z0-9_]+)\}/g)) if (!KARTBILDER[m[1]]) okanda.add(m[1]);
    }
    return [
      [`varje upplevelse har sin symbol i UPPLEVELSER och symbolen finns (${Object.entries(SIM.UPPLEVELSER).filter(([, d]) => !hasIcon(d.ikon)).map(([k, d]) => `${k}: ${d.ikon}`).join(', ') || 'alla'}; steg 16.1.20)`, Object.values(SIM.UPPLEVELSER).every(d => hasIcon(d.ikon))],
      [`${antal} emojier i koden, alla med en symbol${utan.size ? `; utan: ${[...utan].map(([e, f]) => `${e} (${f})`).join(', ')}` : ''}`, antal > 100 && utan.size === 0],
      [`varje {sym_id} finns${okanda.size ? `; saknas: ${[...okanda].join(', ')}` : ''}`, okanda.size === 0],
      ['emojin i en text blir en symbol, och {sym_toa} är toan', symDelar('a 💧 b').some(x => typeof x !== 'string' && x.id === 'sym_droppe') && symDelar('{sym_toa}').some(x => typeof x !== 'string' && x.id === 'sym_toa')],
      ['utan bild (tipsrutan) stryks emojin, och ensam blir den namnet', symUtan('💧 Vätska') === 'Vätska' && symUtan('💧') === SYMNAMN.sym_droppe],
    ];
  },
};

// steg 5.1.1.3: varje färg i spelets pixelbilder (PAL i ikoner.ts) är en av paletten 32 (palett.ts); en halvgenomskinlig färg
// (rgba) räknas efter sin färg utan genomskinligheten
SCENARIER.palett = {
  text: 'Alla pixelbilder har bara färger ur paletten (40 färger i tio ramper), och natten är paletten ett, två och mitt i natten tre steg mörkare',
  kor: () => {
    const utanfor: string[] = [];
    const rgb = (f: string) => { const m = f.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/); return m ? '#' + m.slice(1, 4).map(v => (+v).toString(16).padStart(2, '0')).join('') : f; };
    for (const [k, p] of Object.entries(PAL)) for (const [c, f] of Object.entries(p)) if (!iPaletten(rgb(f))) utanfor.push(`${k}.${c}=${f}`);
    const svart = (MORKARE[3] ?? []).filter(h => h === FARGER[0]).length;
    const morkt = MORKARE.every(m => m.length === 40 && m.every(iPaletten));
    // kornet på en slät yta: inga 5 × 5 punkter med samma färg kvar (utom längs kanten), och varje korn ett steg i samma ramp
    const N = 64, yta = new Int8Array(N * N).fill(18); kornPa(yta, N, N, 0, 0);
    let slata = 0, fel = 0; const platser = (N - 8) * (N - 8);
    for (const c of yta) if (c !== 18 && (c >> 2 !== 18 >> 2 || Math.abs(c - 18) !== 1)) fel++;
    for (let y = 2; y + 5 <= N - 2; y++) for (let x = 2; x + 5 <= N - 2; x++) { let lika = true; for (let k = 0; k < 25 && lika; k++) lika = yta[(y + Math.floor(k / 5)) * N + x + k % 5] === 18; if (lika) slata++; }
    const PALETT_L = (h: string) => { const n = parseInt(h.slice(1), 16); return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255); };
    const raster = [0, 0.5, 1, 1.5, 2, 2.5, 3].every(m => [0, 1, 2, 3].every(x => iPaletten(rasterSteg(FARGER[13], m, x, x * 3))));
    return [
      [utanfor.length ? `${utanfor.length} färger utanför paletten: ${utanfor.slice(0, 12).join(', ')}` : `alla ${Object.keys(PAL).length} bilder har bara färger ur paletten`, !utanfor.length],
      ['paletten har 40 färger i tio ramper', FARGER.length === 40 && PALETT.length === 10],
      ['skymningen och natten har bara färger ur paletten, också i rastret', morkt && raster],
      ['natten är mörkare än dagen', MORKARE[2].every((h, i) => h !== FARGER[i] || i < 2)],
      [`mitt i natten (steg 5.1.7.2, något ljusare sedan steg 9.2.12) är det mesta kolsvart och inget ljusare än natten (${svart} av 40 färger blir den mörkaste)`, MORKARE.length === 4 && svart >= 25 && svart < 35 && MORKARE[3].every((h, i) => h === MORKARE[2][i] || PALETT_L(h) <= PALETT_L(MORKARE[2][i]))],
      [`kornet (steg 5.1.7.1): en slät yta på 64 × 64 punkter har nästan inga släta fält på 5 × 5 punkter kvar (${slata} av ${platser}, högst 5 %), och kornet är ett steg i samma ramp (${fel} fel)`, slata <= platser * 0.05 && fel === 0],
    ];
  },
};

SCENARIER.vakt = {
  lang: true,
  text: 'Nattvakten: varje natt håller en vuxen mellan 16 och 60 år vakt. Vakten är ett jobb (steg 16.3.317): var och en väger den mot sömnen efter byns behov, modet, orken och värmen. Passet är ett pågående arbete som bara Fara och Nöd avbryter, och det tar slut när orken eller värmen inte räcker. Antalet vakter följer hotet (steg 10.1.20): fler när vargar setts och strax efter ett rövaranfall',
  kor: () => {
    const s = createState(2, START), natter = new Map<number, Set<number>>(), aldrar: number[] = [];
    let over = 0, nattSlag = 0; // slagen på natten då fler står på posten än natten behöver
    utanFarder(s);
    kor(s, 3 * 24, q => {
      utanFarder(q); // inga anfall: rövarna har yxor sedan deras by kan nivå 1 (steg 16.3.269) och dödade tre av de vuxna, och då finns ingen kvar att pröva vakten med
      if (!isLight(q.now)) { nattSlag++; if (living(q).filter(p => p.task?.act === 'vakt').length > SIM.vaktBehov(q)) over++; }
      const natt = Math.floor((q.now - SIM.VAL.vaktByte * SIM.HOUR - q.founded) / SIM.DAY); // natten räknas från kl. 7 till kl. 7
      for (const p of living(q)) if (p.task?.act === 'vakt') {
        const n = natter.get(natt) ?? new Set<number>(); n.add(p.id); natter.set(natt, n); aldrar.push(ageOf(p, q.now));
      }
    });
    // i natt: den modiga och utvilade väljer vakten, och passet är ett pågående arbete
    const q = SIM.cloneState(s); klockan(q, 22);
    const vuxna = living(q).filter(p => ageOf(p, q.now) >= SIM.ALDER.vaktFran && ageOf(p, q.now) < SIM.ALDER.vaktTill);
    for (const p of vuxna) { p.pot.mod = 1; Object.assign(p, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1, sjuk: undefined, skador: [] }); } // friska (sjukdomen i steg 9.5.1 står i p.sjuk)
    const g = vuxna[0]!; g.pot.mod = 20;
    for (const x of living(q)) x.task = undefined;
    const akt = (x: Person) => x.task?.act; // (en funktion, så att typkontrollen inte tror att uppgiften är tom)
    let vaktar: string | undefined;
    for (let i = 0; i < 10 && vaktar !== 'vakt'; i++) { g.task = undefined; SIM.chooseTask(q, g); vaktar = akt(g); }
    // passet fortsätter för den som är hungrig (Grundbehov går inte före), men tar slut när orken inte räcker och när hen fryser farligt (Nöd)
    g.hunger = SIM.KROPP.hungrig - 0.05; g.task = { ...g.task!, act: 'vakt', until: q.now }; SIM.chooseTask(q, g);
    const hungrig = akt(g); g.hunger = 0.9;
    g.rest = 0.05; g.task = { ...g.task!, act: 'vakt', until: q.now }; SIM.chooseTask(q, g);
    const trott = akt(g); g.rest = 0.9;
    g.warm = SIM.KROPP.farligt / 2; g.task = { ...g.task!, act: 'vakt', until: q.now }; SIM.chooseTask(q, g);
    const fryser = akt(g);
    // antalet vakter följer hotet (steg 10.1.20): en by som sett vargar, eller nyss haft rövare, har fler på posten än en lugn natt
    // byn går fram till kvällen utan anfall, som ovan: ställs klockan bara fram räknar världen ikapp timmarna, och en flock kan komma fram just då
    const kvall = SIM.cloneState(s); for (let i = 0; i < 48 && new Date(kvall.now).getHours() !== 22; i++) kor(kvall, 0.5, k => utanFarder(k));
    const antal = (hot: (h: SIM.State) => void) => {
      const h = SIM.cloneState(kvall); h.vargar = undefined; h.rovarVila = undefined;
      for (const x of living(h)) { x.varsel = undefined; Object.assign(x, { health: 1, sjuk: undefined, skador: [], hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, somn: 0.9 }); x.task = undefined; } // alla friska, utsövda och lediga
      hot(h);
      const t = SIM.vaktHot(h);
      let n = 0; kor(h, 4, k => { utanFarder(k); n = Math.max(n, living(k).filter(x => x.task?.act === 'vakt').length); });
      return { n, hot: t };
    };
    const lugn = antal(() => undefined), medVarg = antal(h => { h.vargar = [{ id: 1, vargar: [1, 2, 3], x: 5, y: 5, mx: 5, my: 5, gar: h.now + 4 * SIM.HOUR, hunger: 0.5, gor: 'stryker', sedd: h.now } as SIM.Vargflock]; }), efterRan = antal(h => { h.rovarVila = h.now; });
    return [
      [`en lugn natt vaktar ${lugn.n} (hotet ${lugn.hot.toFixed(1)}), när vargar setts ${medVarg.n} (${medVarg.hot.toFixed(1)}) och strax efter ett rövaranfall ${efterRan.n} (${efterRan.hot.toFixed(1)})`, lugn.n === 1 && medVarg.hot > lugn.hot && medVarg.n >= lugn.n && efterRan.n > lugn.n],
      [`${natter.size} nätter under tre dygn (tre år i spelet) hade en vakt, och aldrig fler på posten än natten behöver (${over} av ${nattSlag} slag på natten; vakter per natt ${[...natter.values()].map(n => n.size).join(', ')})`, natter.size >= 3 && over === 0],
      [`vakterna var mellan ${Math.min(...aldrar).toFixed(0)} och ${Math.max(...aldrar).toFixed(0)} år`, aldrar.length > 0 && aldrar.every(a => a >= SIM.ALDER.vaktFran && a < SIM.ALDER.vaktTill)],
      [`i natt (${isLight(q.now) ? 'ljust' : 'mörkt'}) väljer ${g.name}, modig och utvilad, att hålla vakt (${vaktar})`, !isLight(q.now) && vaktar === 'vakt'],
      [`vakten fortsätter passet hungrig (${hungrig}), men går och sover när orken inte räcker (${trott}) och går när hen fryser farligt (${fryser})`, hungrig === 'vakt' && trott !== 'vakt' && fryser !== 'vakt'],
    ];
  },
};

SCENARIER.gastutrustning = {
  text: 'Steg 10.1.8: varje sort gäst har en rad i GASTUTRUSTNING som säger hur ofta hen har varje vapen, plagg och ärr. Rövare har oftare vapen och ärr än handlare. Vapnen och kläderna är saker gästen bär (ting i en egen lista, så att byns räkningar inte ser dem): de gäller i striden, syns på figuren och i porträttet, och det den döde höll i ligger kvar på rutan',
  kor: () => {
    const s = createState(4, START), N = 200;
    const yxor0 = SIM.nTools(s, 'yxa'), rik0 = SIM.rikedom(s), ting0 = SIM.tingOf(s).length;
    const ny = (sort: SIM.GastSort, i: number) => SIM.nyGast(s, { id: SIM.nyttGastId(s), namn: sort + i, sex: i % 2 ? 'm' : 'k', fodd: s.now - 30 * SIM.DAY, rad: { sort }, x: 5, y: 5, nyckel: 5000 + i * 7 + sort.length });
    const rov = Array.from({ length: N }, (_, i) => ny('rovare', i)), hand = Array.from({ length: N }, (_, i) => ny('handlare', i)), fram = Array.from({ length: N }, (_, i) => ny('framling', i));
    const andel = (l: SIM.Person[], f: (p: SIM.Person) => boolean) => l.filter(f).length / l.length;
    const vapen = (p: SIM.Person) => !!SIM.gastVapen(s, p), arr = (p: SIM.Person) => !!p.arr?.length, kladd = (p: SIM.Person) => SIM.paSig(s, p).length > 0;
    const rv = andel(rov, vapen), hv = andel(hand, vapen), fv = andel(fram, vapen), ra = andel(rov, arr), ha = andel(hand, arr);
    // sakerna är ting som gästen äger, och inget vapen står som ett eget fält
    const somTing = rov.every(p => SIM.gastTingOf(s, p).every(t => t.agare === p.id && !!SIM.SAKER[t.k] && (t.hos === p.id || t.bar === p.id || (t.hos === undefined && t.bar === undefined))));
    const ingetFalt = [...rov, ...hand, ...fram].every(p => !('vapen' in p.gast!));
    const olika = new Set(rov.map(p => SIM.gastTingOf(s, p).map(t => t.k).sort().join('+'))).size;
    // byns räkningar ser dem inte
    const bynLika = SIM.nTools(s, 'yxa') === yxor0 && SIM.rikedom(s) === rik0 && SIM.tingOf(s).length === ting0;
    // i striden: vapnet är det hen bär, och plaggen som skyddar är med
    const kampar = rov.map(p => ({ p, k: SIM.personKampe(s, p, 1, 1, 0, 0) }));
    const vapenIStrid = kampar.every(({ p, k }) => k.vapen === 'hand' ? !SIM.gastTingOf(s, p).some(t => (SIM.MANNISKOVAPEN as string[]).includes(t.k) && t.k !== 'bage') : SIM.gastTingOf(s, p).some(t => t.k === k.vapen));
    const skyddar = kampar.filter(({ p }) => SIM.paSig(s, p).some(t => SIM.SKYDD[t.k])), medKlader = skyddar.filter(({ p, k }) => SIM.paSig(s, p).filter(t => SIM.SKYDD[t.k]).every(t => k.klader.includes(t.k))).length;
    // på figuren och i porträttet
    const bild = rov.map(p => ({ p, q: skapad(s, p) }));
    const rockSyns = bild.filter(({ p }) => SIM.paSig(s, p).some(t => SIM.kladAv(t.k)?.plagg === 'rock')).every(({ q }) => !!q.klader.rock);
    // yxan och spjuten har en bild i handen; kniven och bågen har ingen än (de väntar på ritningar i bildstilen)
    const vapenSyns = bild.filter(({ p }) => ['yxa', 'flintspjut', 'fiskespjut'].includes(SIM.gastVapen(s, p) ?? '')).every(({ q }) => !!q.del.redskap);
    const utanBild = [...new Set(bild.filter(({ p, q }) => SIM.gastVapen(s, p) && !q.del.redskap).map(({ p }) => SIM.sakNamn(SIM.gastVapen(s, p)!).toLowerCase()))];
    const arrSyns = bild.filter(({ p }) => p.arr?.some(a => a.d === 'huvud')).every(({ q }) => !!q.del.arr);
    // den som dör tappar det hen höll i; den som går hem tar det med sig
    const dod = rov.find(vapen)!, hem = rov.find(p => p !== dod && vapen(p))!, vk = SIM.gastVapen(s, dod)!;
    s.people.push(dod, hem); dod.x = 20.5; dod.y = 21.5; dod.died = s.now;
    SIM.gastGar(s, dod.id); SIM.gastGar(s, hem.id);
    const ligger = SIM.tingOf(s).some(t => t.k === vk && t.x === 20 && t.y === 21 && t.hos === undefined), kvar = SIM.gastTingOf(s, dod).length + SIM.gastTingOf(s, hem).length, nya = SIM.tingOf(s).length - ting0;
    const pct2 = (v: number) => Math.round(v * 100) + ' %';
    return [
      [`rövarna har oftare vapen (${pct2(rv)}) än handlarna (${pct2(hv)}) och främlingarna (${pct2(fv)}), och oftare ärr (${pct2(ra)} mot ${pct2(ha)})`, rv > 0.8 && rv > hv + 0.2 && rv > fv + 0.2 && ra > ha + 0.2],
      [`nästan alla är klädda (rövare ${pct2(andel(rov, kladd))}, handlare ${pct2(andel(hand, kladd))}), och rövarna bär olika saker (${olika} olika uppsättningar av ${N})`, andel(rov, kladd) > 0.9 && andel(hand, kladd) > 0.9 && olika > 20],
      ['vapnen och kläderna är ting som gästen äger, i handen eller på sig, och inget vapen står som ett eget fält', somTing && ingetFalt],
      ['byns räkningar ser inte gästernas saker (yxorna, rikedomen och byns ting är som förut)', bynLika],
      [`i striden slåss gästen med vapnet hen bär, och plaggen som skyddar är med (${medKlader} av ${skyddar.length})`, vapenIStrid && skyddar.length > 20 && medKlader === skyddar.length],
      [`plaggen, vapnet och ärren syns på figuren och i porträttet (utan bild i handen än: ${utanBild.join(', ') || 'inget'})`, rockSyns && vapenSyns && arrSyns],
      [`den som dör tappar det hen höll i (${SIM.sakNamn(vk).toLowerCase()} ligger på rutan: ${ligger ? 'ja' : 'nej'}), och den som går tar sitt med sig (${kvar} ting kvar, ${nya} nytt i byn)`, ligger && kvar === 0 && nya >= 1],
    ];
  },
};

SCENARIER.rovardrakt = {
  text: 'Rövarnas utseende (steg 6.6.12, ui/utseende.ts): rövarna är figurer ur skaparen som byborna, och samma rövare ser alltid likadan ut. De bär rövarens delar (luvan, duken och rocken av mörkt, slitet skinn) och vargskinnsrocken, var och en med sin chans, och vapnet i handen; byborna får aldrig rövarens delar.',
  kor: () => {
    const s = createState(4, START), RS = new Set(['bonad-9', 'bonad-10']);
    // rövarna är gäster med det de bär ur registret GASTUTRUSTNING (steg 10.1.8); vapnet sätts här så att det går att känna igen
    const ROVARDRAKT = SIM.GASTUTRUSTNING.rovare.drakt!;
    const rov = Array.from({ length: 60 }, (_, i) => { const r = SIM.nyGast(s, { id: SIM.nyttGastId(s), namn: 'Rövare' + i, sex: i % 2 ? 'm' : 'k', fodd: s.now - 30 * SIM.DAY, rad: { sort: 'rovare' }, x: 1, y: 1, nyckel: 1000 + i }); SIM.gastVapenSatt(s, r, i % 3 ? 'yxa' : 'flintspjut'); return r; });
    const a = rov.map(r => skapad(s, r)), b = rov.map(r => skapad(s, r));
    const lika = JSON.stringify(a) === JSON.stringify(b);
    const luva = a.filter(q => q.del.huvudbonad === 'bonad-9').length, duk = a.filter(q => q.del.huvudbonad === 'bonad-10').length;
    const skinn = a.filter(q => q.klader.rock === 'rovarskinn').length, varg = a.filter(q => q.klader.rock === 'vargskinn').length;
    const vapen = a.every((q, i) => q.del.redskap === (SIM.gastVapen(s, rov[i]) === 'yxa' ? 'redskap-yxa' : 'redskap-flintspjut'));
    const by = living(s).map(p => skapad(s, p)), bybor = by.every(q => !RS.has(q.del.huvudbonad ?? '') && q.klader.rock !== 'rovarskinn');
    const kring = (n: number, p: number) => n > 60 * p * 0.4 && n < 60 * p * 1.8;
    return [
      ['samma rövare ser likadan ut varje gång', lika],
      [`luvan ${luva}, duken ${duk}, rocken av slitet skinn ${skinn}, vargskinnet ${varg} av 60 (GASTUTRUSTNING)`, kring(luva, ROVARDRAKT.luva) && kring(duk, ROVARDRAKT.duk) && kring(skinn, ROVARDRAKT.rovarskinn + (1 - ROVARDRAKT.luva - ROVARDRAKT.duk) * (1 - ROVARDRAKT.rovarskinn)) && varg > 0],
      ['rövaren har vapnet i handen', vapen],
      ['ingen rövare saknar gängets dräkt (steg B.35)', a.every(q => RS.has(q.del.huvudbonad ?? '') || q.klader.rock === 'rovarskinn')],
      ['porträttet och fången har samma ansikte och dräkt som figuren', rov.every((r, i) => { const pr = skapad(s, r); r.gast!.sort = 'fange'; const fa = skapad(s, r); r.gast!.sort = 'rovare'; return [pr, fa].every(q => q.del.huvudbonad === a[i].del.huvudbonad && q.klader!.rock === a[i].klader.rock && q.del.frisyr === a[i].del.frisyr); })],
      ['byborna bär aldrig rövarens delar', bybor],
    ];
  },
};

SCENARIER.tatuering = {
  text: 'Steg 10.7.5: tatueringar. En vuxen som varit med om något stort (fällt en varg eller björn, dödat någon, mist någon nära eller blivit vuxen) vill ha ett märke i pannan, på kinden eller på halsen, så gärna som byns sed i motivet drar. En annan vuxen gör det med bennålen på 4 minuter för en vanlig vuxen, och fortare ju skickligare hen är i hantverk (steg 16.3.227), i byns stil, och märket syns i porträttet och står i personens berättelse',
  kor: () => {
    const s = createState(3, START), v = living(s).filter(p => ageOf(p, s.now) >= SIM.ALDER.vuxen);
    const [g, q, r] = v;
    s.seder.v.krig = 1; s.seder.v.natur = -1; // byn drar åt Krig och Värna
    SIM.tatHandelse(s, q, 'strid'); SIM.tatHandelse(s, q, 'jakt'); SIM.tatHandelse(s, r, 'jakt');
    const vill = (q.tatV ?? []).map(x => x.m).join(', '), ingenJakt = !r.tatV;
    // upplevelsen som fastnar hos en vuxen ger lusten
    let fastnat = 0, markt = 0;
    for (const p of v.slice(3)) { SIM.upplev(s, p, 'dodade', 'en rövare'); if (p.upp?.some(u => u.k === 'dodade')) { fastnat++; if (p.tatV?.some(x => x.m === 'strid')) markt++; } }
    // ingen bennål: ingen tatuerar
    const utanNal = SIM.tatVal(s, g);
    SIM.addTool(s, 'nal', g); SIM.setAmount(s, 'kol', 3);
    q.x = g.x + 0.5; q.y = g.y;
    const tid = 4 * SIM.MIN / SIM.kunnaFart(s, g, 'tatuera');
    const d = SIM.tatVal(s, g); // valet väger lusten gånger hantverket (raden tatuera i FORBATTRA), utan tärningskast
    const fore = skapad(s, q), B0 = KARNA.portratt(fore);
    SIM.tatKlar(s, g, d?.q.id);
    const efter = skapad(s, q), B1 = KARNA.portratt(efter);
    const stil = SIM.byStil(s), del = efter.del.tatPanna;
    let skilda = 0, utanfor = 0;
    for (let i = 0; i < B1.px.length; i++) { if (B1.px[i] !== B0.px[i]) skilda++; if (B1.px[i] < -1 || B1.px[i] >= FARGER.length) utanfor++; }
    const rad = (q.hand ?? []).find(h => h[1] === 'markt');
    // pannan är tagen: en jakt efteråt tar inte den platsen
    SIM.tatHandelse(s, q, 'jakt');
    // alla tolv delarna finns i porträttet
    const delar = SIM.TAT_STILAR.flatMap(st => ['panna', 'kind', 'hals'].map(pl => `tat-${st}-${pl}`)), saknas = delar.filter(id => !KARNA.DEL[id]);
    return [
      [`lusten följer seden: striden märks i en by som drar åt Krig, jakten inte i en som drar åt Värna (${vill})`, vill === 'strid' && ingenJakt],
      [`den som dödat någon vill ha märket när upplevelsen fastnat (${markt} av ${fastnat})`, fastnat > 0 && markt === fastnat],
      ['utan bennål tatuerar ingen', !utanNal],
      [`den som har bennålen väljer att tatuera (${d?.q.name ?? 'ingen'}, poängen ${d ? d.sc.toFixed(2) : '–'}), på ${d ? (d.dur / SIM.MIN).toFixed(2) : '–'} minuter med ${g.skill.hantverk.toFixed(1)} i hantverk (4 för en vanlig vuxen)`, d?.q === q && d.m === 'strid' && Math.abs(d.dur - tid) < 0.001 * SIM.MIN],
      [`märket i pannan i byns stil (${del}), och inget kol går åt (${SIM.amountOf(s, 'kol')} kvar, fynd 502)`, del === `tat-${stil}-panna` && !efter.del.tatKind && SIM.amountOf(s, 'kol') === 3 && !q.tatV],
      [`det syns i porträttet (${skilda} punkter), bara i paletten`, skilda > 0 && utanfor === 0],
      [`och står i berättelsen (${rad?.[2] ?? ''})`, !!rad],
      [`tolv delar i porträttet, fyra stilar gånger tre platser (${saknas.join(', ') || 'alla finns'})`, !saknas.length],
    ];
  },
};

SCENARIER.fjaderband = {
  text: 'Halsband av fjädrar (steg 10.7.7): fjädrarna är ett tredje material för halsbandet och trons tecken, en fågels fjädrar och ett rep på 5 minuter, finare än ben och enklare än vargtänder. Halsbandet eller tecknet som bärs syns i porträttet med materialets bild, och halssmycket slumpas inte längre',
  kor: () => {
    const M = SIM.KLADMATERIAL, r = SIM.receptAv('halsband', 'fjaderband'), fagel = DJUR.fagel;
    const finhet = M.benband.finhet < M.fjaderband.finhet && M.fjaderband.finhet < M.tandband.finhet;
    const s = createState(3, START), p = living(s).find(q => ageOf(q, s.now) >= 18)!;
    const bar = (k?: string) => { s.ting = (s.ting ?? []).filter(t => t.bar !== p.id); if (k) { const t = SIM.addTool(s, k, p); t.bar = p.id; } return skapad(s, p).del.smycke ?? null; };
    const utan = bar(), fj = bar('halsband_fjaderband'), tand = bar('halsband_tandband'), ben = bar('halsband_benband'), tecken = bar('tecken_fjaderband');
    // ingen får ett halssmycke av slumpen: bland hundra porträtt utan halsband är inget smycke ett halsband
    const slump = Array.from({ length: 100 }, (_, i) => { const q = { ...p, id: 1000 + i }; return skapad(s, q).del.smycke; }).filter(id => id && KARNA.DEL[id]?.plats === 'hals').length;
    return [
      [`halsbandet av fjädrar tar ${JSON.stringify(r)} på ${SAKER.halsband_fjaderband?.skaffa?.min ?? SIM.PLAGG.halsband.min} minuter`, r.fjadrar === 1 && r.rep === 1 && Object.keys(r).length === 2 && SIM.PLAGG.halsband.min === 5],
      [`fjädrarna är finare än ben och enklare än vargtänder (${M.benband.finhet}, ${M.fjaderband.finhet}, ${M.tandband.finhet}), och trons tecken kan göras av dem`, finhet && !!SAKER.tecken_fjaderband],
      ...(fagel ? [[`en fågel ger fjädrar till ett halsband (${(fagel.slakt as Record<string, number>).fjadrar})`, ((fagel.slakt as Record<string, number>).fjadrar ?? 0) >= r.fjadrar] as [string, boolean]] : []),
      [`porträttet visar det som bärs: inget ${utan ?? '–'}, fjädrar ${fj}, vargtänder ${tand}, ben ${ben}, trons tecken av fjädrar ${tecken}`, (!utan || KARNA.DEL[utan]?.plats !== 'hals') && fj === 'smycke-9' && tand === 'smycke-3' && ben === 'smycke-2' && tecken === 'smycke-9'],
      [`halssmycket slumpas inte (${slump} av 100)`, slump === 0],
    ];
  },
};
SCENARIER.portratt = {
  text: 'Porträtten (steg 5.2.3.1, 5.2.3.3–5.2.3.5): varje person får sina delar ur registret PORTRATT, ett barn ärver dem från mamman och pappan, och samma person blir likadan varje gång, också i en sparad by (allt räknas ur numret och föräldrarna); skönheten väljer de fula delarna och lagren, och beskrivningens vackraste eller fulaste del tas ur ansiktet; humöret, sömnen, sjukdomen, kylan, förbandet och blodet följer spelet, och kläderna och redskapet utrustningen; porträttet och kartfiguren har bara färger ur paletten',
  kor: () => {
    const s = createState(3, START), vuxna = living(s).filter(p => ageOf(p, s.now) >= 20);
    const mor = vuxna.find(p => p.sex === 'k')!, far = vuxna.find(p => p.sex === 'm')!;
    const barn: Person[] = []; for (let i = 0; i < 30; i++) barn.push(SIM.newPerson(s, i % 2 ? 'm' : 'k', s.now, mor, far));
    const alla = [...living(s), ...barn], ett = (p: Person) => JSON.stringify(drag(s, p));
    const forst = alla.map(ett); glomArv(); const igen = alla.map(ett);
    const ANSIKTE = ['huvudform', 'ora', 'nasa', 'oga', 'ogonbryn', 'mun'] as const;
    let fran = 0, delar = 0;
    for (const c of barn) { const d = drag(s, c), m = drag(s, mor), f = drag(s, far); for (const k of ANSIKTE) { delar++; if (d.del[k] === m.del[k] || d.del[k] === f.del[k]) fran++; } }
    const olika = new Set(living(s).map(p => JSON.stringify(drag(s, p).del))).size;
    let utanfor = 0, ritade = 0;
    for (const p of alla) {
      const q = skapad(s, p), B = KARNA.portratt(q), F = KARNA.kartFigur(q, 'fram', 'sta', 'hanga');
      if (B.w === 64 && B.h === 64 && F.w === 14 && F.h === 20) ritade++;
      for (const v of [...B.px, ...F.px]) if (v < -1 || v >= FARGER.length) utanfor++;
    }
    const kon = alla.every(p => drag(s, p).kon === (p.sex === 'k' ? 'kvinna' : 'man')) && barn.every(c => skapad(s, c).alder === 'barn');
    // skönheten (steg 5.2.3.3): nivån följer personen, de vanliga och vackra har inga fula delar, och beskrivningen säger det
    // vackraste eller fulaste som syns i ansiktet
    glomArv();
    const skonOk = alla.every(p => drag(s, p).skonhet === skonNiva(p));
    let fulaDelar = 0;
    for (const p of alla) if (skonNiva(p) >= 0) for (const k of ['huvudform', 'ora', 'nasa', 'oga', 'ogonbryn', 'mun']) if (KARNA.DEL[drag(s, p).del[k] ?? '']?.ful) fulaDelar++;
    const ord = Object.values(ANSIKTSORD);
    let sagt = 0, skona = 0;
    for (const [i, v] of [[0, 19], [1, 2], [2, 1], [3, 20]] as const) {
      const p = living(s)[i]; if (!p) continue;
      p.pot.skonhet = v; glomArv(); skona++;
      const t = SIM.beskrivning(s, p), q = skapad(s, p);
      if (q.skonhet === (v > 10 ? 2 : -2) && (ord.some(o => t.includes(o)) || /ögon|hår/.test(t))) sagt++;
    }
    // kroppen följer spelet (steg 5.2.3.4): sömnen, sjukdomen, kylan, förbandet och blodet
    const kp = living(s)[0], fore = skapad(s, kp);
    kp.task = { act: 'sova', phase: 'do', tx: kp.x, ty: kp.y, until: s.now + 3600e3 } as SIM.Task;
    kp.sjuk = { k: 'forkylning', t0: s.now, tecken: s.now, grad: 0.3, mot: 0, r: 1 }; kp.warm = 0.1;
    kp.skador = [{ d: 'huvud', k: 'skarsar', g: 0.5, b: 1, f: 1 }];
    const efter = skapad(s, kp);
    const kroppOk = fore.humor !== 'sover' && !fore.sjuk && !fore.blod && efter.humor === 'sover' && efter.sjuk && efter.kyla && efter.blod && efter.forband.includes('forband-huvud');
    kp.task = undefined; kp.sjuk = undefined; kp.warm = 0.9; kp.skador = [];
    // kläderna och redskapet följer utrustningen (steg 5.2.3.5): rocken av vargskinn, skorna, bältet och yxan i handen
    for (const t of tingOf(s)) if (t.bar === kp.id || t.hos === kp.id) { t.bar = undefined; t.hos = undefined; }
    const naken = skapad(s, kp);
    for (const k of ['rock_vargskinn', 'skor_kaninskinn', 'balte_rep']) SIM.newTing(s, k, 0, kp.id).bar = kp.id;
    SIM.newTing(s, 'yxa', 0, kp.id).hos = kp.id;
    const kladd = skapad(s, kp);
    const kladOk = !naken.klader.rock && !naken.klader.skor && !naken.del.redskap && kladd.klader.rock === 'vargskinn' && kladd.klader.skor && kladd.klader.balte && kladd.del.redskap === 'redskap-yxa';
    // porträttraden (steg 11.1.43): symbolen för det behov som ligger längst under sin gräns står vid namnet
    utanWebblasare(); setByn(s);
    const bp = vuxna[0]; bp.hunger = 0.01; const lagMat = lagstBehov(bp)?.ikon === 's_mat'; bp.hunger = 1;
    bp.warm = -1; const lagKyla = lagstBehov(bp)?.ikon === 'sym_frysa';
    return [
      ['porträttraden visar symbolen för det lägsta behovet: mat för den hungriga, kyla för den som fryser (steg 11.1.43)', lagMat && lagKyla],
      [`kläderna och redskapet följer utrustningen (${kladd.klader.rock}, ${kladd.klader.skor}, ${kladd.klader.balte}, ${kladd.del.redskap})`, kladOk],
      ['samma person blir likadan igen, när allt räknas om', forst.every((v, i) => v === igen[i])],
      [`porträttet följer kroppen: sover, sjuk, fryser, förband och blod (${efter.humor}, ${efter.sjuk}, ${efter.kyla}, ${efter.forband.join('/')}, ${efter.blod})`, kroppOk],
      [`barnen ärver ansiktet: ${fran} av ${delar} delar från mamman eller pappan (minst 80 %)`, fran >= delar * 0.8],
      [`de första i byn ser olika ut (${olika} olika av ${living(s).length})`, olika === living(s).length],
      ['könet följer personen och barnen ritas som barn', kon],
      ['skönheten i porträttet följer personens skönhet (−2 till 2)', skonOk],
      [`de vanliga och vackra har inga fula delar i ansiktet (${fulaDelar})`, fulaDelar === 0],
      [`beskrivningen säger det vackraste eller fulaste som syns i ansiktet (${sagt} av ${skona})`, sagt === skona],
      [`porträttet (64 × 64) och kartfiguren (14 × 20) ritas för alla ${alla.length} (${ritade}) med bara palettens färger (${utanfor} utanför)`, ritade === alla.length && utanfor === 0],
    ] as Koll[];
  },
};

SCENARIER.processgrupp = {
  text: 'Steg 9.2.60: när testet stoppar en process efter tidsgränsen (korProcess i pool.ts) stoppas hela gruppen av processer den startat, inte bara den; och pulsen stoppar bara en process som hängt sig, aldrig en långsam (testkedjan efter v530)',
  kor: () => {
    const ut = execFileSync(process.execPath, ['--import', 'tsx', fileURLToPath(new URL('../processgrupp.ts', import.meta.url))], { encoding: 'utf8' });
    const r = JSON.parse(ut.trim().split('\n').pop()!) as { pid: number; kvar: boolean; stoppad: boolean; hangStoppad: boolean; langsamKlar: boolean };
    return [
      ['processen som aldrig blev klar stoppades efter tidsgränsen', r.stoppad],
      [`och den den startade (pid ${r.pid}) lever inte kvar`, r.pid > 0 && !r.kvar],
      ['en by som hängt sig (inga slag i spelet) stoppades av pulsen', r.hangStoppad],
      ['men en långsam by som räknade slag hela tiden fick bli klar', r.langsamKlar],
    ];
  },
};

SCENARIER.arbetstid = {
  text: 'Steg 9.2.63: varje handling har ett tidsslag (ett arbete i TIDSLAG eller en stund), och vakten i npm test och npm run balans larmar när ett arbete tar längre tid än sitt slag',
  kor: () => {
    const nu = 0, MIN = 60_000;
    const kniv30 = SIM.forLangtArbete({ act: 'kniv', until: nu + 30 * MIN }, nu), kniv3 = SIM.forLangtArbete({ act: 'kniv', until: nu + 3 * MIN }, nu);
    const vila = SIM.forLangtArbete({ act: 'vila', until: nu + 300 * MIN }, nu);
    // vattnet genom isen (steg 12.1.159): hålet hör inte till arbetet, och vakten drar av den tid hålet tog när arbetet
    // började, också när yxan sedan tagits av någon annan i samma slag
    const s = createState(1, START), p = living(s).find(q => ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    s.is = { vatten: 0, cm: 20 } as typeof s.is; SIM.setStock(s, { sten: 0 });
    const yxa = SIM.addTool(s, 'yxa', p), hal = SIM.halMin(s, p, p.x, p.y);
    const vt = { act: 'vatten', phase: 'do', until: s.now, tool: 'vattensack' } as SIM.Task; SIM.startWork(s, p, vt);
    s.ting = tingOf(s).filter(t => t !== yxa);
    const efter = SIM.halMin(s, p, p.x, p.y), vattenLarm = SIM.forLangtArbete(vt, s.now, halTidVid(s, p, vt)), utanMinne = SIM.forLangtArbete(vt, s.now, efter);
    return [
      [`vatten genom 20 cm is med yxan: hålet ${hal.toFixed(1)} min, arbetet ${((vt.until - s.now) / MIN).toFixed(2)} min, och utan yxan svarar halMin ${efter} efteråt`, hal > 0 && efter < hal && Math.abs((vt.until - s.now) / MIN - hal - SIM.TORST.fyllSek / 60) < 1e-6],
      [`vakten larmar inte när yxan tagits under slaget (${vattenLarm ?? 'inget larm'}), som den gjorde med halMin efteråt (${utanMinne ?? 'inget larm'})`, !vattenLarm && !!utanMinne],
      [`kniven har slaget ${SIM.tidSlagAv('kniv')}, och vakten larmar när den får 30 minuter (${kniv30 ?? 'inget larm'})`, SIM.tidSlagAv('kniv') !== 'stund' && !!kniv30],
      ['men inte när den tar 3 minuter', !kniv3],
      [`att vila är en stund (${SIM.tidSlagAv('vila')}) och får ta hur lång tid som helst`, SIM.tidSlagAv('vila') === 'stund' && !vila],
    ];
  },
};

SCENARIER.bjornrovare = {
  text: 'Steg 12.1.162 och 12.1.258: npm run strid räknar björnens strider mot rövare för sig (Björnen mot rövarna) och inte som anfall mot byn, också när alla rövare dog; striden bär själv vad den gällde',
  kor: () => {
    // doda = alla rövare dör i striden och tas ur s.people före slutet (steg 12.1.258): striden bär själv vad den gällde
    const strid = (rovare: boolean, doda = false) => {
      const s = createState(1, START);
      if (rovare) SIM.rovarnaKommer(s, 4, true);
      const folk = rovare ? (s.rovare ? SIM.rovarna(s, s.rovare) : []) : living(s).filter(p => ageOf(p, s.now) >= SIM.ALDER.vuxen).slice(0, 2);
      SIM.bjornStrid(s, 999, folk, false, 'skada');
      const g = SIM.kartStrider(s)[SIM.kartStrider(s).length - 1];
      if (doda && g) { // alla rövare dör och tas ur s.people; striden går till slut och rapporten säger vad den gällde
        const ids = new Set(folk.map(p => p.id));
        for (const p of folk) p.died = s.now;
        s.people = s.people.filter(p => !ids.has(p.id));
        for (let i = 0; i < 200 && SIM.kartStrider(s).includes(g); i++) step(s, 5);
        const rp = s.stridRapporter?.[s.stridRapporter.length - 1];
        return { n: folk.length, orsak: SIM.kartStrider(s).includes(g) ? 'striden tog inte slut' : rp?.orsak ?? 'ingen rapport' };
      }
      return { n: folk.length, orsak: g ? g.orsak : 'ingen strid' };
    };
    const r = strid(true), d = strid(true, true), b = strid(false);
    return [
      [`björnen mot ${r.n} rövare räknas som ${r.orsak}`, r.n > 0 && r.orsak === SIM.BJORN_MOT_ROVARNA],
      [`björnen mot ${d.n} rövare som alla dog räknas som ${d.orsak}`, d.n > 0 && d.orsak === SIM.BJORN_MOT_ROVARNA],
      [`björnen mot ${b.n} bybor räknas som ${b.orsak}`, b.n > 0 && b.orsak === 'Anfölls av en björn'],
    ];
  },
};

SCENARIER.ritplats = {
  text: 'Allt som ritas följer bilden (steg 10.2.19): ritkoden i ui/ läser aldrig en persons plats i simuleringen (p.x och p.y i slutet av slaget) utan platsen i bilden (posOf, sparPlats, rovarPlats). Vakten letar efter rader som läser p.x eller q.x bredvid living( eller .people, och efter { x: p.x, y: p.y }',
  kor: () => {
    const dir = fileURLToPath(new URL('../../ui/', import.meta.url)), fel: string[] = [];
    for (const f of readdirSync(dir).filter(n => n.endsWith('.ts'))) {
      readFileSync(dir + f, 'utf8').split('\n').forEach((rad, i) => {
        if (/posOf|sparPlats|rovarPlats|\(en hög, ingen person\)|\(platsen i bilden/.test(rad)) return; // (raderna som läser platsen i bilden är märkta)
        const folk = /living\(|\.people\b/.test(rad) && /\b[pq]\.[xy]\b/.test(rad), par = /x: [pq]\.x, y: [pq]\.y/.test(rad);
        if (folk || par) fel.push(`${f}:${i + 1}`);
      });
    }
    return [[`ingen ritkod läser en persons plats i simuleringen (${fel.join(', ') || 'inga'})`, fel.length === 0]];
  },
};

// vakten ordvis (steg 16.3.80): RADBRYT_MATA (radbryt.ts, samma mätning som npm run granska) körs på rutor som ritas med spelets
// stilmall i webbläsaren. Prov med en känd bild: en spalt i ett rutnät som bryts ord för ord bredvid en nästan tom spalt, ett värde
// i en flexrad som bryts fast texten bredvid är kort, en smal låda i en bred ruta, och tre som inte ska larma (ett vanligt stycke,
// en .kv-lista där värdet bryts på två rader för att det är långt, och en hel ruta som är smal, där det inte finns plats bredvid).
// Sedan rutorna som steg 16.3.66–16.3.79 rättade (halmbädden, behoven, Hälsa och Styret), på datorn och i mobilen: utan larm
// med stilmallen nu, och med larm när en av de gamla reglerna sätts tillbaka
type OrdvisProv = { namn: string; html: string; bredd?: number; fonster?: number };
export const ORDVIS_PROV: (OrdvisProv & { larm: boolean })[] = [
  { namn: 'spalt i ett rutnät', larm: true, html: '<div style="display:grid;grid-template-columns:56px 1fr;gap:4px 10px"><div>Förvaringen av maten i byn</div><div>3</div></div>' },
  { namn: 'spalt i ett rutnät på två rader', larm: true, html: '<div style="display:grid;grid-template-columns:72px 1fr;gap:4px 10px"><div>Maten i förrådet</div><div>3</div><div>Ved</div><div>4</div></div>' },
  { namn: 'värde i en flexrad', larm: true, html: '<div style="display:flex;justify-content:space-between;gap:8px"><span>Mat</span><span style="width:64px;text-align:right">räcker i tre år till</span></div>' },
  { namn: 'smal låda i en bred ruta', larm: true, html: '<div style="width:70px">Ett par ord som bryts här</div>' },
  { namn: 'vanligt stycke', larm: false, html: '<p>Byn har mat för tre år och ved för två vintrar, och ingen behöver gå hungrig så länge fisket håller i sig.</p>' },
  { namn: 'långt värde i en .kv-lista', larm: false, html: '<dl class="kv"><dt>Görs av</dt><dd>Två benbitar som borras och slipas vid snickarbänken av den som kan tekniken Flöjt</dd><dt>Hus</dt><dd>2</dd></dl>' },
  { namn: 'en smal ruta utan plats bredvid', larm: false, bredd: 90, html: '<p>Ett par ord som bryts här</p>' },
];
export async function ordvisVakt(css = MALLEN()) {
  const vyer: OrdvisProv[] = [];
  { // halmbädden (16.3.67)
    const s = createState(3, START); utanWebblasare(); setByn(s);
    const z0 = SIM.zonesOf(s)[0], st: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'halmbadd', x: z0.x, y: z0.y, kvar: 0 };
    (s.stationer ??= []).push(st); SIM.touch(s); ui.stationId = st.id;
    const html = stationFlik.html!(); vyer.push({ namn: 'halmbädden', html }, { namn: 'halmbädden (mobil)', html, fonster: 390 });
  }
  { // behoven och Hälsa (16.3.72, 16.3.75)
    const s = SIM.cloneState(testBy(3)); utanWebblasare(); setByn(s);
    const p = living(s).find(x => ageOf(x, s.now) >= SIM.UPPV.fran) ?? living(s)[0];
    p.task = { ...(p.task ?? {}), act: 'sova', phase: 'do' } as Person['task'];
    SIM.skada(s, p, 'armH', 'skarsar', 0.6, 'olycka', 'i testet'); SIM.skada(s, p, 'benV', 'benbrott', 0.5, 'olycka', 'i testet');
    const n = SIM.naringOf(p); n.fett = 0; p.hunger = SIM.mattnad(n);
    ui.selected = p.id; ui.personDel = 'behov'; stangAllaHjalp();
    for (const k of ['torst', 'humor', 'hunger', 'rest', 'social', 'health', 'warm', 'toa']) hjalpKlick({ closest: () => ({ dataset: { hjalp: `b-${k}-${p.id}` } }) } as unknown as HTMLElement);
    const behov = personFlik.html!(); stangAllaHjalp(); ui.personDel = 'halsa'; const halsa = personFlik.html!();
    vyer.push({ namn: 'behoven', html: behov }, { namn: 'behoven (mobil)', html: behov, fonster: 390 }, { namn: 'Hälsa', html: halsa }, { namn: 'Hälsa (mobil)', html: halsa, fonster: 390 });
  }
  { // Styret (16.3.76)
    const s = SIM.cloneState(testBy(1, b => !!SIM.ledareOf(b))); utanWebblasare(); setByn(s); s.styre!.pabud ??= {};
    ui.styreDel = 'styre'; stangAllaHjalp(); hjalpKlick({ closest: () => ({ dataset: { hjalp: 'styre' } }) } as unknown as HTMLElement);
    const html = styre.html!(); stangAllaHjalp(); vyer.push({ namn: 'Styret', html }, { namn: 'Styret (mobil)', html, fonster: 390 });
  }
  const stil = [...css.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
  const typsnitt = /<link rel="stylesheet" href="([^"]+)">/.exec(css)?.[1];
  const { chromium } = await import('playwright');
  const b = await chromium.launch(process.env.CLAUDE_CODE_REMOTE && fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const mat = async (prov: OrdvisProv[]) => {
    const ut: { namn: string; larm: RadLarm[] }[] = [];
    for (const v of prov) {
      const pg = await b.newPage({ viewport: { width: v.fonster ?? 1400, height: 800 } });
      await pg.setContent(`<!doctype html><html><head><meta charset="utf-8">${typsnitt ? `<link rel="stylesheet" href="${typsnitt}">` : ''}<style>${stil}</style></head><body><div class="panel ruta" style="top:0;left:0${v.bredd ? `;width:${v.bredd}px` : ''}"><div class="panelkropp">${v.html}</div></div></body></html>`, { waitUntil: 'load', timeout: 15000 }).catch(() => undefined);
      await pg.evaluate('document.fonts && document.fonts.ready');
      const larm = (await pg.evaluate(`(${RADBRYT_MATA})(${JSON.stringify({ g: RADBRYT, vy: v.namn })})`) as RadLarm[]).filter(l => l.vakt === 'ordvis');
      ut.push({ namn: v.namn, larm }); await pg.close();
    }
    return ut;
  };
  try { return { prov: await mat(ORDVIS_PROV), vyer: await mat(vyer) }; } finally { await b.close(); }
}
SCENARIER.ordvis = {
  text: 'Vakten ordvis i radbrytningarna larmar när en text bryts nästan ord för ord, eller en spalt är för smal, fast det finns plats bredvid, och är tyst i rutorna som steg 16.3.66–16.3.79 rättade',
  kor: async () => {
    const nu = await ordvisVakt(), mall = MALLEN();
    // de gamla reglerna: etikettkolumnen 100 punkter (16.3.67), värdet i .thoughts utan egen bredd (16.3.72) och skaderaden i Hälsa
    // som ett rutnät där mitten inte får sin fulla bredd (16.3.75; raden är en flexrad sedan 16.3.167)
    const gamla: [RegExp | string, string][] = [
      ['grid-template-columns: fit-content(100px) minmax(0, 1fr)', 'grid-template-columns: 100px minmax(0, 1fr)'],
      [/\.thoughts li > span \{[^}]*\}/, '.thoughts li > span { }'],
      [/\.skador li \{[^}]*\}/, '.skador li { display: grid; grid-template-columns: 22px minmax(0, 1fr) auto; gap: 6px; align-items: baseline; font-size: 14px; }'],
    ];
    const satta = gamla.filter(([a]) => typeof a === 'string' ? mall.includes(a) : a.test(mall)).length;
    const gammal = await ordvisVakt(gamla.reduce((m, [a, b]) => m.replace(a, b), mall));
    const visa = (xs: { namn: string; larm: RadLarm[] }[]) => xs.map(x => `${x.namn}: ${x.larm.length ? x.larm.map(l => `${l.sak} (${l.matt})`).join(', ') : 'inget larm'}`).join('; ');
    const ja = ORDVIS_PROV.filter(p => p.larm).map(p => p.namn), nej = ORDVIS_PROV.filter(p => !p.larm).map(p => p.namn);
    return [
      [`vakten larmar för ${ja.join(', ')}: ${visa(nu.prov.filter(x => ja.includes(x.namn)))}`, nu.prov.filter(x => ja.includes(x.namn)).every(x => x.larm.length > 0)],
      [`vakten larmar inte för ${nej.join(', ')}: ${visa(nu.prov.filter(x => nej.includes(x.namn)))}`, nu.prov.filter(x => nej.includes(x.namn)).every(x => !x.larm.length)],
      [`inga larm i rutorna som steg 16.3.66–16.3.79 rättade, på datorn och i mobilen: ${visa(nu.vyer)}`, nu.vyer.length === 8 && nu.vyer.every(x => !x.larm.length)],
      [`med de gamla reglerna (${satta} av ${gamla.length} satta tillbaka) larmar vakten i behoven och i Hälsa: ${visa(gammal.vyer.filter(x => x.larm.length))}`,
        satta === gamla.length && ['behoven', 'Hälsa'].every(n => gammal.vyer.some(x => x.namn.startsWith(n) && x.larm.length))],
    ];
  },
};
