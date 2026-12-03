import { nyFlikOverst, ovanforArket } from './rulla';
import { TS, cam, layout, world } from './scen';
import { posOf } from './manniskor';
import { FOLDERS, amountOf, grundvarde, isTool, kortTal, ownedSum, sakNamn, wornOf, hallerOrd, byId } from '../sim';
import { iconImg } from '../ikoner';
import { eld } from './flikar/eld';
import { forrad } from './flikar/forrad';
import { kronika, val as kronikaVal } from './flikar/kronika';
import { hog, lager } from './flikar/lager';
import { hus } from './flikar/hus';
import { sjo } from './flikar/sjo';
import { falt } from './flikar/falt';
import { station } from './flikar/station';
import { person } from './flikar/person';
import { teknik } from './flikar/teknik';
import { sak } from './flikar/sak';
import { filt } from './flikar/filt';
import { fram } from './flikar/fram';
import { resa } from './flikar/resa';
import { match } from './flikar/match';
import { djur } from './flikar/djur';
import { grannar } from './flikar/grannar';
import { seder } from './flikar/seder';
import { religion } from './flikar/religion';
import { styre } from './flikar/styre';
import { tal } from './flikar/tal';
import { $, hjalpKlick } from './hjalp';
import { konstigHtml, konstigKlick } from './konstigt';
import { OPPNAR, bubblaKlick } from './bubbla';
import { piles, s, satRitaOm, ui, vidNyBy } from './lage';
import { renderPorts, startFollow, stopFollow } from './portratt';
import { gaster } from './gaster';
import { hallIhop, passa } from './radbryt';
import { bandHtml, stenHtml } from './runstenar';

