import { gen } from '../../sim/ord';
import { alltIByn, arbetsRuta, runstenRubrik, tornadoAndel, tornadoPos, hageById, hageBete, djurIHagen, hageKant, harStaket, hageDygn, TAMDJUR, tamAlder, vaderstreck, kvOf, NORMAL, SKYDD, KROPPSDELAR, GravStil, GRAVAR, gravSkick, HELIGA_PLATSER, gravAt, heligAt, troNamn, troOf, kvarById, KVARLEVOR, DAY, amountOf, busksort, fallTid, living, isTool, FOREST, stamAv, MARK, STADIER, VAG, groundOf, stadium, tradAlder, tradArt, STUBBE_LIV, grundvarde, tingVarde, klenod, sakBerattelse, kladSkydd, varmeText, BYN, HOUR, W, kortTal, Pile, SAKER, Slitage, Ting, byId, condOf, halvKlar, sakNamn, slitageNu, stationById, stationDef, temperature, tingOf, toaAt, toaInfo, viktOf, egetNamn, specialText, rattAvText } from '../../sim';
import { iconImg, tecknet } from '../../ikoner';
import { condBar, durTxt, esc, fallUt, hjalpKnapp, hjalpText, kvOrd, kvText, pLink } from '../hjalp';
import { piles, s, ui } from '../lage';
import type { Flik } from '../panel';
import { tradBild, tradBildUrl } from '../trad';
import { buskBild } from '../buske';
import { skaffasRader } from '../skaffas';
import { tamMattnad } from '../djurskala';
import { dodUrl } from '../folkbild';
import { dodSkapad, kvarIkon } from '../utseende';

// en sak eller en hög (steg 2.3.5): öppnas genom att trycka på den i lagret, en hög, personens utrustning eller en
// stations redskapsplats. Symbolen och namnet, skicket, vad som sliter på den just nu och hur länge den håller i den
// takten, vem som gjorde den och när, och kvaliteten (steg 2.2.2).
// Det som går att trycka på har data-sak: "t:<tingets id>" för ett redskap eller plagg, "s:<x>,<y>,<slag>" för en stack, och
// det andra på kartan en bokstav och ett kolon (registret SAK_SLAG, sist i filen)
export const sakKey = (a: { id?: number; x?: number; y?: number; k: string }) => a.id !== undefined ? `t:${a.id}` : `s:${a.x},${a.y},${a.k}`;
export const sakAttr = (a: { id?: number; x?: number; y?: number; k: string }) => `data-sak="${sakKey(a)}"`;
// maten fryser i frost och ruttnar då nästan inte (LAGER.frost, steg 2.8.2): i lagret får symbolen en vit kant av rimfrost
// (Björn valde rimfrosten efter v89, .fryst i template.html), och texten syns när man håller musen över
export const fryst = () => temperature(s) <= 0;
export const frystAttr = (k: string) => SAKER[k]?.haller !== undefined && fryst() ? ' fryst" title="Fryst: ruttnar nästan inte' : '';

