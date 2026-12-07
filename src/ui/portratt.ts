import { alive, byId, living } from '../sim';
import { $, lagstBehov } from './hjalp';
import { s, ui, vidNyBy } from './lage';
import { portrattUrl } from './folkbild';
import { skapad } from './utseende';
import { iconImg } from '../ikoner';
import { shortAct, tipHtml, tipPlats } from './portrattip';

// porträttraden överst på kartan: en knapp per invånare, med mer om personen när musen är över den.
// Ett tryck väljer personen (data-id, fångas i panel.ts), ett dubbeltryck följer hen med kameran
//
// Ur den långa kodkartan (steg 16.1.47):
// Porträttraden överst och att följa en person med kameran
export function stopFollow() { if (ui.follow === undefined) return; ui.follow = undefined; $('followChip').hidden = true; }
// en bybo, eller en gäst med sitt namn (rövaren i testläget, steg 6.6.12: id under noll, ui/gaster.ts)
export function startFollow(id: number, namn?: string) {
  ui.follow = id; const chip = $('followChip'), p = id > 0 ? byId(s, id) : undefined;
  chip.hidden = false; chip.textContent = `Följer ${namn ?? p?.name ?? ''} ✕`;
}
$('followChip').addEventListener('click', stopFollow);
vidNyBy.push(stopFollow);
const portEls = new Map<number, HTMLButtonElement>();
export function renderPorts() {
  const row = $('ports'), ppl = living(s).sort((a, b) => a.born - b.born);
  const ids = new Set(ppl.map(p => p.id));
  for (const [id, el] of portEls) if (!ids.has(id)) { el.remove(); portEls.delete(id); }
  ppl.forEach((p, k) => {
    let el = portEls.get(p.id);
    if (!el) {
      el = document.createElement('button'); el.type = 'button'; el.className = 'port'; el.dataset.id = String(p.id);
      el.innerHTML = `<img class="pf" alt="" width="64" height="64"><span class="pn"></span><span class="pa"></span><span class="pbehov"></span>`;
      portEls.set(p.id, el);
    }
    if (row.children[k] !== el) row.insertBefore(el, row.children[k] ?? null);
    const lag = lagstBehov(p), lagK = lag?.ikon ?? '', pb = el.children[3] as HTMLElement;
    el.classList.toggle('low', !!lag);
    if (pb.dataset.k !== lagK) { pb.dataset.k = lagK; pb.innerHTML = lag ? iconImg(lag.ikon, 16) : ''; pb.title = lag?.namn ?? ''; }
    el.setAttribute('aria-pressed', String(ui.selected === p.id));
    const img = el.children[0] as HTMLImageElement, u = portrattUrl(skapad(s, p));
    if (img.getAttribute('src') !== u) img.src = u; // bara när porträttet ändrats (steg 5.2.3.2)
    el.children[1].textContent = p.name;
    el.children[2].textContent = shortAct(p); // yrket står i rutan när man håller musen över kortet (steg 10.2.53)
  });
  if (tipId !== undefined) showTip(tipId);
  portHojd();
}
// porträttradens höjd som variabeln --portHojd, så att rutan i hörnet står ovanför raden (steg 16.1.14)
let hojdNu = -1;
function portHojd() { const h = $('ports').offsetHeight; if (h !== hojdNu) { hojdNu = h; document.documentElement.style.setProperty('--portHojd', `${h}px`); } }
window.addEventListener('resize', portHojd);
let tipId: number | undefined;
function showTip(id: number) {
  const p = byId(s, id), el = portEls.get(id), tip = $('portTip');
  if (!p || !el || !alive(p)) { hideTip(); return; }
  tipId = id;
  tip.innerHTML = tipHtml(p);
  const wrap = $('ports').parentElement!.getBoundingClientRect(), r = el.getBoundingClientRect();
  const stenar = document.querySelector<HTMLElement>('.tabs')?.getBoundingClientRect().left ?? innerWidth; // knappkolumnens vänsterkant
  tip.hidden = false;
  const { left, top } = tipPlats(wrap, r, stenar, tip.getBoundingClientRect().width, tip.getBoundingClientRect().height); // bredden med bråkdelar: max-content ger sällan ett helt tal
  tip.style.top = `${top}px`; tip.style.left = `${left}px`;
}
function hideTip() { tipId = undefined; $('portTip').hidden = true; }
const portOf = (e: Event) => (e.target as HTMLElement).closest<HTMLElement>('.port');
$('ports').addEventListener('pointerover', e => { const b = portOf(e); if (b) showTip(Number(b.dataset.id)); });
$('ports').addEventListener('pointerleave', hideTip);
// porträttraden går att scrolla (steg 6.8.13): hjulet uppåt och nedåt flyttar raden i sidled när den inte får plats
$('ports').addEventListener('wheel', e => { const el = $('ports'); if (el.scrollWidth <= el.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); el.scrollLeft += e.deltaY; hideTip(); }, { passive: false });
$('ports').addEventListener('dblclick', e => { const b = portOf(e); if (b) startFollow(Number(b.dataset.id)); });
