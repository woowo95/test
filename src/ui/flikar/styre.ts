import { talAnvands, BUDGET, budgetAndel, budgetNu, sakNamn, type Omrostning, type Rost, type Lag, type LagHandelse, kalender, kronikaKat, titelOm, LAG, LAGAR, efterlevs, lagTak, lagTakDelar, lagarNu, skrivenVar, MINISTRAR, TRONFOLJD_TEXT, tronfoljd, DAY, LED, PABUD, PABUD_FRAGOR, Pabud, Rattegang, SEDER, STR, STRAFF_NAMN, VAGSKALAR, byId, lagerAv, legitimitet, ledareOf, onskatDygn, pabud, pabudAndel, pabudLage, pabudMin, bynsFortroende, rattegang, styrelseform, timeLabel, torkAndel } from '../../sim';
import { iconImg } from '../../ikoner';
import { bar, delRad, esc, fallUt, flikLank, hjalpKnapp, hjalpText, kronikaLank, linkify, num, pLink, vemLank } from '../hjalp';
import { s, ui } from '../lage';
import { lastSed, sedFormat, sedKlick, sedLista, sedRader, sedVag } from './seder';
import type { Flik } from '../panel';

// styret (steg 3.5.4, styre.ts): ledaren, styrelseformen, legitimiteten, vågskålarna, rättegångarna och de ledare byn haft.
// En egen runsten (steg 9.3.1) som är blek tills byn fått sin första ledare, med delar överst: styret och påbuden (DELAR nedan)
export const harHaft = () => !!s.styre?.historia.length;
const dygnTxt = (ms: number) => { const d = ms / DAY; return d < 1 ? 'mindre än ett år' : `${Math.floor(d)} år`; };

function styretHtml() {
    const st = s.styre, l = ledareOf(s);
    if (!st) return '<p class="muted">Byn har ingen ledare.</p>';
    const f = styrelseform(s), lg = legitimitet(s);
    const delar: [string, number, number][] = [['Folkets stöd', lg.stod, LED.wStod], ['Hur ledaren tillsattes', lg.satt, LED.wSatt], ['Framgångar', lg.fram, LED.wFram], ['Vintrar byn klarat', lg.vint, LED.wVint]];
    const lyss = st.pabud ? pabudAndel(s) : undefined;
    // formens namn överst i mitten, ledaren under, och legitimiteten och hur många som lyssnar på påbuden bredvid varandra (steg 4.5.4.2)
    const ledare = l ? `<div class="formnamn">${iconImg('ledarskap', 24)} <b>${esc(f.namn)}</b> ${hjalpKnapp('styre', 'Vad är styret?')}</div>
      <p class="lagtext">${esc(f.text(l, st.titel ?? ''))}</p>
      ${hjalpText('styre', `<p class="muted">Bara den som kan ledarskap kan bli ledare. Ledaren drar byns seder åt sitt håll, bestämmer påbuden och straffar det hen sett eller hört om.</p>`)}
      <ul class="rels ledarlista"><li>${pLink(l)}<span class="muted">${esc(st.titel ?? '')}, ${dygnTxt(s.now - (st.sedan ?? s.now))}${l.ute !== undefined ? ', borta från byn' : ''}</span><span class="muted small" title="${esc(titelOm(st.titel)?.om ?? '')}">${esc(titelOm(st.titel)?.kort ?? '')}</span></li>${ministrar()}</ul>
      <p class="muted small" title="Så väljs nästa ledare">👑 ${esc(TRONFOLJD_TEXT[tronfoljd(s)])}</p>
      <div class="rutor"><div class="ruta" title="Hur mycket byn godtar ledaren"><div class="rutnamn">⚖️ Legitimitet</div><div class="rutbar">${bar(lg.v, lg.v < 0.3 ? 'low' : '')}<span>${Math.round(lg.v * 100)} %</span></div>
      ${hjalpText('styre', `<dl class="kv smal">${delar.map(([n, v, w]) => `<dt class="small">${n}</dt><dd class="small">${bar(v)}<span>${Math.round(v * 100)} % · väger ${Math.round(w * 100)} %</span></dd>`).join('') + (lg.oratt > 0.005 ? `<dt class="small">Orättvisa straff</dt><dd class="small">−${Math.round(lg.oratt * 100)} %</dd>` : '')}</dl>`)}</div>
      ${lyss !== undefined ? `<div class="ruta" title="Hur mycket byn rättar sig efter påbuden"><div class="rutnamn">📜 Lyssnar</div><div class="rutbar">${bar(lyss)}<span>${Math.round(lyss * 100)} %</span></div></div>` : ''}</div>`
      : '<p class="muted">Byn har ingen ledare just nu. Ingen vuxen som kan ledarskap är vald ännu.</p>';
    // en sed som inte är upplåst står sist som en grå rad (steg 11.1.14), som i Seder
    const oppenSkal = (v: (typeof VAGSKALAR)[number]) => v.sed ? st.oppna.includes(v.id) : false;
    const dragen = sedRader(); // en gång för alla vågskålar
    const skalar = [...VAGSKALAR.filter(oppenSkal), ...VAGSKALAR.filter(v => !oppenSkal(v))].map(v => {
      if (!oppenSkal(v)) return lastSed(v.namn);
      const d = SEDER[v.sed!], x = s.seder.v[v.sed!] ?? 0;
      return `<li ${sedKlick(v.sed!)}>${sedVag(x, esc(d.neg), esc(d.pos))}${sedFormat(v.sed!, dragen)}${sedLista(v.sed!, dragen)}</li>`;
    }).join('');
    const hist = st.historia.slice().reverse().map(h => `<li><span class="when">${timeLabel(s, h.fran)}</span>${pLink(byId(s, h.id)) === '–' ? esc(h.namn) : pLink(byId(s, h.id))}, ${esc([...(h.forr ?? []), h.titel].map(x => x.toLowerCase()).join(', sedan '))}${h.till !== undefined ? ` – ${dygnTxt(h.till - h.fran)}, ${esc(h.slut ?? '')}` : ''}</li>`).join('');
    return `${ledare}<div class="phead rubrad"><div><h3>Maktens seder</h3></div>${flikLank('seder', 'Alla seder')}</div><ul class="seder">${skalar}</ul>${omrostningar()}${rattegangar()}<h3>Ledarna genom tiden</h3><ol class="logg">${hist}</ol>`;
}