const ORSAK: Record<Slitage['orsak'], string> = {
  ruttnar: 'Ruttnar', vadret: 'Ligger ute i vädret', lagret: 'Slits med tiden', tak: 'Ligger under tak',
  kista: 'Ligger i en kista', pasig: 'Slits av att bäras på kroppen',
  anvands: 'Slits när den används', handen: 'Slits med tiden i handen', bars: 'Slits med tiden i en börda', elden: 'Slits av att stå i elden', inget: 'Slits inte',
};
function hitta(): { t?: Ting; p?: Pile } {
  const [slag, rest] = ui.sak.split(':');
  if (slag === 't') { const t = tingOf(s).find(x => x.id === Number(rest)); return { t, p: t && piles().find(p => p.id === t.id) }; }
  const [x, y, k] = rest?.split(',') ?? [];
  return { p: piles().find(p => p.id === undefined && p.x === Number(x) && p.y === Number(y) && p.k === k) };
}
function var_(t: Ting, p?: Pile) {
  if (t.bar !== undefined) return `${pLink(byId(s, t.bar))} har den på sig`;
  if (t.hos !== undefined) return `${pLink(byId(s, t.hos))} har den i handen`;
  if (t.lass !== undefined) return `${pLink(byId(s, t.lass))} bär den`;
  if (t.vid !== undefined) { const st = stationById(s, t.vid); return st?.ag !== undefined ? 'I kistan i sovrummet' : st ? `Vid ${esc(stationDef(st.k)?.namn.toLowerCase() ?? 'stationen')}` : 'Vid en station'; }
  return p ? (p.stored ? 'I förrådet' : 'På marken') : 'I förrådet';
}
// rutan för det på kartan (steg 16.3.335): bilden och namnet i huvudet, en rad under namnet och det som står under huvudet.
// Är saken borta svarar funktionen med en text i stället
interface Ruta { bild: string; namn: string; under?: string; kropp: string }
// toa-högen (steg 2.10.5): hur färsk den är, vem som lämnade den och när, hur länge den ligger kvar och vad den gör
function toaHog(i: number): Ruta | string {
  const f = toaAt(s, i % W, Math.floor(i / W));
  if (!f) return 'Den har bleknat bort.';
  const inf = toaInfo(s, f), vem = f.av !== undefined ? byId(s, f.av) : undefined;
  const gor = [inf.akel && 'Äcklar dem som går förbi', inf.plock && 'Sämre att plocka här och bredvid: den som äter det kan bli magsjuk', inf.vatten && 'Smutsar vattnet i närheten'].filter(Boolean);
  return { bild: iconImg('toa', 32), namn: esc(sakNamn('toa')), kropp: `
    <dl class="kv">
      <dt>Färsk</dt><dd>${condBar(inf.n)}<span>${Math.round(inf.n * 100)} %</span></dd>
      <dt>Lämnad</dt><dd>${vem ? `av ${pLink(vem)}, ` : ''}för ${durTxt(s.now - f.t)} sedan</dd>
      <dt>Ligger kvar</dt><dd>${durTxt(inf.kvar * HOUR)} till</dd>
      <dt>Gör</dt><dd>${gor.length ? gor.join('<br>') : 'Inget längre, den har nästan bleknat bort'}</dd>
    </dl>` };
}
// gravens skick i ord (steg 10.4.8)
const skickOrd = (k: number) => k >= 0.75 ? 'Välskött' : k >= 0.5 ? 'Lite sliten' : k >= 0.25 ? 'Igenvuxen' : 'Nästan borta';
const GRAVSTIL: Record<GravStil, string> = { jord: 'Begravd i jorden', bal: 'En minnessten efter bålet', vatten: 'Lämnad åt vattnet' };
function grav(i: number): Ruta | string {
  const g = gravAt(s, i % W, Math.floor(i / W));
  if (!g) return 'Graven finns inte längre.';
  return { bild: iconImg('grav', 32), namn: `${gen(esc(g.namn))} grav`, kropp: `<p>${esc(GRAVSTIL[g.stil])}${g.ovardig ? ', utan heder' : ''}${g.stil === 'bal' ? '' : g.vard ? `, med ${GRAVAR[g.vard].namn.toLowerCase()}` : ', en jordhög'}. Begravd för ${durTxt(s.now - g.t)} sedan.</p><p class="small">${skickOrd(gravSkick(s, g))}${g.gavor ? `, ${g.gavor === 1 ? 'en gåva' : `${g.gavor} gåvor`} har lagts här` : ''}.</p>${g.text ? `<p><i>”${esc(g.text)}”</i></p><p class="small muted">Ristat av ${esc(g.textAv?.namn ?? 'någon')}.</p>` : ''}${g.saker?.length ? `<p class="small">I och på graven: ${g.saker.map(a => `${iconImg(a.k, 16)} ${esc(sakNamn(a.k))}${a.n > 1 ? ` × ${a.n}` : ''}`).join(', ')}</p>` : g.med?.length ? `<p class="small">${g.stil === 'bal' ? 'Brändes med' : 'I graven'}: ${esc(g.med.map(k => sakNamn(k)).join(', '))}</p>` : ''}` }; // sakerna som ligger där (steg 13.1.3)
}
// runstenen (steg 10.6.1): runorna överst och texten på svenska under
function runsten(id: number): Ruta | string {
  const r = s.runstenar?.find(q => q.id === id);
  if (!r) return 'Stenen finns inte längre.';
  return { bild: iconImg(r.bild ? 'bildsten' : 'huggen_sten', 32), namn: esc(runstenRubrik(r)), kropp: `${r.bild ? '<p class="small muted">Stenen berättar i bilder i stället för runor.</p>' : `<p class="runor">${esc(r.runor)}</p>`}<p><i>”${esc(r.text)}”</i></p><p class="small muted">Rest för ${durTxt(s.now - r.t)} sedan.</p>` };
}
function heligPlats(i: number): Ruta | string {
  const h = heligAt(s, i % W, Math.floor(i / W));
  if (!h) return 'Platsen är inte helig längre.';
  const d = HELIGA_PLATSER[h.k], tr = troOf(s, h.tro);
  return { bild: iconImg(d.ikon, 32), namn: esc(d.namn), kropp: `<p>Platsen ${esc(h.om)}${tr ? `, helig för ${esc(troNamn(tr, s).toLowerCase())}` : ''}.${h.skandad ? ' Den har vanhelgats.' : ''}</p>` };
}
// det som blivit kvar av en människa (steg 8.2.3, kvarlevor.ts)
function kvarleva(id: number): Ruta | string {
  const q = kvarById(s, id);
  if (!q) return 'Det finns inte kvar längre.';
  const d = KVARLEVOR[q.k];
  const dod = 'figur' in d ? dodSkapad(s, q) : undefined, bild = dod ? `<img class="ikon" src="${dodUrl(dod)}" width="44" style="height:auto;image-rendering:pixelated" alt="">` : iconImg(kvarIkon(q), 32);
  return { bild, namn: esc(q.text), kropp: `
    <p>${esc(d.namn)}. Ruttnar bort om ${durTxt(q.t + d.haller * DAY - s.now)}.</p>` };
}
// stubben efter ett fällt träd (steg 3.10.6): när trädet fälldes och hur länge det dröjer innan den ruttnat bort (STUBBE_LIV, skog.ts)
function stubbe(i: number): Ruta | string {
  const u = s.stubbar?.find(q => q.x === i % W && q.y === Math.floor(i / W));
  if (!u) return 'Stubben har ruttnat bort.';
  return { bild: iconImg('sittplats', 32), namn: 'Stubbe', kropp: `
    <dl class="kv">
      <dt>Fälldes</dt><dd>för ${durTxt(s.now - u.t)} sedan</dd>
      <dt>Ruttnar bort</dt><dd>om ${durTxt(Math.max(0, STUBBE_LIV - (s.now - u.t)))}</dd>
    </dl>` };
}
// hagen (steg 9.8.4): storleken, betet som är kvar, hur länge det räcker, djuren (ålder, mättnad och ägare) och staketets skick
function hage(id: number): Ruta | string {
  const h = hageById(s, id);
  if (!h) return 'Hagen finns inte längre.';
  const b = hageBete(s, h), dj = djurIHagen(s, h), kant = hageKant(s, h), hela = kant.filter(i => harStaket(s, i)).length, dygn = hageDygn(s, h);
  const djur = dj.map(d => { const q = d.agare !== undefined ? byId(s, d.agare) : undefined, m = tamMattnad(d); return `${iconImg(TAMDJUR[d.art].ikon, 12)} ${esc(TAMDJUR[d.art].namn)}, ${Math.floor(tamAlder(s, d))} år${m ? `, mättnad ${m.tal}` : ''}${q ? `, ${pLink(q)}` : ', byns'}`; }).join('<br>');
  return { bild: iconImg('hage', 32), namn: 'Hage', kropp: `
    <dl class="kv">
      <dt>Storlek</dt><dd>${h.w} × ${h.h} rutor</dd>
      <dt title="Gräset (rutor fulla med gräs), buskarna och ungträden som djuren kan äta">Bete</dt><dd>🍃 ${kortTal(b.gras)} · 🌳 ${b.buskar} · 🌲 ${b.unga}</dd>
      <dt title="Hur länge betet räcker för djuren som går där, utan att det växer igen">Räcker</dt><dd>${dygn === Infinity ? 'inga djur går här' : `${Math.floor(dygn)} år`}</dd>
      <dt>Staket</dt><dd>${hela === kant.length ? 'helt' : `${kant.length - hela} av ${kant.length} rutor saknas`}</dd>
      <dt>Djuren</dt><dd class="rader">${djur || 'inga'}</dd>
    </dl>` };
}
// trädet på kartan (steg 5.1.4.3): bilden, arten, stadiet och åldern (sim/trad.ts)
function trad(i: number): Ruta | string {
  const g = groundOf(s), st = stadium(g, i);
  if (!st) return 'Här står inget träd längre.';
  const x = i % W, y = Math.floor(i / W), b = tradBild(st, g.trees[i], x, y, VAG.ungskog, tradArt(g, i).id === 'bjork');
  const namn = STADIER.find(d => d.id === st)!.namn, art = tradArt(g, i).namn;
  const ar = Math.floor(tradAlder(g, i, MARK.tradDygn));
  const alder = ar < 1 ? 'Under ett år' : `${ar} år`, stam = stamAv(g, i); // trä och grenar när det fälls (steg 5.1.4.4)
  return { bild: `<img class="ikon" src="${tradBildUrl(b)}" width="${b.typ === 'torr' ? 32 : 28}" style="height:auto;image-rendering:pixelated" alt="">`, namn: esc(art), under: esc(namn), kropp: `
    <dl class="kv">
      <dt>Ålder</dt><dd>${alder}</dd>
      ${g.trees[i] >= FOREST ? `<dt>Fälls</dt><dd>${iconImg('ved', 14)} ${stam.ved} ${iconImg('grenar', 14)} ${stam.grenar}</dd>` : ''}
      ${fallning(i)}
    </dl>` };
}
// om någon börjat fälla trädet (steg 6.5.6): vem som fäller det nu och hur mycket arbete som är kvar
function fallning(i: number) {
  const gjort = s.halvfallt?.[i] ?? 0, vem = living(s).find(p => p.task?.act === 'falla' && p.task.phase === 'do' && arbetsRuta(p.task) === i);
  if (!gjort && !vem) return '';
  const tid = fallTid(s, i), kvar = Math.max(0, tid - gjort), del = Math.min(1, gjort / tid);
  return `<dt title="Fällningen">${iconImg('yxa', 14)}</dt><dd>${vem ? `${pLink(vem)} fäller det` : 'Påbörjat'} · ${Math.round(del * 100)} % · ${durTxt(kvar)} kvar</dd>`;
}
// en buske (steg 6.5.3): bilden, namnet och vad den gör
function buske(i: number): Ruta | string {
  const g = groundOf(s), bu = busksort(g, i);
  if (!bu) return 'Busken finns inte kvar.';
  return { bild: `<img class="ikon" src="${tradBildUrl(buskBild(i % W, Math.floor(i / W)))}" width="32" style="height:auto;image-rendering:pixelated" alt="">`, namn: esc(bu.namn), kropp: `
    <p>${esc(bu.text)}</p>` };
}
// den uppsatta facklan (ljus.ts, steg 6.3.7): om den brinner och hur mycket som är kvar
function fackla(i: number): Ruta | string {
  const f = s.uppsatta?.find(q => q.x === i % W && q.y === Math.floor(i / W));
  if (!f) return 'Facklan är borta.';
  return { bild: iconImg('fackla', 32), namn: 'Uppsatt fackla', kropp: `
    <dl class="kv"><dt>${f.tand ? 'Brinner' : 'Släckt'}</dt><dd>${condBar(f.c)}<span>${Math.round(f.c * 100)} % kvar</span></dd></dl>` };
}
// stocken (skog.ts, skogsvard.ts): ett fällt träd eller ett vindfall som väntar på att huggas, och vad det ger
function stock(id: number): Ruta | string {
  const k = s.stockar?.find(q => q.id === id);
  if (!k) return 'Stocken är huggen.';
  return { bild: iconImg('ved', 32), namn: 'Stock', kropp: `
    <p>Ett fällt träd som väntar på att huggas.</p>
    <dl class="kv"><dt>${iconImg('ved')}</dt><dd>${Math.floor(k.ved)} ved</dd><dt>${iconImg('grenar')}</dt><dd>${Math.floor(k.grenar)} grenar</dd></dl>` };
}
// vem som äger en stack eller ett slag i förrådet (steg 5.3.5.3): byns del och varje ägares, flest först
function agarRader(ag: Record<string, number> | undefined, n: number) {
  const eg = Object.entries(ag ?? {}).map(([id, m]) => ({ q: byId(s, Number(id)), m: Math.round(m) })).filter(r => r.m >= 1).sort((a, b) => b.m - a.m);
  const byns = n - eg.reduce((a, r) => a + r.m, 0);
  return [...byns >= 1 ? [`<div>Byn: ${byns}</div>`] : [], ...eg.map(r => `<div>${r.q ? pLink(r.q) : 'Någon som inte finns kvar'} ${r.m}</div>`)].join('') || '<div>Byns</div>';
}
// ett slag i förrådet: ägarna summeras över stackarna i förrådet, och för redskap och plagg över tingen
function agareAvSlag(k: string) {
  if (isTool(k)) {
    const ag: Record<string, number> = {}; let n = 0;
    for (const t of tingOf(s)) if (t.k === k && !t.halv) { n++; if (t.agare !== BYN) ag[t.agare] = (ag[t.agare] ?? 0) + 1; }
    return { ag, n };
  }
  const ag: Record<string, number> = {}; let n = 0;
  for (const p of piles()) if (p.k === k && p.stored) { n += p.n; for (const [id, m] of Object.entries(p.ag ?? {})) ag[id] = (ag[id] ?? 0) + m; }
  return { ag, n: Math.round(n) };
}
// var slaget ligger och hur fort det slits där (steg 5.3.5.4): stackarna i förrådet och, för redskap, tingen var de än är,
// samlade efter vad som sliter på dem, med antalet, medelskicket och slitaget per dygn
const PLATS: Partial<Record<Slitage['orsak'], string>> = { tak: 'Under tak', kista: 'I en kista', lagret: 'I lagret', vadret: 'Ute i vädret', handen: 'I handen', bars: 'I en börda', pasig: 'På kroppen', anvands: 'Används', elden: 'I elden' };
const perDygn = (per: number) => per * 2400 < 0.1 ? 'under 0,1' : kortTal(per * 2400);
function slitageAvSlag(k: string) {
  const g = new Map<string, { n: number; c: number; per: number }>();
  const lagg = (namn: string, n: number, c: number, per: number) => { const r = g.get(namn) ?? { n: 0, c: 0, per: 0 }; r.n += n; r.c += c * n; r.per += per * n; g.set(namn, r); };
  const platsAv = (sl: Slitage) => sl.orsak === 'ruttnar' ? (fryst() ? '❄ Fryst' : sl.smuts ? 'Ruttnar fortare i smuts' : 'Ruttnar') : PLATS[sl.orsak] ?? ORSAK[sl.orsak];
  if (isTool(k)) for (const t of tingOf(s)) { if (t.k !== k || t.halv) continue; const sl = slitageNu(s, t, t); lagg(platsAv(sl), 1, t.c, sl.per); }
  else for (const p of piles()) if (p.k === k && p.stored && p.n > 0) { const sl = slitageNu(s, p); lagg(platsAv(sl), p.n, p.c, sl.per); }
  return [...g].sort((a, b) => b[1].n - a[1].n).map(([namn, r]) => `<div>${esc(namn)}: ${Math.round(r.n)} st, ${Math.round(r.c / r.n * 100)} %${r.per > 0 ? `, ${perDygn(r.per / r.n)} % per år` : ''}</div>`).join('');
}
// ett slag i förrådet (steg 5.3.5.2): hur mycket byn har, vad det är värt och väger, vad det används till och hur man skaffar det
// vad rätten är lagad av (steg 16.3.101, rattAvText i matlagning.ts)
const avRad = (k: string) => { const a = rattAvText(s, k, sakNamn); return a ? `<p class="small">${esc(a)}</p>` : ''; };
function slagIForradet(k: string) {
  const n = alltIByn(s, k), dolt = n - amountOf(s, k), v = grundvarde(k), ag = agareAvSlag(k), sl = slitageAvSlag(k);
  return `
    <div class="phead">${iconImg(k, 32)}<div><h2 class="rutrub" data-passa="12">${esc(sakNamn(k))}</h2></div></div>${avRad(k)}
    <dl class="kv">
      <dt>I förrådet</dt><dd>${isTool(k) ? Math.ceil(n - 1e-9) : Math.round(n)} st${dolt >= 0.5 ? `, ${Math.round(dolt)} ${s.flod ? 'under eller bakom vattnet' : 'där ingen når dem just nu'}` : ''}</dd>
      ${v ? `<dt title="Ungefär i arbetstimmar: det det tar att skaffa eller göra den">Värde</dt><dd>${tecknet('sym_vag', '⚖', 12)} ${kortTal(v)} styck</dd>` : ''}
      <dt>Vikt</dt><dd>${kortTal(viktOf(k))} kg styck</dd>
      <dt>Ägare</dt><dd class="rader">${agarRader(ag.ag, ag.n)}</dd>
      ${sl ? `<dt title="Var de ligger: antalet, skicket och hur fort de slits där">Skick</dt><dd class="rader">${sl}</dd>` : ''}
      ${skaffasRader(k)}
    </dl>`;
}
export const sak: Flik = {
  namn: 'Saken',
  knapp: 'person',
  html() {
    if (ui.sak === 'tornado') return tornadoRuta(); // (steg 9.2.22)
    const [slag, rest] = ui.sak.split(/:(.*)/s), egen = rest !== undefined ? SAK_SLAG[slag] : undefined;
    if (egen) return kartRuta(slag, egen, rest);
    if (slag === 'k') return slagIForradet(rest); // ett slag i förrådet (listan till vänster, steg 5.3.5.2)
    const { t, p } = hitta(), a = t ?? p;
    if (!a) return '<p class="muted">Den finns inte längre.</p>';
    const k = t?.halv?.gor ?? p?.gor ?? a.k, c = t ? t.c : condOf(p!), sl = slitageNu(s, { k: a.k, x: t ? t.x ?? p?.x : p!.x, y: t ? t.y ?? p?.y : p!.y }, t);
    const halv = t?.halv ? ` (inte klar, ${Math.round(halvKlar(t.halv) * 100)} %)` : '';
    const mangd = !t && p && p.max > 1 ? `<dt>Mängd</dt><dd>${Math.round(p.n)} st</dd>` : '';
    const vem = t?.av !== undefined ? byId(s, t.av) : undefined;
    const gjord = t?.gjord !== undefined ? `<dt>Gjord</dt><dd>${vem ? `av ${pLink(vem)}, ` : ''}för ${durTxt(s.now - t.gjord)} sedan</dd>`
      : t?.kopt !== undefined ? `<dt>Köpt</dt><dd>av en handlare, för ${durTxt(s.now - t.kopt)} sedan</dd>` : ''; // (steg 5.3.5.3)
    const kl = t && klenod(s, t), klen = kl ? `<dt>Klenod</dt><dd>★ Byn minns ${pLink(kl)} genom den</dd>` : ''; // (steg 3.4.3)
    const agare = t ? (t.agare === BYN ? 'Byns' : pLink(byId(s, t.agare))) : '';
    const orsak = sl.orsak === 'ruttnar' ? fryst() ? `❄ Fryst, ${Math.round(temperature(s))} °C: ruttnar nästan inte` : `Ruttnar${sl.smuts ? ' fortare i blod och smuts' : ''}, ${Math.round(temperature(s))} °C` : ORSAK[sl.orsak];
    // skick, slitage och hur länge den håller på en rad (steg 11.1.58): Skick 80 % · håller 3 år till, och orsaken vid ett tryck
    const haller = sl.gang ? `räcker ${Math.max(0, Math.floor(c / sl.gang + 1e-9))} ${esc(sl.enhet!)} till` // per gång (steg 2.3.12)
      : sl.per > 0 ? `håller ${durTxt(c / sl.per * HOUR)} till` : '';
    const skickId = `skick-${t ? 't' + t.id : 'p'}`;
    // vad den är värd (steg 3.10.6, varde.ts): ungefär så många timmars arbete det tar att skaffa eller göra den, efter skick och kvalitet
    const v1 = t ? tingVarde(t) : grundvarde(a.k) * c, varde = `<dt title="Ungefär i arbetstimmar: det det tar att skaffa eller göra den">Värde</dt><dd>${tecknet('sym_vag', '⚖', 12)} ${kortTal(v1)}${!t && p && p.n >= 2 ? `, ${kortTal(v1 * Math.round(p.n))} alla` : ''}</dd>`;
    // vad plagget skyddar mot, i tal (steg 9.2.14): kylan, och i striden hur stor del av skadan det tar per slag, på delarna det täcker
    const strid = SKYDD[a.k], PAR: Record<string, string> = { arm: 'armarna', ben: 'benen', fot: 'fötterna', hand: 'händerna' }, SLAGORD: Record<string, string> = { hugg: 'hugg', stick: 'stick', slag: 'slag', bett: 'bett' };
    const klad = (SAKER[a.k]?.klad?.varme ? `<dt>Kylan</dt><dd>${varmeText(kladSkydd(a.k, t))}</dd>` : '')
      + (strid ? `<dt>Slag och stick</dt><dd>Tar ${Object.entries(strid.tar).map(([k, v]) => `${Math.round(v! * 100)} % av ${SLAGORD[k] ?? k}`).join(', ')}, på ${[...new Set(strid.delar.map(d => PAR[d.replace(/[VH]$/, '')] ?? KROPPSDELAR[d].i))].join(' och ')}</dd>` : '');
    const kv = t && !t.halv && t.q !== undefined ? `<dt>Kvalitet</dt><dd>${kvOrd(t) || 'Normal'}${kvOf(t) === NORMAL ? '' : ` <span class="muted">${esc(kvText(t).replace(/^[^:]*: /, ''))}</span>`}</dd>` : ''; // (steg 2.2.2)
    const ber = t && !t.halv ? sakBerattelse(s, t, sakNamn(k)) : ''; // mästerverken och de usla sakerna (steg 3.9.4)
    return `
    <div class="phead">${iconImg(SAKER[k]?.bildyta && t?.ber?.mo ? k + '_malad' : k, 32)}<div><h2 class="rutrub" data-passa="12">${t?.helig !== undefined ? `<span title="Heligt i tron, står på altaret">${iconImg('heligt', 16)}</span> ` : ''}${t?.ber?.namn ? `★ ${esc(t.ber.namn)}: ` : ''}${egetNamn(s, k) ? `${esc(egetNamn(s, k)!)}: ` : ''}${esc(sakNamn(k))}${halv}</h2></div></div>${specialText(s, k, sakNamn) ? `<p class="small">${esc(specialText(s, k, sakNamn))}</p>` : ''}${avRad(k)}
    ${ber ? `<p class="besk">${esc(ber)}</p>` : ''}
    <dl class="kv">
      <dt class="klick falla" ${fallUt(skickId)} title="${esc(`${orsak}${sl.per > 0 ? `, ${perDygn(sl.per)} % per år` : ''}`)}">Skick</dt><dd>${condBar(c)}<span>${Math.round(c * 100)} %${haller ? ` · ${haller}` : ''}</span></dd>
      ${hjalpText(skickId, `<dd class="forkl">${esc(orsak)}${sl.per > 0 ? ` (${perDygn(sl.per)} % per år)` : ''}</dd>`)}
      ${kv}
      ${mangd}${varde}<dt>Vikt</dt><dd>${kortTal(viktOf(k))} kg${!t && p && p.n >= 2 ? `, ${kortTal(viktOf(k) * Math.round(p.n))} kg alla` : ''}</dd>${klad}
      ${t ? `<dt>Var</dt><dd>${var_(t, p)}</dd><dt>Ägare</dt><dd>${agare}</dd>` : p ? `<dt>Ägare</dt><dd class="rader">${agarRader(p.ag, Math.round(p.n))}</dd>` : ''}
      ${gjord}${klen}
      ${t?.halv ? '' : skaffasRader(k)}
    </dl>`;
  },
  klick(el) {
    const b = el.closest<HTMLElement>('[data-sak]');
    if (!b) return false;
    ui.sak = b.dataset.sak!; ui.tab = 'sak';
    return true;
  },
};

