import { styck } from '../../sim/ord';
const kortTyngd = (v: number) => (Math.round(v * 10) / 10).toLocaleString('sv-SE');
import { trosBerattelse, GUD_OMR, Gud, Person, troEtikett, tyngd, tyngdDelar, formNamn, gudarOf, SKALA_IDS, SKALOR, Tro, UPPV, skalaSyns, skalaV, ageOf, alive, andlighet, andligSyns, byId, living, minnsAv, timeLabel, troNamn, troende, upplevelseText } from '../../sim';
import { tecknet } from '../../ikoner';
import { bar, berattelseKnapp, esc, fallUt, flikLank, num, hjalpKnapp, hjalpOppen, hjalpText, pLink, vemLank } from '../hjalp';
import { s } from '../lage';
import { sedBar } from './seder';
import { omrostningar } from './styre';
import type { Flik } from '../panel';
import { BUD, HELIGA_PLATSER, RITUALER, budNamn, forradSum, hogtider, kyrkansForrad, planKlar, planText, troshusAv, troshusKlart, troshusNamn, prastOf, prastSort, heligaStenar } from '../../sim';

const MINNS_MAX = 5; // så många av dem som bär minnet av ett helgon står med namn, de andra som ett antal
function minnetHtml(om: number) {
  const m = minnsAv(s, om), fler = m.length - MINNS_MAX;
  return m.length ? `Bär minnet vidare: ${m.slice(0, MINNS_MAX).map(x => pLink(x.p)).join(', ')}${fler > 0 ? ` och ${fler} till` : ''}` : 'Ingen som lever bär minnet vidare';
}

// det tron har: prästen, de heliga platserna och högtiderna (system 8.5)
function kultHtml(tr: Tro) {
  const pr = prastOf(s, tr), pl = (s.heliga ?? []).filter(h => h.tro === tr.id), hg = hogtider(tr), rad: string[] = [];
  if (pr) rad.push(`<li>${esc(prastSort(tr, pr.sex))}: ${pLink(pr)}</li>`);
  for (const h of pl) rad.push(`<li title="${esc(`Platsen ${h.om}`)}">${esc(HELIGA_PLATSER[h.k].namn)}${h.skandad ? ' (vanhelgad)' : ''}</li>`);
  const har = (tr.bud ?? []).filter(b => b.id === 'hogtid').length;
  if (hg || har) rad.push(`<li title="Skalan Fest – Försakelse avgör hur många högtider tron föreslår">${har} av ${Math.max(hg, har)} ${hg === 1 ? 'högtid' : 'högtider'} om året</li>`);
  // varje bud och högtid är en rad som fälls ut (steg 11.1.24): en högtid säger när den firas, vad man gör, vilka som är med och vad
  // som går åt (BUD[...].om), ett bud vad det säger, och båda varför tron antog det (steg 10.3.3)
  (tr.bud ?? []).forEach((b, i) => {
    const d = BUD[b.id] as { text: string; om?(s: unknown, tr: Tro, b: unknown): string }, id = `bud-${tr.id}-${i}`;
    rad.push(`<li class="klick falla" ${fallUt(id)} title="${esc(budNamn(s, b))}">${tecknet('sym_bud', '📜')} ${esc(budNamn(s, b))}${hjalpText(id, `<p class="muted small budmer">${d.om ? esc(d.om(s, tr, b)) + ' ' : ''}Varför tron antog det: ${esc(d.text.toLowerCase())}.</p>`)}</li>`);
  });
  if (tr.plan) rad.push(`<li title="${esc(planKlar(s, tr) ? 'Planen är klar' : 'Planen bestäms del för del i trons krets')}">${tecknet('sym_troshus', '📜')} Trons hus${planKlar(s, tr) ? ` (${esc(troshusNamn(s, tr))})` : ''}: ${esc(planText(s, tr))}${planKlar(s, tr) ? ` · ${troshusKlart(s, tr) ? 'står klart' : troshusAv(s, tr).length ? 'byggs' : 'väntar på kyrkans egendom'}` : ''}</li>`); // planen (steg 10.3.18)
  if (forradSum(s, tr)) rad.push(`<li title="${esc(Object.entries(kyrkansForrad(s, tr)).filter(([, n]) => n >= 1).map(([k, n]) => styck(Math.floor(n + 1e-9), k)).join(', '))}">${tecknet('sym_kyrkoforrad', '📜')} Kyrkans förråd: ${forradSum(s, tr)}</li>`);
  // helgonet (steg 16.3.327): namnet leder till personen, och raden fälls ut med krönikan, myten och de levande som bär minnet vidare
  for (const h of tr.helgon ?? []) {
    const id = `helgon-${tr.id}-${h.id}`;
    rad.push(`<li class="klick falla" ${fallUt(id)} title="${esc(`Krönikan: ${h.krönika} Myten: ${h.myt}`)}">${tecknet('sym_helgon', '✨')} Helgonet ${vemLank(h.id, h.namn)}${h.omr ? ` <small class="muted">${esc(GUD_OMR[h.omr].namn)}</small>` : ''}${hjalpOppen(id) ? `<p class="muted small">Krönikan: ${esc(h.krönika)}</p><p class="muted small">Myten: ${esc(h.myt)}</p><p class="small">${minnetHtml(h.id)}</p>` : ''}</li>`);
  }
  const sten = heligaStenar(s, tr)[0]; // ristat på en sten (steg 10.6.2): stensymbolen, och den ristade texten vid tryck
  if (tr.kvade) rad.push(sten ? `<li title="${esc(`Ristat: ${sten.text}`)}" tabindex="0">${tecknet('sym_kvade', '📜')}🪨 Heliga kväden</li>` : `<li title="${esc(tr.kvade.text)}">${tecknet('sym_kvade', '📜')} Heliga kväden</li>`);
  if (s.ritual?.tro === tr.id) rad.push(`<li>Just nu: ${esc(s.ritual.namn ?? RITUALER[s.ritual.k].namn)}</li>`);
  return rad.length ? `<h3>Prästen, platserna och högtiderna</h3><ul class="trolista">${rad.join('')}</ul>` : '';
}