// panelerna: flikarna och listan över allt byn äger.
// En ny flik: en fil i flikar/ som exporterar en Flik, och en rad i FLIKAR nedan. Knappen skapas av sig själv
//
// Ur den långa kodkartan (steg 16.1.47):
// En fil per flik (Folket har ingen egen flik sedan steg 6.9.15: porträttraden längst ner är listan): kronika (Krönikan,
// steg 5.4.2: Stort = krönikan i historik.ts, Allt = händelseloggen, i registret `VISNING`; senast först under en rubrik
// per år, att bläddra år för år och filtrera på en person, som i krönikan hittas på namnet; scenariot `kronikalista`),
// person, eld, lager (Lagret, Högen), hus (Huset: tryck på ett hus på kartan), station (Stationen: tryck på en station
// eller möbel; byggd eller hur långt bygget kommit, vilka som byggt den och när, vad som görs där och vad som bara görs
// där, redskapsplatserna (kniven, bensylen) och materialet, allt ur `STATIONER`), sjo (Sjön: tryck på vattnet; fisk
// kvar, försök, fångster, bad, vem och historik), sak (Saken, steg 2.3.5: tryck på en sak i lagret, en hög, utrustningen
// eller en stations redskapsplats; allt som går att trycka på har `data-sak` från `sakAttr`. Symbol och namn, skicket,
// vad som sliter på den just nu och hur länge den håller i den takten ur `slitageNu` i lager.ts, var den är, ägaren och
// vem som gjorde den och när, `av` och `gjord` på tinget, och värdet ur `tingVarde`/`grundvarde` i varde.ts; stubben
// `u:<ruta>`, steg 3.10.6: när trädet fälldes och när stubben ruttnar bort), falt (Fältet; tryck på en ruta för grödan
// och marken: vad som växte innan ur `Falt.fore` och `MARK_FORE`, när den bereddes och sköttes senast ur `bered` och
// `skott` i odling.ts, steg 3.10.6), byn (Byn, steg 5.3.3.2: en flik i delar ur registret `DELAR` i byn.ts, med en knapp
// var och den öppna i `ui.bynDel`: Seder (seder.ts), Tro (religion.ts, när den första tron finns), Påbud (`pabudDel` i
// styre.ts) och Styre (styre.ts: ledaren och styrelseformen, legitimiteten, vågskålarna, rättegångarna och byns ledare;
// Påbud och Styre när byn haft en ledare); bandet överst är den öppna delens, `Flik.band`), teknik. Personrutan har fem
// flikar (steg 5.3.4.1) i registret `FLIKAR` i person.ts: Om, Kropp, Saker, Människor och Kunskap, var och en med delar
// ur registret `DELAR` (symbol, namn, innehåll; `levande` = bara för den som lever, `gast` = innehållet för en gäst)
// under var sin rubrik med symbol och en kort sammanfattning (`kort`, steg 5.3.4.2); trycker man på rubriken fälls
// resten ut eller ihop, och `ui.personFall` minns det (från början är flikens första del utfälld). Delarna: presentation
// (ålder, kön, yrke, familj, övertygelser ur `drar` i seder.ts, viktiga händelser ur `p.fame`), behov, hälsa (steg
// 2.5.3: pixelgubben `GUBBE` med tio delar färgade efter `delSkada`, skadelistan ur `skadeLista`, förmågorna ur
// `FORMAGOR` och, steg 2.6.1, näringen ur `naringNu`), egenskaper (med pliktkänslan), tiden (tårtdiagram över vanorna,
// grupperade efter slag), utrustning, förmögenhet, kunskap, relationer och rykten. I behoven och egenskaperna är varje
// rad tryckbar (`rad` i person.ts, `data-hjalp`): en stapel visar vad som påverkar den just nu, ur samma funktioner som
// simuleringen (humörets delar och tankarna, vilan, värmen, hälsan), och en egenskap eller färdighet vad den påverkar
// och hur den ändras just nu, och (steg 3.10.6) det personen gjort i färdigheten det senaste dygnet och totalt:
// registret `SKILL_STAT` i typer.ts (räknarens nyckel, namnet och `av`, räknaren den är en del av), räknat med `gjort(s,
// p, nyckel)` i folk.ts där det händer och läst med `gjortDygn`; `p.gjort` har totalen och 24 timmar per nyckel som
// räknats det senaste dygnet
export interface Flik {
  namn: string; // texten på flikknappen
  knapp?: string; // visas under en annan flikknapp i stället för en egen (elden, lagret och högen öppnas från kartan)
  html(): string; // innehållet; byggs om ett par gånger i sekunden
  klick?(el: HTMLElement): boolean; // tryck i sidan som fliken tar hand om, även när den inte är öppen; true = klart
  syns?(): boolean; // annars är knappen en blek sten (grannarna när byn har grannar) ...
  krav?: string; // ... och ett tryck på den säger vad som krävs för att den ska öppnas (steg 11.1.8)
  band?(): string; // bandet överst är en annan fliks (Byn visar den öppna delens band, steg 5.3.3.2)
}
// runstenarna uppifrån (steg 9.3.1–9.3.2, 11.1.17): Seder, Styre, Tro, Teknik, Krönika, Byns tal och Omvärlden
const FLIKAR = { seder, styre, religion, teknik, kronika, tal, grannar, person, eld, lager, hog, hus, station, sjo, falt, sak, djur, filt, fram, match, resa, forrad } satisfies Record<string, Flik>;
export type FlikId = keyof typeof FLIKAR;
const ALLA: Record<FlikId, Flik> = FLIKAR;
const IDS = Object.keys(FLIKAR) as FlikId[];

// panelerna ovanpå kartan (steg 5.3.1.1): personens panel till vänster visar personen och det man tryckt på (elden, lagret,
// högen, huset, stationen, sjön, fältet, saken, djuret, filten), den öppna flikens panel till höger, och flikknapparna står
// i en kolumn längst till höger. Ett tryck på den öppna flikens knapp stänger den, och krysset stänger en panel
const nav = document.querySelector<HTMLElement>('.tabs')!;
// knapparna är runstenar (steg 5.3.3.1, ui/runstenar.ts); namnet syns när musen är över
nav.innerHTML = IDS.filter(id => !ALLA[id].knapp && id !== 'person').map(id => `<button type="button" role="tab" class="runsten" data-tab="${id}" aria-selected="false" title="${ALLA[id].namn}" aria-label="${ALLA[id].namn}">${stenHtml(id, ALLA[id].namn)}</button>`).join('');

