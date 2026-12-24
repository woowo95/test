import { UPPLEVELSER, MAKT_SEDER, SEDER, SED_LIST, SED_VIKTER, type Person, type Sed, ageOf, byId, foljdNu, roster, sedDrag, sedLaggning, sedOppen, upplevelseKort, yrkeNamn } from '../../sim';
import { tecknet } from '../../ikoner';
import { esc, fallUt, hjalpKnapp, hjalpOppen, hjalpText, pLink, mittStapel } from '../hjalp';
import { s } from '../lage';
import type { Flik } from '../panel';
import { vagSvg } from '../framsteg';

// byns seder: vad invånarna tillsammans tycker är viktigt, och vem som väger tyngst
export const seder: Flik = {
  namn: 'Seder',
  html() {
    const sd = s.seder, dragen = sedRader();
    const voices = roster(s).slice(0, 5); // med ledarens extra vikt (steg 4.5.4.10)
    return `<div class="tekhead">${hjalpKnapp('seder', 'Vad är seder?')}</div>
    ${hjalpText('seder', '<p class="muted">Byns seder är vad invånarna tillsammans tycker är viktigt. Var och en drar dem efter sin personlighet och det hen varit med om. Äldre och karismatiska röster väger tyngst. Sederna påverkar vad var och en väljer att göra.</p><p class="muted small">Under vågen står det som drar seden: invånarnas läggning och det de varit med om, med pilar åt det håll det drar (fler pilar drar mer), och ett tal för hur starkt det drar, av 100. Tryck på en sed för hela listan, hur många som minns det och vad seden gör.</p>')}
    <ul class="seder">${SED_LIST.filter(k => sedOppen(s, k) && !MAKT_SEDER.includes(k)).map(k => `<li ${sedKlick(k)}>${sedVag(sd.v[k], SEDER[k].neg, SEDER[k].pos)}${sedFormat(k, dragen)}${sedLista(k, dragen)}</li>`).join('')}${SED_LIST.filter(k => !sedOppen(s, k) && !MAKT_SEDER.includes(k)).map(k => lastSed(`${SEDER[k].neg} – ${SEDER[k].pos}`)).join('')}</ul>
    <h3>Störst inflytande</h3>${voices.length ? `<ul class="rels">${voices.map(x => `<li>${pLink(x.p)}<span>${esc(yrkeNamn(s, x.p) ?? '')}</span><span class="muted">${Math.floor(ageOf(x.p, s.now))} år</span><span title="Andel av inflytandet över byns seder">${Math.round(x.andel * 100)} %</span></li>`).join('')}</ul>` : '<p class="muted">–</p>'}
`;
  },
};

// en sed som köpmansvåg (steg 5.3.3.3, ritad som i bildstilen sedan steg 6.9.9): varje steg från mitten är en vikt i skålen på
// den sidan, högst VIKTER, och den tunga skålen sjunker. Orden står vid ändarna, stora nog att väga upp vågen
const VIKTER = SED_VIKTER; // samma gräns som notisen när vågen slår över (vagSida i sim/seder.ts)
// långa ord delas vid sammansättningen med ett mjukt bindestreck, som i skissen (Själv-försörjning)
const bryt = (o: string) => o.replace(/^(Själv|Samman)(?=\S{6})/, '$1&shy;');
// ingen pil vid vågen (steg 12.1.28): vart seden är på väg syns på raderna under den
export function sedVag(v: number, neg = '', pos = '') {
  const n = Math.min(VIKTER, Math.round(Math.abs(v) * VIKTER));
  return `<div class="sedvag"><span class="sedord">${bryt(neg)}</span><span class="vag" role="img" aria-label="${n ? `${n} av ${VIKTER} åt ${v < 0 ? 'vänster' : 'höger'}` : 'i jämvikt'}"><span class="vagstor">${vagSvg(n, v < 0 ? -1 : 1)}</span><span class="vagliten">${vagSvg(n, v < 0 ? -1 : 1, 1)}</span></span><span class="sedord">${bryt(pos)}</span></div>`;
}
export const sedBar = (v: number) => mittStapel(v);