// religionen (steg 4.1.3, religion.ts): varje tro med symbol, namn, nivå (steg 4.1.4), berättelse, antal troende, de synliga skalorna, gudarna (steg 4.1.5), grundaren,
// de troende och de upplevelser som rör tron; sist alla i byn med andlighet och tro. Fliken syns när den första tron finns
const STORA = 3; // så många trosriktningar visas som egna, de andra under Övriga trosriktningar
const UPP_MAX = 6; // så många upplevelser som rör tron visas per tro

// skalorna som syns i byn (de två första, och de som låsts upp, steg 4.1.4), som en stapel från mitten; texten när man håller över
const skalaHtml = (tr: Tro) => `<ul class="seder">${SKALA_IDS.filter(k => skalaSyns(s, k) && skalaV(tr, k) !== undefined).map(k => { const d = SKALOR[k], v = skalaV(tr, k)!; return `<li title="${esc(`${d.namn[0]}: ${d.text[0]}. ${d.namn[1]}: ${d.text[1]}.`)}"><div class="sedtop"><span>${d.namn[0]}</span><span>${d.namn[1]}</span></div>${sedBar((v - 50) / 50)}</li>`; }).join('')}</ul>`;

// de upplevelser som rör tron hos dem som tror (tecknen och det andra som flyttar andligheten), de senaste först
function upplevHtml(folk: Person[]) {
  const u = folk.flatMap(p => (p.upp ?? []).filter(x => x.n !== undefined).map(x => ({ p, x }))).sort((a, b) => (b.x.t ?? 0) - (a.x.t ?? 0)).slice(0, UPP_MAX);
  return u.length ? `<ul class="lard">${u.map(({ p, x }) => `<li>${pLink(p)} <span>${esc(upplevelseText(x))} <small class="muted">${x.a} år${x.t ? `, ${timeLabel(s, x.t)}` : ''}</small></span></li>`).join('')}</ul>` : '<p class="muted small">Inga upplevelser som rör tron ännu.</p>';
}