// flikarna som visas i personens panel (personen, elden, lagret, högen, huset, stationen, sjön, fältet, saken, djuret)
// vad som krävs för att en blek sten ska öppnas, ur flikens rad (steg 11.1.8)
export const stenKrav = (f: Flik) => `${f.namn}: ${f.krav ?? 'går inte att öppna än'}`;
export const ärPersonflik = (id: FlikId | undefined) => !!id && (ALLA[id].knapp ?? id) === 'person';
// det man trycker på (elden, högen, huset, stationen, sjön, fältet, saken, djuret …) visas i en mindre ruta där man tryckte, och
// personens panel står kvar (steg 5.3.5.1)
export const ärRuta = (id: FlikId | undefined) => ärPersonflik(id) && id !== 'person';
let tryck = { x: 0, y: 0 }, flytta = false;
// på en liten skärm är panelerna ark nerifrån (steg 5.3.7, ui/ark.ts), och bara ett är öppet åt gången: det som öppnas sist
export const smal = matchMedia('(max-width: 820px)');
export function visa(id: FlikId) {
  if (ärRuta(id)) flytta = true;
  if (ärPersonflik(id)) ui.tab = id; else { ui.hoger = id; if (smal.matches) { ui.selected = undefined; if (!ärRuta(ui.tab)) ui.tab = undefined; } }
  renderPanel(true);
}
export function selectPerson(id: number) { ui.selected = id; ui.tab = 'person'; if (smal.matches) ui.hoger = undefined; renderPanel(true); renderPorts(); if (smal.matches) synsOvanArket(id); }
// i mobilen (steg 16.1.43): den valda flyttas en gång upp i kartans fria del ovanför arket, utan följ-läget
function synsOvanArket(id: number) {
  const p = byId(s, id), ark = SIDOR.v.el, karta = document.getElementById('map');
  if (!p || ark.hidden || !karta) return;
  const r = karta.getBoundingClientRect(), sc = world.scale.y, q = posOf(p);
  const y = r.top + r.height / 2 + (q.y * TS - cam.y) * sc, topp = parseFloat(getComputedStyle(document.body).getPropertyValue('--topp')) || 0;
  const dy = ovanforArket(y, topp, innerHeight - ark.offsetHeight); // arkets överkant när det står färdigt: medan det glider upp (arkUpp) är det nedflyttat
  if (dy) { cam.y += dy / sc; layout(); }
}
// rutan stängs: personens panel står kvar om en person är vald
export function stangRuta() { ui.tab = ui.selected !== undefined ? 'person' : undefined; }
export function stang(sida: 'v' | 'h' | 'r') {
  if (sida === 'h') ui.hoger = undefined;
  else if (sida === 'r') stangRuta();
  else { ui.selected = undefined; if (!ärRuta(ui.tab)) ui.tab = undefined; }
  renderPanel(true); renderPorts();
}

