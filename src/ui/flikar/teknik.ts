import { ACTS, MATERIAL, SKILL_ORD, SLAG, Person, SAKER, TEK, TEKNIK, TEKTAL, Tek, amountOf, harSak, hasMaterial, knows, materialOf, living, sakNamn, stationDef } from '../../sim';
import { iconImg, tecknet } from '../../ikoner';
import { ringSvg } from '../framsteg';
import { bar, esc, fmtN, hjalpKnapp, hjalpText, pLink } from '../hjalp';
import { s } from '../lage';
import type { Flik } from '../panel';

// teknikträdet som symboler: det som inte kräver något till vänster, sträck till det som är låst bakom det.
// Ett tryck på en symbol visar mer om den.
let tekSel: string | undefined, rulla = false; // rulla: rutan har just öppnats, och panelen rullar dit en gång (steg 11.1.32)
const KOLUMN = 64; // varje kolumn i trädet är lika bred; blir trädet bredare än rutan skrollar man i sidled (steg 2.12.7)
export const teknik: Flik = {
  namn: 'Teknik',
  html: tekHtml,
  klick(el) {
    const tn = el.closest<HTMLElement>('[data-tek]');
    if (tn) { tekSel = tekSel === tn.dataset.tek ? undefined : tn.dataset.tek; rulla = !!tekSel; return true; }
    return false;
  },
  valNu: () => tekSel,
  valSatt(v) { tekSel = v as string | undefined; },
};