// trons gudar (steg 4.1.5): symbol, namn, form och område; berättelsen om hur guden kom till vid tryck. De glömda sist, utan berättelse
function gudHtml(tr: Tro, g: Gud, i: number) {
  const id = `gud-${tr.id}-${i}`, sym = GUD_OMR[g.omr[0]].sym;
  return `<li>${tecknet(sym, '✨')}<span><b>${esc(g.namn)}</b> <small class="muted">${esc(formNamn(g.form))}</small></span><span class="small">${esc(g.omr.map(o => GUD_OMR[o].namn).join(', '))}</span><span>${berattelseKnapp(id, 'Hur guden kom till')}</span></li>${hjalpText(id, `<p class="muted gudber">${esc(g.ber)}</p>`)}`;
}
function gudarHtml(tr: Tro) {
  const alla = tr.gudar ?? [], nu = gudarOf(tr), glomda = alla.filter(g => g.slut !== undefined);
  if (!alla.length) return '';
  return `<h3>Gudar</h3><ul class="rels">${nu.map(g => gudHtml(tr, g, alla.indexOf(g))).join('')}</ul>${glomda.length ? `<p class="small muted">Glömda: ${glomda.map(g => `${esc(g.namn)} (${timeLabel(s, g.slut!)})`).join(', ')}</p>` : ''}`;
}

// varje tro går att fälla ihop med ▸ vid namnet (steg 11.1.18): den största är utfälld från början och de andra ihopfällda.
// Ett tryck byter; för den största minns trycket att den fällts ihop, för de andra att de fällts ut
// andligheten och trons styrka (0–100) visas som egenskaperna, 0 till 10 (steg 11.1.21)
const tioDel = (v: number) => num(Math.round(v / 5) / 2, 1);
function troHtml(tr: Tro, storst = false) {
  const folk = troende(s, tr).sort((a, b) => (b.troStyrka ?? 0) - (a.troStyrka ?? 0)), g = byId(s, tr.grundare), id = `tro-${tr.id}`;
  const grundare = g && alive(g) ? pLink(g) : `${esc(tr.gnamn)} <small class="muted">(lever inte längre)</small>`;
  const fid = storst ? `troihop-${tr.id}` : `troupp-${tr.id}`, ut = storst ? !hjalpOppen(fid) : hjalpOppen(fid);
  // trons namn till vänster som resten av fliken, och berättelsens knapp sist på raden (steg 15.1.51)
  const huvud = `<div class="trorad klick falla" data-hjalp="${fid}" aria-expanded="${ut}" tabindex="0" role="button" title="${ut ? 'Tryck för att fälla ihop' : 'Tryck för att fälla ut'}">${tr.sym ? tecknet(tr.sym, '✨', 24) : '✨'} <b>${esc(troNamn(tr, s))}</b> <span class="ihop" title="Så många tror">${tecknet('sym_troende', '👥')} ${folk.length}</span> ${berattelseKnapp(id, 'Berättelsen om tron')}</div>`;
  if (!ut) return huvud + hjalpText(id, `<p class="muted">${esc(trosBerattelse(tr))}</p>`);
  return `${huvud}
    <p class="small" title="${esc(`${troEtikett(s, tr).text} Tyngd ${kortTyngd(tyngd(s, tr))}: ` + tyngdDelar(s, tr).map(d => `${d.namn} ${kortTyngd(d.v)}`).join(', ') + '.')}"><b>${esc(troEtikett(s, tr).namn)}</b></p>
    ${hjalpText(id, `<p class="muted">${esc(trosBerattelse(tr))}</p>`)}
    <p class="small">Grundare: ${grundare}, år ${tr.ar}</p>
    ${skalaHtml(tr)}
    ${gudarHtml(tr)}
    <h3>De troende (${folk.length})</h3><ul class="rels">${folk.map(p => `<li>${pLink(p)}<span></span><span title="${esc(`Tron hos ${p.name} är ${tioDel(p.troStyrka ?? 0)} av 10 i styrka. Den växer av bönen, högtiderna och tecknen, och sjunker när inget bekräftar den`)}">${bar((p.troStyrka ?? 0) / 100)}</span><span class="muted">${Math.floor(ageOf(p, s.now))} år</span></li>`).join('')}</ul>
    ${kultHtml(tr)}${tr.roster?.length ? `<div class="phead rubrad"><div><h3>Omröstningar</h3></div>${flikLank('styre', 'Alla omröstningar')}</div>${omrostningar(tr.roster, '')}` : ''}<h3>Upplevelser som rör tron</h3>${upplevHtml(folk)}`;
}