// en panel och det som senast skrevs i den: är det samma skrivs det inte om (markering, musen över och fokus står kvar)
interface Sida { el: HTMLElement; body: HTMLElement; html: string; musOver: boolean; vy?: string } // vy = fliken som visas (steg 16.1.24)
const SIDOR: Record<'v' | 'h' | 'r', Sida> = {
  v: { el: $('vPanel'), body: $('vBody'), html: '', musOver: false },
  h: { el: $('hPanel'), body: $('panelBody'), html: '', musOver: false },
  r: { el: $('ruta'), body: $('rutaBody'), html: '', musOver: false },
};
// rutan läggs bredvid trycket och hålls inom fönstret, till vänster om runstenarna
function placeraRuta() {
  const el = SIDOR.r.el, b = el.offsetWidth, h = el.offsetHeight, m = 8;
  const hoger = (document.querySelector<HTMLElement>('.tabs')?.offsetWidth ?? 0) + m;
  const topp = parseFloat(getComputedStyle(document.body).getPropertyValue('--topp')) || 0;
  let x = tryck.x + 14, y = tryck.y + 14;
  if (x + b > innerWidth - hoger) x = tryck.x - b - 14;
  if (y + h > innerHeight - m) y = innerHeight - m - h;
  el.style.left = `${Math.max(m, Math.min(x, innerWidth - hoger - b))}px`;
  el.style.top = `${Math.max(topp + m, y)}px`;
}
function skriv(sd: Sida, id: FlikId | undefined, force: boolean) {
  sd.el.hidden = !id;
  nyFlikOverst(sd, id); // en annan flik börjar överst, före kontrollen av force (steg 16.1.24, rulla.ts)
  if (!id) { sd.html = ''; return; }
  if (!force && (ui.busy || performance.now() - ui.lastPointer < 800 || sd.musOver)) return;
  if (!force && sd.body.contains(document.activeElement) && document.activeElement?.matches('input[type="text"]')) return; // den som skriver i rutan (steg 12.1.41) blir inte avbruten
  const html = bandHtml(ALLA[id].band?.() ?? id) + konstigHtml(id, ui) + ALLA[id].html(); // bandet överst i fliken (steg 5.3.3.1); knappen Det här är konstigt (steg 12.1.41, konstigt.ts)
  if (!force && html === sd.html) return;
  sd.html = html; sd.body.innerHTML = html; hallIhop(sd.body); passa(sd.body);
}
satRitaOm(() => renderPanel(true));
// bakåtknappen (steg 6.9.5): panelerna minns vad man tittat på. Det som bestämmer vad panelerna visar sparas när det ändras,
// och ← (bredvid krysset) går tillbaka ett steg, så att man kommer tillbaka till personen, fliken eller saken man såg
const VY = ['tab', 'hoger', 'selected', 'styreDel', 'omvDel', 'personDel', 'eld', 'husId', 'stationId', 'sjoNr', 'faltId', 'faltRuta', 'hogAt', 'filtAt', 'framNr', 'matchNr', 'resaNr', 'byteNr', 'djurId', 'sak', 'lagerNr'] as const;
const BAKAT_MAX = 30;
const bakat: string[] = [];
let vyNu = '';
vidNyBy.push(() => { bakat.length = 0; vyNu = ''; }); // en ny by har inget att gå tillbaka till
const vyAv = () => JSON.stringify(VY.map(k => ui[k]));
function minnsVy() {
  const v = vyAv();
  if (v === vyNu) return;
  if (vyNu) { bakat.push(vyNu); if (bakat.length > BAKAT_MAX) bakat.shift(); }
  vyNu = v;
}
export function tillbaka() {
  const v = bakat.pop();
  if (!v) return;
  const x = JSON.parse(v) as unknown[];
  VY.forEach((k, i) => { (ui as Record<string, unknown>)[k] = x[i] ?? undefined; });
  vyNu = v; flytta = ärRuta(ui.tab);
  renderPanel(true); renderPorts();
}
export function renderPanel(force = false) {
  if (ui.hoger && (!ALLA[ui.hoger] || (ALLA[ui.hoger].syns?.() ?? true) === false)) ui.hoger = undefined; // också en flik som inte finns längre (Byn, steg 9.3.1)
  minnsVy();
  for (const b of document.querySelectorAll<HTMLButtonElement>('.panel > .bakat')) b.hidden = !bakat.length;
  for (const b of nav.querySelectorAll<HTMLButtonElement>('button')) {
    const id = b.dataset.tab as FlikId;
    b.setAttribute('aria-selected', String(id === ui.hoger));
    // en flik som inte går att öppna än står kvar som en blek sten (steg 5.3.3.1); ett tryck på den säger vad som krävs (steg 11.1.8)
    const kan = ALLA[id].syns?.() ?? true, blek = String(!kan);
    if (b.getAttribute('aria-disabled') !== blek) { b.setAttribute('aria-disabled', blek); b.title = kan ? ALLA[id].namn : stenKrav(ALLA[id]); }
  }
  const vanster = ui.tab === 'person' || (ärRuta(ui.tab) && ui.selected !== undefined) ? 'person' : undefined;
  document.body.classList.toggle('vOppen', !!vanster);
  $('calRik').setAttribute('aria-expanded', String(ui.hoger === 'forrad')); // rikedomen öppnar förrådet (steg 11.1.6)
  document.body.classList.toggle('hOppen', !!ui.hoger); // zoomen flyttar till vänster om den högra panelen (steg 5.3.6); värmekartornas knappar står kvar och täcks (steg 10.2.62)
  renderOwned();
  skriv(SIDOR.v, vanster, force);
  skriv(SIDOR.h, ui.hoger, force);
  { const r = SIDOR.h.el.querySelector<HTMLElement>('[data-rulla]'); if (r) { r.removeAttribute('data-rulla'); r.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } } // en ruta som just öppnats syns (steg 11.1.32)
  const dold = SIDOR.r.el.hidden;
  skriv(SIDOR.r, ärRuta(ui.tab) ? ui.tab : undefined, force);
  if ((flytta || dold) && !SIDOR.r.el.hidden) { flytta = false; placeraRuta(); }
}
// musen står över något i en panel som förklaras när man håller musen över det: då skrivs panelen inte om, så att
// förklaringen och markeringen står kvar (steg 2.3.7)
for (const sd of Object.values(SIDOR)) {
  sd.body.addEventListener('pointerover', e => { sd.musOver = !!(e.target as Element).closest('[title], [data-i], title'); });
  sd.body.addEventListener('pointerleave', () => { sd.musOver = false; });
}
document.addEventListener('pointerdown', e => {
  ui.lastPointer = performance.now();
  if (!SIDOR.r.el.contains(e.target as Node)) tryck = { x: e.clientX, y: e.clientY };
}, true);
document.addEventListener('click', e => {
  const el = e.target as HTMLElement;
  // förklaringen i en bubbla (steg 9.2.68): ett tryck på det som inte öppnar något visar den, och nästa tryck stänger den
  if (bubblaKlick(el) && (!el.closest(OPPNAR) || el.closest('[aria-disabled="true"]'))) return;
  if (el.closest('.panel > .bakat')) { tillbaka(); return; }
  const x = el.closest<HTMLElement>('[data-stang]');
  if (x) { stang(x.dataset.stang as 'v' | 'h' | 'r'); return; }
  const b = el.closest<HTMLElement>('[data-id]');
  if (b) { selectPerson(Number(b.dataset.id)); return; }
  if (hjalpKlick(el)) { renderPanel(true); return; }
  if (konstigKlick(el)) { renderPanel(true); setTimeout(() => { renderPanel(true); (document.getElementById('konstigText') as HTMLInputElement | null)?.focus(); }, 0); return; } // steg 12.1.41
  const fo = el.closest<HTMLElement>('[data-folj]'); // ögat vid namnet i personrutan följer personen med kartan (steg 11.1.42)
  if (fo) { const id = Number(fo.dataset.folj); if (ui.follow === id) stopFollow(); else startFollow(id, gaster().find(g => g.id === id)?.namn); renderPanel(true); return; }
  if (el.closest('[data-kvsort]')) { ui.kvSort = !ui.kvSort; renderPanel(true); return; } // stackarna efter kvalitet (steg 9.2.18)
  const lv = el.closest<HTMLElement>('[data-visa]'); // en länk till en annan flik (flikLank i hjalp.ts)
  if (lv && (ALLA[lv.dataset.visa as FlikId]?.syns?.() ?? true)) { if (lv.dataset.kkatLank !== undefined) Object.assign(kronikaVal, { del: 'handelser', viktigt: false, kat: lv.dataset.kkatLank || undefined, ar: lv.dataset.karLank ? Number(lv.dataset.karLank) : undefined }); visa(lv.dataset.visa as FlikId); return; } // visa ritar panelen
  for (const id of IDS) if (ALLA[id].klick?.(el)) { renderPanel(true); return; }
  const tb = el.closest<HTMLElement>('.tabs button');
  if (tb?.getAttribute('aria-disabled') === 'true') return; // en blek sten öppnar inget; bubblan har sagt vad som krävs
  if (tb) { const id = tb.dataset.tab as FlikId; if (ui.hoger === id) stang('h'); else visa(id); }
});