// stenen Styre (steg 9.3.1): delarna i en rad knappar överst, styret och påbuden. Registret: en ny del är en rad i DELAR
interface Del { id: string; tecken: string; namn: string; html(): string }
const DELAR: Del[] = [
  { id: 'styre', tecken: '👑', namn: 'Styret', html: styretHtml },
  { id: 'pabud', tecken: '📜', namn: 'Lagar och påbud', html: () => { const lag = lagarDel(), pab = pabudKort(); return `${pabudDel()}${lag.rubrik}${lag.kort || pab ? `<ul class="lagkortlista">${lag.kort}${pab}</ul>` : '<p class="muted">Byn har inga lagar eller påbud än.</p>'}${budgetDelar()}`; } }, // lagarna och påbuden (steg 10.2.58), i en lista (steg 11.1.29)
];
const oppen = () => DELAR.find(d => d.id === ui.styreDel) ?? DELAR[0];
export const styre: Flik = {
  namn: 'Styre',
  syns: harHaft,
  krav: 'öppnas när byn har haft en ledare',
  html() {
    const del = oppen();
    return `${delRad('data-sdel', DELAR, del.id)}${del.html()}`;
  },
  klick(el) {
    const b = el.closest<HTMLButtonElement>('[data-sdel]');
    if (!b) return false;
    ui.styreDel = b.dataset.sdel!;
    return true;
  },
};

