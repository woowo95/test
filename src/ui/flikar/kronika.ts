// Krönikan (steg 5.4.2 och 9.2.125): byns händelser i en lista, krönikan (historik.ts, sparad för alltid) och händelseloggen
// (s.log, de senaste 400 raderna) tillsammans, under en rubrik per år, nyast först. En rad med symboler överst, där en i taget är
// vald (steg 10.2.60), väljer vad som visas: det viktiga (krönikan), en av kategorierna (steg 9.2.73) eller allt. Under raden
// bläddrar man per år. En persons händelser står i fliken Händelser i personrutan.
// Den förklarande texten kommer fram när man trycker på en symbol. Kartan över tid står i stenen Byns tal (steg 9.2.126), och
// graferna också (steg 9.3.2). Öppnas med runstenen Krönika.
import { AGES, KRONIKA_KAT, type LogEntry, type Person, type SkriftStadium, kalender, kronikaKat, skriftLista } from '../../sim';
import { visaPaKartan } from '../notiser';
import { tecknet, hasIcon, iconCanvas } from '../../ikoner';
import { fritidLista } from './fram';
import { delRad, esc, kvMark, linkify, namnI } from '../hjalp';
import { s } from '../lage';
import type { Flik } from '../panel';

interface Rad { t: number; text: string; slag?: string; kind?: LogEntry['kind']; viktig?: boolean; ids?: number[]; byte?: LogEntry['byte']; bnr?: number; fram?: number; match?: number } // byte och fram ger knappen till redogörelsen
// var en person står med i en krönikerad: krönikan sparar bara texten, så personen hittas på namnet (bara i raderna som visas)
const iText = (text: string, folk: Person[]) => folk.filter(p => namnI(text, p.name) >= 0).map(p => p.id);
// symbolen som är vald: kat (en kategori), annars viktigt (bara krönikan) eller allt (krönikan och händelseloggen); forkl: symbolen vars förklaring visas
interface Val { del: 'handelser' | 'skrifter' | 'fritid'; viktigt: boolean; ar?: number; kat?: string; forkl?: string; stad?: SkriftStadium; skrift?: string }
export const val: Val = { del: 'handelser', viktigt: true }; // stad = stadiet i listan över skrifterna, skrift = raden som är öppen (steg 10.6.8) // (exporterat för scenarierna)
// krönikans rader i en kategori (utan kategori: alla), äldst först
const kronRader = (kat?: string): Rad[] => (s.hist?.kronika ?? []).map(([t, text, slag]) => ({ t, text, slag, viktig: true }))
  .filter(r => kat === undefined || kronikaKat(r.slag) === kat).sort((a, b) => a.t - b.t);
