import { alive, bynsGrannar, bynsUppdrag, fastaI, hp, radNr, rovarna, KLAN, KLAN_ROLLER, VAPEN, amountOf, isTool, nTools, instText, klanerOf, living, nattBorjade, hemRad, sakNamn, timeLabel } from '../../sim';
import { iconImg, tecknet } from '../../ikoner';
import { delRad, esc, hjalpKnapp, hjalpText, kronikaLank, omUngefar, pLink, mittStapel } from '../hjalp';
import { s, ui } from '../lage';
import type { Flik } from '../panel';
import type { Person } from '../../sim';

// grannklanerna (steg 4.4.3, klaner.ts), en del i stenen Omvärlden (steg 9.3.3): en lista utan karta (världskartan är steg 11.1.3). Namn, var de bor, hur många de
// är, hur många som kan slåss, hur mycket de har, hur de ser på byn och de namngivna personerna. Texten syns med musen över
// klanens hållning mot byn (steg 11.1.39): en stapel från mitten, som vågarna i Seder, rost åt det fientliga hållet och grönt åt
// det vänliga, så att fientlig inte ser ut som lite
const hallBar = (v: number) => mittStapel(v / 100, ` hall${v < 0 ? ' neg' : ''}`);
// vad hållningen är, vad som ändrar den och vad vakten gör (?-knappen i fliken)
const hallText = () => `<p class="muted small">Hållningen är hur klanen ser på byn, från fientlig till vänlig. Den blir vänligare när byn byter med klanens handlare och när en främling från klanen får stanna, och fientligare när handlaren märker att byn lurat hen, när en främling visas bort och när klanens rövare dör vid byn. Med åren glöms det, och hållningen går tillbaka mot det neutrala.</p>
  <p class="muted small">En klan som är för fientlig skickar ingen handlare, och rövarna kommer från den klan som tycker sämst om byn. Vakten håller sig vaken om natten och väcker byn när rövare kommer.</p>`;