// påbuden (steg 3.5.2): vad ledaren bestämt mot vad byn själv tycker, och hur mycket byn lyssnar. En del i stenen Styre
// (steg 9.3.1; förr en del i fliken Byn, och före 3.10.16 en egen flik)
// arbetsordningens påbud i ord (steg 9.2.123): under noll räknas som noll, och resten delas lika mellan orden efter det första
const ordAv = (v: number, ord: string[]) => { const x = Math.max(0, v); return x < 0.05 ? ord[0] : ord[Math.min(ord.length - 1, 1 + Math.floor((x - 0.05) / (0.95 / (ord.length - 1))))]; };
// tystnaden (steg 10.4.10): vem den gäller och hur hårt
const tystVarde = (v: number) => v < 0.05 || !s.styre?.tystnad ? 'ingen' : `${s.styre.tystnad.namn} nämns ${v < 0.4 ? 'mer sällan' : v < 0.75 ? 'sällan' : 'nästan aldrig'}`;
// varje påbuds värde i ord, en rad per påbud (kodgenomgången 283: ett nytt påbud utan egen rad syns som typfel)
const lager = (k: 'ved' | 'mat') => (v: number) => `${k} för ${num(onskatDygn(k, v))} år`; // förrådsmålen i år (steg 11.1.65)
const tre = (v: number, ord: [string, string, string]) => v < -0.33 ? ord[0] : v > 0.33 ? ord[2] : ord[1];
const VARDE: Partial<Record<Pabud, (v: number) => string>> = {
  matlager: lager('mat'),
  vedlager: lager('ved'),
  torkat: v => `${Math.round(torkAndel(v) * 100)} %`,
  bygg: v => ordAv(v, ['aldrig', 'ibland', 'ofta', 'alltid']),
  vinter: v => ordAv(v, ['som vanligt', 'några fler', 'många fler']),
  vakt: v => tre(v, ['färre', 'som vanligt', 'fler']),
  han: v => tre(v, ['förbjudet', 'ogillas', 'tillåtet']),
  tystnad: tystVarde,
  utfarder: v => v < -0.5 ? 'håll er hemma' : v > 0.5 ? 'utfärder är viktiga' : 'ingen hållning', // tre lägen (steg 12.1.27)
};
// ett materials lager (steg 13.8.15): så många i lager, eller inget
const materialVarde = (k: Pabud, v: number) => { const n = lagerAv(k.slice(6), v); return n ? `${n} i lager` : 'inget lager'; };
// ett påbud med lägen (steg 15.4.1) säger lägets namn; de äldre påbuden sitt värde i ord
const varde = (k: Pabud, v: number) => { const l = pabudLage(PABUD[k], v); return l ? l.toLowerCase() : (VARDE[k] ?? (x => materialVarde(k, x)))(v); };
// läget som en symbol (steg 15.4.1): en stapel över skalan, med namnet och verkan bakom ett tryck
const lageSym = (k: Pabud, v: number) => { const d = PABUD[k], m = pabudMin(d), andel = (v - m) / (1 - m), ver = d.verkan && !d.verkan.ivardet ? ` ${d.verkan.text}: ${num(d.verkan.tal(s))}.` : ''; // ivardet: värdet i ord säger redan talet (steg 16.1.35)
  return `<span class="pabudlage" title="${esc(`${d.namn}: ${varde(k, v)}.${ver}`)}">${bar(andel)}</span>`; };
// lagar och påbud ser likadana ut (steg 11.1.29): kort i en och samma lista, med namnet, vad det säger med sitt tal och ett litet
// ord om det är en lag eller ett påbud. Ett tryck fäller ut resten: straffet och vem som lade fram lagen, och vad ledaren vill mot
// vad byn själv vill för påbudet
const kort = (id: string, namn: string, sort: 'lag' | 'påbud', sager: string, mer: string, extra = '') =>
  `<li class="klick falla lagkort" ${fallUt(id, 'kort-')} title="${esc(namn)}"><span class="kortnamn"><b>${esc(namn)}</b> <span class="kortsort">${sort}</span>${extra}</span><span class="small">${sager}</span>${hjalpText(id, `<span class="small muted kortmer">${mer}</span>`)}</li>`;
