import { FYND, FYND_IDS, FyndId, GRUPPER, Grupp, H, HOUR, W, ageIndex, fyndAt, plockOf, vaxerAt } from '../sim';
import { iconImg } from '../ikoner';
import { $, cssFarg, esc } from './hjalp';
import { s, ui } from './lage';
import { TS, filterG } from './scen';
import { drawTerrain } from './terrang';
import { visaStammar } from './trad';

// filtret på kartan: en knapp per grupp (växter, djur, sten). Är den på visas alla lager i gruppen, var och en i sin
// färg. En ring visar var det växer och en prick hur mycket som finns kvar just nu: en tom ring är plockad.
// Ett tryck på en art i teckenförklaringen visar bara den. Det visar sanningen, inte vad byn vet.
//
// Ur den långa kodkartan (steg 16.1.47):
// Filterknapparna (en per grupp i `GRUPPER`), teckenförklaringen (tryck på en art för att bara se den) och
// värmekartorna: prick = finns nu, ring = växer här men är plockat Sist knappen Träden som stammar (`ui.stammar`, steg
// 5.3.6). Kartans knappar (steg 5.3.6): zoomen i det nedre högra hörnet och filtren för sig mitt på högra kanten; när
// den högra panelen är öppen (klassen `hOppen` på body, panel.ts) står de till vänster om den. Tidsknapparna finns bara
// i testläget.
const knappar = $('filters'), forklaring = $('legend');
// Sist knappen som visar alla träd som stammar (steg 5.3.6), så att det som står under kronorna syns; den går att ha på
// samtidigt som en grupp
knappar.innerHTML = (Object.keys(GRUPPER) as Grupp[]).map(g => `<button type="button" data-g="${g}" aria-pressed="false" title="${esc(GRUPPER[g].namn)}" aria-label="${esc(GRUPPER[g].namn)}">${iconImg(GRUPPER[g].ikon, 20)}</button>`).join('')
  + `<button type="button" data-stam="1" aria-pressed="false" title="Träden som stammar" aria-label="Träden som stammar">${iconImg('ved', 20)}</button>`;
knappar.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button');
  if (!b) return;
  if (b.dataset.stam) {
    ui.stammar = !ui.stammar;
    b.setAttribute('aria-pressed', String(ui.stammar));
    if (visaStammar(ui.stammar)) drawTerrain(true, false);
    return;
  }
  const g = b.dataset.g as Grupp;
  ui.filter = ui.filter === g ? undefined : g;
  ui.filterArt = undefined;
  for (const k of knappar.querySelectorAll<HTMLElement>('button[data-g]')) k.setAttribute('aria-pressed', String(k.dataset.g === ui.filter));
  visaForklaring();
  drawFilter(true);
});
forklaring.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button');
  if (!b) return;
  const k = b.dataset.k as FyndId;
  ui.filterArt = ui.filterArt === k ? undefined : k;
  visaForklaring();
  drawFilter(true);
});
function visaForklaring() {
  forklaring.hidden = !ui.filter;
  if (!ui.filter) return;
  // tre små tecken först (steg 11.1.62): ringen med prick växer här, pricken finns kvar och den tomma ringen är plockat
  const tecken = (inre: string, ord: string, title: string) => `<span class="legtecken" title="${esc(title)}"><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">${inre}</svg>${ord}</span>`;
  const rad = `<div class="legrad">${tecken('<circle cx="6" cy="6" r="5" fill="none" stroke="#dad0bb" stroke-width="1"/><circle cx="6" cy="6" r="2.5" fill="#dad0bb"/>', 'växer här', 'Ringen är hur mycket som kan växa på rutan')}${tecken('<circle cx="6" cy="6" r="3.5" fill="#dad0bb"/>', 'finns kvar', 'Pricken är det som finns kvar nu')}${tecken('<circle cx="6" cy="6" r="5" fill="none" stroke="#dad0bb" stroke-width="1"/>', 'plockat', 'En tom ring: här har någon plockat, och det växer igen')}</div>`;
  forklaring.innerHTML = rad + FYND_IDS.filter(k => FYND[k].grupp === ui.filter).map(k => `<button type="button" data-k="${k}" aria-pressed="${ui.filterArt === k}" title="${esc(FYND[k].namn)}" aria-label="${esc(FYND[k].namn)}"><i style="background:${cssFarg(FYND[k].farg)}"></i>${iconImg(FYND[k].ikon, 14)}</button>`).join('');
}

// lagren växer en gång i timmen och töms när någon tar ur dem (plockOf), så kartan ritas om när timmen, uttagen eller filtret ändras
let ritad = '';
export function drawFilter(force = false) {
  const key = `${ui.filter},${ui.filterArt},${s.seed},${Math.floor(s.now / HOUR)},${ageIndex(s)},${plockOf(s)}`;
  if (!force && key === ritad) return;
  ritad = key;
  filterG.clear();
  if (!ui.filter) return;
  // varje lager får sin plats i rutan; ringen är var det växer, pricken vad som finns kvar
  const lagren = ui.filterArt ? [ui.filterArt] : FYND_IDS.filter(k => FYND[k].grupp === ui.filter), n = lagren.length;
  // under MIN ritas inget, så att de glesa rötterna överallt inte döljer bärsnåren
  const maxR = n === 1 ? TS * 0.45 : TS * 0.3, MIN = 0.16;
  lagren.forEach((k, j) => {
    const f = FYND[k], a = (j / n) * Math.PI * 2 - Math.PI / 2, off = n === 1 ? 0 : TS * 0.22;
    const ox = TS / 2 + Math.cos(a) * off, oy = TS / 2 + Math.sin(a) * off;
    const nu = new Float32Array(W * H), vx = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) { vx[i] = Math.min(1, vaxerAt(s, k, i) / f.topp); nu[i] = Math.min(1, fyndAt(s, k, i) / f.topp); }
    filterG.lineStyle(1, f.farg, 0.6);
    for (let i = 0; i < W * H; i++) if (vx[i] >= MIN && vx[i] - nu[i] > 0.08) filterG.drawCircle((i % W) * TS + ox, Math.floor(i / W) * TS + oy, maxR * Math.sqrt(vx[i]));
    filterG.lineStyle(0);
    filterG.beginFill(f.farg, 0.85);
    for (let i = 0; i < W * H; i++) if (nu[i] >= MIN) filterG.drawCircle((i % W) * TS + ox, Math.floor(i / W) * TS + oy, maxR * Math.sqrt(nu[i]));
    filterG.endFill();
  });
}
