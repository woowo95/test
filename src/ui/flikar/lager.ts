import { num } from '../../sim';
import { LAGER, LAGERSORT, condOf, lagerHinder, lagerIMening, living, sakNamn, zonesOf } from '../../sim';
import { stor } from '../../sim/ord';
import { carryTxt, esc, hallCirkel, hjalpKnapp, hjalpText, kvOrdning, kvRubrik, pLink, pileTxt } from '../hjalp';
import { outPilesAt, piles, s, ui, uppgiftVid } from '../lage';
import type { Flik } from '../panel';
import { frystAttr, sakAttr } from './sak';
import { taBortLagerITest } from '../testborta';

export const lager: Flik = {
  namn: 'Lagret',
  knapp: 'person',
  band: () => 'forrad', // Förrådets band (steg 6.9.6)
  // testläget (steg 4.5.7.8): Ta bort, som för en station; minns för den riktiga byn (ui/testborta.ts)
  klick(el) {
    const b = el.closest<HTMLElement>('[data-test="lagerbort"]'), zs = zonesOf(s), z = zs[Math.min(ui.lagerNr, zs.length - 1)];
    if (!b || !ui.testMode || !z) return false;
    if (taBortLagerITest(s, z)) ui.lagerNr = 0;
    return true;
  },
  html() {
    const zs = zonesOf(s), z = zs[Math.min(ui.lagerNr, zs.length - 1)], zi = zs.indexOf(z);
    const ps = piles().filter(p => p.zone === zi).sort((a, b) => kvOrdning(a, b) || sakNamn(a.k).localeCompare(sakNamn(b.k), 'sv') || b.n - a.n || condOf(b) - condOf(a));
    const barare = living(s).filter(p => (t => t && (t.carry > 0 || t.items))(uppgiftVid(p)));
    // turordningen: byn lägger saker i lagerplatsen med högst prio först (lager.ts)
    const nr = zs.map((q, i) => ({ q, i })).sort((a, b) => (b.q.prio ?? 0) - (a.q.prio ?? 0)).findIndex(x => x.i === zi) + 1;
    const what = z.slag ? LAGERSORT[z.slag].om + ' ' : 'Här läggs allt. '; // lagrens sorter (steg 16.1.168)
    const vaxer = z.hus !== undefined ? 'Golvet i ett förrådshus: det växer inte och krymper inte.' : 'Byn gör lagerplatsen större när den blir full och mindre när den står tom.';
    return `
    <div class="phead"><div><h2 class="rutrub" data-passa="12">${esc(stor(lagerIMening(z)))}</h2></div>${hjalpKnapp('lager', 'Hur fungerar lagret?')}</div>
    ${hjalpText('lager', `<p class="muted small">${what}${vaxer}${zs.length > 1 ? ` Lagerplats ${nr} av ${zs.length}.` : ''}</p>`)}
    ${kvRubrik('Stackar')}${ps.length ? `<dl class="kv stk">${ps.map(p => `<dt class="tryck${frystAttr(p.k)}" ${sakAttr(p)}>${pileTxt(p)}</dt><dd>${hallCirkel(condOf(p))}</dd>`).join('')}</dl>` : '<p class="muted">Lagret är tomt.</p>'}
    <h3>På väg med saker</h3>${barare.length ? `<ul class="rels">${barare.map(p => `<li>${pLink(p)}<span></span><span></span><span class="muted">${esc(carryTxt(p))}</span></li>`).join('')}</ul>` : '<p class="muted">Ingen bär något just nu.</p>'}
    ${ui.testMode ? `<h3>Testläget</h3><p><button type="button" class="ghost" data-test="lagerbort" title="Ta bort" aria-label="Ta bort"${lagerHinder(s) ? ' disabled' : ''}>🗑️</button>${lagerHinder(s) ? ` <span class="muted">${esc(lagerHinder(s)!)}.</span>` : ' <span class="muted">Det som ligger här blir kvar på marken.</span>'}</p>` : ''}`;
  },
};

// en hög utanför lagerplatserna: öppnas genom att trycka på den på kartan
export const hog: Flik = {
  namn: 'Högen',
  knapp: 'person',
  html() {
    const at = ui.hogAt, ps = outPilesAt(at.x, at.y).sort((a, b) => kvOrdning(a, b) || sakNamn(a.k).localeCompare(sakNamn(b.k), 'sv')), mark = ps.some(p => !p.stored);
    if (!ps.length) return '<p class="muted">Här ligger inget längre.</p>';
    const who = living(s).filter(p => p.task?.act === 'bara' && Math.floor(p.task.tx) === at.x && Math.floor(p.task.ty) === at.y);
    return `
    <div class="phead"><div><h2 class="rutrub" data-passa="12">${mark ? 'På marken' : 'Bredvid lagret'}</h2></div>${hjalpKnapp('hog', 'Varför ligger det här?')}</div>
    ${hjalpText('hog', `<p class="muted small">${mark ? 'Lades ner av någon som kallades bort till något annat.' : 'Fick inte plats i lagret.'} Slits ${num(LAGER.ute)} gånger så fort som i lagret.</p>`)}
    ${kvRubrik('Här ligger')}<dl class="kv stk">${ps.map(p => `<dt class="tryck${frystAttr(p.k)}" ${sakAttr(p)}>${pileTxt(p)}</dt><dd>${hallCirkel(condOf(p))}</dd>`).join('')}</dl>
    ${who.length ? `<p class="muted">${who.map(p => pLink(p)).join(', ')} är på väg för att bära in det.</p>` : ''}`;
  },
};
