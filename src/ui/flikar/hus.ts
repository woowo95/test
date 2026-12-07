import { stOrd } from '../../sim/ord';
import { DAY, KOM, NYSS_HUS, fangEldBrinner, fangar, husVisas, rumVisas, rumMinus, rumPlus, finhetAv, finhetDelar, foretagAvHus, affarLage, type Foretag, SAKER, TAMDJUR, ryktet, ryktesOrd, OMDOME, VERKSAMHETER, bitsOf, byId, dorrDef, fnOf, gridOf, husById, insulation, komOf, sakNamn, sovplatser } from '../../sim';
import { hasIcon, iconImg, tecknet } from '../../ikoner';
import { cap, esc, fmtN, hjalpKnapp, hjalpText, omUngefar, pLink } from '../hjalp';
import { s, ui } from '../lage';
import type { Flik } from '../panel';

// var materialet kom ifrån (bygg.ts), som text (steg 3.10.21)
const HUR: Record<typeof KOM[number], string> = {
  byn: 'Från byns förråd',
  kyrka: 'Ur kyrkans förråd',
  eget: 'Byggarnas eget',
  familj: 'Från familjen',
  gava: 'Skänkt',
  stold: 'Taget utan lov',
};

// affärens rad (steg 15.1.163): för varje verksamhet symbolen, öppet eller stängt, varorna med priset i silver, och kön. Texten
// kommer fram när man trycker
const sym = (k: string, namn: string, size = 16, alt = esc(namn)) => `<span title="${esc(namn)}" aria-label="${esc(namn)}">${tecknet(k, alt, size)}</span>`; // alt: tecknet (emojin) när symbolen inte är ritad
// varans namn: saken, djuret i djurhandeln, eller verksamheten själv (en natt i nattlogit, foder i stallet)
const varNamn = (k: string, v: string) => SAKER[k]?.namn ?? (TAMDJUR as Record<string, { namn: string }>)[k]?.namn ?? VERKSAMHETER[v].namn;
function affarRad(ft: Foretag, hid: number) {
  const a = affarLage(s, ft), id = `affar-${hid}`;
  const rad = a.verk.map(r => {
    const V = VERKSAMHETER[r.v], namn = V.namn;
    const varor = r.varor.map(w => `${sym(hasIcon(w.k) ? w.k : V.sym, varNamn(w.k, r.v), 16, V.sym)}<span class="muted">${tecknet('silver', '', 12)}${w.pris}</span>`).join(' ');
    return `<span class="affar-verk">${sym(V.sym, namn, 20, V.sym)}${sym(r.oppet ? 'sym_oppet' : 'sym_stangt', r.oppet ? `${namn}: öppet` : `${namn}: stängt`)} ${varor}${r.fler ? `<span class="muted">+${r.fler}</span>` : ''}</span>`;
  }).join(' · ');
  const ko = a.ko ? ` ${sym('sym_ko', `${a.ko} i kön`)}<span class="muted">${a.ko}</span>` : '';
  const om = a.verk.map(r => `${VERKSAMHETER[r.v].namn}: ${r.oppet ? `öppet, säljer ${r.varor.map(w => `${varNamn(w.k, r.v).toLowerCase()} för ${w.pris} silver`).join(', ')}${r.fler ? ` och ${r.fler} till` : ''}` : 'stängt'}.`).join(' ') + (a.ko ? ` ${a.ko} väntar i kön.` : ' Ingen står i kön.');
  return `<p class="affar">${rad}${ko} ${hjalpKnapp(id, 'Vad affären gör')}</p>${hjalpText(id, `<p class="small">${esc(om)}</p>`)}`;
}