function tekHtml() {
  const ppl = living(s);
  // kolumn efter hur många steg av krav som ligger före; det man kan från början är ingen teknik och visas inte
  const depth: Record<string, number> = {};
  const dep = (id: string): number => depth[id] ??= TEK[id].krav.length ? 1 + Math.max(...TEK[id].krav.map(dep)) : 0;
  TEKNIK.forEach(t => dep(t.id));
  // delar av trädet göms tills byn är nära (steg 4.2.2.2): det som inte kräver något, det någon kan eller funderat på, och det
  // som kräver något som någon i byn kan
  const syns = new Set(TEKNIK.filter(t => !t.krav.length || t.krav.some(k => ppl.some(p => knows(p, k))) || ppl.some(p => (p.tek?.[t.id] ?? 0) > 0.01)).map(t => t.id));
  const VIS = TEKNIK.filter(t => syns.has(t.id)), dolda = TEKNIK.length - VIS.length;
  const cols = Math.max(...VIS.map(t => depth[t.id])) + 1;
  // plats för varje nod i procent: kolumn efter djup, jämnt fördelat i höjdled
  const pos: Record<string, { x: number; y: number }> = {};
  for (let c = 0; c < cols; c++) {
    // i höjdled nära det de kräver, så att sträcken korsar varandra så lite som möjligt
    const mitt = (id: string) => { const kr = TEK[id].krav.filter(k => pos[k]); return kr.reduce((a, k) => a + pos[k].y, 0) / Math.max(1, kr.length); };
    const ids = VIS.filter(t => depth[t.id] === c).map(t => t.id).sort((a, b) => mitt(a) - mitt(b));
    ids.forEach((id, i) => { pos[id] = { x: (c + 0.5) / cols * 100, y: (i + 0.5) / ids.length * 100 }; });
  }
  // linjerna visar vad som är låst bakom vad: en teknik kräver en annan
  const lines = VIS.flatMap(t => t.krav.filter(k => pos[k]).map(k => `<line x1="${pos[k].x}" y1="${pos[k].y}" x2="${pos[t.id].x}" y2="${pos[t.id].y}"/>`));
  const nodes = VIS.map(t => {
    const vem = ppl.filter(p => knows(p, t.id)), kan = vem.length, best = Math.max(0, ...ppl.map(p => p.tek?.[t.id] ?? 0));
    const ring = !kan && best > 0.01 ? ringSvg(best, 48) /* knappen är 44 punkter med kanten 2 */ : '';
    // ! bara när det spelar roll: ingen kan det och ingen kan komma på det, för det som behövs finns inte i byn
    const brist = !kan && !hasMaterial(s, t) ? `<span class="brist" title="${esc(`Ingen kan komma på det nu: ${saknas(t)} finns inte i byn.`)}">!</span>` : '';
    // varning när bara en kan det: dör hen försvinner kunskapen (steg 4.2.3.4)
    const title = t.namn + (kan === 1 ? `: bara ${vem[0].name} kan det` : kan ? `: ${kan} kan det` : '');
    return `<button type="button" class="tnod ${kan ? 'kan' : best > 0.01 ? 'pa' : 'ok'}${tekSel === t.id ? ' sel' : ''}" data-tek="${t.id}" style="left:${pos[t.id].x}%;top:${pos[t.id].y}%" title="${esc(title)}" aria-label="${esc(title)}">${iconImg(t.id, 24)}${ring}${kan ? `<span class="antal${kan === 1 ? ' ensam' : ''}">${kan}</span>` : ''}${brist}</button>`;
  });
  const h = Math.max(150, Math.max(...Array.from({ length: cols }, (_, c) => VIS.filter(t => depth[t.id] === c).length)) * 64);
  return `<div class="tekhead">${hjalpKnapp('teknik', 'Hur fungerar teknik?')}</div>
    ${hjalpText('teknik', `<p class="muted small">Kunskap uppstår när någon arbetar med något och kommer på hur det kan göras bättre; det svåraste kommer man bara på genom att pröva sig fram vid en station. Den sprids när den som kan lär ut den: i samtal, genom att arbeta bredvid någon, eller som lärling hos en mästare.</p>`)}
    ${TECKENRAD}
    <div class="ttradram"><div class="ttrad" style="height:${h}px;width:${cols * KOLUMN}px"><svg class="tlinjer" viewBox="0 0 100 100" preserveAspectRatio="none">${lines.join('')}</svg>${nodes.join('')}</div></div>${dolda ? `<p class="muted small" title="${esc('Syns när någon i byn kan något av det som krävs.')}">${tecknet('tek_last', '', 14)}<i class="tf ok last"></i> +${dolda} okända</p>` : ''}
    ${tekInfo(ppl, tekSel, (r => (rulla = false, r))(rulla))}`;
}
// raden ovanför trädet som alltid syns (steg 11.1.30): symbol och ett ord för varje tecken på noderna
const TECKENRAD = `<div class="tforkl" aria-label="Tecknen i trädet"><span title="Någon i byn kan tekniken"><i class="tf kan"></i>Kan</span><span title="Någon funderar på den: ringen fylls"><i class="tf pa"></i>Funderar</span><span title="Ingen kan den eller funderar på den"><i class="tf ok"></i>Ingen</span><span title="Bara en kan den: dör hen försvinner kunskapen"><i class="tf ensam">1</i>Bara en</span><span title="Ingen kan komma på den nu, för det som behövs finns inte i byn"><i class="tf brist">!</i>Material saknas</span></div>`;
const namnAv = (ppl: Person[], id: number) => ppl.find(p => p.id === id)?.name ?? '';
const lista = (xs: string[], och = 'och') => xs.length > 1 ? xs.slice(0, -1).join(', ') + ` ${och} ` + xs[xs.length - 1] : xs[0] ?? '';
// det som saknas i byn för att någon ska kunna komma på tekniken
const saknas = (t: Tek) => lista(materialOf(t).filter(g => !g.some(k => harSak(s, k))).map(g => lista(g.map(k => sakNamn(k).toLowerCase()), 'eller')));
// receptet: det som går åt för att göra en sak av tekniken (saker.ts), en station (stationer.ts) eller en ruta av ett bygge (byggnad.ts)
function recept(t: Tek): { k: string; n: number; per?: string }[] {
  const av = SAKER[t.id]?.skaffa?.av ?? stationDef(t.id)?.av;
  if (av) return Object.entries(av).map(([k, n]) => ({ k, n }));
  return Object.values(MATERIAL).filter(m => m.tek === t.id && m.item).map(m => ({ k: m.item!, n: m.n, per: m.namn.toLowerCase() }));
}
// det som visas när man tryckt på en symbol i trädet, eller på en teknik i personens kunskap (flikar/person.ts)
// hur tekniken lärs, efter nivå (steg 11.1.32): "Nivå 3: lärs genom att arbeta bredvid någon"
const larsText = (t: Tek) => `Nivå ${t.niva}: lärs ${t.niva <= TEKTAL.larNiva ? 'i samtal med den som kan' : t.niva === 3 ? 'genom att arbeta bredvid någon' : 'som lärling hos en mästare, en lärling i taget'}`; // hur kunskapen sprids, efter nivå (steg 4.2.3)
export function tekInfo(ppl: Person[], id: string | undefined, rullaHit = false) {
  const t = id ? TEK[id] : undefined;
  if (!t) return '';
  const kan = ppl.filter(p => knows(p, t.id));
  const pa = ppl.filter(p => !knows(p, t.id) && (p.tek?.[t.id] ?? 0) > 0.01).sort((a, b) => b.tek![t.id] - a.tek![t.id]).slice(0, 5);
  const r = recept(t);
  const rtext = 'Det som går åt: ' + lista(r.map(x => `${sakNamn(x.k).toLowerCase()} ×${fmtN(x.n)}${x.per ? ` per ${x.per}` : ''}`));
  const mat = r.map(x => `<span class="${amountOf(s, x.k) >= x.n ? '' : 'saknas'}">${iconImg(x.k, 16) || esc(sakNamn(x.k))}<small>${fmtN(x.n)}</small></span>`).join('<i>+</i>');
  // hur den upptäcks: arbetet där man kommer på den, tekniken man måste kunna först och det som måste finnas i byn
  // en mening per sätt (steg 16.2.9): tid utan omr efter arbetets slag, tid med omr efter handlingarnas namn, tillfället med sin text
  const satt = t.upptack.map(u => u.slag === 'antal' ? '' : u.slag === 'tillfalle' ? u.nar : u.omr ? lista(u.omr.map(a => ACTS[a].namn.toLowerCase()), 'eller') : lista([...new Set(t.omr.map(a => SLAG[ACTS[a].slag ?? 'hantverk'].toLowerCase()))], 'eller'));
  const krav = t.krav.length ? ` om hen kan ${lista(t.krav.map(k => TEK[k].namn.toLowerCase()))}` : '';
  const finns = lista(materialOf(t).map(g => lista(g.map(k => sakNamn(k).toLowerCase()), 'eller')));
  return `<div class="tinfo"${rullaHit ? ' data-rulla' : ''}><div class="tektop">${iconImg(t.id, 24)}<b>${esc(t.namn)}</b>${r.length ? `<span class="tmat" title="${esc(rtext)}">${mat}</span>` : ''}</div>
    <p class="small"><b>${esc(larsText(t))}</b></p>
    <p class="small">${esc(t.text)} ${esc(t.effekt)}</p>
    <p class="small muted">${t.forsok ? `Den som är skicklig i ${esc(SKILL_ORD[t.forsok.skill])} kan pröva sig fram till det vid ${esc(t.forsok.vid.length ? lista([...new Set(t.forsok.vid.map(k => stationDef(k)?.namn.toLowerCase() ?? k))], 'eller') : 'elden')}${esc(krav)}${finns ? `, när det finns ${esc(finns)} i byn. Varje försök tar en sak av materialet` : ''}.` : t.upptack.map((u, i) => u.slag === 'antal' ? `När byn har ${esc(u.text.replace('{n}', fmtN(u.antal)))} kan den som ${t.krav.length ? `kan ${esc(lista(t.krav.map(k => TEK[k].namn.toLowerCase())))}` : 'är gammal nog'} komma på det${finns ? `, när det finns ${esc(finns)} i byn` : ''}.` : `Den som ${esc(satt[i])} kan komma på det${esc(krav)}${finns ? `, när det finns ${esc(finns)} i byn` : ''}.`).join(' ')}</p>
    ${kan.length ? `<p class="kan">${kan.map(pLink).join(', ')}</p>` : '<p class="muted small">Ingen kan det.</p>'}${kan.length === 1 ? `<p class="small varn">⚠ Bara ${esc(kan[0].name)} kan det.</p>` : ''}
    ${pa.length ? `<div class="tank">${pa.map(p => `${pLink(p)}${bar(p.tek![t.id], 'skill')}<small>${Math.round(p.tek![t.id] * 100)} %</small>${p.lar?.tek === t.id ? `<small class="muted">lärling hos ${esc(namnAv(ppl, p.lar.av))}</small>` : p.halvminne?.includes(t.id) ? '<small class="muted" title="Halvminne: hen var lärling men miste sin mästare innan hen lärt sig klart. Det hen hann lära sig gör det lättare att komma på det igen eller att lära sig klart hos en annan mästare">halvminne</small>' : ''}`).join('')}</div>` : ''}</div>`;
}