function grannarHtml() {
  const k = bynsGrannar(s);
  if (!k.length) return '<p class="muted">Byn känner inga grannar.</p>';
  // en ruta per klan med namnet överst i mitten, som påbuden i Styre (steg 4.5.4.2)
  return `<div class="rutor">${k.map(c => {
    const t = instText(c.inst);
    const folk = `Så många är de: ${c.folk}, barn och gamla medräknade`, slass = `Så många av dem kan slåss: ${c.styrka}`;
    const rik = `Så mycket har de: ${c.resurser}, räknat som byns rikedom (ungefär arbetstimmar)`;
    const hall = `Hur de ser på byn: ${t} (${c.inst} av −100 till 100)${c.inst < KLAN.handelMin ? '. De skickar ingen handlare' : ''}`;
    // de kända som finns kvar (fastaI, steg 16.1.122): de som försvunnit när byn krympt syns inte
    const r = c.rad !== undefined && s.varld ? radNr(s.varld, c.rad) : undefined, kanda = r ? fastaI(r, s.now) : c.personer.map(p => ({ namn: p.namn, roll: p.roll }));
    const roll = (x: string) => KLAN_ROLLER[x] ?? (x === 'ledare' ? KLAN_ROLLER.hovding : undefined);
    const per = kanda.map(p => `<li title="${esc(`${roll(p.roll)?.namn ?? p.roll}: ${p.namn}`)}">${iconImg(roll(p.roll)?.ikon ?? '', 12)} ${esc(p.namn)}</li>`).join('');
    return `<div class="ruta"><div class="rutnamn" title="${esc(`${c.namn} bor vid ${c.hem}${c.utbrytare ? '. Grundad av några som lämnade byn' : ''}`)}"><b>${esc(c.namn)}</b><div class="small muted">${esc(c.hem)}</div></div>
    <dl class="kv smal">
      <dt title="${esc(folk)}">👥</dt><dd title="${esc(folk)}"><span>${c.folk}</span></dd>
      <dt title="${esc(slass)}">⚔️</dt><dd title="${esc(slass)}"><span>${c.styrka}</span></dd>
      <dt title="${esc(rik)}">${tecknet('sym_vag', '⚖', 12)}</dt><dd title="${esc(rik)}"><span>${c.resurser}</span></dd>
      <dt title="${esc(hall)}">♥</dt><dd title="${esc(hall)}">${hallBar(c.inst)}<span>${esc(t)}</span></dd>
    </dl>
    <ul class="bytt">${per}</ul></div>`;
  }).join('')}</div>`;
}
// handlarna som kommit (steg 4.4.1.2, handel.ts): den som är på besök, hur många som kommit och när nästa väntas
function handlareHtml() {
  const h = s.handlare, n = s.handlarNr ?? 0;
  if (!n && !h) return '<p class="muted">Ingen handlare har kommit än.</p>';
  const nu = h ? `<p>${iconImg('handlare', 16)} ${pLink(hp(s, h))} från ${esc(hp(s, h).gast!.hem!)} ${h.fas === 'kommer' ? 'är på väg hit' : h.fas === 'gar' ? 'går hem' : 'är här'}.</p>` : '';
  // handlarna som byarna skickat och som är på väg (steg 11.6.8): byn och när hen är framme
  const vl = s.varld, pa = (vl?.farder ?? []).filter(f => f.handlare && f.till === hemRad(s) && f.t2 === undefined && f.t1 > s.now);
  const nasta = pa.map(f => `<p title="${esc(timeLabel(s, f.t1))}">${iconImg('handlare', 16)} En handlare från ${esc(vl!.rader?.find(r => r.nr === f.fran)?.namn ?? 'en by')} är på väg, framme om ungefär ${esc(omUngefar(f.t1 - s.now))}.</p>`).join('');
  return `${nu}${nasta}<h4>Sedan byn grundades</h4><dl class="kv smal"><dt>Handlare som kommit</dt><dd>${n}</dd></dl><p>${kronikaLank('grannar', 'Bytena i krönikan')}</p>`;
}
// namnen som en rad som bryts mellan namnen (template.html .kv dd.rader, steg 16.1.21)
function namnRad(folk: Person[]) {
  return folk.length ? `<div>${folk.map(p => pLink(p)).join('<span>,</span> ')}</div>` : '<span class="muted">ingen</span>';
}
// räderna (steg 4.4.5, rovare.ts): flocken som är här nu och det som hänt
function raderHtml() {
  const st = s.stat ?? {}, n = s.rovarNr ?? 0, f = s.rovare;
  if (!n && !f) return '<p class="muted">Inga rövare har kommit än.</p>';
  const nu = f ? `<p class="low">⚔️ ${f.folk.length} rövare är vid byn:</p><dl class="kv smal"><dd class="rader helrad">${namnRad(rovarna(s, f))}</dd></dl>` : '';
  const rad = (namn: string, v: unknown) => `<dt>${namn}</dt><dd>${Number(v ?? 0)}</dd>`;
  return `${nu}<h4>Sedan byn grundades</h4><dl class="kv smal">${rad('Flockar som kommit', n)}${rad('Rövare som kommit', st.rovare)}${rad('Strider', st.rovarStrid)}${rad('Rövare som dött', st.rovarDoda)}${rad('Väckt av vakten', st.rovarVackt)}</dl><p>${kronikaLank('strid', 'Striderna i krönikan')}</p>`;
}
// byns försvar: de som stod på post under den senaste natten (Person.vaktT, steg 16.3.329), också den som sedan gett sig ut på resa, de som håller vakt nu och vapnen i förrådet (strid.ts VAPEN)
function forsvarHtml() {
  const natt = nattBorjade(s.now), vaktade = s.people.filter(p => alive(p) && (p.vaktT ?? -Infinity) >= natt), nu = living(s).filter(p => p.task?.act === 'vakt');
  const vapen = Object.keys(VAPEN).filter(k => k !== 'hand').map(k => [k, isTool(k) ? nTools(s, k) : Math.floor(amountOf(s, k) + 1e-9)] as const).filter(([, n]) => n > 0);
  return `<dl class="kv smal"><dt>Vaktade i natt</dt><dd class="rader">${namnRad(vaktade)}</dd>
    <dt>Vaktar nu</dt><dd class="rader">${namnRad(nu)}</dd></dl>
    <h4>Vapnen</h4>${vapen.length ? `<ul class="bytt">${vapen.map(([k, n]) => `<li title="${esc(sakNamn(k))}">${iconImg(k, 12)} ${esc(sakNamn(k))} ${n}</li>`).join('')}</ul>` : '<p class="muted">Byn har inga vapen.</p>'}`;
}