// ett hus: öppnas genom att trycka på det på kartan
export const hus: Flik = {
  namn: 'Huset',
  knapp: 'person',
  html() {
    const h = husById(s, ui.husId);
    if (!h) return '<p class="muted">Huset finns inte längre.</p>';
    const bits = bitsOf(s).filter(b => b.hus === h.id), klar = bits.filter(b => b.b >= 1).length;
    const rum = gridOf(s).rooms.filter(r => r.hus === h.id), sov = rum.reduce((n, r) => n + sovplatser(s, r), 0);
    const bra = [sov ? stOrd(sov, 'sovplats', 'sovplatser') : '', rum.length ? `håller värmen ${Math.round(Math.max(...rum.map(r => insulation(s, r))) * 100)} %` : ''].filter(x => x).join(', ');
    const status = klar < bits.length ? `Byggs: ${klar} av ${bits.length} delar klara.` : bra ? `${cap(bra)}.` : '';
    // dörren i öppningen (DORRAR i byggnad.ts, steg 2.2.16): symbolen, och förklaringen när musen är över
    const dorrar = bits.filter(b => b.k === 'oppning').map(b => {
      const d = dorrDef(b.dorr), om = d ? `${d.namn}: håller värmen ${Math.round(d.tat * 100)} %` : 'Öppning utan dörr: värmen går ut här'; // värmen skrivs på ett sätt (steg 11.1.57)
      return d ? `<span title="${esc(om)}" aria-label="${esc(om)}">${iconImg(d.ikon)} ${esc(d.namn)}</span>` : `<span class="muted" title="${esc(om)}" aria-label="${esc(om)}">Öppning utan dörr</span>`;
    }).join(', ');
    // rummen och deras taggar (RUMSTYPER i rum.ts, steg 7.2.1): symbolerna, och förklaringen när musen är över
    const rumRad = rum.filter(r => r.tiles.length).map(r => {
      const tg = rumVisas(s, r).map(t => `<span title="${esc(`${t.namn}: ${t.om}`)}" aria-label="${esc(t.namn)}">${tecknet(t.ikon, t.ikon, 16)}</span>`).join(' ');
      const mi = rumMinus(s, r).map(m => `<span class="muted" title="${esc(m.namn)}" aria-label="${esc(m.namn)}">⚠</span>`).join('');
      const pl = rumPlus(s, r).map(m => `<span title="${esc(`${m.namn}: ${m.om}`)}" aria-label="${esc(m.namn)}">+</span>`).join(''); // rummens plus (steg 12.1.143): en platshållare tills symbolen är ritad
      // rummets finhet (steg 14.1.1): symbolen, och delarna bakom ett tryck
      const fin = finhetAv(s, r), fid = `finhet-${Math.min(...r.tiles)}`;
      const fi = fin === undefined ? '' : ` <span class="finhet">${'★'.repeat(1 + Math.min(4, Math.floor(fin * 5)))}</span>${hjalpKnapp(fid, 'Hur fint rummet är')}${hjalpText(fid, `<p class="small">${esc(`Finhet ${Math.round(fin * 100)} av 100. ${finhetDelar(s, r).delar.map(d => `${d.namn} ${Math.round(d.v * d.vikt * 100)}`).join(', ')}.`)}</p>`)}`;
      return tg || mi || pl || fi ? `<span>${tg}${pl}${mi}${fi}</span>` : '';
    }).filter(x => x).join(' · ');
    // det som nyss hänt med huset (steg 9.2.94)
    const nytt = h.nytt && s.now - h.nytt.t < NYSS_HUS ? `<p class="nytt">${esc(h.nytt.text)}</p>` : '';
    const kom = komOf(h), fn = fnOf(h), agare = h.ag !== undefined ? byId(s, h.ag) : undefined;
    const rader = KOM.map(hur => {
      const xs = kom.filter(q => q.hur === hur);
      if (!xs.length) return '';
      const per: Record<string, number> = {};
      for (const q of xs) per[q.k] = (per[q.k] ?? 0) + q.n;
      const vem = hur === 'byn' || hur === 'eget' || hur === 'kyrka' ? [] : [...new Set(xs.map(q => q.vem))].map(id => byId(s, id)).filter(p => p);
      const txt = Object.entries(per).map(([k, n]) => `${fmtN(n)} ${sakNamn(k).toLowerCase()}`).join(', ');
      return `<p>${esc(`${HUR[hur]}: ${txt}`)}${vem.length ? ` <span class="muted">${vem.map(p => pLink(p)).join(', ')}</span>` : ''}</p>`;
    }).join('');
    // fångarna (steg 11.12.4): namnet och dygnen kvar, och varför när man trycker
    const fang = h.fn === 'fangelse' ? fangar(s, h).map(p => {
      const f = p.fange!, kvar = f.till !== undefined ? Math.max(1, Math.ceil((f.till - s.now) / DAY)) : undefined, id = `fange-${p.id}`;
      const om = `${f.varfor}. ${kvar !== undefined ? `Släpps om ${omUngefar(kvar * DAY)}.` : 'Ledaren har inte avgjort hur länge än.'}`;
      return `<li>${pLink(p)} <span class="muted">${kvar !== undefined ? `🕓 ${kvar}` : '🕓 ?'}</span> ${hjalpKnapp(id, 'Varför och hur länge')}${hjalpText(id, `<p class="small">${esc(om)}</p>`)}</li>`;
    }).join('') : '';
    const fangHtml = h.fn === 'fangelse' ? `<h3>Fångar${fangEldBrinner(s, h.id) ? ' <span title="En liten eld brinner därinne" aria-label="En liten eld brinner">🔥</span>' : ''}</h3>${fang ? `<ul class="fangar">${fang}</ul>` : '<p class="muted">Ingen sitter här nu.</p>'}` : '';
    // företaget i huset (steg 14.1.5 och 14.1.10): verksamheterna och ryktet, och förklaringen bakom ett tryck
    const ft = foretagAvHus(s, h.id), ry = ft && ryktet(s, ft), rid = `rykte-${h.id}`;
    const ftHtml = ft ? `<p>${esc(ft.namn)}${ry === undefined ? '' : ` <span class="finhet">${'★'.repeat(1 + Math.round((ry + 1) * 2))}</span>${hjalpKnapp(rid, 'Företagets rykte')}${hjalpText(rid, `<p class="small">${esc(`Ryktet är ${ryktesOrd(ry)}. Det är det kunderna tycker om ${Object.values(OMDOME).map(o => o.namn).join(', ')}.`)}</p>`)}`}</p>${affarRad(ft, h.id)}` : '';
    return `
    <div class="phead"><div><h2 class="rutrub" data-passa="12"><span title="${esc(`${fn.namn}: ${fn.behov}`)}" aria-label="${esc(fn.namn)}">${tecknet(fn.ikon, fn.ikon, 20)}</span> ${esc(husVisas(s, h))}</h2></div>${hjalpKnapp('hus-om', 'Vad gör huset?')}</div>${hjalpText('hus-om', `<p class="muted small">Huset håller värmen och skyddar mot väder och kyla. Rummen används till det byn behöver, och den som äger huset bor där med familjen.</p>`)}
    ${nytt}<p class="muted">${status}</p>${rumRad && klar === bits.length ? `<p><span class="etik">Rummen</span> ${rumRad}</p>` : ''}${agare ? `<p class="muted">Ägs av ${pLink(agare)} och familjen.</p>` : ''}${dorrar && klar === bits.length ? `<p><span class="etik">${dorrar.includes(', ') ? 'Dörrarna' : 'Dörren'}</span> ${dorrar}</p>` : ''}
    ${ftHtml}${fangHtml}<h3>Materialet kom från</h3>${rader ? rader : '<p class="muted">Inget material än.</p>'}`;
  },
};
