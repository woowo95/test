// förklaringar går att trycka fram (steg 9.2.68): allt som visar en förklaring när musen hålls över det (title, eller <title> i en
// ritad symbol) visar den också i en liten bubbla vid det man tryckte på, så att den syns i mobilen. Nästa tryck stänger den.
// Ett ställe för hela gränssnittet: dokumentets klick (panel.ts) frågar här först. Med fingret (steg 5.3.7, som låg i trycktips.ts)
// visas förklaringen också för knappar, som samtidigt gör det de annars gör, och bubblan går bort efter TIPS_SEK sekunder
//
// Ur den långa kodkartan (steg 16.1.47):
// Nypningen med två fingrar på kartan (zoom runt punkten mellan dem) och att ett tryck på kartan visar rutan i hörnet
// finns i ui/interaktion.ts (`fingrar`, `nyp`). Kartans canvas har `touch-action: none`.

// det som behövs av ett element, så att scenariot kan pröva utan webbläsare
interface El { closest(sel: string): El | null; getAttribute(n: string): string | null; querySelector?(sel: string): { textContent: string | null } | null }

// förklaringen för det man tryckte på: närmaste title, eller texten i en ritad symbols <title>. Inget när trycket öppnar något
// (en knapp, en person, en rad som fälls ut): då är det handen och inte frågetecknet
export const OPPNAR = 'button, a, input, select, textarea, [data-id], [data-hjalp], [data-pdel], [data-sak], [data-fram], [data-resa], [role="button"], .klick';
// det som fälls ut vid ett tryck (steg 11.1.1): ingen bubbla ens med fingret, för trycket visar redan det som står under raden
export const FALLER = '[data-hjalp], [aria-expanded], [data-pfall], summary';
// runstenen vars förklaring bara syns medan fingret hålls kvar (steg 12.1.224): runstenen som öppnar en flik har namnet under sig, och
// en bubbla som står kvar efter trycket täcker stenen under. Den visas när fingret sätts ner och går bort när det lyfts
const halls = (el: El) => !!el.closest('.runsten') && !el.closest('[aria-disabled="true"]');
export function forklaringAv(el: El, aven_knappar = false): { text: string; vid: El } | undefined {
  // en blek runsten öppnar inget: ett tryck visar vad som krävs (steg 11.1.8)
  if (el.closest('#map canvas') || el.closest(FALLER) || (!aven_knappar && el.closest(OPPNAR) && !el.closest('[aria-disabled="true"]'))) return undefined;
  if (aven_knappar && halls(el)) return undefined; // trycket på runstenen: bubblan hölls bara medan fingret låg kvar
  const t = el.closest('[title]'), text = t?.getAttribute('title')?.trim();
  if (t && text) return { text, vid: t };
  const svg = el.closest('svg'), st = svg?.querySelector?.(':scope > title')?.textContent?.trim();
  return svg && st ? { text: st, vid: svg } : undefined;
}

const TIPS_SEK = 4;
// trycktes det senast med fingret? Med musen syns förklaringen för en knapp redan när musen hålls över den
let finger = false, slut: number | undefined;
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('pointerdown', e => { finger = e.pointerType === 'touch'; if (finger) hallVid(e.target); }, true);
  for (const typ of ['pointerup', 'pointercancel']) document.addEventListener(typ, () => { if (hallen) { hallen = false; stangBubbla(); } }, true);
}
// fingret på en runsten (halls): namnet i bubblan medan fingret ligger kvar
let hallen = false;
function hallVid(m: EventTarget | null) {
  const el = m as HTMLElement | null, h = el?.closest?.('.runsten') as HTMLElement | null, text = h?.getAttribute('title')?.trim();
  if (!el || !h || !text || !halls(el)) return;
  stangBubbla(); visa(text, h); hallen = true;
}
let bubbla: HTMLDivElement | undefined, vid: string | undefined; // vid = texten som står, så att samma sak stänger också när panelen ritats om
export const bubblaText = () => (bubbla && !bubbla.hidden ? bubbla.textContent : undefined);
// stäng bubblan; true om den var öppen
export function stangBubbla() {
  if (!bubbla || bubbla.hidden) return false;
  bubbla.hidden = true; vid = undefined;
  if (slut !== undefined) clearTimeout(slut);
  slut = undefined;
  return true;
}
// ett tryck: stänger en öppen bubbla, och visar förklaringen för det man tryckte på om det inte var samma sak igen
export function bubblaKlick(el: HTMLElement) {
  const forra = vid, var_oppen = stangBubbla(), f = forklaringAv(el, finger);
  if (!f || (var_oppen && f.text === forra)) return var_oppen;
  visa(f.text, f.vid as HTMLElement);
  if (finger) slut = window.setTimeout(stangBubbla, TIPS_SEK * 1000);
  return true;
}
function visa(text: string, at: HTMLElement) {
  bubbla ??= Object.assign(document.body.appendChild(document.createElement('div')), { className: 'bubbla', role: 'tooltip' });
  bubbla.textContent = text; bubbla.hidden = false; vid = text;
  // vid det man tryckte på: under det, eller över om det inte får plats, och alltid inom skärmen
  const r = at.getBoundingClientRect(), b = bubbla.getBoundingClientRect(), m = 6;
  const x = Math.max(m, Math.min(innerWidth - b.width - m, r.left + r.width / 2 - b.width / 2));
  const y = r.bottom + m + b.height <= innerHeight ? r.bottom + m : Math.max(m, r.top - m - b.height);
  bubbla.style.left = `${x}px`; bubbla.style.top = `${y}px`;
}