// tornadon (steg 9.2.22): storleken, var den kom ifrån, hur långt den har kvar och vad den fällt, lyft och skadat hittills
function tornadoRuta() {
  const t = s.tornado;
  if (!t) return '<div class="phead"><div><h2 class="rutrub" data-passa="12">Tornadon</h2></div></div><p class="muted">Tornadon har dragit förbi.</p>';
  const u = tornadoAndel(t, ui.nu), kvar = Math.max(0, Math.round((1 - u) * t.L)), tid = Math.max(0, t.till - ui.nu);
  const st = { liten: 'En liten tornado', medel: 'En tornado', stor: 'En stor tornado' }[t.storlek ?? 'medel'];
  const fran = tornadoPos(t, 0), fx = Math.round(fran.x), fy = Math.round(fran.y);
  const rad = (namn: string, n: number | undefined) => n ? `<dt>${namn}</dt><dd>${n}</dd>` : '';
  const gjort = rad('Träd fällda', t.trad) + rad('Saker lyfta', t.lyft) + rad('Väggar rivna', t.vagg) + rad('Saker sönder', t.sonder) + rad('Skadade', t.skadade) + rad('Döda', t.doda) + rad('Djur dödade', t.djur) + rad('Förstört', t.forstort);
  return `<div class="phead"><div><h2 class="rutrub" data-passa="12">${iconImg('tornado', 20)} Tornadon</h2></div></div><p class="muted">${st}${t.test ? ' (testläget)' : ''}</p>
    <dl class="kv"><dt>Kom från</dt><dd>Kartans kant ${esc(vaderstreck(s, fx, fy))} om elden</dd><dt>Kvar</dt><dd>${kvar} rutor, ${durTxt(tid)}</dd></dl>
    <h3>Hittills</h3>${gjort ? `<dl class="kv">${gjort}</dl>` : '<p class="muted">Inget än.</p>'}`;
}
// det på kartan som har en egen ruta: bokstaven före kolonet och rutan, med texten efter kolonet (oftast ett tal), och en eller två
// meningar om vad saken gör för byn, bakom ?-knappen i huvudet (steg 16.3.335)
interface SakSlag { fraga: string; ruta: (rest: string) => Ruta | string }
export const SAK_SLAG: Record<string, SakSlag> = {
  // en toa-hög på kartan (steg 2.10.5): rutan
  f: { ruta: r => toaHog(Number(r)), fraga: 'Högen lämnas av den som går på toa utanför en latrin. Den äcklar dem som går förbi, gör det sämre att plocka mat intill och smutsar vattnet om det ligger nära.' },
  // en stubbe (steg 3.10.6): rutan
  u: { ruta: r => stubbe(Number(r)), fraga: 'Stubben blir kvar när ett träd fälls. Den står i vägen där byn vill bygga, odla eller lägga saker, och den som gräver bort den får lite ved.' },
  // hagen: id:t
  H: { ruta: r => hage(Number(r)), fraga: 'Hagen håller byns djur på ett ställe, och där betar de gräset, buskarna och ungträden. När betet tar slut leds djuren till en ny hage, och den gamla får vila.' },
  // kvarlevorna efter en människa (steg 8.2.3): id:t
  q: { ruta: r => kvarleva(Number(r)), fraga: 'Det här är vad som blivit kvar av en människa. Den som ser det blir illa till mods, och den som stod den döda nära tar det hårdast.' },
  // runstenen (steg 10.6.1): id:t
  R: { ruta: r => runsten(Number(r)), fraga: 'Stenen håller kvar minnet av det den berättar. De som går förbi läser den, och det kan ändra vad de tycker om den stenen handlar om.' },
  // graven (steg 8.5.1): rutan
  g: { ruta: r => grav(Number(r)), fraga: 'Hit går de som stod den döda nära: de får tröst, sköter graven och lägger ibland en gåva. En grav som ingen sköter växer igen och försvinner till slut.' },
  // den heliga platsen (steg 8.5.5): rutan
  h: { ruta: r => heligPlats(Number(r)), fraga: 'Här ber de som har tron, och här hålls trons ritualer. Byn bygger inget på platsen.' },
  // ett träd (steg 5.1.4.3): rutan
  r: { ruta: r => trad(Number(r)), fraga: 'Ett stort träd fälls för veden och grenarna, som blir till eld, hus och redskap. Fäller byn många träd blir skogen glesare, och nya träd tar lång tid på sig att växa upp.' },
  // en buske (steg 6.5.3): rutan
  b: { ruta: r => buske(Number(r)), fraga: 'Kaninerna trivs bland buskarna, så där är det bra att jaga. Busken försvinner när skogen växer upp, eller när byn bygger eller trampar en stig där.' },
  // den uppsatta facklan (steg 6.3.7): rutan
  a: { ruta: r => fackla(Number(r)), fraga: 'Facklan lyser upp där folk rör sig på natten, eftersom man går och arbetar långsammare i mörkret. Den tänds när någon behöver ljuset, släcks sedan, och är borta när den brunnit ut.' },
  // stocken: id:t
  v: { ruta: r => stock(Number(r)), fraga: 'Stocken huggs där den ligger och ger ved och grenar. En grov stock kan i stället klyvas till virke.' },
};
// huvudet, med ?-knappen, sätts här för alla slag i SAK_SLAG
function kartRuta(slag: string, d: SakSlag, rest: string) {
  const r = d.ruta(rest);
  if (typeof r === 'string') return `<p class="muted">${r}</p>`;
  const id = `sak-om-${slag}`;
  return `<div class="phead">${r.bild}<div><h2 class="rutrub" data-passa="12">${r.namn}</h2>${r.under ? `<span class="muted">${r.under}</span>` : ''}</div>${hjalpKnapp(id, 'Vad gör det här för byn?')}</div>${hjalpText(id, `<p class="muted small">${esc(d.fraga)}</p>`)}${r.kropp}`;
}