// uppdragen (steg 11.8.16, uppdrag.ts bynsUppdrag): det byn känner till, säkrast först: vad och var, vem som utlyst, den
// trodda belöningen och hur gammal uppgiften är. Vilka som vet och hur säkra de är syns med musen över
export function uppdragHtml() {
  const lista = bynsUppdrag(s);
  if (!lista.length) return '<p class="muted">Byn känner inte till något uppdrag.</p>';
  const sak = (u: ReturnType<typeof bynsUppdrag>[number]) => u.tilltro >= 0.6 ? 'tror på det' : u.tilltro >= 0.25 ? 'tror kanske på det' : 'tvivlar';
  return `<ul class="fame">${lista.map(u => {
    const title = `Vet: ${u.vet.join(', ')}. Den säkraste ${sak(u)}.`;
    const belon = u.tomt ? '<span class="muted">tomt</span>' : `${u.varde} ${iconImg('silver', 12)}`;
    const av = u.fynd ? 'fynd' : `utlyst av ${esc(u.av)}`;
    return `<li title="${esc(title)}" class="${u.tilltro < 0.25 ? 'muted' : ''}">📜 <b>${esc(u.namn)}</b> vid ${esc(u.plats)}: ${belon} <span class="muted small">${av}, uppgiften ${esc(omUngefar(s.now - u.t))} gammal</span></li>`;
  }).join('')}</ul>`;
}

// stenen Omvärlden (steg 9.3.3): världskartan, grannklanerna, handlarna, räderna och byns försvar i delar överst. Blek tills
// byn känner någon utanför eller har en värld. Registret: en ny del är en rad i DELAR
// världskartan (steg B.38): delen öppnar kartan över hela skärmen (ui/varldskarta.ts), och Omvärlden står kvar under den
interface Del { id: string; tecken: string; namn: string; html(): string; syns?(): boolean; hel?: string /* öppnas i helskärm: händelsen som öppnar */ }
const DELAR: Del[] = [
  { id: 'karta', tecken: '📍', namn: 'Världskartan', html: () => '', syns: () => !!s.varld, hel: 'varldskarta' },
  { id: 'grannar', tecken: '👥', namn: 'Grannarna', html: grannarHtml },
  { id: 'handlare', tecken: '⚖️', namn: 'Handlarna', html: handlareHtml },
  { id: 'rader', tecken: '⚔️', namn: 'Räderna', html: raderHtml },
  { id: 'forsvar', tecken: '🛡️', namn: 'Försvaret', html: forsvarHtml },
  { id: 'uppdrag', tecken: '📜', namn: 'Uppdragen', html: uppdragHtml }, // steg 11.8.16
];
const delarNu = () => DELAR.filter(d => d.syns?.() ?? true);
const oppen = () => delarNu().find(d => d.id === ui.omvDel && !d.hel) ?? delarNu().find(d => !d.hel)!;
export const grannar: Flik = {
  namn: 'Omvärlden',
  krav: 'öppnas när byn känner en klan, har haft handlare eller rövare eller känner till ett uppdrag',
  syns: () => !!s.varld || !!klanerOf(s).length || !!s.handlarNr || !!s.rovarNr || !!s.handlare || !!s.rovare || !!bynsUppdrag(s).length,
  html() {
    const del = oppen();
    return `${delRad('data-odel', delarNu(), del.id)}
      <div class="phead"><div></div>${hjalpKnapp('omvarlden', 'Vad är klanernas hållning?')}</div>${hjalpText('omvarlden', hallText())}${del.html()}`;
  },
  klick(el) {
    const b = el.closest<HTMLButtonElement>('[data-odel]');
    if (!b) return false;
    const hel = DELAR.find(d => d.id === b.dataset.odel)?.hel;
    if (hel) { window.dispatchEvent(new Event(hel)); return true; }
    ui.omvDel = b.dataset.odel!;
    return true;
  },
};