export const religion: Flik = {
  namn: 'Tro',
  syns: () => andligSyns(s),
  krav: 'öppnas när byn har fått sin första tro',
  html() {
    const antal = new Map((s.tron ?? []).map(tr => [tr.id, troende(s, tr).length])); // en gång per tro och omritning
    const tron = (s.tron ?? []).filter(tr => tr.slut === undefined).sort((a, b) => antal.get(b.id)! - antal.get(a.id)! || a.id - b.id);
    const stora = tron.slice(0, STORA), ovriga = tron.slice(STORA), glomda = (s.tron ?? []).filter(tr => tr.slut !== undefined);
    const ovr = ovriga.length ? `<div class="trorad klick falla" ${fallUt('tro-ovriga')} title="De mindre trosriktningarna"><b>Övriga trosriktningar</b> <span class="ihop">${tecknet('sym_troende', '👥')} ${ovriga.reduce((n, tr) => n + antal.get(tr.id)!, 0)}</span></div>${hjalpText('tro-ovriga', ovriga.map(tr => troHtml(tr)).join(''))}` : '';
    const glo = glomda.length ? `<h3>Trosriktningar som dött ut</h3><ul class="rels">${glomda.map(tr => `<li>${tr.sym ? tecknet(tr.sym, '✨') : '✨'}<span>${esc(troNamn(tr, s))}</span><span></span><span class="muted">${timeLabel(s, tr.slut!)}</span></li>`).join('')}</ul>` : '';
    const andl = new Map(living(s).filter(p => ageOf(p, s.now) >= UPPV.fran).map(p => [p, andlighet(s, p)])), folk = [...andl.keys()].sort((a, b) => andl.get(b)! - andl.get(a)!);
    const personer = `<h3>Andligheten i byn</h3><ul class="rels andlista">${folk.map(p => { const tr = s.tron?.find(t => t.id === p.tro); return `<li>${pLink(p)}<span title="${esc(`Andlighet ${tioDel(andl.get(p)!)} av 10: hur viktigt det heliga är för ${p.name}, inte vad hen tror på`)}">${bar(andl.get(p)! / 100)}</span><span>${tr ? `${tr.sym ? tecknet(tr.sym, '') + ' ' : ''}${esc(troNamn(tr, s))}` : '<span class="muted">–</span>'}</span></li>`; }).join('')}</ul>`;
    return `<div class="trorad"><b>Tron i byn</b> ${hjalpKnapp('religion', 'Vad är tron?')}</div>
    ${hjalpText('religion', '<p class="muted">En tro börjar när en mycket andlig person tolkar något oförklarligt som ett tecken. Den sprids i samtalen, och när tre delar den får den ett namn och en berättelse. Skalorna visar vad tron handlar om: andar i naturen eller förfäderna, många gudar eller en. Gudarna föds ur byns stora händelser, och en gud som inget påminner om glöms.</p>')}
    ${tron.length ? stora.map((tr, i) => troHtml(tr, i === 0)).join('') + ovr : '<p class="muted">Ingen i byn tror på något just nu.</p>'}${glo}${personer}`;
  },
};