// ett påbud per kort (steg 12.1.27, PABUD_FRAGOR): Förråden har fyra tal. Bara talen som gör skillnad visas, alltså de där det
// byn gör med påbudet skiljer sig från det byn gör av sig själv; ett påbud där inget tal gör skillnad visas inte
export function pabudKort() {
  const st = s.styre, l = ledareOf(s);
  if (!l || !st?.pabud) return '';
  const kortlista = PABUD_FRAGOR.map(f => {
    const tal = f.tal.map(k => { const d = PABUD[k], egen = d.sed ? s.seder.v[d.sed] : 0; return { k, d, egen, led: st.pabud![k] ?? egen, nu: pabud(s, k) }; })
      .filter(x => varde(x.k, x.nu) !== varde(x.k, x.egen));
    if (!tal.length) return '';
    const sager = tal.map(x => `${lageSym(x.k, x.nu)} ${esc(f.tal.length > 1 ? x.d.namn : x.d.text)}: <b>${esc(varde(x.k, x.nu))}</b>`).join('<br>');
    const mer = tal.map(x => `${f.tal.length > 1 ? `${esc(x.d.namn)}: ` : ''}${esc(l.name)} vill ${esc(varde(x.k, x.led))}, byn själv ${esc(varde(x.k, x.egen))}.${x.d.verkan && !x.d.verkan.ivardet ? ` ${esc(x.d.verkan.text)}: ${esc(num(x.d.verkan.tal(s)))}.` : ''}`).join(' ');
    return kort(`kort-pabud-${f.id}`, f.namn, 'påbud', f.tal.length > 1 ? `${esc(f.text)}<br>${sager}` : sager, `${mer} Byn följer påbudet så mycket som den lyssnar på ledaren.`);
  }).join('');
  return kortlista || '<li class="small muted lagkort">Inga påbud just nu.</li>';
}
export function pabudDel() {
  const l = ledareOf(s);
  return `<div class="tekhead">${hjalpKnapp('pabud', 'Vad är lagar och påbud?')}</div>
    ${hjalpText('pabud', `<p class="muted">En lag säger vad som är förbjudet eller vad var och en är skyldig, och har ett straff; byn röstar om den och minns bara ett visst antal. Ett påbud är en inriktning utan straff, som ${l ? esc(l.name) : 'ledaren'} bestämmer efter sin personlighet och ser över varje årstid. Byn blandar påbudet med sin egen sed: ju högre legitimitet och rangordning, desto mer lyssnar byn.</p>`)}`;
}

