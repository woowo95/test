import { och, spelTid, styck } from '../sim/ord';
import { handPlatser } from '../sim/utrustning';
import { hasIcon, iconImg, kvSvg, tecknet } from '../ikoner';
import { framstegSvg } from './framsteg';
import { halsa, moodOf, kalender, NORMAL, kvEffekt, kvHaller, kvNamn, kvOf, kvVarde, viktOf, HOUR, KROPP, TORST, LogEntry, MIN, Person, REL, byId, capacity, carryKind, clamp, isParent, isSick, ledareOf, load, num, anseende, sak, sakNamn, skadeLista, timeLabel, egetNamn } from '../sim';
import { s, ui, uppgiftVid, vidNyBy } from './lage';

// små hjälpare för text, tal, färger och staplar som alla delar av gränssnittet använder
//
// Ur den långa kodkartan (steg 16.1.47):
// `hjalpKnapp`/`hjalpText`: förklarande text bakom en ?-knapp (symboler först). `PRICKAR`: prickarna på figuren (sjuk,
// väntar barn), samma i listorna; `prickar(p)` i listorna lägger till de små symbolerna i registret `MARKEN` (ledaren,
// skadad; steg 3.10.5). `ansTecken` (anseendets symbol ★ ☠ 😇 😐 😈 som pixelsymbol) och `ansStapel` (anseendet i byn, a/(r
// + `ANS_KAND`), neutralt i mitten) för invånarlistan och Rykten. `trendD` = uppmätt ändring per timme (eller inget),
// `tempBar`/`tempOrd`: temperaturstapeln med idealet i mitten och ordet för den
export const $ = (id: string) => document.getElementById(id)!;
export const esc = (t: string) => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
export { num }; // decimalkomma (format.ts), här för gränssnittets skull
export const fmtN = (n: number) => String(n > 0 && n < 1 ? 1 : Math.round(n)); // förråd och stackar: alltid hela tal
export const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
export const times = (n: number) => `${n} ${n === 1 ? 'gång' : 'gånger'}`;
// ett tidsspann i spelets tid, i hela tal (steg 12.1.120, spelTid i ordlagret): "två månader", "ett år"
export const durTxt = (ms: number) => spelTid(Math.max(0, ms));
// året och tidsstaven i sidhuvudet har samma förklaring (steg 11.1.5): kopplingen till den riktiga klockan, dagen i tidsåldern och klockan
const klSlag = (t: number) => { const d = new Date(t); return `kl. ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
export function tidForklaring(t: number) {
  const k = kalender(s, t);
  return `${timeLabel(s, t)}, dag ${k.dag} av ${k.av}, ${klSlag(t)}.\nEtt år i spelet är ett dygn i verkligheten, och en tidsålder är en vecka.`;
}
export function clockTxt(t: number) { return `${timeLabel(s, t)}, ${klSlag(t)}`; }

// ämnets symbol i 8 punkter (steg 9.2.10): en per ämne i AMNEN, vädret efter sin sort
export function amneIkon(x: { k: string; i?: string } | undefined) {
  if (!x) return undefined;
  const k = x.k === 'vader' ? 'amne_vader_' + (x.i?.replace('vader_', '') ?? 'klart') : 'amne_' + x.k;
  return hasIcon(k) ? k : undefined;
}

// färger
export function hsl(h: number, sat: number, l: number) {
  const k = (n: number) => (n + h / 30) % 12, a = sat * Math.min(l, 1 - l);
  const f = (n: number) => l - a * clamp(Math.min(k(n) - 3, 9 - k(n)), -1, 1);
  return (Math.round(f(0) * 255) << 16) | (Math.round(f(8) * 255) << 8) | Math.round(f(4) * 255);
}
export const cssFarg = (c: number) => '#' + c.toString(16).padStart(6, '0');
// personens egen färg, blekare när hen sover (figuren på kartan), och samma som css
export const personFarg = (p: Person, sover = false) => hsl(p.hue, sover ? 0.15 : 0.5, sover ? 0.5 : 0.58);

// staplar
// en stapel i tio rutor (steg 5.3.2.4, som personrutan i bildstilen): en ruta lyser för var tionde del, avrundat
const RUTOR = 10;
const rutor = (tand: number, cls = 'p') => Array.from({ length: RUTOR }, (_, k) => k < tand ? `<i class="${cls}"></i>` : '<i></i>').join('');
export function bar(v: number, cls = '', tr = '') { return `<span class="bar ${cls}">${rutor(Math.round(clamp(v, 0, 1) * RUTOR))}</span>${tr}`; }
// när en stapel eller ett porträtt märks som låg (röd). Det är bara bildens gränser; där simuleringen har en egen gräns läser
// bilden den (KROPP.kallt, KROPP.svag, KROPP.toaBehov). Gränserna skiljer sig med avsikt: porträttraden varnar vid sämre värden än rutan
export const LAG = {
  humor: 0.35, // stapeln för humör (porträttets ruta och invånarlistan)
  olycklig: 0.25, // humöret är så lågt att personen kallas olycklig (moodWord), och porträttet i raden märks
  hunger: 0.25, // mättnad (porträttets ruta, och porträttet i raden)
  halsa: 0.5, // hälsa (porträttets ruta och personfliken)
  varmeRad: 0.3, // porträttet i raden märks när värmen är under detta (stapeln märks vid KROPP.kallt)
  skick: 0.5, // skicket på ett redskap eller en vägg (condBar)
} as const;
export const condBar = (c: number) => bar(c, c < LAG.skick ? 'low' : '');
// förklaringar bakom en ?-knapp (symboler först): knappen och texten har samma id, och ett tryck på knappen visar eller döljer texten
const oppna = new Set<string>();
export const stangAllaHjalp = () => oppna.clear(); // scenariokörningen: inget är utfällt när nästa scenario börjar (steg 12.1.113)
// en berättelse som fälls ut (steg 11.1.3): boksymbolen i stället för ?-knappen, som bara är till för förklaringar
export const berattelseKnapp = (id: string, title: string) => `<button type="button" class="hjalp bok" data-hjalp="${id}" aria-expanded="${oppna.has(id)}" title="${esc(title)}" aria-label="${esc(title)}">${tecknet('berattelse', '📜', 14)}</button>`;
// delraden överst i en flik (steg 11.1.25 och 13.10.15): symbolerna på en rad, och namnet under den valda delen; de andras namn
// kommer fram när man håller musen över eller trycker. attr = attributet som väljer delen (data-sdel, data-odel …)
export const delRad = (attr: string, delar: readonly { id: string; tecken: string; namn: string }[], vald: string) =>
  `<div class="pdelar namngivna" role="tablist">${delar.map(d => `<button type="button" role="tab" ${attr}="${d.id}" aria-selected="${d.id === vald}" title="${esc(d.namn)}"><span class="deltecken">${d.tecken}</span><span class="delnamn">${esc(d.namn)}</span></button>`).join('')}</div>`;
// en länk till en kategori i Krönikan (steg 11.1.40): öppnar Krönikan med kategorin vald (panel.ts)
export const kronikaLank = (kat: string, text: string, ar?: number) => `<button type="button" class="lank" data-visa="kronika" data-kkat-lank="${kat}"${ar !== undefined ? ` data-kar-lank="${ar}"` : ''}>${esc(text)}</button>`; // ar = krönikan öppnas på det året (steg 11.1.64)
// hur länge det är kvar, i spelets ord (steg 11.1.40): "ungefär 2 år", "en tidsålder", "några timmar"
export const omUngefar = (ms: number) => spelTid(Math.max(0, ms)); // samma ord överallt (steg 12.1.120)
// en länk till en annan flik (steg 11.1.15): ett tryck öppnar den (panel.ts)
export const flikLank = (flik: string, text: string) => `<button type="button" class="lank" data-visa="${flik}">${esc(text)}</button>`;
export const hjalpKnapp = (id: string, title: string) => `<button type="button" class="hjalp" data-hjalp="${id}" aria-expanded="${oppna.has(id)}" title="${esc(title)}" aria-label="${esc(title)}">?</button>`;
export const hjalpText = (id: string, html: string) => oppna.has(id) ? html : '';
// en rad som fälls ut vid ett tryck (steg 11.1.2): attributen, och klassen falla på samma element ger ▸ eller ▾ först på raden
// (en regel i template.html, efter aria-expanded), så att pilen ser likadan ut i alla flikar och rutor
export const fallUt = (id: string, grupp?: string) => `data-hjalp="${id}"${grupp ? ` data-hjalp-grupp="${grupp}"` : ''} aria-expanded="${oppna.has(id)}" tabindex="0" role="button"`;
export const hjalpOppen = (id: string) => oppna.has(id);
// data-hjalp-grupp: bara en i gruppen är öppen åt gången (de vars id börjar likadant, t.ex. kroppens delar)
export function hjalpKlick(el: HTMLElement) {
  const b = el.closest<HTMLElement>('[data-hjalp]');
  if (!b) return false;
  const id = b.dataset.hjalp!, g = b.dataset.hjalpGrupp;
  if (oppna.delete(id)) return true;
  if (g) for (const x of oppna) if (x.startsWith(g)) oppna.delete(x);
  oppna.add(id);
  return true;
}
// pil vid en stapel som ändras märkbart just nu: jämför med värdet för en stund sedan (speltid). Gränsen är per stapel och
// timme, under hur fort stapeln brukar ändras (mättnaden sjunker 1/16 i timmen, vilan högst 0,06)
const TREND: Record<string, number> = { humor: 0.08, hunger: 0.03, rest: 0.03, social: 0.03, health: 0.03, warm: 0.08, toa: 0.08, torst: 0.08 };
const trendHist = new Map<string, { v: number; t: number; d: number; m?: boolean }>(); // m = d är uppmätt
vidNyBy.push(() => trendHist.clear());
export function trend(p: Person, key: string, v: number) {
  const id = p.id + ':' + key, h = trendHist.get(id), now = s.now;
  if (!h || now < h.t) { trendHist.set(id, { v, t: now, d: 0 }); return ''; }
  if (now - h.t >= 10 * MIN) { h.d = (v - h.v) / ((now - h.t) / HOUR); h.v = v; h.t = now; h.m = true; }
  const g = TREND[key] ?? 0.08;
  return h.d > g ? '<span class="trend up" title="Stiger">▲</span>' : h.d < -g ? '<span class="trend down" title="Sjunker">▼</span>' : '';
}

// uppmätt ändring per timme (speltid) för det trend följer, eller undefined innan något är mätt
export function trendD(p: Person, key: string) { const h = trendHist.get(p.id + ':' + key); return h?.m ? h.d : undefined; }
// temperaturen: idealet i mitten (p.warm = 1), kallt åt vänster och för varmt åt höger (steg 2.3.4, upp till KROPP.maxVarm)
// temperaturen: kallt till vänster och varmt till höger, och rutan där kroppen är lyser
export function tempBar(w: number, tr = '') {
  const i = Math.min(RUTOR - 1, Math.floor(clamp(w / KROPP.maxVarm, 0, 1) * RUTOR));
  return `<span class="bar temp${w < KROPP.kallt ? ' low' : w > KROPP.forVarm ? ' high' : ''}">${Array.from({ length: RUTOR }, (_, k) => `<i class="t${k}${k === i ? ' p' : ''}"></i>`).join('')}</span>${tr}`;
}
export function tempOrd(w: number) { return w > KROPP.forVarm ? 'För varm' : w > 1.1 ? 'Varm' : w >= 0.85 ? 'Lagom' : w >= KROPP.kallt ? 'Sval' : w >= KROPP.farligt ? 'Fryser' : 'Farligt kall'; }

// personer
export function pLink(p?: Person) { return p ? `<button class="plink" data-id="${p.id}" type="button">${esc(p.name)}</button>` : '–'; }
export function moodWord(m: number) { return m > 0.75 ? 'Lycklig' : m > 0.55 ? 'Nöjd' : m > 0.4 ? 'Okej' : m > LAG.olycklig ? 'Nedstämd' : 'Olycklig'; }
export function relWord(p: Person, q: Person, op: number) {
  if (p.partner === q.id) return 'Partner';
  if (isParent(p, q)) return 'Barn';
  if (isParent(q, p)) return 'Förälder';
  if ((p.mother !== undefined && p.mother === q.mother) || (p.father !== undefined && p.father === q.father)) return 'Syskon';
  return opOrd(op);
}
// vad man tycker om någon i ett ord (relWord utan släkten)
export const opOrd = (op: number) => op > REL.naraVan ? 'Nära vän' : op > REL.vanOrd ? 'Vän' : op > REL.osams ? 'Bekant' : op > REL.ovan ? 'Ogillar' : 'Ovän';
// egenskaper och färdigheter räknas 0–20 men visas på skalan 0–10 (steg 3.10.5 och 11.1.47): bara visningen ändras
export const tioSkala = (v: number, d = 1) => { const x = v / 2; return Number.isInteger(x) ? String(x) : num(x, d); };
// en stapel från mitten, −1 till 1 (sederna, hållningen och anseendet); cls = klasserna efter sbar
export const mittStapel = (v: number, cls = '') => { const w = Math.round(Math.min(1, Math.abs(v)) * 50); return `<span class="sbar${cls}"><span style="${v >= 0 ? `left:50%;width:${w}%` : `left:${50 - w}%;width:${w}%`}"></span></span>`; };
// pilen med ändringen från a till b (minustecknet är −, steg 11.1.60); lika = det som står när inget ändrats
export const andring = (a: number, b: number, lika = '=') => { const d = b - a; return d > 0 ? `{sym_pil_upp} +${d}` : d < 0 ? `{sym_pil_ned} −${-d}` : lika; };
// varorna som symboler med antalet, och namnet när musen är över
export const varorSym = (v: readonly { k: string; n: number }[], storlek = 14) => v.map(w => `<span title="${esc(styck(w.n, w.k))}">${iconImg(w.k, storlek)}${w.n > 1 ? w.n : ''}</span>`).join(' ') || '–';
export const sickNow = (p: Person) => isSick(p, s.now);
// det behov som är lägst (steg 11.1.43 och 16.3.332): av mat, vätska, värme, hälsa och humör under sin gräns det som ligger längst
// under, och dess symbol står vid namnet. Törsten räknas först när den är farlig (TORST.farligt), eftersom var och en dricker i
// tid; vanlig törst, vila, sällskap och toa har ingen rad av samma skäl
const BEHOV_LAG: { namn: string; ikon: string; v: (p: Person) => number; grans: () => number }[] = [
  { namn: 'Hungrig', ikon: 's_mat', v: p => p.hunger, grans: () => LAG.hunger },
  { namn: 'Mycket törstig', ikon: 'sym_droppe', v: p => p.torst, grans: () => TORST.farligt },
  { namn: 'Fryser', ikon: 'sym_frysa', v: p => p.warm, grans: () => LAG.varmeRad },
  { namn: 'Svag hälsa', ikon: 'sym_hjarta_rott', v: p => halsa(p), grans: () => KROPP.svag },
  { namn: 'Olycklig', ikon: 'sym_grata', v: p => moodOf(p, s.now), grans: () => LAG.olycklig },
];
export function lagstBehov(p: Person) {
  let b: (typeof BEHOV_LAG)[number] | undefined, min = 1;
  for (const x of BEHOV_LAG) { const g = x.grans(), d = g > 0 ? x.v(p) / g : 1; if (x.v(p) < g && d < min) { min = d; b = x; } }
  return b;
}
// behovets symbol i bild: ikonen, annars bildstilens symbol som {sym_…}, som symboler.ts byter när den kommer in i sidan
export const lagstTecken = (lag: { ikon: string }) => tecknet(lag.ikon, `{${lag.ikon}}`, 16);
// de små symbolerna vid namnet (steg 3.10.5): ledaren och den som är skadad, med symbolen för den
// svåraste skadan. namn = det som står vid musen, ikon = bildens nyckel i ikoner.ts
// oppnar = personens del som ett tryck på symbolen öppnar (steg 9.2.70), visa = byns flik (steg 11.1.42: alla märken öppnar det de gäller)
const MARKEN: { har: (p: Person) => boolean; namn: (p: Person) => string; forkl: string; ikon: (p: Person) => string; oppnar?: string; visa?: string }[] = [
  { har: p => ledareOf(s)?.id === p.id, namn: () => 'Byns ledare', forkl: 'Lägger fram påbud och lagar och väger tyngst i sederna och omröstningarna. Tryck för Styre', ikon: () => 'ledarskap', visa: 'styre' },
  { har: p => !!p.skador?.length, namn: p => `Skadad: ${skadeLista(p, s.now).map(r => r.namn.toLowerCase()).join(', ')}`, forkl: 'Går och arbetar sämre tills skadorna läkt. Tryck för hälsan', ikon: p => skadeLista(p, s.now)[0].ikon, oppnar: 'halsa' },
  { har: p => isSick(p, s.now), namn: () => 'Sjuk', forkl: 'Vilar mer och orkar mindre tills hen blivit frisk. Tryck för hälsan', ikon: () => 's_inf', oppnar: 'halsa' },
  { har: p => p.pregnantSince !== undefined, namn: () => 'Väntar barn', forkl: 'Barnet föds efter nio månader. Tryck för att se hur långt det gått', ikon: () => 's_barn', oppnar: 'halsa' },
];
// märkena som symboler med namnet och förklaringen vid musen (steg 9.2.6); ord = ordet skrivs också ut (rutan i hörnet, som inte går
// att hålla musen över)
export const prickar = (p: Person, ord = false) => MARKEN.filter(m => m.har(p)).map(m => { const n = m.namn(p); return ` <span class="mark${m.oppnar || m.visa ? ' klick' : ''}"${m.oppnar ? ` data-pdel="${m.oppnar}"` : ''}${m.visa ? ` data-visa="${m.visa}"` : ''} title="${esc(`${n}. ${m.forkl}`)}" aria-label="${esc(n)}">${iconImg(m.ikon(p), 12)}</span>${ord ? ' ' + esc(n.toLowerCase()) : ''}`; }).join('');
// anseendet och minnet efter döden som pixelsymboler (steg 3.6.11, anseendeSym och dodSymbol i rykten.ts), med tecknet om bilden saknas
const ANS_IKON: Record<string, string> = { '★': 'i_legend', '☠': 'i_okand', '😇': 'a_gott', '😐': 'a_blandat', '😈': 'a_daligt' };
export const ansTecken = (a: string, px = 16) => tecknet(ANS_IKON[a] ?? '', a, px);
// anseendet i byn som en stapel med neutralt i mitten (steg 3.10.5): gott minus ont delat med hur känd hen är, och den som
// knappt är känd står nära mitten (ANS_KAND läggs till ryktbarheten)
const ANS_KAND = 3;
export function ansStapel(om: number) {
  const { r, a } = anseende(s, om), v = clamp(a / (r + ANS_KAND), -1, 1);
  return mittStapel(v, ` ans${v < 0 ? ' neg' : ''}`);
}
// en stack i en lista: symbolen och namnet. Ett påbörjat redskap har det det ska bli med timglaset bredvid
// kvaliteten (steg 2.2.2): nivån och vad den gör jämfört med en normal sak, för texten när musen är över märket (kvSvg)
const procent = (x: number) => `${x >= 1 ? '+' : '−'}${Math.round(Math.abs(x - 1) * 100)} %`;
export const kvText = (t: { q?: number }) => kvOf(t) === NORMAL ? kvNamn(t) : `${kvNamn(t)}: håller ${procent(kvHaller(t))}, värde ${procent(kvVarde(t))}, fungerar ${procent(kvEffekt(t))}`;
// hållbarheten som en liten cirkel (steg 6.9.6): fylld efter hur hel saken är, med procenten när man håller över den
export const hallCirkel = (c: number) => `<span class="hall${c < LAG.skick ? ' low' : ''}" title="Hållbarhet ${Math.round(c * 100)} %" aria-label="Hållbarhet ${Math.round(c * 100)} %">${framstegSvg(c, 5)}</span>`;
// kvalitetens namn i sin färg (steg 9.2.18): usel mörk, normal inget, mästerverk ljusast; resten av texten när man håller över
export const kvOrd = (t: { q?: number }) => t.q === undefined || kvOf(t) === NORMAL ? '' : `<span class="kvo kv${kvOf(t)}" title="${esc(kvText(t))}">${esc(kvNamn(t))}</span>`;
// stackarna efter kvalitet, bäst först (ett tryck på rubriken, ui.kvSort), annars efter namnet
export const kvOrdning = <T extends { k: string; q?: number }>(a: T, b: T) => ui.kvSort ? kvOf(b) - kvOf(a) : 0;
// sorteringen efter kvalitet (steg 11.1.50): en och samma symbol sist på rubriken i Lagret, Högen, Stationens förvaring och
// Förmögenhet. Platshållaren är kvalitetens stjärna; den är tryckt när listan står efter kvaliteten
export const kvKnapp = () => `<button type="button" class="kvsort" data-kvsort="1" aria-pressed="${ui.kvSort}" title="${ui.kvSort ? 'Står efter kvaliteten, bäst först. Tryck för att sortera som vanligt' : 'Sortera efter kvaliteten, bäst först'}" aria-label="Sortera efter kvalitet">${kvSvg(4, 14)}</button>`;
export const kvRubrik = (rubrik: string) => `<h3 class="kvrub">${rubrik}${kvKnapp()}</h3>`;
export const kvMark = (t: { q?: number }, size = 10) => { const m = kvSvg(t.q, size); return m && `<span class="kvm" title="${esc(kvText(t))}">${m}</span>`; };
// byns egna namn på rätter och drycker står först (steg 10.7.29)
const listNamn = (k: string) => (n => n ? `${n} (${sakNamn(k)})` : sakNamn(k))(egetNamn(s, k));
export const pileTxt = (p: { k: string; n: number; max: number; gor?: string; klar?: number; q?: number; blot?: 1 }) => p.blot ? `💧 ${iconImg(p.k)}${listNamn(p.k)} ${fmtN(p.n)} st (blöt)` : p.gor ? `${iconImg(p.gor)}${framstegSvg(p.klar ?? 0)}${sakNamn(p.gor)} (inte klar, ${Math.round((p.klar ?? 0) * 100)} %)` : `${iconImg(p.k)}${listNamn(p.k)}${p.max === 1 ? '' : ` ${fmtN(p.n)} st`}${kvOrd(p) ? ' ' + kvOrd(p) : ''}`;
// vad en person bär, vad det väger och hur mycket hen orkar (steg 2.3.1)
// det p bär vid tiden som visas (uppgiftVid, steg 6.1.1), som kartan
export function carryTxt(p: Person) {
  const t = uppgiftVid(p), orkar = capacity(s, p), parts: string[] = [];
  const kg = (n: number) => `${num(n).replace(',0', '')} kg`, bors = (k: string, n: number) => `${styck(n, k, fmtN)} (${kg(n * viktOf(k))})`;
  if (t && t.carry > 0) parts.push(bors(carryKind(t.act), t.carry));
  for (const k in t?.items ?? {}) if (t!.items![k] > 0 && !sak(k)?.dold) parts.push(bors(k, t!.items![k]));
  if (parts.length) return `Bär ${parts.join(' och ')}, ${kg(load(t!, s))} (${Math.round(load(t!, s) / orkar * 100)} % av vad hen orkar)`;
  // platserna hen faktiskt har fria: korgen, händerna som inte håller något och ryggsäcken (steg 15.1.44)
  const pl = handPlatser(s, p), hander = pl.filter(x => x.hand !== 'rygg' && !x.korg);
  const ut = [...pl.filter(x => x.korg).map(x => `${kg(x.kap)} i korgen`),
    ...(hander.length === 2 ? [`${kg(hander[0].kap + hander[1].kap)} med båda händerna och ${kg(hander[0].kap)} i en`] : hander.map(x => `${kg(x.kap)} i ${pl.some(y => y.korg) ? 'den andra handen' : 'den fria handen'}`)),
    ...pl.filter(x => x.hand === 'rygg').map(x => `${kg(x.kap)} i ryggsäcken`)];
  return ut.length ? `Bär inget just nu, har plats för ${och(ut)}` : 'Bär inget just nu och har inga händer fria';
}
// en rad i loggen där namnen går att trycka på
// Namnen letas upp i den ursprungliga texten och byts i ett svep, så att samma namn två gånger, eller ett namn som är
// början på ett annat, länkar rätt person. Ett namn står som ett eget ord (eller med genitivets s)
// var namnet står som ett helt ord i texten (eller i genitiv, "Annas"), från plats "fran"; -1 om det inte står där
const bokstav = (c?: string) => !!c && /\p{L}/u.test(c);
export function namnI(txt: string, namn: string, fran = 0, ok: (i: number) => boolean = () => true) {
  const n = namn.length;
  for (let i = txt.indexOf(namn, fran); i >= 0; i = txt.indexOf(namn, i + 1))
    if (!bokstav(txt[i - 1]) && (!bokstav(txt[i + n]) || txt[i + n] === 's' && !bokstav(txt[i + n + 1])) && ok(i)) return i;
  return -1;
}
// en person som länk, eller bara namnet om hen inte finns kvar i byn
export const vemLank = (id: number, namn: string) => { const p = byId(s, id); return p ? pLink(p) : esc(namn); };
export function linkify(l: LogEntry) {
  const txt = l.text, bitar: { i: number; n: number; p: Person }[] = [];
  // det längsta namnet först (steg 12.1.50), så att "Frörhild den yngre" får sin länk före "Frörhild" som står i början av den
  const folk = l.ids.map(id => byId(s, id)).filter((p): p is Person => !!p).sort((a, b) => b.name.length - a.name.length);
  for (const p of folk) {
    const n = p.name.length, i = namnI(txt, p.name, 0, i => bitar.every(b => i + n <= b.i || i >= b.i + b.n));
    if (i >= 0) bitar.push({ i, n, p });
  }
  let ut = '', fran = 0;
  for (const b of bitar.sort((a, b) => a.i - b.i)) { ut += esc(txt.slice(fran, b.i)) + pLink(b.p); fran = b.i + b.n; }
  return ut + esc(txt.slice(fran)) + (l.byte ? byteKnapp(l.byte.nr) : l.bnr !== undefined ? byteKnapp(l.bnr) : '') + (l.fram ? framKnapp(l.fram) : '') + (l.match ? matchKnapp(l.match) : '') + (l.resa ? resaKnapp(l.resa) : '');
}
// knappen som visar en hel redogörelse: bytet (steg 4.5.4.17; i loggen och bland en persons byten), framträdandet (steg 5.4.7.1)
// och matchen (steg 5.4.8.1; i loggen och i notisen) och resan (steg 11.5.13). Trycket tas om hand av redogKlick (notiser.ts) i fliken
const redogKnapp = (slag: string, nr: number, text: string, sym: string) => ` <button type="button" class="byteknapp" data-${slag}="${nr}" title="${text}" aria-label="${text}">${sym}</button>`;
export const matchKnapp = (nr: number) => redogKnapp('match', nr, 'Visa hela matchen', iconImg('boll', 14));
export const framKnapp = (nr: number) => redogKnapp('fram', nr, 'Visa hela framträdandet', iconImg('scen', 14));
export const resaKnapp = (nr: number) => redogKnapp('resa', nr, 'Visa hela resan', '🎒');
export const byteKnapp = (nr: number) => redogKnapp('byte', nr, 'Visa hela bytet', iconImg('handslag', 14));

// typsnittet slår ihop fi och fl till fel tecken (steg 12.1.50): ett osynligt tecken emellan håller dem isär. Kanten och
// fyllningen runt ett namn ritas ur samma text (steg 12.1.204)
export const ejLig = (t: string) => t.replace(/f(?=[il])/g, 'f\u200c');