function rader(): Rad[] {
  const krona = kronRader(val.kat);
  if (val.viktigt || val.kat !== undefined) return krona; // en kategori finns bara i krönikan
  // allt: loggens rader, och krönikans rader som inte redan står i loggen (samma text vid samma tid)
  const logg: Rad[] = s.log.map(l => ({ t: l.t, text: l.text, kind: l.kind, ids: l.ids, byte: l.byte, bnr: l.bnr, fram: l.fram, match: l.match }));
  const iLoggen = new Set(logg.map(r => `${r.t}|${r.text}`)), iKronan = new Set(krona.map(k => `${k.t}|${k.text}`));
  for (const r of logg) if (iKronan.has(`${r.t}|${r.text}`)) r.viktig = true;
  return [...krona.filter(k => !iLoggen.has(`${k.t}|${k.text}`)), ...logg].sort((a, b) => a.t - b.t);
}
// symbolerna överst och vad de betyder (förklaringen kommer fram när man trycker)
const FORKL: Record<string, string> = {
  viktigt: 'Bara det viktiga: krönikan, det byn minns för alltid.',
  allt: 'Krönikan och det som hänt den senaste tiden.',
  ar: 'Ett år i taget: bläddra med pilarna, eller tryck på året för alla år.',
};
const knapp = (data: string, pressed: boolean, sym: string, alt: string, namn: string) => `<button type="button" ${data} aria-pressed="${pressed}" title="${esc(namn)}" aria-label="${esc(namn)}">${tecknet(sym, alt, 16)}</button>`;
// delraden överst (steg 11.1.34): Händelser är listan, och Skrifter och Fritid är egna delar eftersom de har en annan form. Raden i
// Händelser har stjärnan, de sju kategorierna och allt; Fritidens och Skrifternas rader står kvar i listan när ingen kategori är vald
const DELAR = [{ id: 'handelser', tecken: '{sym_stjarna}', namn: 'Händelser' }, { id: 'skrifter', tecken: '{sym_skriftrulle}', namn: 'Skrifter' }, { id: 'fritid', tecken: '🎲', namn: 'Fritid' }] as const;
const KAT_RAD = KRONIKA_KAT.filter(k => k.id !== 'skrift' && k.id !== 'fritid');
// klockan i en rad ur händelseloggen: året står redan i rubriken (steg 11.1.35)
const klocka = (t: number) => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
function symbolRad(aren: number[], vald: number | undefined) {
  const i = vald === undefined ? -1 : aren.indexOf(vald);
  const aldre = i < 0 ? aren.at(-1) : aren[i - 1], nyare = i < 0 ? undefined : aren[i + 1];
  const pil = (dit: number | undefined, tecken: string, namn: string) => `<button type="button" data-kar="${dit ?? ''}" ${dit === undefined ? 'disabled' : ''} title="${namn}" aria-label="${namn}">${tecken}</button>`;
  const kat = KAT_RAD.map(k => `<button type="button" data-kkat="${k.id}" aria-pressed="${k.id === val.kat}" title="${k.namn}" aria-label="${k.namn}">${tecknet(k.ikon, k.tecken, Math.max(16, hasIcon(k.ikon) ? iconCanvas(k.ikon).width : 16))}</button>`).join(''); // en symbol som är större än 16 punkter (strid, steg 11.14.1) ritas i sin egen storlek
  const forkl = val.forkl ? FORKL[val.forkl] ?? KRONIKA_KAT.find(k => k.id === val.forkl)?.namn : undefined;
  return `<div class="pdelar kfilter" role="toolbar" aria-label="Visa">${knapp('data-kvis="viktigt"', val.viktigt && val.kat === undefined, 'sym_stjarna', '⭐', 'Bara det viktiga')}${kat}${knapp('data-kvis="allt"', !val.viktigt && val.kat === undefined, 'sym_skriftrulle', '📜', 'Allt')}</div>
    <div class="kblad">${pil(aldre, tecknet('sym_pil_vanster', '◀'), 'Året före')}<button type="button" data-kar="alla" aria-pressed="${vald === undefined}" title="${vald === undefined ? 'Alla år' : 'Visa alla år'}">${vald === undefined ? 'Alla år' : `År ${vald}`}</button>${pil(nyare, tecknet('sym_pil_hoger', '▶'), 'Året efter')}</div>
    ${forkl ? `<p class="muted small kforkl">${esc(forkl)}</p>` : ''}`;
}
// Skrifter (steg 10.6.8): alla stenar, blad och böcker som finns i byn, nyast först, med stadiets symbol, kvalitetsmärket, titeln
// och var de finns. Ett tryck på raden visar texten, ett tryck på platsen flyttar kartan dit, och tre knappar väljer stadium
const STADIER: { id: SkriftStadium; namn: string; ikon: string; tecken: string }[] = [
  { id: 'sten', namn: 'Runstenar', ikon: 'huggen_sten', tecken: '🪨' }, { id: 'pergament', namn: 'Blad', ikon: 'blad', tecken: '📜' }, { id: 'bok', namn: 'Böcker', ikon: 'bok', tecken: '📜' }];