// lagens tal som symboler, och texten när man trycker (steg 10.5.4)
// ordet före talet (steg 11.1.26), bara de tal som används, efter lagens text och med · emellan (steg 16.1.19): "… Skatt 5 % · från 18 år"
export const lagTalHtml = (l: Lag) => {
  const delar = Object.entries(LAGAR[l.id].tal ?? {}).flatMap(([k, d]) => { const v = l.tal?.[k] ?? d.start; return talAnvands(d, v) ? [{ d, v }] : []; });
  return delar.length ? `. ${delar.map(({ d, v }, i) => { const t = `${d.ord} ${d.visa(v)}`; return `<span class="muted" title="${esc(`${d.namn[0].toUpperCase()}${d.namn.slice(1)}: ${d.visa(v)}`)}">${esc(i ? t : t[0].toUpperCase() + t.slice(1))}</span>`; }).join(' · ')}` : '';
};
// lagarna (steg 8.4.1): en symbol per lag och en för straffet; texten kommer fram vid hovring. Hur väl de efterlevs och taket (steg 8.4.3, 8.4.9)
function lagarDel() {
  const lagar = lagarNu(s);
  if (!lagar.length) return { rubrik: '', kort: '' };
  const td = lagTakDelar(s), takText = `Taket: ${td.minne} som byn minns, ${td.ministrar} för ministrarna och ${td.skrivna} för de skrivna lagarna${td.minne + td.ministrar + td.skrivna > LAG.takVisas ? `, aldrig fler än ${LAG.takVisas}` : ''}.`;
  // skriftens symbol vid en skriven lag (steg 10.6.10): ett tryck säger var den står och hur taket är sammansatt
  const skrift = (l: Lag) => { const v = skrivenVar(s, l); return v.length ? ` <span class="lagskrift" title="${esc(`Står skriven ${v.join(' och ')}, så byn behöver inte minnas den. ${takText}`)}">${iconImg('pergament', 12)}</span>` : ''; };
  // händelsen lagen kom ur (steg 16.3.326): ett brott länkar till dem det gällde, och en rad i krönikan till sitt år där
  const ur = (h: LagHandelse) => `<br>${h.ids ? linkify({ t: h.t, text: h.text, kind: 'rel', ids: h.ids }) : kronikaLank(kronikaKat(h.slag) ?? '', h.text, kalender(s, h.t).ar)} <span class="when">${esc(timeLabel(s, h.t))}</span>`;
  const kortLag = (l: Lag) => { const d = LAGAR[l.id], av = byId(s, l.av)?.name ?? l.avNamn; return kort(`kort-lag-${l.id}`, d.namn, 'lag', `${esc(d.text)}${lagTalHtml(l)}`, `Straffet: ${esc(STRAFF_NAMN[l.straff].toLowerCase())}. ${av ? `${vemLank(l.av, av)} lade fram den` : 'Lagd fram av någon som inte finns i byn längre'}${d.om ? `, efter ${esc(d.om)}` : ''}, ${esc(timeLabel(s, l.t))}.${l.ur ? ur(l.ur) : ''}`, skrift(l)); };
  return { rubrik: `<p class="muted small" title="${esc(`Byn orkar minnas ${lagTak(s)} lagar på en gång. ${takText}`)}">${lagar.length} av ${lagTak(s)} lagar · efterlevs ${Math.round(efterlevs(s) * 100)} %</p>`, kort: lagar.slice(0, LAG.takVisas).map(kortLag).join('') };
}
// budgeten (steg 10.5.7): en symbol per del med sin procent, ritade som påbuden; texten och det delen fick i år vid ett tryck
function budgetDelar() {
  const delar = budgetNu(s);
  if (!delar.length) return '';
  const fick = s.budget?.fick ?? {};
  return `<h3>Budget</h3><div class="rutor">${delar.map(d => {
    const def = BUDGET[d.id], f = Object.entries(fick[d.id] ?? {}).map(([k, n]) => `${n} ${sakNamn(k).toLowerCase()}`).join(', '), pr = Math.round(budgetAndel(s, d.id) * 100);
    return `<div class="ruta" title="${esc(`${def.namn}: ${def.text}. ${f ? `Fick i år ${f}.` : 'Fick inget i år.'}`)}"><div class="rutnamn">${def.sym} ${pr} %</div><div class="rutbar">${bar(pr / 100)}</div></div>`;
  }).join('')}</div>`;
}
// ministrarna (steg 8.3.8): en rad per post
// ledaren och ministrarna (steg 12.1.26): tre delar per rad i listan ledarlista, namnet, rollen och vad den gör, och texten
// bryts i stället för att klippas
// förtroendet i ämbetet (steg 15.4.9): en symbol i tre lägen efter byns medelvärde, och de starkaste skälen vid ett tryck
const FORTROENDE_LAGE: [number, string, string][] = [[-0.1, '😈', 'Byn litar inte på ministern'], [0.1, '✋', 'Byn är tveksam till ministern'], [Infinity, '😇', 'Byn litar på ministern']];
function fortroendeSym(q: Parameters<typeof bynsFortroende>[1]) {
  const f = bynsFortroende(s, q), l = FORTROENDE_LAGE.find(x => f.v < x[0])!;
  return `<span class="small" title="${esc(`${l[2]}.${f.skal.length ? ` ${f.skal.map(x => x[0].toUpperCase() + x.slice(1)).join('. ')}.` : ''}`)}">${l[1]}</span>`;
}
function ministrar() {
  return Object.entries(s.styre?.ministrar ?? {}).map(([id, pid]) => { const q = byId(s, pid); return q ? `<li>${pLink(q)}<span class="muted">${esc(MINISTRAR[id]?.namn ?? id)} ${fortroendeSym(q)}</span><span class="muted small" title="${esc(MINISTRAR[id]?.om ?? '')}">${esc(MINISTRAR[id]?.kort ?? '')}</span></li>` : ''; }).join('');
}
// omröstningarna (steg 8.3.3): frågan, vem som la fram den och utfallet. Ett tryck visar varje röst som en symbol med vikten och varför
// trons krets visar sina egna i fliken Religion (steg 10.3.2)
// vad omröstningen ändrar, från vad och till vad (steg 11.1.28): "Torkat: från 30 % till 50 %", med påbudets eller lagtalets egna ord
function andrText(a: NonNullable<Omrostning['andr']>) {
  const [slag, id, k] = a.k.split(':');
  if (slag === 'pabud' && PABUD[id as Pabud]) return (a.del ?? [a]).map(x => { const k = x.k.split(':')[1] as Pabud; return `${PABUD[k].namn}: från ${varde(k, x.fran)} till ${varde(k, x.till)}`; }).join(', '); // alla talen (steg 12.1.27)
  if (slag === 'lagstraff') return `Straffet: från ${STRAFF_NAMN[a.fran]?.toLowerCase() ?? '?'} till ${STRAFF_NAMN[a.till]?.toLowerCase() ?? '?'}`; // steg 11.12.3
  const td = slag === 'lagtal' ? LAGAR[id]?.tal?.[k] : undefined;
  return td ? `${td.namn}: från ${td.visa(a.fran)} till ${td.visa(a.till)}` : '';
}
export function omrostningar(lista = s.styre?.roster, rubrik = 'Omröstningar') {
  if (!lista?.length) return '';
  return `${rubrik ? `<h3>${esc(rubrik)}</h3>` : ''}<ol class="logg">${lista.slice().reverse().map(o => {
    const id = `rost-${o.t}-${o.f}-${o.fram}`, val = o.f === 'ledare';
    return `<li class="klick falla" ${fallUt(id, 'rost-')} title="Tryck för alla röster"><span class="when">${timeLabel(s, o.t)}</span>${esc(o.namn)}${val ? `: ${esc(valAndelar(o))}` : ` ${o.gick ? 'ja' : 'nej'}`} <span class="muted">${val ? '' : `(${Math.round(o.ja * 100)} % mot ${Math.round(o.nej * 100)} %)`}</span></li>${hjalpText(id, rostMer(o))}`;
  }).join('')}</ol>`;
}
// en omröstning utfälld (steg 9.2.65): en stapel som delas i ja och nej efter vikten, och under den en rad per röst med en symbol
// för ja eller nej, namnet och en liten stapel för vikten, ja-rösterna först och de tyngsta överst. Den som lade fram frågan har en
// egen symbol och ledaren sin krona; varför personen röstade så syns vid musen eller med ett tryck på raden
// ledarvalets kandidater med andelen av rösterna, vinnaren först (steg B.40); ett äldre val har bara vinnaren
export const valAndelar = (o: Omrostning) => o.andelar?.length ? o.andelar.map(x => `${x.namn} ${Math.round(x.a * 100)} %`).join(', ') : o.framNamn;
function rostMer(o: Omrostning) {
  const val = o.f === 'ledare', l = ledareOf(s), tot = o.roster.reduce((a, r) => a + r.w, 0) || 1, ja = o.roster.filter(r => r.ja).reduce((a, r) => a + r.w, 0) / tot;
  const max = Math.max(0.01, ...o.roster.map(r => r.w));
  const stapel = val ? '' : `<div class="rostbar" title="${esc(`Ja ${Math.round(ja * 100)} %, nej ${Math.round((1 - ja) * 100)} % av vikten`)}"><span class="ja" style="width:${(ja * 100).toFixed(1)}%"></span><span class="nej" style="width:${((1 - ja) * 100).toFixed(1)}%"></span></div>`;
  const plats = (r: Rost) => o.andelar?.findIndex(x => x.id === r.pa) ?? 0; // i ett ledarval: rösterna på vinnaren först, sedan nästa kandidat
  const rader = o.roster.slice().sort((a, b) => (val ? plats(a) - plats(b) : Number(b.ja) - Number(a.ja)) || b.w - a.w).map(r => {
    const id = `rr-${o.t}-${r.id}`, sym = val ? '' : `<span title="${r.ja ? 'Ja' : 'Nej'}">${iconImg(r.ja ? 'r_ja' : 'r_nej', 12)}</span>`;
    const mark = (!val && r.id === o.fram ? ` <span title="Lade fram frågan">${iconImg('r_fram', 12)}</span>` : '') + (l?.id === r.id ? ` <span title="Byns ledare">${iconImg('ledarskap', 12)}</span>` : '');
    return `<li class="klick falla" ${fallUt(id, 'rr-')} title="${esc(r.why)}">${sym}<span class="rnamn">${esc(r.namn)}${mark}${val && r.pa !== undefined ? ` <span class="muted">${esc(o.andelar?.find(x => x.id === r.pa)?.namn ?? '')}</span>` : ''}</span><span class="rostw" title="Väger ${Math.round(r.w * 100)} %">${bar(r.w / max)}</span></li>${hjalpText(id, `<li class="small muted rvarfor">${esc(r.why)}</li>`)}`;
  }).join('');
  return `<li class="small">${o.andr && andrText(o.andr) ? `<p><b>${esc(andrText(o.andr))}</b></p>` : ''}${o.om ? `<p>${esc(o.om)}</p>` : ''}<p class="muted">${val ? `Byn valde ${esc(o.framNamn)}.` : `Lades fram av ${esc(o.framNamn)}.`} ${o.varfor ? esc(o.varfor) : ''}</p>${stapel}<ul class="roster">${rader}</ul></li>`;
}
// rättegångarna (steg 3.10.17): en rad per dom, nyast först. Ett tryck visar berättelsen och hur domen gick till
const plus = (v: number) => `${v < 0 ? '−' : '+'}${num(Math.abs(v))}`;
function rattegangar() {
  const lista = s.styre?.ratt;
  if (!lista?.length) return '';
  return `<h3>Rättegångar</h3><ol class="logg">${lista.slice().reverse().map(r => {
    const id = `ratt-${r.t}-${r.om}`, x = rattegang(s, r);
    return `<li class="klick falla" ${fallUt(id, 'ratt-')} title="Tryck för hela rättegången"><span class="when">${timeLabel(s, r.t)}</span>${esc(r.namn)} ${esc(x.brott)}: ${esc(STRAFF_NAMN[r.steg].toLowerCase())}${r.oratt ? ' <span class="oratt">orättvis</span>' : ''}</li>${hjalpText(id, rattMer(r, x))}`;
  }).join('')}</ol>`;
}
// rättegångens hårdhet i ett ord (steg 11.1.65): 1 är lagom; delarna står i förklaringen
const hardOrd = (h: number) => h < 0.8 ? 'mild' : h < 1.25 ? 'lagom' : h < 1.6 ? 'sträng' : 'hård';
function rattMer(r: Rattegang, x: ReturnType<typeof rattegang>) {
  return `<li class="small"><p>${esc(x.berattelse)}</p><dl class="kv">
    <dt>Brottet</dt><dd>${esc(`${r.namn} ${x.brott}`)}${r.b.falsk ? ' (inte sant)' : ''}</dd>
    <dt>${esc(r.ledNamn)}</dt><dd>${r.b.sett ? 'såg det själv' : 'hörde det som rykte'}</dd>
    <dt>Såg det</dt><dd>${esc(x.sett || 'ingen annan')}</dd>
    <dt>Hörde det</dt><dd>${esc(x.hort || 'ingen annan')}</dd>
    <dt>Hårdheten</dt><dd title="${esc(`Hur hårt ledaren dömer: ${num(r.hard)}, det vill säga 1 plus det sederna och ledaren lägger till: Envälde ${plus(r.rang)}, empati ${plus(r.emp)}, humör ${plus(r.hum)}, temperament ${plus(r.agg)}${r.nara ? `, och mildare mot sina nära (× ${num(STR.nara)})` : ''}`)}">${hardOrd(r.hard)}</dd>
    <dt>Straffet</dt><dd>${STRAFF_NAMN[r.steg]}</dd>
    <dt title="Det straff som sederna godtar">Lagom</dt><dd>${STRAFF_NAMN[r.lagom]}</dd>
    ${r.oratt ? `<dt>Orättvist</dt><dd>legitimiteten −${Math.round((r.leg ?? 0) * 100)} %${r.van ? `, ${r.van} tyckte sämre om ${esc(r.ledNamn)}` : ''}</dd>` : ''}
    <dt>Såg straffet</dt><dd>${r.publik}</dd>${r.dog ? '<dt>Döden</dt><dd>dog av slaget</dd>' : ''}
  </dl></li>`;
}