// det som format seden k (steg 9.2.5): de upplevelser invånarna minns som drar den, under vågen. Symbolen, en till tre pilar åt
// det håll den drar (fler drar mer) och styrkan av 100; texten, med hur många som minns, när musen är över. Symbolen står i UPPLEVELSER (fältet ikon, steg 16.1.20)
// raden är en upplevelse eller minnet av en död (steg 10.4.9)
// invånarnas läggning (steg 11.1.11) är en rad som upplevelserna; vad som ingår i den står i laggText
// det som nyss hänt i byn (nyss, steg 16.3.324) är också en rad: följderna som ännu drar i var och en
type Rad = { k?: string; nyss?: true; om?: { id: number; namn: string; i: string }; lagg?: true; n: number; vem: number[]; d: Record<Sed, number> };
const radNamn = (r: Rad) => r.lagg ? 'Invånarnas läggning' : r.nyss ? 'Det som nyss hänt i byn' : r.om ? `Minnet av ${r.om.namn}` : upplevelseKort(r.k! as never);
const radIkon = (r: Rad) => r.om ? 'i_' + r.om.i : UPPLEVELSER[r.k as keyof typeof UPPLEVELSER].ikon; // symbolen står i registret (steg 16.1.20)
const radTecken = (r: Rad) => r.lagg ? '{sym_egenskaper}' : r.nyss ? tecknet('sym_nyss', '•') : tecknet(radIkon(r), '•');
// de raden drar i: följderna drar inte alla i samma sed, så där räknas bara de som har en följd i just den
const radVem = (r: Rad, k: Sed) => r.vem.map(id => byId(s, id)).filter(p => !!p && (!r.nyss || !!foljdNu(s, p, k))) as Person[];
// allt som drar seden: läggningen först, sedan upplevelserna, minnena och det som nyss hänt, så att raderna tillsammans är det vågen går mot
export function sedRader(): Rad[] {
  const l = sedLaggning(s), vuxna = roster(s).filter(x => x.w > 0).map(x => x.p.id);
  return [{ lagg: true, n: vuxna.length, vem: vuxna, d: l }, ...sedDrag(s)];
}
// alla rader står under vågen utan tryck (steg 12.1.28): läggningen, varje upplevelse och minnena av de döda, läggningen först
// och sedan de som drar mest. alla = sedRader(), räknad en gång per omritning
const radenFor = (alla: Rad[], k: Sed) => alla.filter(r => Math.abs(r.d[k]) >= 0.005).sort((a, b) => +!!b.lagg - +!!a.lagg || Math.abs(b.d[k]) - Math.abs(a.d[k]));
export function sedFormat(k: Sed, alla = sedRader()) {
  const rader = radenFor(alla, k);
  if (!rader.length) return '';
  return `<div class="sedformat radjamn">${rader.map(r => {
    const d = r.d[k], m = Math.abs(d), pil = (d > 0 ? tecknet('sym_pil_hoger', '→') : tecknet('sym_pil_vanster', '←')).repeat(m >= 0.15 ? 3 : m >= 0.05 ? 2 : 1), mot = d > 0 ? SEDER[k].pos : SEDER[k].neg;
    // talet efter pilarna är styrkan, hur starkt det drar (steg 16.1.39); hur många som minns det står i förklaringen
    const styrka = Math.max(1, Math.round(m * 100)), text = `${radNamn(r)}: drar mot ${mot.toLowerCase()} (${styrka} av 100)${r.lagg ? '' : r.nyss ? `, drar i ${radVem(r, k).length}` : `, ${r.n} minns det`}`;
    return `<span class="sedupp" title="${esc(text)}">${radTecken(r)}<b>${pil}</b><span class="muted">${styrka}</span></span>`;
  }).join(' ')}</div>`; // (mellanrummen är där raden får brytas)
}

// en sed går att trycka på (steg 9.2.66): ett tryck öppnar en lista under vågen med vad seden gör och en rad per upplevelse som
// drar den: symbolen, namnet, åt vilket håll och hur mycket den drar, och hur många och vilka som minns den. Ett tryck till stänger.
// Samma i Seder och i Styres vågskålar; en sed i taget är öppen (gruppen sed-)
// en sed som inte är upplåst (steg 11.1.14): en grå rad sist, likadant i Seder och Styre, utan att säga när den kommer
export const lastSed = (namn: string) => `<li class="muted lastsed" title="Inte upplåst än">{sym_fragetecken} ${esc(namn)}</li>`;
export const sedKlick = (k: Sed) => `class="klick falla" ${fallUt(`sed-${k}`, 'sed-')} title="${esc(SEDER[k].effect)}"`;
// det som ingår i läggningens tal för seden k (laggning i sim/seder.ts, steg 16.3.529)
const laggText = (k: Sed) => `${SEDER[k].andlighet ? 'Andligheten' : 'Personligheten'}${SEDER[k].foralder ? ', egna barn' : ''}, det man tagit efter av byn och det någon talat för, hos dem som har inflytande`;
export function sedLista(k: Sed, alla = sedRader()) {
  if (!hjalpOppen(`sed-${k}`)) return '';
  const rader = radenFor(alla, k);
  const rad = (r: (typeof rader)[number]) => {
    const d = r.d[k], mot = (d > 0 ? SEDER[k].pos : SEDER[k].neg).toLowerCase(), vem = radVem(r, k);
    return `<li>${radTecken(r)}<span><b>${esc(radNamn(r))}</b>: drar mot ${esc(mot)}, ${Math.max(1, Math.round(Math.abs(d) * 100))} av 100. <span class="muted">${r.lagg ? laggText(k) : `${r.nyss ? `Drar i ${vem.length}` : `${r.n} minns det`}: ${vem.map(p => pLink(p)).join(', ')}`}</span></span></li>`;
  };
  return `<div class="sedlista"><p class="muted small">${esc(SEDER[k].effect)}</p>${rader.length ? `<ul>${rader.map(rad).join('')}</ul>` : '<p class="muted small">Inget som invånarna varit med om drar den här seden just nu.</p>'}</div>`;
}