function skriftHtml() {
  const alla = skriftLista(s), lista = val.stad ? alla.filter(r => r.stadium === val.stad) : alla;
  const knappar = delRad('data-kstad', STADIER.map(d => ({ id: d.id, tecken: tecknet(d.ikon, d.tecken, 16), namn: d.namn })), val.stad ?? ''); // som de andra delraderna (steg 16.1.22)
  const rad = (r: ReturnType<typeof skriftLista>[number]) => {
    const d = STADIER.find(x => x.id === r.stadium)!, oppen = val.skrift === r.id;
    const plats = r.x !== undefined ? `<button type="button" class="lank" data-kplats="${r.x},${r.y}" title="Visa platsen på kartan">${esc(r.plats)}</button>` : esc(r.plats);
    const text = !oppen ? '' : `<div class="skrifttext">${r.runor ? `<p class="runor">${esc(r.runor)}</p>` : ''}<p>${esc(r.text)}</p>${r.delar?.length ? `<ol class="bokdelar">${r.delar.map(k => `<li>${kvMark(k) ?? ''}<b>${esc(k.titel)}</b>: ${esc(k.text)}</li>`).join('')}</ol>` : ''}</div>`;
    return `<li class="skriftrad"><button type="button" class="falla" data-kskrift="${r.id}" aria-expanded="${oppen}" title="${esc(r.titel)}">${tecknet(r.ikon ?? d.ikon, d.tecken, 16)}${kvMark(r) ?? ''} ${esc(r.titel)}</button> <span class="muted small">${plats}</span>${text}</li>`;
  };
  return `${knappar}<h4 class="kar">Skrifter i byn</h4>${lista.length ? `<ul class="skriftlista">${lista.map(rad).join('')}</ul>` : '<p class="muted">Inga skrifter här än.</p>'}`;
}
// inget valt inne i delarna (ett val som saknas i det sparade är tomt)
const TOM: Partial<Val> = { ar: undefined, kat: undefined, forkl: undefined, stad: undefined, skrift: undefined };
// en länk till Krönikan (kronikaLank i hjalp.ts) väljer händelserna, kategorin och året som står på den
export function valjLank(d: DOMStringMap) {
  if (d.kkatLank !== undefined) Object.assign(val, { del: 'handelser', viktigt: false, kat: d.kkatLank || undefined, ar: d.karLank ? Number(d.karLank) : undefined });
}
// raderna under en rubrik per år, nyast först
function listaHtml(rader: Rad[]) {
  const visas = rader.slice().reverse().slice(0, 300);
  let html = '', forra: number | undefined;
  for (const r of visas) {
    const k = kalender(s, r.t), a = k.ar, cls = [r.kind ? `k-${r.kind}` : '', r.viktig && !val.viktigt ? 'viktig' : ''].filter(Boolean).join(' ');
    if (a !== forra) { html += `${forra === undefined ? '' : '</ol>'}<h4 class="kar">År ${a}</h4><ol class="logg kron">`; forra = a; }
    // texten i ett eget element (steg 12.1.51), så att namnen står i meningen och inte i en egen kolumn i rutnätet
    html += `<li${cls ? ` class="${cls}"` : ''}><span class="when">${r.kind ? `${AGES[k.ai].toLowerCase()}, kl. ${klocka(r.t)}` : AGES[k.ai]}</span><span class="txt">${linkify({ t: r.t, text: r.text, kind: r.kind ?? 'world', ids: r.ids ?? iText(r.text, s.people), byte: r.byte, bnr: r.bnr, fram: r.fram, match: r.match })}</span></li>`;
  }
  return html && html + '</ol>';
}
// Fritid: de senaste framträdandena och matcherna, med knappen till redogörelsen (steg 9.2.67), och krönikans rader i kategorin
// (mästerverken, hedersnamnen och tävlingarna, steg 16.3.288)
function fritidHtml() {
  const f = fritidLista(), k = listaHtml(kronRader('fritid'));
  return (f ? `<h4 class="kar">Framträdanden och matcher</h4>${f}` : '') + k || '<p class="muted">Inga framträdanden, matcher eller mästerverk än.</p>';
}
export const kronika: Flik = {
  namn: 'Krönika',
  html() {
    const rad = delRad('data-kdel', DELAR, val.del);
    if (val.del === 'skrifter') return rad + skriftHtml();
    if (val.del === 'fritid') return rad + fritidHtml();
    const alla = rader(), ar = (t: number) => kalender(s, t).ar;
    const aren = [...new Set(alla.map(r => ar(r.t)))].sort((a, b) => a - b);
    // ett år utan rader: det närmaste som har några visas, men valet är spelarens och ändras inte (bakåtknappen minns det, steg 16.3.330)
    const valt = val.ar, vald = valt === undefined || !aren.length ? valt : aren.reduce((b, a) => Math.abs(a - valt) < Math.abs(b - valt) ? a : b);
    const iAret = vald === undefined ? alla : alla.filter(r => ar(r.t) === vald);
    return rad + symbolRad(aren, vald) + (listaHtml(iAret) || '<p class="muted">Inget har hänt här än.</p>');
  },
  klick(el) {
    const dl = el.closest<HTMLElement>('[data-kdel]');
    if (dl) { val.del = dl.dataset.kdel as typeof val.del; return true; }
    const st = el.closest<HTMLElement>('[data-kstad]');
    if (st) { const v = st.dataset.kstad as SkriftStadium; val.stad = val.stad === v ? undefined : v; return true; }
    const pl = el.closest<HTMLElement>('[data-kplats]');
    if (pl) { const [x, y] = pl.dataset.kplats!.split(',').map(Number); visaPaKartan(x! + 0.5, y! + 0.5, 6); return true; }
    const sk = el.closest<HTMLElement>('[data-kskrift]');
    if (sk) { val.skrift = val.skrift === sk.dataset.kskrift ? undefined : sk.dataset.kskrift; return true; }
    const kk = el.closest<HTMLElement>('[data-kkat]');
    if (kk) { val.kat = kk.dataset.kkat; val.forkl = kk.dataset.kkat; return true; } // en i taget: kategorin är vald tills en annan symbol trycks
    const b = el.closest<HTMLElement>('[data-kvis], [data-kar]');
    if (!b) return false;
    if (b.dataset.kvis) { val.viktigt = b.dataset.kvis === 'viktigt'; val.kat = undefined; val.forkl = b.dataset.kvis; return true; }
    const a = b.dataset.kar;
    val.ar = a === 'alla' ? (val.ar === undefined ? kalender(s, s.now).ar : undefined) : a ? Number(a) : val.ar;
    val.forkl = 'ar';
    return true;
  },
  // förklaringen under raden hör till trycket och följer inte med
  valNu: () => ({ ...val, forkl: undefined }),
  valSatt(v) { Object.assign(val, TOM, v); },
};