// listan till vänster över allt i förrådet, i mappar som kan fällas ihop: en sak per rad, symbolen och antalet, namnet när musen är över.
// Förrådet är en flik utan runsten (steg 11.1.6, flikar/forrad.ts): rikedomen överst i sidhuvudet öppnar och stänger den, också i
// mobilen, och spaltens rubrik på datorn öppnar den
const forradFlik = () => { if (ui.hoger === 'forrad') stang('h'); else visa('forrad'); }; // stang och visa ritar panelen
$('calRik').addEventListener('click', forradFlik);
const closed = new Set<string>();
let ownedKey = '';
// namnet, hur mycket som är byns och invånarnas egna (egendom.ts), och värdet (varde.ts)
function tipOf(k: string, n: number) {
  const eg = Math.min(n, ownedSum(s, k)), r = (v: number) => Math.round(v), v = grundvarde(k);
  const h = hallerOrd(k), sn = h ? `${sakNamn(k)}, ${h}` : sakNamn(k); // rätternas hållbarhet (steg 16.1.41)
  const namn = eg >= 0.5 ? `${sn}: byns ${r(n - eg)}, invånarnas egna ${r(eg)}` : sn;
  return v ? `${namn}&#10;⚖ ${kortTal(v)} styck, ${kortTal(wornOf(s, k) * v)} allt efter skicket` : namn;
}
function renderOwned() {
  const rows = FOLDERS.map(f => ({ f, ks: f.k.map(k => ({ k, n: amountOf(s, k) })).filter(r => r.n >= (isTool(r.k) ? 1e-6 : 0.5)) })).filter(r => r.ks.length);
  const ute = piles().filter(p => !p.stored);
  const html = `<h4><button type="button" class="forradrub" data-forrad title="Öppna förrådet">Förrådet</button></h4>${rows.map(({ f, ks }) => {
    const sum = f.summa ? ` <span class="n">${Math.round(ks.reduce((a, r) => a + r.n, 0))}</span>` : '';
    return `<button type="button" class="fold falla" data-f="${f.namn}" aria-expanded="${!closed.has(f.namn)}">${f.namn}${sum}</button>${closed.has(f.namn) ? '' : `<ul>${ks.map(r => `<li class="klick" data-sak="k:${r.k}" title="${tipOf(r.k, r.n)}" tabindex="0" role="button">${iconImg(r.k)}<span class="n">${isTool(r.k) ? Math.ceil(r.n - 1e-9) : Math.max(1, Math.round(r.n))}</span></li>`).join('')}</ul>`}`;
  }).join('') || '<p>Inget ännu</p>'}${ute.length ? `<p class="ute">${ute.length} ${ute.length === 1 ? 'hög' : 'högar'} på marken</p>` : ''}`;
  if (html === ownedKey) return;
  ownedKey = html; $('owned').innerHTML = html;
}
$('owned').addEventListener('click', e => {
  if ((e.target as HTMLElement).closest('[data-forrad]')) { forradFlik(); return; }
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button.fold');
  if (!b) return;
  const f = b.dataset.f!; if (closed.has(f)) closed.delete(f); else closed.add(f);
  renderOwned();
});
