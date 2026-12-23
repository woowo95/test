// ---------- karaktärsskaparen och granskningsläget (steg 5.2.2.1) ----------
// Porträttet (64 × 64) och kartfiguren (14 × 20) byggs av delarna i registret PORTRATT (portratt.json) i lager, med
// masker och färgbyte, så som Porträttens byggsätt säger. Varje del är en ritad bild (delar/<id>.json, 5.2.2.3–5.2.2.7);
// en del i registret som inte har någon bild än ritas inte. Mallarna (skallen och kroppen), remmarna, blodet och
// ögonlappen ritas här ur former (RITA).
// Granskningsläget visar ett kort per del; Björns svar sparas i databasens samling 'val' som 'del-<id>'.
// Allt ligger i en funktion, så att namnen inte krockar med sida.js (som den läser: PAL, Bild, tillCanvas, markBild, hash, vn).
(() => {
  const PR = PORTRATT, P = PAL;
  const $ = s => document.querySelector(s);
  const SORT = Object.fromEntries(PR.sorter.map(s => [s.id, s]));
  const DEL = Object.fromEntries(PR.delar.map(d => [d.id, d]));
  const MALL = Object.fromEntries(PR.mallar.map(m => [m.id, m]));
  // småbarnet i hel skala (steg 5.5.5): barnets mall med huvudet tre rader lägre och en kortare kropp och kortare ben,
  // i stället för barnet förminskat till tre fjärdedelar
  const SMABARN_KARTA = { huvud: 9, bal: [15, 17], ben: [18, 18], bredd: [5, 8], armar: [4, 9] };
  const HUMOR = Object.fromEntries(PR.humor.map(h => [h.id, h]));
  const ALDER = Object.fromEntries(PR.aldrar.map(a => [a.id, a]));
  // färgade plagg (steg 13.3.2): varje färg i spelet är ett material, farg-<ramp>, med rampens fyra toner. Porträttens palett har
  // inte blått och lila än, så de lånar skifferns och rostens toner tills bildstilens palett får dem
  const FARGRAMP = {}; // blått och lila har egna ramper i paletten (steg B.75, sida.js FARGNING)
  const MATERIAL = Object.fromEntries([...PR.material, ...[...RAMPER.map(r => r[0]), ...Object.keys(FARGNING)].map(r => ({ id: `farg-${r}`, namn: r, toner: [0, 1, 2, 3].map(i => (FARGRAMP[r] || r) + i) }))].map(m => [m.id, m]));
  const LAGEN = PR.lagen;
  const delarAv = sort => PR.delar.filter(d => d.sort === sort);
  // taggen kvinna, man eller båda (Porträttens byggsätt, beslut efter v281): en del passar en person när taggen är båda
  // eller personens kön, och för barn bara om delen finns på barn (barn: false på raden eller sorten)
  const konAv = d => d.kon || SORT[d.sort].kon || 'bada';
  const barnOk = d => d.barn ?? SORT[d.sort].barn ?? true;
  const passar = (d, mall, kon = mall === 'barn' ? null : mall) => (mall !== 'barn' || barnOk(d)) && (konAv(d) === 'bada' || !kon || konAv(d) === kon);
  const KONTEXT = { bada: 'för båda', kvinna: 'bara kvinnor', man: 'bara män' };
  // delens nummer i sin sort: talet i id:t (har-5 är nummer 5), så att ordningen i registret kan ändras
  const nr = d => { const m = /-(\d+)$/.exec(d.id); return m ? +m[1] - 1 : delarAv(d.sort).indexOf(d); };
  const mallAv = p => p.alder === 'barn' ? 'barn' : p.kon;
  const VALJ = ['huvudform', 'ora', 'nasa', 'oga', 'ogonbryn', 'mun', 'frisyr', 'skagg', 'huvudbonad', 'smycke', 'arr', 'blamarke', 'redskap', 'tatPanna', 'tatKind', 'tatHals'];
  const alternativ = (sort, mall, kon) => [...(SORT[sort].valfri ? [null] : []), ...delarAv(sort).filter(d => passar(d, mall, kon)).map(d => d.id)];
  const lagra = { las(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, skriv(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* utan lagring går det ändå */ } } };

  // ---------- personen ----------
  // en person i skaparen: mall (kön och ålder), en rad per sort, färgerna, humöret och läget
  function neutral(mall) {
    const n = PR.neutral;
    return {
      kon: mall === 'man' ? 'man' : 'kvinna', alder: mall === 'barn' ? 'barn' : 'ung',
      del: { huvudform: n.huvudform, ora: n.ora, nasa: n.nasa, oga: n.oga, ogonbryn: n.ogonbryn, mun: n.mun, frisyr: n.frisyr, skagg: null, huvudbonad: null, smycke: null, arr: null, blamarke: null, redskap: null },
      hud: n.hud, har: n.har, ogon: n.ogon, humor: n.humor, skonhet: 0, forband: [], ogonlapp: false, sjuk: false, kyla: false, blod: false,
      klader: { rock: null, skor: false, balte: false, axelrem: false, ryggsack: false, krokar: 0 }, lagen: {}, lager: null, rynkor: null,
    };
  }
  // delarna som syns: en del som inte passar mallen byts mot den med samma nummer bland mallens, den gamla får sin äldre frisyr
  function effektiva(p) {
    const m = mallAv(p), d = {};
    for (const s of VALJ) {
      let id = p.del[s];
      if (id && !DEL[id]) id = null;
      if (id && !passar(DEL[id], m, p.kon)) { const alt = alternativ(s, m, p.kon).filter(Boolean); id = SORT[s].valfri ? null : alt[nr(DEL[id]) % alt.length] || null; }
      d[s] = id;
    }
    if (ALDER[p.alder].aldreFrisyr && d.frisyr && DEL[d.frisyr].aldre && passar(DEL[DEL[d.frisyr].aldre], m, p.kon)) d.frisyr = DEL[d.frisyr].aldre;
    if (m !== 'man') d.skagg = null;
    return d;
  }
  const skonLager = p => p.lager || delarAv('skonhet').filter(d => d.niva > 0 ? p.skonhet >= d.niva : p.skonhet <= d.niva).map(d => d.id);
  const rynkSteg = p => p.rynkor ?? (mallAv(p) === 'barn' ? 0 : ALDER[p.alder].rynkor);
  const lageAv = (p, sort) => p.lagen[sort] || HUMOR[p.humor][sort];

  // ---------- färgbytet ----------
  // en punkt är en kanal och en ton (hud2, har0, oga1, kind, vit, ett material som harskinn3) eller en fast färg (ben2)
  // Claudes egna ändringar ligger som förslag (Björn efter version 80 av bildstilen: "lägg in alla dina ritade grejer som förslag
  // inte som godkända"): de syns bara på förslagets kort bredvid hur det ser ut nu, tills Björn sagt ja och Claude byggt in dem
  const FORSLAG_PA = new Set();
  const KANALER = new Set(['hud', 'kind', 'har', 'oga', 'vit', 'mat', ...PR.material.map(m => m.id)]);
  const ref = s => P.i(s.slice(0, -1), +s.slice(-1));
  const skjortaAv = p => p.klader.skjorta ? (typeof p.klader.skjorta === 'string' ? p.klader.skjorta : 'lin') : '';
  function fargerFor(p, gratt) {
    const hud = PR.farger.hud[p.hud], har = ALDER[p.alder].grattHar && mallAv(p) !== 'barn' ? PR.farger.grattHar : PR.farger.har[p.har], oga = PR.farger.oga[p.ogon];
    const dod = HUMOR[p.humor].dod;
    const om = (i, k) => P.near([P.cols[i].lab[0] * k[0], P.cols[i].lab[1] * k[1], P.cols[i].lab[2] * k[2]]);
    const hudF = t => { const i = ref(hud.toner[t]); return dod ? om(i, [0.93, 0.2, 0.25]) : p.sjuk ? om(i, [1.03, 0.45, 0.5]) : i; };
    const cache = new Map();
    return kt => {
      if (cache.has(kt)) return cache.get(kt);
      const siffra = /\d$/.test(kt), k = siffra ? kt.slice(0, -1) : kt, t = siffra ? +kt.slice(-1) : 2;
      let i;
      if (gratt && KANALER.has(k)) i = ref(PR.farger.gratt[k === 'vit' ? 3 : k === 'oga' ? t + 1 : t]);
      else if (k === 'hud') i = hudF(t);
      // kinderna är huden: kylan syns inte på kinderna utan i ramen (Björn efter version 85 av bildstilen)
      else if (k === 'kind') i = hudF(t);
      else if (k === 'har') i = ref(har.toner[t]);
      else if (k === 'oga') i = ref(oga.toner[Math.min(t, 1)]);
      else if (k === 'vit') i = ref('ben2');
      else if (MATERIAL[k]) i = ref(MATERIAL[k].toner[t]);
      else if (k === 'mat') i = ref((MATERIAL[p.klader.rock || skjortaAv(p)] || MATERIAL.harskinn).toner[t]); // plaggets material (5.2.2.7), skjortans utan rock (steg B.75)
      else i = ref(kt);
      cache.set(kt, i); return i;
    };
  }

  // ---------- att rita ----------
  function Duk(w, h) {
    const px = new Array(w * h).fill(null);
    return {
      w, h, px,
      satt(x, y, v) { x = Math.floor(x); y = Math.floor(y); if (v && x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = v; },
      get(x, y) { return x >= 0 && y >= 0 && x < w && y < h ? px[y * w + x] : null; },
    };
  }
  // matt skuggning (Björn efter 5.2.2.2: huvudena fick inte se glansiga ut). Formen räknas som en rundad kropp, och ljuset
  // kommer uppifrån vänster och lite framifrån, så att skuggan följer formen i stället för att ligga i raka band. Ljuset tar
  // nästan hela framsidan i grundtonen; den ljusaste tonen bara på det som vänder sig mot ljuset och den mörkaste bara längst
  // ut i skuggan. Gränserna mellan tonerna är korniga (bildstilens korn: ingen yta är slät), så att inget ser blankt ut
  const LJUSET = [-0.62, -0.42, 0.66];
  function ljushet(x, y, cx, cy, rx, ry) {
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, nz = Math.sqrt(Math.max(0, 1 - Math.min(1, u * u + v * v)));
    return LJUSET[0] * u + LJUSET[1] * v + LJUSET[2] * nz;
  }
  const NIVA = [-0.08, 0.4, 0.86]; // gränserna mellan ton 0–1, 1–2 och 2–3
  function ton(l, x, y) {
    const korn = (vn(x, y, 2.2, 21) - 0.5) * 0.2;
    const k = l + korn;
    return k < NIVA[0] ? 0 : k < NIVA[1] ? 1 : k < NIVA[2] ? 2 : 3;
  }
  // en form fylls med materialets fyra toner. mitt = [cx, cy, rx, ry] för skuggningen (annars formens ruta), forskj flyttar
  // alla toner ett steg, kontur ger formen en egen kant i ton 0 (konturen mot bakgrunden läggs annars på av porträttet)
  function fyll(d, inne, kanal, [x0, y0, x1, y1], { kontur = false, mitt = null, forskj = 0 } = {}) {
    const [cx, cy, rx, ry] = mitt || [(x0 + x1 + 1) / 2, (y0 + y1 + 1) / 2, Math.max(1, (x1 - x0 + 1) / 2), Math.max(1, (y1 - y0 + 1) / 2)];
    const ute = (x, y) => x >= 0 && y >= 0 && x < d.w && y < d.h && !inne(x, y);
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(d.h - 1, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(d.w - 1, x1); x++) {
      if (!inne(x, y)) continue;
      const t = kontur && (ute(x - 1, y) || ute(x + 1, y) || ute(x, y - 1) || ute(x, y + 1)) ? 0 : ton(ljushet(x, y, cx, cy, rx, ry), x, y);
      d.satt(x, y, kanal + Math.max(0, Math.min(3, t + forskj)));
    }
  }
  const ellips = (cx, cy, rx, ry) => (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
  function linje(d, x0, y0, x1, y1, v) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) { d.satt(x0, y0, v); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  }
  const punkter = (d, lista, v) => lista.forEach(([x, y]) => d.satt(x, y, v));
  // punkter som ritades för det mindre huvudet i 5.2.2.1 (13 × 16 punkter) flyttas ut till mallarnas huvud (15 × 20)
  const S = (x, y) => [32 + (x - 32) * 15 / 13, 30 + (y - 30) * 1.25];

  // ---------- porträttet: geometrin ur mallen ----------
  const FORM = { smal: [0.86, 1.05, 1.7], bred: [1.05, 0.95, 3], rund: [1, 0.95, 2.2], kantig: [1.03, 0.95, 3.6], lang: [0.9, 1.05, 2] };
  function geo(m, p) {
    const H = m.huvud, f = m.fast, sned = skonLager(p).includes('skon-sned');
    const flytt = (pt, k) => sned && k === 1 ? [pt[0], pt[1] + 1] : pt;
    const G = {
      m, H, ey: H.cy, topp: H.cy - H.ry, K: m.kropp, barn: m.id === 'barn', sned,
      oga: f.oga.map(flytt), bryn: f.ogonbryn.map(flytt), nasa: f.nasa, mun: f.mun, ora: f.ora, halsband: f.halsband[1],
      // huvudet: skallen ovanför ögonlinjen är lika i alla mallar och former; huvudformen ändrar käken och kinderna under den
      huvud(form) {
        const U = FORM[form] || FORM.rund;
        return (x, y) => {
          const u = (x + 0.5 - H.cx) / H.rx, v = (y + 0.5 - H.cy) / H.ry;
          if (v <= 0) return u * u + v * v <= 1;
          return (Math.abs(u) / (U[0] * H.under[0])) ** U[2] + (v / (U[1] * H.under[1])) ** 2 <= 1;
        };
      },
      hake(form) { const U = FORM[form] || FORM.rund; return Math.floor(H.cy + H.ry * U[1] * H.under[1] - 0.5); },
      skugga: [H.cx, H.cy, H.rx, H.ry],
      // zonerna som maskerna döljer, i mallens ordning: den första som träffar gäller
      zon(x, y) { for (const [id, ...rr] of m.zoner) for (const [a, b, c, e] of rr) if (x >= a && x <= c && y >= b && y <= e) return id; return null; },
    };
    return G;
  }
  // halsen och axlarna: halsen rak ner, axlarna sluttar ut från halsen och rundas mot armen
  const kroppInne = G => {
    const K = G.K;
    return (x, y) => {
      const dx = Math.abs(x + 0.5 - 32);
      if (y >= 36 && y < K.axel0 + 2 && dx <= K.hals) return true;
      if (y < K.axel0) return false;
      const t = Math.min(1, (y + 0.5 - K.axel0) / (K.axel1 - K.axel0));
      return dx <= K.hals + (K.bredd - K.hals) * (1 - (1 - t) ** 2.2);
    };
  };

  // ---------- blodet (steg B.67; Björns val i bildstilen, steg 15.7.1: alla versioner av Blodig och Genomblodig) ----------
  // Varje person som blöder får en av versionerna (blodV, ett tal ur personen): ett mönster i porträttet (x, y på 64 × 64, ger
  // rostens ton 0–2 eller undefined) och ett på kartfiguren (dx från figurens mitt, y, riktningen och höjden). Där blodet
  // ligger på en mörk ton blir det en ton mörkare, så att formens skuggor syns igenom
  const BLOD = (() => {
    const slump = (x, y) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
    // en droppe: en rund klick med radien r
    const i = (x, y, l) => l.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r);
    const strimma = (x, y, l) => l.some(([sx, y0, y1, b]) => y >= y0 && y <= y1 && Math.abs(x - sx - Math.sin(y * 0.4) * 0.8) <= b);
    // figuren på kartan: stänket ur version 2 (Björn: "Blodet ser bra ut på minigubben i version 2")
    const K2 = (dx, y, r) => slump(Math.round(dx) + (r === 'bak' ? 40 : 7), y) < (r === 'bak' ? 0.05 : 0.17) ? (slump(y, dx) < 0.4 ? 0 : 1) : undefined;
    const rinner = (x, y) => slump(x, y) < 0.3 ? 0 : 1;
    const P1 = (x, y) => strimma(x, y, [[22, 15, 44, 1], [25, 13, 33, 1.4], [28, 14, 25, 0.7], [27, 33, 46, 0.6]]) ? rinner(x, y) : y >= 46 && Math.hypot((x - 26) * 1.1, (y - 49) * 0.8) < 8 - slump(x, 0) * 2 || strimma(x, y, [[21, 52, 60, 1], [27, 52, 61, 1.2], [31, 52, 57, 0.6]]) ? 1 : undefined;
    const P2 = (x, y) => i(x, y, [[18, 20, 1.6], [23, 24, 2.2], [27, 35, 1.6], [33, 33, 1.3], [36, 38, 2.4], [41, 35, 1.1], [42, 42, 1.4], [21, 30, 0.8], [30, 22, 0.9], [38, 22, 0.8], [46, 51, 3], [40, 55, 1.8], [51, 56, 2.2], [35, 52, 1.2], [44, 60, 1.5], [28, 57, 1.4], [54, 50, 1], [20, 54, 0.9]]) ? (slump(x, y) < 0.35 ? 0 : 1) : undefined;
    // ett tjockt streck mellan två punkter
    const linjen = (x, y, x0, y0, x1, y1, b) => { const dx = x1 - x0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - x0 - t * dx, y - y0 - t * dy) <= b; };
    const ruta = (d, y, l) => l.some(([a, b, c, e]) => d >= a && d <= b && y >= c && y <= e);
    const portratt = {
    2: [
      // Porträttet ur version 1: blodet rinner från ett sår i hårfästet i strimmor ner över ansiktet, och en våt fläck
      P1,
      // Porträttet ur version 2: blodet har stänkt i droppar i en båge snett över ansiktet och bröstet. Figuren med st
      P2,
      // Ett sår i ögonbrynet: ett kort rött jack, och en strimma som rinner förbi ögat ner till käken; några droppar p
      (x, y) => y >= 21 && y <= 25 && x >= 37 && x <= 44 && Math.abs(y - 23 - (x - 40) * 0.2) < 1.1 ? (slump(x, y) < 0.4 ? 0 : 1) : strimma(x, y, [[43, 24, 44, 0.9], [40, 24, 26, 0.5]]) ? rinner(x, y) : i(x, y, [[43, 48, 1.1], [41, 53, 1.3], [46, 56, 1.6], [38, 58, 1]]) ? 1 : undefined,
      // Näsblod: två strimmor ur näsan över munnen och hakan, och små droppar som fallit på bröstet. Figuren med stänk
      (x, y) => strimma(x, y, [[30.5, 37, 47, 0.8], [33.5, 37, 43, 0.6]]) ? rinner(x, y) : y >= 40 && y <= 41 && x >= 29 && x <= 35 ? 1 : i(x, y, [[31, 50, 1], [29, 54, 1.4], [34, 57, 1.1], [27, 60, 0.9]]) ? 1 : undefined,
      // Ett sår ovanför örat: blodet har runnit nedför sidan av huvudet och halsen och gjort en fläck på axeln. Figure
      (x, y) => i(x, y, [[17, 24, 2]]) ? (slump(x, y) < 0.5 ? 0 : 1) : strimma(x, y, [[16.5, 25, 42, 1], [19, 42, 50, 0.7]]) ? rinner(x, y) : y >= 51 && Math.hypot((x - 18) * 0.8, (y - 56) * 1.1) < 4.5 - slump(x, 1) * 1.5 ? 1 : undefined,
],
    3: [
      // Ett sår i huvudet: blodet har täckt ena sidan av pannan, runnit i strimmor nedför kinden och gjort en stor flä
      (x, y) => { if (x >= 17 && x <= 31 && y >= 13 && y < 20 + slump(x >> 1, 1) * 3) return slump(x >> 1, y >> 1) < 0.25 ? 0 : 1;
        if (strimma(x, y, [[19, 20, 44, 1], [23.5, 21, 38, 0.8], [28, 21, 26, 0.6]])) return rinner(x, y);
        if (y >= 48 && Math.hypot((x - 24) * 0.9, (y - 55) * 1.1) < 7.5 - slump(x >> 1, y >> 2) * 2.5) return slump(x >> 1, y >> 1) < 0.3 ? 0 : 1;
        if (strimma(x, y, [[20, 58, 63, 0.8], [27, 59, 63, 0.9]])) return 0; },
      // Blod ur näsan och munnen: den nedre delen av ansiktet är röd, och blodet har runnit i en lång fläck nedför brö
      (x, y) => { if (y >= 38 + slump(x, 2) * 3 && y <= 47 && Math.abs(x - 32) < 6 - (y - 38) * 0.15) return slump(x >> 1, y >> 1) < 0.3 ? 0 : 1;
        if (y >= 50 && Math.abs(x - 32 - Math.sin(y * 0.5)) < 7 - (y - 50) * 0.35 + slump(x >> 1, y >> 2) * 2) return slump(x >> 1, y >> 1) < 0.35 ? 0 : 1;
        if (strimma(x, y, [[29, 47, 52, 0.6], [35, 47, 50, 0.6]])) return 1; },
      // Ett sår i axeln: blodet har gjort axeln och överarmen röda och runnit i strimmor nedåt, och hen har torkat sig
      (x, y) => { if (y >= 49 && Math.hypot((x - 46) * 0.85, y - 55) < 8 - slump(x >> 1, y >> 1) * 3) return slump(x >> 1, y >> 1) < 0.35 ? 0 : 1;
        if (strimma(x, y, [[41, 56, 63, 0.9], [50, 58, 63, 1]])) return 1;
        const t = (x - 39) / 7; if (t >= 0 && t <= 1 && Math.abs(y - (37 + t * 3)) < 1.2 * (1 - t * 0.6) && slump(x, y) > t * 0.5) return 1; },
      // Ett hugg över bröstet: en lång sned skåra från axeln mot midjan som blött igenom kläderna i ett brett band med rinnande trådar, och en tunn strimma ur mungipan.
      (x, y) => { if (y >= 47 && linjen(x, y, 44, 48, 18, 63, 2.6 - slump(x >> 1, y >> 1))) return slump(x >> 1, y) < 0.3 ? 0 : 1;
        if (y >= 50 && strimma(x, y, [[40, 50, 58, 0.6], [33, 54, 62, 0.7], [26, 58, 63, 0.6]])) return 1;
        if (linjen(x, y, 36, 41, 37, 45, 0.6)) return 1; },
      // Ett sår i nacken: blodet har runnit fram runt halsen på båda sidor och gjort en röd krage på kläderna, med trådar nedför bröstet.
      (x, y) => { if (y >= 42 && y <= 47 && (Math.abs(x - 24) < 3 || Math.abs(x - 40) < 3) && slump(x, y) > 0.2) return slump(x >> 1, y) < 0.35 ? 0 : 1;
        if (y >= 47 && y <= 51 + slump(x >> 1, 4) * 2 && x >= 17 && x <= 47) return slump(x >> 1, y >> 1) < 0.3 ? 0 : 1;
        if (strimma(x, y, [[22, 51, 60, 0.7], [31, 52, 63, 0.8], [43, 51, 58, 0.6]])) return 1; },
      // Blodiga händer: hen har hållit om ett sår och torkat händerna på kläderna, så att två röda handavtryck syns på bröstet och blodet sitter på hakan.
      (x, y) => { for (const [hx, hy] of [[24, 54], [41, 52]]) { if (Math.hypot((x - hx) * 0.9, y - hy) < 3.6) return slump(x, y) < 0.25 ? 0 : 1;
          for (const f of [-3, -1, 1, 3]) if (linjen(x, y, hx + f, hy - 3, hx + f * 1.3, hy - 7 + Math.abs(f) * 0.6, 0.7)) return 1; }
        if (y >= 44 && y <= 46 && x >= 28 && x <= 36 && slump(x, 2) > 0.3) return 1; },
],
    };
    const karta = {
      2: [K2, K2, K2, K2, K2],
      3: [(dx, y, r) => { const d = Math.round(dx); if (r === 'bak') return ruta(d, y, [[-3, -1, 1, 3]]) ? 1 : K2(dx, y, r);
        if (ruta(d, y, r === 'sida' ? [[-2, -1, 1, 3], [-1, 0, 7, 10]] : [[-3, -2, 1, 4], [-4, -1, 7, 11]])) return slump(d, y) < 0.3 ? 0 : 1; return K2(dx, y, r); }, (dx, y, r) => { const d = Math.round(dx); if (r === 'bak') return K2(dx, y, r);
        if (ruta(d, y, r === 'sida' ? [[0, 1, 4, 4], [0, 1, 7, 11]] : [[-1, 0, 4, 5], [-2, 1, 7, 10], [-1, 0, 11, 12]])) return slump(d, y) < 0.3 ? 0 : 1; return K2(dx, y, r); }, (dx, y, r) => { const d = Math.round(dx); if (ruta(d, y, r === 'bak' ? [[-5, -2, 7, 10]] : r === 'sida' ? [[0, 1, 7, 10]] : [[2, 5, 7, 11]])) return slump(d, y) < 0.3 ? 0 : 1; return K2(dx, y, r); },
        (dx, y, r) => { const d = Math.round(dx); if (r === 'bak') return y === 8 && d > 1 && d < 4 ? 1 : K2(dx, y, r);
        if (y >= 8 && y <= 13 && Math.abs(d - (r === 'sida' ? 0 : 3 - (y - 8) * 1.2)) <= (r === 'sida' ? 0.5 : 1)) return slump(d + 9, y) < 0.3 ? 0 : 1; return K2(dx, y, r); },
        (dx, y, r) => { const d = Math.round(dx); if (y === 7 || (y === 8 && Math.abs(d) <= 2)) return slump(d + 4, y) < 0.3 ? 0 : 1;
        if (r === 'bak' && y >= 4 && y <= 6 && Math.abs(d) <= 1) return 1; return K2(dx, y, r); },
        (dx, y, r) => { const d = Math.round(dx); if (r !== 'bak' && y >= 12 && y <= 14 && (r === 'sida' ? Math.abs(d) <= 1 : Math.abs(Math.abs(d) - 5) <= 1)) return slump(d + 2, y) < 0.3 ? 0 : 1;
        if (r === 'fram' && y >= 9 && y <= 11 && (d === -2 || d === 2)) return 1; return K2(dx, y, r); }],
    };
    return { portratt, karta, slump, i, strimma, rinner, ruta, K2 };
  })();
  // ---------- porträttet: mallarna (ritade, steg 5.2.2.2) och det som ritas utan en del: remmarna, blodet och ögonlappen ----------
  const RITA = {
    // mallens kropp: halsen i skugga under hakan med en ljusare kant till vänster, axlarna och bröstet i ljuset uppifrån
    // vänster, halsgropen, nyckelbenen hos de vuxna och adamsäpplet hos mannen
    kropp(dk, G, hake) {
      const K = G.K, inne = kroppInne(G);
      fyll(dk, (x, y) => y >= K.axel0 && inne(x, y), 'hud', [0, K.axel0, 63, 63], { mitt: [32, K.axel0 + 8, K.bredd, 9] });
      for (let y = 36; y < K.axel0 + 3; y++) for (let x = 20; x < 44; x++) {
        const dx = x + 0.5 - 32; if (Math.abs(dx) > K.hals) continue;
        const t = y <= hake + 2 ? 0 : y >= K.axel0 ? 1 : dx < -K.hals + 1.6 ? 2 : dx > K.hals - 1.6 ? 0 : 1;
        dk.satt(x, y, 'hud' + t);
      }
      dk.satt(31, K.axel0 + 3, 'hud0'); dk.satt(32, K.axel0 + 3, 'hud0');
      if (K.nyckelben) for (let i = 0; i <= 9; i++) {
        const y = K.axel0 + 3 - Math.round(i * 0.22);
        dk.satt(29 - i, y, 'hud3'); dk.satt(29 - i, y + 1, 'hud1');
        dk.satt(34 + i, y, 'hud2'); dk.satt(34 + i, y + 1, 'hud0');
      }
      if (K.adamsapple) { dk.satt(31, hake + 3, 'hud3'); dk.satt(31, hake + 4, 'hud2'); dk.satt(32, hake + 4, 'hud0'); }
    },
    // skallen: överdelen av huvudet ner till ögonlinjen, densamma i alla mallar
    skalle(dk, G) { const inne = G.huvud('rund'); fyll(dk, (x, y) => y + 0.5 <= G.ey + 0.5 && inne(x, y), 'hud', [12, 6, 52, G.ey], { mitt: G.skugga }); },
    // blodet i tre steg (steg B.67): 1 strimman, 2 blodig och 3 genomblodig i en av versionerna (BLOD, Björns val), bara på
    // det som redan är ritat (kt: lagren under blodet) och en ton mörkare på en mörk ton
    blod(dk, G, niva, v = 0, kt = null) {
      if (niva >= 2) {
        const lista = BLOD.portratt[Math.min(3, niva)], f = lista[(v >>> 0) % lista.length];
        for (let y = 2; y < 62; y++) for (let x = 2; x < 62; x++) {
          const under = kt ? kt[y * 64 + x] : 'hud2'; if (!under) continue;
          const t = f(x, y); if (t === undefined) continue;
          dk.satt(x, y, 'rost' + Math.max(0, t - (/0$|^kol/.test(under) ? 1 : 0)));
        }
        return;
      }
      punkter(dk, [[24, 17], [24, 18], [23, 19], [23, 20], [23, 21], [23, 22]], 'rost1'); dk.satt(22, 23, 'rost0');
      const nb = G.nasa[1] + 7; dk.satt(31, nb, 'rost1'); dk.satt(31, nb + 1, 'rost0'); dk.satt(36, G.mun[1] + 1, 'rost1');
    },
    // blodet på kartfiguren (B: figurens bild, px är palettens tal; F: palettens tal för rostens toner): steg 1 en punkt här och där,
    // steg 2 och 3 versionens mönster. ligga: figuren ligger (bilden vriden), tacke: bara det som sticker upp över täcket
    blodKarta(B, niva, v, rikt, { ligga = false, tacke = false } = {}, F = t => P.i('rost', t)) {
      const lista = niva >= 2 ? BLOD.karta[Math.min(3, niva)] : null, f = lista ? lista[(v >>> 0) % lista.length] : null;
      const w = ligga ? B.h : B.w, h = ligga ? B.w : B.h, r = rikt === 'vast' ? 'sida' : rikt;
      for (let y = 0; y < B.h; y++) for (let x = 0; x < B.w; x++) {
        const c = B.px[y * B.w + x], uy = ligga ? x : y, ux = ligga ? y : x;
        if (c < 0 || (tacke && uy > 8)) continue;
        let t;
        if (f) { const dx = ux - w / 2; t = f(rikt === 'vast' ? -dx : dx, uy, r, h); }
        else if (c > 0 && BLOD.slump(ux, uy) < 0.04) t = BLOD.slump(uy, ux) < 0.5 ? 0 : 1;
        if (t !== undefined) B.px[y * B.w + x] = F(t);
      }
    },
    ogonlapp(dk) { linje(dk, 34, 28, 18, 21, 'jord0'); linje(dk, 42, 28, 47, 26, 'jord0'); fyll(dk, ellips(38, 30, 4.5, 3.5), 'kol', [33, 26, 44, 34], { forskj: -1 }); },
    // ryggsäckens två remmar i porträttet, rakt ner över axlarna (steg 7.1.4)
    remmar(dk, G, p) {
      const k = kroppInne(G), s0 = G.K.axel0, B = G.K.bredd;
      if (p.klader.ryggsack) for (const sx of [-1, 1]) fyll(dk, (x, y) => y >= s0 && k(x, y) && Math.abs((x + 0.5 - 32) * sx - B * 0.6) <= 1.6, 'jord', [0, s0, 63, 63], { forskj: -1 });
    },
  };

  // ---------- ritade delar (bildstil/delar/<id>.json, steg 5.2.2.3) ----------
  // en ritad del har en bild per läge (standard när delen bara har ett), och en egen bild för barnmallen när den behövs
  // (barn) och för mannen (man: huvudformerna är lite fyrkantigare, Björn efter 5.2.2.3).
  // Bildens x och y räknas från fästpunkten; delar som finns i par (öron, ögon, ögonbryn) ritas för vänster sida på bilden,
  // och den högra är den speglade (kring ansiktets mitt), för öronen en ton mörkare
  const ritadBild = (id, mall, lage) => { const D = DELAR[id]; if (!D) return null; const b = (mall === 'barn' && D.barn) || (mall === 'man' && D.man) || D.bilder; return b[lage || 'standard'] || b.standard || Object.values(b)[0]; };
  const skifta = (v, n) => n ? v.slice(0, -1) + Math.max(0, Math.min(3, +v.slice(-1) + n)) : v;
  function ritaBild(dk, bild, [ax, ay], { spegel = false, forskj = 0, dy = 0 } = {}) {
    bild.rader.forEach((rad, j) => [...rad].forEach((ch, i) => {
      const v = PR.tecken[ch]; if (!v) return;
      let x = Math.floor(ax) + bild.x + i; const y = Math.floor(ay) + bild.y + j + dy;
      if (spegel) x = 63 - x;
      dk.satt(x, y, skifta(v, forskj));
    }));
  }
  // en sorts del: den ritade bilden; en del som inte har någon bild (inte ritad än) ritas inte
  function delen(dk, G, d, p, sort) {
    const R0 = SORT[sort].ritas, f = G.m.fast, mall = G.m.id;
    if (!DELAR[d.id] || !R0) return;
    // smyckena sitter på olika platser (hals, hår, öra) med egen fästpunkt (5.2.2.4)
    const R2 = R0.plats?.[d.plats] ? { ...R0, ...R0.plats[d.plats] } : R0;
    const lage = SORT[sort].lagen ? lageAv(p, sort) : null, bild = ritadBild(d.id, mall, lage);
    const fast = R2.fast === 'huvud' ? [G.H.cx, G.H.cy] : f[R2.fast];
    if (!R2.par) return ritaBild(dk, bild, fast);
    ritaBild(dk, bild, fast[0]);
    ritaBild(dk, bild, fast[0], { spegel: true, forskj: R2.par === 'spegel-mork' ? -1 : 0, dy: G.sned ? 1 : 0 });
  }

  // ---------- det som bärs med en ritad bild åt varje håll (steg 16.3.413) ----------
  // Raderna i registret med fast: plaggen i p.klader.lager ([delens id, plaggets material]), axelremmen och skjortan när inget är över
  // den. Delens bilder heter '<håll> framfor' (ovanpå figuren) och '<håll> bakom' (bara där figuren inte är), '<håll> <arm> framfor'
  // när armläget har en egen bild och 'portratt framfor'. x och y är punkter i figuren (14 × 20) och i porträttet (64 × 64), och från
  // handen när bilden sitter i den. bara: bilden gäller plagget av det materialet, under: plagget ligger närmast kroppen. En protes ritas
  // för en sida (sida, V eller H) och speglas för den andra (lagrets tredje fält); star: bara när man står eller går, vila: bara när
  // armen hänger. ramp: tonerna som får materialets färg när plagget är av ett annat än det ritade (material)
  const BURET = PR.delar.filter(d => d.fast);
  function buretAv(p) {
    const k = p.klader, L = [...k.lager || []], finns = f => L.some(([id]) => f(DEL[id]));
    if (k.axelrem) L.push(['plagg-axelrem', null]);
    if (k.skjorta && !k.rock && !finns(d => d.over)) L.push(['plagg-skjorta', skjortaAv(p)]);
    const tackt = !!k.rock || finns(d => d.over); // plagget närmast kroppen (under) syns inte under rocken eller tunikan
    return BURET.flatMap(d => DELAR[d.id] && !(d.under && tackt) ? L.filter(([id]) => id === d.id).map(([, m, spegel]) => {
      const byt = d.ramp && m && m !== d.material && MATERIAL[m];
      return [d, v => byt && v.slice(0, -1) === d.ramp ? MATERIAL[m].toner[+v.slice(-1)] : v, !!spegel, d.arm && byt ? m : d.arm];
    }) : []);
  }
  const varjePunkt = (b, f) => b.rader.forEach((rad, y) => [...rad].forEach((ch, x) => { const v = PR.tecken[ch]; if (v) f(b.x + x, b.y + y, v); }));
  // i porträttet: ritat på en mall, och på en annan flyttat till axlarnas höjd och bara där kroppen är
  function buretPortratt(dk, G, d, b, ton) {
    const ritad = MALL[d.mall || 'man'], egen = d.fast === 'huvud' || ritad === G.m, inne = kroppInne(G), dy = egen ? 0 : Math.max(0, G.K.axel0 - ritad.kropp.axel0);
    varjePunkt(b, (x, y, v) => { if (egen || inne(x, y + dy)) dk.satt(x, y + dy, ton(v)); });
    // ett plagg över kroppen når ut till armarnas kant, också där mallen är lite bredare än ritningen
    if (d.over) b.rader.forEach((rad, j) => {
      const y = b.y + dy + j, L = [...rad].map((ch, i) => [b.x + i, PR.tecken[ch]]).filter(([, v]) => v); if (!L.length) return;
      for (let x = 0; x < 64; x++) if (inne(x, y) && (x < L[0][0] || x > L[L.length - 1][0]) && Math.abs(x - 32) > G.K.hals + 3) dk.satt(x, y, ton((x < 32 ? L[0] : L[L.length - 1])[1]));
    });
  }
  // på kartfiguren: punkterna framför och bakom, i figurens rutnät och utanför det. o: mallens mått, benen, armen, handen och zonerna
  function buretFigur(p, rikt, o) {
    const under = [], fram = [], bak = [], { K, ben, arm, hand, sitt, kt, zn, W, H } = o, vila = arm === 'hanga' || (rikt !== 'sida' && arm.startsWith('gang'));
    const vid = (x, y) => x >= 0 && y >= 0 && x < W && y < H ? y * W + x : -1;
    const lagg = (d, ton, b, L, spegel) => {
      const fast = b.fast || d.fast, R = MALL[d.mall || 'man'].karta;
      const vand = spegel && rikt !== 'sida', satt = (x, y, v) => L.push([vand ? W - 1 - x : x, y, ton(v), d.kontur]);
      if ((d.star && ben === 'sitta') || (d.vila && !vila)) return;
      if (fast === 'hand') { if (hand) varjePunkt(b, (x, y, v) => { const i = vid(hand[0] + x, hand[1] + y); if (i < 0 || !kt[i] || (zn[i] && zn[i] !== 'huvud')) satt(hand[0] + x, hand[1] + y, v); }); return; }
      if (fast === 'huvud') { varjePunkt(b, (x, y, v) => satt(x, y + K.huvud + sitt - R.huvud, v)); return; }
      if (fast === 'rygg') { varjePunkt(b, (x, y, v) => satt(x, y + K.bal[0] + sitt - R.bal[0], v)); return; }
      if (fast === 'fot') { // varje fot för sig, där benen sätter den
        if (rikt === 'sida') { for (const dx of ben === 'gang1' || ben === 'gang2' ? [-3, 2] : [ben === 'sitta' ? 3 : 0]) varjePunkt(b, (x, y, v) => satt(x + dx, y, v)); return; }
        varjePunkt(b, (x, y, v) => { const h = x > 6, nx = x + (h ? K.bredd[1] - R.bredd[1] : K.bredd[0] - R.bredd[0]); if (h === nx > 6) satt(nx, y - (ben === (h ? 'gang2' : 'gang1') ? 1 : 0), v); });
        return;
      }
      // kroppen: uppifrån från axlarna och nerifrån från höfterna, och ärmarna efter mallens armar
      const [x0, x1] = K.bredd, b0 = K.bal[0] + sitt, l0 = K.ben[0] + sitt, bild = new Map(); varjePunkt(b, (x, y, v) => bild.set(x + ',' + y, v));
      for (let y = 0; y < H; y++) for (let x = -W; x < 2 * W; x++) {
        const arma = rikt !== 'sida' && (x < x0 || x > x1), sx = !arma ? x : x < x0 ? x - (K.armar[0] - R.armar[0]) : x - (K.armar[1] - R.armar[1]);
        const v = bild.get(sx + ',' + (y < b0 + 2 ? y - b0 + R.bal[0] : y - l0 + R.ben[0])); if (!v) continue;
        const i = vid(x, y), z = i >= 0 ? zn[i] : null, har = i >= 0 && kt[i];
        // handen, håret, redskapet och det man bär i famnen är framför plagget, och armen som inte hänger rakt ner är framför det (utom när raden säger overArmen: remmen går over axeln)
        if (fast === 'bal' && (z === 'hand' || (har && !z) || (!vila && !d.overArmen && (z === 'armar' || (arma && !har))))) continue;
        satt(x, y, v);
      }
    };
    for (const [d, ton, spegel] of buretAv(p)) {
      const B = DELAR[d.id].bilder;
      // det som hänger i plagget (bar: fältet i p.klader med redskapets del) ritas under det, med redskapets spets
      const hanger = d.bar && DEL[p.klader[d.bar]];
      for (const sak of hanger ? ['sak ', ''] : ['']) {
        const f = B[`${sak}${rikt} ${arm} framfor`] || B[`${sak}${rikt} framfor`], b = B[`${sak}${rikt} bakom`];
        const t = sak && !hanger.spets ? v => v.replace('skiffer', 'jord') : ton;
        if (b) lagg(d, t, b, bak, spegel); if (f) lagg(d, t, f, d.kontur ? under : fram, spegel);
      }
    }
    return { under, fram, bak };
  }

  // vilka delar som ritar i vilket lager, med maskbar (döljs av maskerna) och utom (zoner delen aldrig ritar i).
  // bara = 'mall' ritar bara mallen (skallen och kroppen) med den runda huvudformen
  function bidragen(p, del, G, opt = {}) {
    const B = {}, lagg = (L, rita, o = {}) => (B[L] = B[L] || []).push({ rita, ...o });
    const D = s => del[s] ? DEL[del[s]] : null;
    const hf = opt.bara ? DEL['huvud-rund'] : D('huvudform');
    lagg('kropp', dk => RITA.kropp(dk, G, G.hake(hf.form)));
    lagg('huvud', dk => RITA.skalle(dk, G));
    lagg('huvud', dk => delen(dk, G, hf, p, 'huvudform'));
    if (opt.bara) return B;
    lagg('klader', dk => { if (p.klader.rock || p.klader.skjorta) delen(dk, G, DEL['plagg-rock'], p, 'klader'); }); // skjortan med rockens form tills den fått en egen (steg B.75)
    if (p.klader.ryggsack) lagg('klader', dk => RITA.remmar(dk, G, p));
    for (const [d, ton] of buretAv(p)) { const b = DELAR[d.id].bilder['portratt framfor']; if (b) lagg(d.fast === 'huvud' ? 'huvudbonad' : 'klader', dk => buretPortratt(dk, G, d, b, ton)); }
    lagg('oron', dk => delen(dk, G, D('ora'), p, 'ora'), { maskbar: true });
    const rs = rynkSteg(p); if (rs > 0) lagg('rynkor', dk => { if (DEL['rynkor-' + rs]) delen(dk, G, DEL['rynkor-' + rs], p, 'rynkor'); });
    for (const t of ['tatPanna', 'tatKind', 'tatHals']) if (D(t)) lagg('tatuering', dk => delen(dk, G, D(t), p, t)); // tatueringarna (steg 10.7.5)
    if (D('arr')) lagg('arr', dk => delen(dk, G, D('arr'), p, 'arr'));
    if (D('blamarke')) lagg('blamarke', dk => delen(dk, G, D('blamarke'), p, 'blamarke'));
    if (p.blod) lagg('blod', (dk, kt) => RITA.blod(dk, G, +p.blod || 1, p.blodV || 0, kt));
    lagg('ogon', dk => delen(dk, G, D('oga'), p, 'oga'), { maskbar: true });
    lagg('ogonbryn', dk => delen(dk, G, D('ogonbryn'), p, 'ogonbryn'));
    lagg('nasa', dk => delen(dk, G, D('nasa'), p, 'nasa'));
    if (D('skagg')) lagg('skagg', dk => delen(dk, G, D('skagg'), p, 'skagg'), { utom: SORT.skagg.utom });
    lagg('mun', dk => delen(dk, G, D('mun'), p, 'mun'));
    const fr = D('frisyr');
    // en ritad frisyr har två lager (bilder.bakhar och bilder.framhar, steg 5.2.2.4) från fästpunkten har
    const frD = fr && SORT.frisyr.ritas ? DELAR[fr.id] : null;
    if (frD) { lagg('bakhar', dk => ritaBild(dk, frD.bilder.bakhar, G.m.fast.har), { maskbar: true, har: true }); lagg('framhar', dk => ritaBild(dk, frD.bilder.framhar, G.m.fast.har), { maskbar: true, har: true }); }
    for (const id of skonLager(p)) {
      const d = DEL[id]; if (!d.lager || (id === 'skon-glans' && (!fr || fr.karta === 'flint'))) continue;
      // ett ritat lager (5.2.2.5) ritas från sin plats; tänderna syns bara när munnen är glad eller öppen
      if (DELAR[id] && d.plats && (id !== 'skon-tander' || ['glad', 'oppen'].includes(lageAv(p, 'mun')))) lagg(d.lager, dk => delen(dk, G, d, p, 'skonhet'), { maskbar: !!d.maskbar });
    }
    if (D('smycke')) lagg('smycke', dk => delen(dk, G, D('smycke'), p, 'smycke'), { maskbar: !!D('smycke').maskbar });
    if (D('huvudbonad')) lagg('huvudbonad', dk => delen(dk, G, D('huvudbonad'), p, 'huvudbonad'));
    for (const id of p.forband) if (DEL[id]) lagg('forband', dk => delen(dk, G, DEL[id], p, 'forband'));
    if (p.ogonlapp) lagg('ogonlapp', dk => RITA.ogonlapp(dk));
    if (D('redskap')) lagg('redskapBak', dk => delen(dk, G, D('redskap'), p, 'redskap')); // på ryggen, bakom personen (Björn efter 5.2.2.7)
    return B;
  }

  // porträttstilen (5.2.1) som regler för hela bilden: konturen mot bakgrunden i kolets mörkaste ton, en mörkare kant där
  // två lager med olika ljushet möts, varmt sken från elden på vänsterkanten, bakgrunden i kolets ramp och en rostig järnram
  const LUM = P.cols.map(c => 0.3 * c.rgb[0] + 0.59 * c.rgb[1] + 0.11 * c.rgb[2]);
  const MORK = P.cols.map(c => P.av(blanda(c.hex, SVART, 0.4)));
  const GLOD = P.cols.map(c => P.av(blanda(c.hex, '#f0a050', 0.3)));
  const ZONFARG = { oron: 'rost2', 'oga-v': 'skiffer3', 'oga-h': 'skiffer3', mun: 'rost3', skalle: 'senap2', lugg: 'oliv2', sidor: 'barr3' };
  const ANSIKTE_LAGER = new Set(['huvud', 'oron', 'ogon', 'ogonfransar', 'ogonbryn', 'nasa', 'mun', 'lappar']);
  function portratt(p, opt = {}) {
    const m = MALL[mallAv(p)], G = geo(m, p), del = effektiva(p), W = 64;
    const kt = new Array(W * W).fill(null), ag = new Array(W * W).fill(null);
    const masker = new Set();
    if (!opt.bara) for (const id of [del.huvudbonad, p.ogonlapp ? 'ogonlapp' : null, ...p.forband]) if (id && DEL[id]?.maskar) DEL[id].maskar.forEach(z => masker.add(z));
    if (!opt.bara) for (const [d] of buretAv(p)) (d.maskar || []).forEach(z => masker.add(z));
    const B = bidragen(p, del, G, opt);
    for (const L of PR.lager) for (const b of B[L] || []) {
      const dk = Duk(W, W); b.rita(dk, kt); // kt: det som lagren under redan ritat (blodet ligger bara på det)
      for (let i = 0; i < dk.px.length; i++) {
        const v = dk.px[i]; if (!v) continue;
        let z = (b.maskbar || b.utom) ? G.zon(i % W, (i / W) | 0) : null;
        // håret över örat hör till sidhåret: det döljs bara när huvudbonaden täcker sidorna, så att inga lösa testar blir kvar (Björn: ja)
        if (b.har && z === 'oron') z = 'sidor';
        if (z && b.maskbar && masker.has(z)) continue;
        if (z && b.utom && b.utom.includes(z)) continue;
        kt[i] = v; ag[i] = L;
      }
    }
    const F = fargerFor(p, opt.gratt), ut = Bild(W, W, P), idx = new Int16Array(W * W).fill(-1);
    for (let i = 0; i < kt.length; i++) if (kt[i]) idx[i] = F(kt[i]);
    const fig = i => i >= 0 && idx[i] >= 0;
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!fig(i)) {
        const kant = (x > 0 && fig(i - 1)) || (x < W - 1 && fig(i + 1)) || (y > 0 && fig(i - W)) || (y < W - 1 && fig(i + W));
        const r = Math.hypot(x - W * 0.3, y - W * 0.45) / W;
        ut.px[i] = P.i('kol', kant ? 0 : r < 0.4 ? 2 : r < 0.66 ? 1 : 0);
        continue;
      }
      let v = idx[i];
      const skiljer = j => fig(j) && ag[j] !== ag[i] && Math.abs(LUM[idx[j]] - LUM[v]) > 55;
      if ((x < W - 1 && skiljer(i + 1)) || (y < W - 1 && skiljer(i + W))) v = MORK[v];
      else if (x > 0 && !fig(i - 1)) v = GLOD[v];
      ut.px[i] = v;
    }
    if (opt.zoner) {
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const z = G.zon(x, y); if (z && (x + y) % 2 === 0) ut.px[y * W + x] = ref(ZONFARG[z]); }
      const f = m.fast, pts = [...f.oga, ...f.ogonbryn, f.nasa, f.mun, ...f.ora, f.har, f.skagg, f.halsband, f.redskap];
      for (const [px, py] of pts) { const x = Math.round(px - 0.5), y = Math.round(py); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) ut.satt(x + dx, y + dy, dx || dy ? P.i('ben', 3) : P.i('kol', 0)); }
    }
    // rostig järnram med nitar
    for (let k = 0; k < W; k++) for (const [x, y] of [[k, 0], [k, 1], [k, W - 2], [k, W - 1], [0, k], [1, k], [W - 2, k], [W - 1, k]]) ut.satt(x, y, P.i('jord', 0));
    for (const [a, b] of [[0, 0], [W - 2, 0], [0, W - 2], [W - 2, W - 2]]) for (let k = 0; k < 4; k++) ut.satt(a + (k & 1), b + (k >> 1), P.i('rost', 1));
    tempRam(ut, temperatur(p), i => !fig(i));
    // ansiktets punkter (skallen, ögonen, näsan, munnen, öronen), för kontrollen att inget det man bär går över ansiktet
    ut.ansikte = Uint8Array.from(ag, L => ANSIKTE_LAGER.has(L) ? 1 : 0);
    ut.figur = Uint8Array.from(ag, L => L ? 1 : 0); // personen (allt utom bakgrunden), för det som bärs bakom (forslag.js)
    return ut;
  }

  // temperaturen: -2 fryser mycket, -1 fryser, 0 lagom, 1 varm, 2 för varm (kyla utan tal är -1)
  const temperatur = p => p.temp ?? (p.kyla ? -1 : 0);
  // temperaturramen (Björn godkände förslaget efter version 90 av bildstilen; förslaget kom efter version 85: "Jag tycker inte vi visar kyla på kinderna. Vi gör istället
  // en isig ram runt porträttet. Och gör en varm version också", två steg åt vardera hållet). Kylan: ramen blir is med istappar
  // från överkanten och frost som kryper in från hörnen (mer och längre i steg två). Värmen: ramen glöder och värmen darrar i
  // bakgrunden längs kanterna; i steg två slickar små lågor upp från underkanten.
  function tempRam(ut, t, bak) {
    if (!t) return;
    const W = ut.w, n = Math.abs(t), kall = t < 0, rand = (x, y) => kantRam(x, y, W);
    const horn = (x, y) => Math.min(Math.hypot(x, y), Math.hypot(W - 1 - x, y), Math.hypot(x, W - 1 - y), Math.hypot(W - 1 - x, W - 1 - y));
    // hela bakgrunden tonas blåare (kyla) eller rödare (värme), mer i steg två (Björn efter version 89 av bildstilen)
    const ton = kall ? 'skiffer' : 'rost';
    for (let y = 2; y < W - 2; y++) for (let x = 2; x < W - 2; x++) {
      const i = y * W + x; if (!bak(i)) continue;
      const v = ut.px[i];
      if (v === P.i('kol', 2) && (n === 2 || (x + y) % 2 === 0)) ut.px[i] = P.i(ton, 0);
      else if (v === P.i('kol', 1) && n === 2 && (x + y) % 2 === 0) ut.px[i] = P.i(ton, 0);
    }
    // steg ett: bara hörnen; steg två: hela ramen
    const iRam = (x, y) => rand(x, y) && (n === 2 || horn(x, y) < 12 + hash(x, y, 7) * 4);
    if (kall) {
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (iRam(x, y)) { const h = hash(x, y, 11); ut.satt(x, y, P.i(h < 0.1 ? 'ben' : 'skiffer', h < 0.1 ? 3 : h < 0.55 ? 2 : 1)); }
      // frosten kryper in från hörnen (steg ett) eller längs alla kanter (steg två), blå med vita kristaller, glesare inåt
      const djup = n === 1 ? 8 : 9;
      for (let y = 2; y < W - 2; y++) for (let x = 2; x < W - 2; x++) {
        const dk = Math.min(x - 2, y - 2, W - 3 - x, W - 3 - y), d = n === 1 ? horn(x, y) - 2 : Math.min((horn(x, y) - 2) * 0.8, dk * 1.6);
        if (d > djup) continue;
        const h = hash(x, y, 31 + n);
        if (h < (1 - d / djup) * 0.75) ut.satt(x, y, h < 0.06 ? P.i('ben', 3) : P.i('skiffer', h < 0.25 ? 3 : h < 0.55 ? 2 : 1));
      }
      // istapparna: i hörnen i steg ett, längs hela överkanten i steg två
      for (let x = 4; x < W - 4; x += 3) {
        if (n === 1 && Math.min(x, W - 1 - x) > 9) continue;
        const l = Math.floor(hash(x, 7, 5) * (n === 1 ? 2 : 6)) + n; if (hash(x, 3, 9) < (n === 1 ? 0.3 : 0.2)) continue;
        for (let k = 0; k < l; k++) { ut.satt(x, 2 + k, P.i(k === l - 1 ? 'ben' : 'skiffer', k === l - 1 ? 3 : 2)); if (k < l / 2) ut.satt(x + 1, 2 + k, P.i('skiffer', 1)); }
      }
    } else {
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (iRam(x, y)) ut.satt(x, y, P.i((x * 3 + y) % 4 ? 'rost' : 'senap', (x * 3 + y) % 4 ? 2 : 3));
      // glöden: bakgrunden närmast hörnen (steg ett) eller kanterna (steg två) lyser
      const djup = n === 1 ? 6 : 9;
      for (let y = 2; y < W - 2; y++) for (let x = 2; x < W - 2; x++) {
        const i = y * W + x; if (!bak(i)) continue;
        const d = n === 1 ? horn(x, y) - 2 : Math.min(x - 2, y - 2, W - 3 - x, W - 3 - y);
        if (d > djup) continue;
        if (hash(x, y, 41) < (1 - d / djup) * 0.8) ut.px[i] = P.i('rost', d < 2 ? 2 : 1);
      }
      // lågor: i de nedre hörnen i steg ett, längs hela underkanten i steg två
      for (let x = 3; x < W - 3; x += 4) {
        if (n === 1 && Math.min(x, W - 1 - x) > 8) continue;
        const l = (n === 1 ? 2 : 3) + Math.floor(hash(x, 1, 13) * (n === 1 ? 3 : 5));
        for (let k = 0; k < l; k++) { const y = W - 3 - k, b = k < l * 0.4 ? 1 : 0; for (let dx = -b; dx <= b; dx++) ut.satt(x + dx + (k > l * 0.6 && hash(x, k, 3) < 0.5 ? 1 : 0), y, P.i(k > l * 0.7 ? 'senap' : 'rost', k > l * 0.7 ? 3 : k > l * 0.4 ? 3 : 2)); }
      }
    }
  }
  const kantRam = (x, y, W) => x < 2 || y < 2 || x >= W - 2 || y >= W - 2;

  // ---------- kartfiguren (14 × 20): mallarna ritade i steg 5.2.2.2 ----------
  // kroppen delas i zoner (huvud, bål, armar, händer, ben, fötter); kläderna målar sina zoner, och bara det som sticker ut
  // (håret, huvudbonaden, rocken nedanför bålen, redskapet) ritas för sig. Varje zon får ljus till vänster och skugga till
  // höger, och konturen runt figuren är kolets mörkaste ton. Kvinnan har smalare axlar och bredare höfter, mannen bredare
  // axlar, barnet kortare kropp och ben. Västerut är österut speglad, och den som ligger är den stående figuren framifrån
  // vriden ett kvarts varv. Sju armlägen (beslut, Björn efter 5.2.2.1)
  function kartFigur(p, riktIn, ben, arm, opt = {}) {
    const spegel = riktIn === 'vast', rikt = spegel ? 'sida' : riktIn;
    const m = opt.mall || (opt.smabarn ? { ...MALL.barn, karta: SMABARN_KARTA } : MALL[mallAv(p)]), K = m.karta, del = effektiva(p), kvinna = m.id === 'kvinna', barn = m.id === 'barn';
    const W = 14, H = 20, kt = new Array(W * H).fill(null), zn = new Array(W * H).fill(null);
    const satt = (x, y, v, z = null) => { if (x < 0 || y < 0 || x >= W || y >= H) return; kt[y * W + x] = v; zn[y * W + x] = z; };
    const sitt = ben === 'sitta' ? 2 : 0;
    const h = K.huvud + sitt, b0 = K.bal[0] + sitt, b1 = K.bal[1] + sitt, l0 = K.ben[0], l1 = K.ben[1];
    const [x0, x1] = K.bredd, [aL, aR] = K.armar;
    // byxorna enfärgade i skinnets eller lädrets färg, och skjortan under rocken, rak nertill (Björns val f7_byxor och f7_skjorta, steg 9.2.58)
    // ett plagg med en egen bild (buretFigur) ger armarna sin färg (arm), så att de har den också när de lyfts
    const arma = buretAv(p).find(q => q[3])?.[3];
    const rock = p.klader.rock, farg = z => arma && z === 'armar' ? arma : (rock && (z === 'bal' || z === 'armar')) ? rock : (p.klader.skjorta && (z === 'bal' || z === 'armar')) ? (typeof p.klader.skjorta === 'string' ? p.klader.skjorta : 'lin') : (z === 'ben' && p.klader.byxor) ? p.klader.byxor : (z === 'fotter' && p.klader.skor ? 'harskinn' : 'hud');
    const zon = (lista, z) => lista.forEach(([x, y, hand]) => satt(x, y, hand ? 'hud' : farg(z), hand ? 'hand' : z));
    let hand = null;
    // benen och fötterna
    const benL = [], fot = [];
    if (rikt !== 'sida') {
      if (ben === 'sitta') {
        for (let y = l0 + sitt; y <= Math.min(l0 + sitt + 1, 18); y++) for (let x = x0 - 1; x <= x1 + 1; x++) benL.push([x, y]);
        for (let y = l0 + sitt + 2; y <= 18; y++) for (const x of [x0 - 1, x0, x1, x1 + 1]) benL.push([x, y]);
        for (const x of [x0 - 1, x0, x1, x1 + 1]) fot.push([x, 19]);
      } else {
        const lyft = s => (ben === 'gang1' && s === 0) || (ben === 'gang2' && s === 1) ? 1 : 0;
        const par = [[x0, x0 + 1], [x1 - 1, x1]];
        par.forEach((xs, s) => { for (let y = l0; y <= l1 - lyft(s); y++) xs.forEach(x => benL.push([x, y])); xs.forEach(x => fot.push([x, l1 + 1 - lyft(s)])); fot.push([s ? xs[1] + 1 : xs[0] - 1, l1 + 1 - lyft(s)]); });
        for (let y = l0; y <= l0 + 1; y++) for (let x = x0 + 2; x <= x1 - 2; x++) benL.push([x, y]);
      }
    } else if (ben === 'sitta') {
      for (let y = l0 + sitt; y <= l0 + sitt + 1 && y <= 18; y++) for (let x = 6; x <= 10; x++) benL.push([x, y]);
      for (let y = l0 + sitt + 2; y <= 18; y++) benL.push([9, y], [10, y]);
      fot.push([9, 19], [10, 19], [11, 19]);
    } else if (ben === 'sta') {
      for (let y = l0; y <= l1; y++) benL.push([6, y], [7, y]);
      fot.push([6, l1 + 1], [7, l1 + 1], [8, l1 + 1]);
    } else {
      for (let y = l0; y <= l1; y++) { const t = (y - l0) / Math.max(1, l1 - l0), o = Math.round(t * 2); benL.push([7 + o, y], [6 - o, y]); }
      fot.push([9, l1 + 1], [10, l1 + 1], [3, l1 + 1], [4, l1 + 1]);
    }
    zon(benL, 'ben'); zon(fot, 'fotter');
    // armen som syns bakom kroppen från sidan
    if (rikt === 'sida' && (arm === 'gang1' || arm === 'gang2')) zon(arm === 'gang1' ? [[5, b0 + 1], [4, b0 + 2], [4, b0 + 3, 1]] : [[8, b0 + 1], [9, b0 + 2], [9, b0 + 3, 1]], 'armar');
    // bålen: mannens axlar en punkt bredare, kvinnans höfter en punkt bredare
    const bal = [];
    if (rikt === 'sida') { for (let y = b0; y <= b1; y++) for (let x = barn ? 6 : 5; x <= 8; x++) bal.push([x, y]); if (kvinna) bal.push([4, b1], [4, b1 - 1]); }
    else {
      for (let y = b0; y <= b1; y++) for (let x = x0; x <= x1; x++) bal.push([x, y]);
      if (K.axlar) for (let y = b0; y <= b0 + 1; y++) bal.push([x0 - 1, y], [x1 + 1, y]);
      if (kvinna) for (let y = b1 - 1; y <= b1; y++) bal.push([x0 - 1, y], [x1 + 1, y]);
    }
    if (p.klader.skjorta && !rock && !arma && rikt !== 'fram') for (let y = l0 + sitt; y <= l0 + sitt + 1; y++) for (let x = rikt === 'sida' ? 5 : x0; x <= (rikt === 'sida' ? 8 : x1); x++) bal.push([x, y]); // skjortan hänger ner över höfterna, som på bilden framifrån
    zon(bal, 'bal');
    if (rock && DEL['plagg-rock'].lang) zon(rikt === 'sida' ? [5, 6, 7, 8, 9].flatMap(x => [[x, l0], [x, l0 + 1]]) : [...Array(x1 - x0 + 3)].flatMap((_, i) => [[x0 - 1 + i, l0], [x0 - 1 + i, l0 + 1], ...(ben === 'sitta' ? [] : [[x0 - 1 + i, l0 + 2]])]).filter(([, y]) => y <= 18), 'bal');
    // armarna: kvinnans händer når höfterna
    const kort = kvinna ? 1 : 0;
    const armLista = (x, s) => {
      const in1 = s ? -1 : 1, ut = [];
      const rak = (n = 0) => { for (let y = b0; y <= b1 - n - kort; y++) ut.push([x, y]); ut.push([x, b1 + 1 - n - kort, 1]); };
      if (s === 1 && arm === 'lyfta') { for (let y = b0; y >= h; y--) ut.push([x, y]); ut.push([x, h - 1, 1]); }
      else if (s === 1 && arm === 'sla') ut.push([x, b0], [x, b0 + 1], [x + 1, b0 + 2], [x + 1, b0 + 3], [x + 2, b0 + 4, 1]);
      else if (arm === 'bara') ut.push([x, b0], [x, b0 + 1], [x, b0 + 2], [x + in1, b0 + 3, 1]);
      else if (arm === 'framfor') ut.push([x, b0], [x, b0 + 1], [x, b0 + 2], [x + in1, b0 + 3], [x + 2 * in1, b0 + 3, 1]);
      else if ((arm === 'gang1' && s === 0) || (arm === 'gang2' && s === 1)) rak(1);
      else rak();
      return ut;
    };
    if (rikt === 'sida') {
      const A = {
        hanga: [...[...Array(b1 - b0 + 1 - kort)].map((_, i) => [7, b0 + i]), [7, b1 + 1 - kort, 1]],
        gang1: [[7, b0], [7, b0 + 1], [8, b0 + 2], [8, b0 + 3], [9, b0 + 4, 1]],
        gang2: [[6, b0], [6, b0 + 1], [5, b0 + 2], [5, b0 + 3], [4, b0 + 4, 1]],
        bara: [[7, b0], [7, b0 + 1], [8, b0 + 2], [9, b0 + 2], [10, b0 + 2, 1]],
        lyfta: [[7, b0], ...[...Array(b0 - h + 1)].map((_, i) => [8, b0 - 1 - i]), [8, h - 1, 1]],
        sla: [[7, b0], [8, b0 + 1], [9, b0 + 2], [10, b0 + 3], [11, b0 + 4, 1]],
        framfor: [[7, b0], [7, b0 + 1], [7, b0 + 2], [8, b0 + 3], [9, b0 + 3, 1]],
      }[arm] || [];
      zon(A, 'armar'); hand = A[A.length - 1];
    } else {
      zon(armLista(aL, 0), 'armar');
      const R = armLista(aR, 1); zon(R, 'armar'); hand = R[R.length - 1];
    }
    // bältet (Björns val f7_balte, version 1, steg 8.10.1): ett tvinnat rep i två toner
    if (p.klader.balte) (rikt === 'sida' ? [5, 6, 7, 8] : [...Array(x1 - x0 + 1)].map((_, i) => x0 + i)).forEach(x => { if (zn[(b1 - 1) * W + x] === 'bal') satt(x, b1 - 1, x % 2 ? 'senap2' : 'senap1', 'balte'); });
    // ryggsäcken (steg 7.1.4): bakifrån säcken, från sidan säcken bakom ryggen och framifrån remmarna över axlarna
    const paBal = (x, y, v, z) => { const q = zn[y * W + x]; if (q === 'bal' || q === 'balte') satt(x, y, v, z); };
    if (p.klader.ryggsack) {
      if (rikt === 'bak') for (let y = b0; y <= b1; y++) for (let x = x0; x <= x1; x++) satt(x, y, y === b0 + 1 ? 'jord1' : 'ben', 'ryggsack');
      else if (rikt === 'sida') { const xs = barn ? [4, 5] : [3, 4]; for (let y = b0; y <= b1; y++) xs.forEach(x => { if (!zn[y * W + x] || zn[y * W + x] === 'armar') satt(x, y, y === b0 + 1 ? 'jord1' : 'ben', 'ryggsack'); }); paBal(barn ? 6 : 5, b0, 'jord0', null); paBal(barn ? 6 : 5, b0 + 1, 'jord0', null); }
      else for (let y = b0; y <= b0 + 2; y++) for (const x of [x0 + 1, x1 - 1]) paBal(x, y, 'jord0', null);
    }
    // bältets två krokar av böjda grenar vid höfterna; redskapen i dem syns inte (Björns val f7_balte, steg 8.10.1)
    if (p.klader.balte && p.klader.krokar) (rikt === 'sida' ? [8] : [x0, x1]).forEach(x => satt(x, b1, 'jord3'));
    // huvudet: skallen ur mallen, käken efter huvudformen, ögonen som en punkt var
    const kak = (DEL[del.huvudform] || DEL['huvud-rund']).kartbild[rikt === 'sida' ? 'sida' : 'fram'];
    for (let y = h; y <= h + 5; y++) for (let x = 4; x <= 9; x++) {
      const xx = rikt === 'sida' ? x + 1 : x;
      if (y === h && (x === 4 || x === 9)) continue;
      if (y >= h + 4 && kak[y - h - 4][x - 4] !== 'X') continue;
      satt(xx, y, 'hud', 'huvud');
    }
    if (rikt === 'sida') satt(11, h + 3, 'hud', 'huvud');
    // huvudets punkter, för kontrollen att inget det man bär går genom huvudet (bildstil/kontroll.js)
    const huvudZ = zn.map(z => z === 'huvud');
    // tonerna: ljus till vänster i varje zon, skugga till höger
    for (let i = 0; i < kt.length; i++) {
      if (!kt[i] || /\d$/.test(kt[i])) continue;
      const x = i % W, z = zn[i], same = j => j >= 0 && j < kt.length && zn[j] === z && kt[j];
      kt[i] = kt[i] + (x > 0 && !same(i - 1) ? 3 : x < W - 1 && !same(i + 1) ? 1 : 2);
    }
    const slutna = opt.slutna || ['sover', 'dod'].includes(p.humor);
    if (rikt !== 'bak') for (const [ox, oy] of SORT.oga.kartbild[rikt]) satt((rikt === 'sida' ? 5 : 4) + ox, h + oy, slutna ? 'hud1' : 'oga0');
    if (opt.bara) return kartUt(p, kt, W, H, spegel, opt, huvudZ);
    // skägget
    const sk = del.skagg ? DEL[del.skagg].karta : null;
    if (sk && rikt === 'fram') {
      if (sk === 'helskagg') { for (let x = 4; x <= 9; x++) { satt(x, h + 4, 'har2'); if (x > 4 && x < 9) satt(x, h + 5, 'har1'); } satt(6, h + 6, 'har1'); satt(7, h + 6, 'har1'); }
      if (sk === 'kort') for (let x = 5; x <= 8; x++) satt(x, h + 5, 'har1');
      if (sk === 'mustasch') { satt(6, h + 4, 'har1'); satt(7, h + 4, 'har1'); }
    }
    if (sk && rikt === 'sida') {
      if (sk === 'helskagg') { for (let x = 8; x <= 10; x++) { satt(x, h + 4, 'har2'); satt(x, h + 5, 'har1'); } satt(9, h + 6, 'har1'); }
      if (sk === 'kort') for (let x = 8; x <= 10; x++) satt(x, h + 5, 'har1');
      if (sk === 'mustasch') satt(10, h + 4, 'har1');
    }
    // håret efter frisyrens kartform
    const hf = del.frisyr ? DEL[del.frisyr].karta : 'flint';
    const bonad = del.huvudbonad ? DEL[del.huvudbonad].karta : null;
    const H2 = (x, y) => satt(x, y, y === h - 1 || y === h ? 'har3' : 'har2');
    if (hf !== 'flint') {
      if (rikt === 'fram') {
        for (let x = 4; x <= 9; x++) H2(x, h); satt(4, h + 1, 'har2'); satt(9, h + 1, 'har1');
        if (hf === 'halvlangt' || hf === 'langt') for (let y = h + 1; y <= h + (hf === 'langt' ? 9 : 5); y++) { satt(3, y, 'har2'); satt(10, y, 'har1'); }
        if (hf === 'flata') for (let y = h + 2; y <= h + 9; y++) satt(3, y, y % 2 ? 'har1' : 'har2');
        if (hf === 'knut') for (let x = 5; x <= 8; x++) H2(x, h - 1);
      } else if (rikt === 'bak') {
        const ned = hf === 'langt' ? h + 9 : hf === 'halvlangt' ? h + 6 : h + 4;
        for (let y = h; y <= ned; y++) for (let x = 4; x <= 9; x++) satt(x, y, x === 9 ? 'har1' : y === h ? 'har3' : 'har2');
        if (hf === 'flata') for (let y = h + 5; y <= h + 11; y++) { satt(6, y, 'har2'); satt(7, y, 'har1'); }
        if (hf === 'knut') for (let x = 5; x <= 8; x++) { satt(x, h + 3, 'har1'); satt(x, h + 4, 'har1'); }
      } else {
        for (let x = 5; x <= 10; x++) H2(x, h);
        for (let y = h + 1; y <= h + 3; y++) { satt(5, y, 'har2'); satt(6, y, 'har2'); }
        if (hf === 'halvlangt' || hf === 'langt') for (let y = h + 1; y <= h + (hf === 'langt' ? 9 : 5); y++) { satt(4, y, 'har2'); satt(5, y, 'har2'); satt(6, y, y > h + 3 ? 'har1' : 'har2'); }
        if (hf === 'flata') for (let y = h + 3; y <= h + 10; y++) satt(4, y, y % 2 ? 'har1' : 'har2');
        if (hf === 'knut') { satt(4, h + 1, 'har2'); satt(4, h + 2, 'har1'); satt(3, h + 1, 'har1'); }
      }
    }
    if (bonad) {
      const mat = { 'bonad-1': 'skiffer', 'bonad-2': 'jord', 'bonad-3': 'oliv', 'bonad-4': 'rost', 'bonad-5': 'senap', 'bonad-6': 'ben', 'bonad-7': 'oliv', 'bonad-8': 'oliv', 'bonad-9': 'kol', 'bonad-10': 'kol' }[del.huvudbonad];
      const s = rikt === 'sida' ? 1 : 0, xa = 4 + s, xb = 9 + s;
      if (bonad === 'mossa') for (let y = h - 1; y <= h + 1; y++) for (let x = xa - (y === h + 1 ? 1 : 0); x <= xb + (y === h + 1 && !s ? 1 : 0); x++) satt(x, y, mat + (y === h - 1 ? 3 : 2));
      if (bonad === 'hatt') { for (let x = xa - 2; x <= xb + 2; x++) satt(x, h + 1, mat + 1); for (let y = h - 1; y <= h; y++) for (let x = xa; x <= xb; x++) satt(x, y, mat + 2); }
      // huvan: rundad överst, en öppning för ansiktet med en kant (huvan har en senapsgul kant som i porträttet) och tyget ner över axlarna
      if (bonad === 'huva') {
        // rövarluvan (förslag): ingen ljus kant, och öppningen är bara en smal springa över ögonen
        const rov = del.huvudbonad === 'bonad-9', kant = del.huvudbonad === 'bonad-3' ? 'senap2' : rov ? mat + 1 : mat + 3, ned = rov ? h + 2 : h + 5;
        const x1 = 10, x0 = rikt === 'sida' ? 4 : 3;
        for (let y = h - 1; y <= h + 7; y++) for (let x = x0; x <= x1; x++) {
          if (y === h - 1 && (x === x0 || x === x1)) continue;
          if (y === h + 7 && rikt === 'sida' && x > 8) continue;
          const opp = rikt === 'fram' ? x >= 5 && x <= 8 && y >= h + 1 && y <= ned : rikt === 'sida' ? x >= 8 && y >= h + 1 && y <= ned : false;
          if (opp) continue;
          const runt = rikt === 'fram' ? ((x === 4 || x === 9) && y >= h + 1 && y <= ned) || (y === h && x >= 5 && x <= 8) || (y === ned + 1 && x >= 5 && x <= 8)
            : rikt === 'sida' ? (x === 7 && y >= h + 1 && y <= ned) || (y === h && x >= 8) || (y === ned + 1 && x >= 8) : false;
          satt(x, y, runt ? kant : mat + (rov && (x + y * 3) % 7 === 0 ? 1 : x === x0 || y === h - 1 ? (rov ? 2 : 3) : x === x1 ? 1 : 2)); // rövarluvan sliten: mörka fläckar
        }
      }
      if (bonad === 'band') for (let x = xa; x <= xb; x++) satt(x, h + 1, mat + 2);
      // rövarens duk (förslag): en tät duk över hjässan och en över näsan och munnen, knuten i nacken; bara ögonen syns
      if (bonad === 'duk') {
        for (let y = h - 1; y <= h + 1; y++) for (let x = xa; x <= xb; x++) if (!(y === h - 1 && (x === xa || x === xb))) satt(x, y, mat + (y === h - 1 ? 2 : x === xb ? 1 : 2));
        if (rikt === 'bak') { satt(6, h + 2, mat + 1); satt(7, h + 2, mat + 1); satt(6, h + 3, mat + 2); satt(8, h + 3, mat + 2); }
        else for (let y = h + 3; y <= h + 5; y++) for (let x = rikt === 'sida' ? 7 : xa; x <= (rikt === 'sida' ? 11 : xb); x++) { if (y === h + 5 && x % 2) continue; satt(x, y, mat + (x === xb || x === 11 ? 1 : y === h + 3 ? 3 : 2)); }
        if (rikt === 'sida') { satt(5, h + 2, mat + 1); satt(4, h + 3, mat + 2); }
      }
    }
    for (const id of p.forband) {
      const k = DEL[id]?.karta;
      if (k === 'huvud') for (let x = rikt === 'sida' ? 5 : 4; x <= (rikt === 'sida' ? 10 : 9); x++) satt(x, h + 1, 'ben3');
      if (k === 'oga' && rikt !== 'bak') punkter({ satt }, rikt === 'sida' ? [[9, h + 2], [8, h + 1]] : [[8, h + 2], [7, h + 1], [9, h + 3]], 'ben3');
    }
    if (p.ogonlapp && rikt !== 'bak') { if (rikt === 'fram') { satt(8, h + 2, 'kol0'); satt(7, h + 1, 'jord0'); } else satt(9, h + 2, 'kol0'); }
    if (arm === 'bara') for (let y = b0 + 1; y <= b0 + 3; y++) for (let x = rikt === 'sida' ? 9 : x0; x <= (rikt === 'sida' ? 12 : x1); x++) satt(x, y, 'jord' + (y === b0 + 1 ? 3 : 2));
    if (arm === 'bara' && !hand) hand = [rikt === 'sida' ? 11 : Math.round((x0 + x1) / 2), b0 + 2]; // famnen, där det man bär sitter (steg 6.8.3)
    if (del.redskap && hand && !p.klader.axel) { // det som hänger på axeln ritas med axelremmen (buretFigur)
      const d = DEL[del.redskap], [hx, hy] = hand;
      if (d.lang) { for (let y = hy - 7; y <= hy + 4; y++) satt(hx, y, 'jord2'); satt(hx, hy - 8, (d.spets || 'jord') + 3); }
      else {
        for (let k = 1; k <= 3; k++) satt(hx, hy - k, d.form === 'kniv' && k > 1 ? 'skiffer3' : 'jord2');
        if (d.form === 'yxa') { satt(hx + 1, hy - 3, 'skiffer2'); satt(hx + 1, hy - 2, 'skiffer1'); }
        if (d.form === 'spade') { satt(hx, hy - 4, 'ben2'); satt(hx + 1, hy - 4, 'ben1'); }
      }
    }
    opt = { ...opt, buret: buretFigur(p, rikt, { K, ben, arm, hand, sitt, kt, zn, W, H }) };
    // efter: den som ritar något annat än en bybo (rövaren, 6.2.5.x) får ändra figuren sist, med samma satt och måtten
    const ut = kartUt(p, kt, W, H, spegel, opt, huvudZ);
    ut.hand = hand && [ut.ox + (spegel ? W - 1 - hand[0] : hand[0]), ut.oy + hand[1]]; // handen, till det som hålls (animationerna i anim.js)
    // kroppsdelen under varje punkt (huvud, bal, armar, hand, ben, fotter, balte; null för hår, ögon och redskap), till
    // spelets panel som färgar de skadade delarna (steg 5.3.4.3). Bara stående och inte liggande
    if (opt.zoner && !opt.ligga) ut.zon = Array.from(ut.px, (_, i) => { const x = i % ut.w - ut.ox, y = ((i / ut.w) | 0) - ut.oy; return x >= 0 && x < W && y >= 0 && y < H ? zn[y * W + (spegel ? W - 1 - x : x)] : null; });
    return ut;
  }
  // hudtonen när den slumpas (steg 6.8.8): de mellersta vanligast, blek och väderbiten en på tio vardera
  const HUDVIKT = { blek: 1, ljus: 4, mellan: 4, vaderbiten: 1 };
  function hudSlump(r) {
    const v = PR.farger.hud.map(h => HUDVIKT[h.id] ?? 1), sum = v.reduce((a, b) => a + b, 0);
    let x = r() * sum;
    for (let i = 0; i < v.length; i++) { x -= v[i]; if (x < 0) return i; }
    return v.length - 1;
  }
  // täcket, det som bärs (opt.buret), konturen, speglingen, den liggande figuren och färgerna. Det som bärs kan nå utanför figurens
  // rutnät: då blir bilden större, lika mycket åt båda sidorna och bara uppåt (den liggande åt båda hållen), så att mitten och
  // fötterna är kvar. ox och oy är figurens övre vänstra hörn i bilden
  function kartUt(p, kt0, W0, H0, spegel, opt, huvudZ = []) {
    let { under = [], fram = [], bak = [] } = opt.buret || {};
    const kt1 = kt0.slice();
    // fällen över kroppen (steg 12.1.14): allt nedanför huvudet, så att bara huvudet syns, i alla mallar (också småbarnets)
    if (opt.ligga && opt.tacke) {
      const h = huvudZ.reduce((m, z, i) => z && kt1[i] ? Math.max(m, (i / W0) | 0) : m, -1), hy = h < 0 ? 5 : h, syns = L => L.filter(([, y]) => y <= hy);
      for (let y = hy + 1; y < H0; y++) for (let x = 1; x <= W0 - 2; x++) { const v = spegel ? W0 - 1 - x : x; kt1[y * W0 + x] = 'ben' + (v === 1 || y === hy + 1 ? 3 : v === W0 - 2 ? 1 : 2); }
      under = syns(under); fram = syns(fram); bak = syns(bak);
    }
    const alla = [...[...under, ...bak].map(([x, y]) => [x, y, 1]), ...fram.map(([x, y]) => [x, y, 0])], rand = opt.dod ? 1 : 0; // 1: plats för konturen
    const m = Math.max(rand, ...alla.map(([x,, k]) => Math.max(-x, x - W0 + 1) + k)), t = Math.max(rand, ...alla.map(([, y, k]) => k - y)), n = opt.ligga || opt.dod ? t : 0;
    const W = W0 + 2 * m, H = H0 + t + n, plats = (x, y) => y + t < H ? (y + t) * W + x + m : -1;
    const kt = new Array(W * H).fill(null), hz = new Array(W * H).fill(false);
    kt1.forEach((v, i) => { const j = plats(i % W0, (i / W0) | 0); kt[j] = v; hz[j] = !!huvudZ[i]; });
    // konturen runt figuren, i dess eget rutnät, och sedan runt det som bärs: bakom ligger bara där varken figuren eller konturen är, och
    // en punkt på figurens kontur får ingen ny kontur runt sig när raden säger det (kontur: 'utanfor')
    const intill = (f, i) => { const x = i % W, y = (i / W) | 0; return (x > 0 && f(i - 1)) || (x < W - 1 && f(i + 1)) || (y > 0 && f(i - W)) || (y < H - 1 && f(i + W)); };
    const iRutan = i => { const x = i % W - m, y = ((i / W) | 0) - t; return opt.dod || (x >= 0 && x < W0 && y >= 0 && y < H0); };
    const fig = kt.map((v, i) => v || (iRutan(i) && intill(j => kt[j], i) ? 'kol0' : null)), ut = fig.slice(), egen = new Set();
    for (const [x, y, v] of bak) { const i = plats(x, y); if (i >= 0 && !fig[i]) { ut[i] = v; egen.add(i); } }
    for (const [x, y, v, k] of under) { const i = plats(x, y); if (i < 0) continue; ut[i] = v; if (!fig[i] || k !== 'utanfor') egen.add(i); }
    if (egen.size) { const tom = ut.map(v => !v); tom.forEach((e, i) => { if (e && intill(j => egen.has(j), i)) ut[i] = 'kol0'; }); }
    for (const [x, y, v] of fram) { const i = plats(x, y); if (i >= 0) ut[i] = v; }
    // vänd: västerut speglad, den som sover ett kvarts varv med huvudet åt höger och den döda med huvudet åt vänster (Björns val f8_kropp)
    const ligger = opt.ligga || opt.dod, F = fargerFor(p, opt.gratt), B = ligger ? Bild(H, W, P) : Bild(W, H, P);
    B.huvud = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, sx = spegel ? W - 1 - x : x, j = opt.dod ? (W - 1 - sx) * H + y : ligger ? sx * H + (H - 1 - y) : y * W + sx;
      if (ut[i]) B.px[j] = opt.dod ? dodFarg(ut[i], F(ut[i])) : F(ut[i]);
      B.huvud[j] = hz[i] ? 1 : 0;
    }
    B.ox = m; B.oy = t;
    return B;
  }
  // den döda kroppen (Björns val f8_kropp, version 2): huden får sin ljushet i de gråa tonerna, skifferns och benets, och kläderna och
  // håret blir ett steg blekare och gråare
  const DOD = { hud: 1.05, ovrigt: [1.08, 0.55], gra: ['skiffer', 'ben'].flatMap(r => [0, 1, 2, 3].map(t => P.i(r, t))) };
  function dodFarg(kt, c) {
    if (c === P.i('kol', 0)) return c;
    const [L, a, b] = P.cols[c].lab;
    if (!/^hud/.test(kt)) return P.near([L * DOD.ovrigt[0], a * DOD.ovrigt[1], b * DOD.ovrigt[1]]);
    return DOD.gra.reduce((x, i) => Math.abs(P.cols[i].lab[0] - L * DOD.hud) < Math.abs(P.cols[x].lab[0] - L * DOD.hud) ? i : x);
  }
  // personens döda kropp på marken: figuren från sidan med slutna ögon, lagd ner, utan redskapet i handen
  const dodKropp = p => kartFigur({ ...p, humor: 'sover', blod: 0, del: { ...p.del, redskap: null }, klader: { ...p.klader, axel: null } }, 'sida', 'sta', 'hanga', { dod: true });
  // figuren på gräset, med två punkters marginal
  function kartBild(p, rikt, ben, arm, opt = {}) {
    const F = kartFigur(p, rikt, ben, arm, opt), M = markBild(F.w + 4, F.h + 4, P, 420, 400);
    for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) { const v = F.px[y * F.w + x]; if (v >= 0) M.satt(x + 2, y + 2, v); }
    return M;
  }
  const duk = (B, skala, etikett) => { const c = document.createElement('canvas'); tillCanvas(B, c, skala); c.setAttribute('aria-label', etikett); c.setAttribute('role', 'img'); return c; };
  // kartfiguren i alla riktningar och lägen, som en tabell (skaparen och mallarnas kort)
  const LAGESKOLUMNER = [
    ['Står', 'sta', 'hanga'], ['Gångsteg 1', 'gang1', 'gang1'], ['Gångsteg 2', 'gang2', 'gang2'], ['Sitter', 'sitta', 'hanga'],
    ['Bär', 'sta', 'bara'], ['Lyfter', 'sta', 'lyfta'], ['Slår', 'sta', 'sla'], ['Framför kroppen', 'sitta', 'framfor'],
  ];
  function lagesTabell(q, opt = {}) {
    const tab = document.createElement('div'); tab.className = 'sk-lagen';
    const huvudrad = document.createElement('div'); huvudrad.className = 'sk-lrad sk-lhuvud';
    huvudrad.innerHTML = '<span></span>' + LAGESKOLUMNER.map(([t]) => `<span>${t}</span>`).join('');
    tab.append(huvudrad);
    for (const r of PR.karta.riktningar) {
      const rad = document.createElement('div'); rad.className = 'sk-lrad';
      rad.insertAdjacentHTML('beforeend', `<span>${r.namn}<small>${r.om}</small></span>`);
      for (const [t, ben, arm] of LAGESKOLUMNER) {
        const f = document.createElement('div');
        if (ben === 'sitta' && r.id === 'bak') { f.className = 'sk-tom'; f.textContent = '–'; }
        else f.append(duk(kartBild(q, r.id, ben, arm, opt), 3, `${r.namn}, ${t}`));
        rad.append(f);
      }
      tab.append(rad);
    }
    const omslag = document.createElement('div'); omslag.className = 'sk-tabell'; omslag.append(tab);
    return omslag;
  }

  // ---------- slump och arv ----------
  const slumpFran = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const valj = (r, a) => a[Math.floor(r() * a.length)];
  const viktat = (r, par) => { const sum = par.reduce((s, [, v]) => s + v, 0); let x = r() * sum; for (const [k, v] of par) { x -= v; if (x < 0) return k; } return par[par.length - 1][0]; };
  const radAv = (r, sort, mall, kon, skon = null) => {
    let a = alternativ(sort, mall, kon).filter(Boolean).filter(id => !DEL[id]?.rovare && !DEL[id]?.bars); // rövarens delar bärs bara av rövarna, och det som bara syns när det bärs slumpas aldrig (steg 10.7.7)
    // skönheten styr de fula delarna (ful i registret, Björn efter 5.2.2.3): de vanliga och vackra får aldrig en ful del, de
    // fula får en ibland och de fulaste ofta
    // de vackra delarna (vacker i registret, Björn 2026-11-08) bärs bara av de vackra
    if (skon !== null) a = a.filter(id => !DEL[id]?.vacker || skon > 0);
    if (skon !== null) { const ful = a.filter(id => DEL[id]?.ful), fin = a.filter(id => !DEL[id]?.ful); a = skon < 0 && ful.length && r() < (skon <= -2 ? 0.6 : 0.3) ? ful : fin.length ? fin : a; }
    return a.length ? valj(r, a) : null;
  };
  function slumpPerson(r, o = {}) {
    const p = neutral('kvinna');
    p.kon = o.kon || (r() < 0.5 ? 'kvinna' : 'man');
    p.alder = o.alder || viktat(r, [['barn', 2], ['ung', 3], ['vuxen', 4], ['gammal', 2]]);
    const m = mallAv(p);
    p.skonhet = viktat(r, [[-2, 1], [-1, 2], [0, 6], [1, 2], [2, 1]]);
    for (const s of ['huvudform', 'ora', 'nasa', 'oga', 'ogonbryn', 'mun', 'frisyr']) p.del[s] = radAv(r, s, m, p.kon, p.skonhet);
    p.del.skagg = m === 'man' && r() < 0.65 ? radAv(r, 'skagg', m, p.kon) : null;
    p.del.huvudbonad = r() < 0.2 ? radAv(r, 'huvudbonad', m, p.kon) : null;
    p.del.smycke = r() < 0.25 ? radAv(r, 'smycke', m, p.kon) : null;
    p.del.arr = r() < 0.15 ? radAv(r, 'arr', m, p.kon) : null;
    p.del.blamarke = r() < 0.06 ? radAv(r, 'blamarke', m, p.kon) : null;
    p.del.redskap = r() < 0.35 ? radAv(r, 'redskap', m, p.kon) : null;
    p.hud = hudSlump(r);
    p.har = viktat(r, PR.farger.har.map((f, i) => [i, f.sallsynt ? 0.6 : 2]));
    p.ogon = Math.floor(r() * PR.farger.oga.length);
    p.humor = viktat(r, [['glad', 2], ['nojd', 3], ['lugn', 4], ['ledsen', 1.5], ['arg', 1], ['radd', 0.5], ['sover', 0.4]]);
    p.forband = r() < 0.06 ? [radAv(r, 'forband', m, p.kon)] : [];
    p.ogonlapp = r() < 0.03; p.sjuk = r() < 0.08; p.kyla = r() < 0.1; p.blod = r() < 0.05;
    p.klader = { rock: r() < 0.55 ? viktat(r, [['harskinn', 3], ['vargskinn', 1]]) : null, skor: r() < 0.5, balte: r() < 0.35, axelrem: false, ryggsack: false, krokar: 0 };
    return p;
  }
  // arvet (Porträttens byggsätt): varje del och färg från mamman eller pappan med lika stor chans, en gång på tio en
  // annan rad. Frisyren ärvs inte: barnet får en bland barnmallens, och en bland den vuxna mallens när det blir ungt
  function barnAv(a, b, r) {
    const c = neutral('barn'), fran = (x, y) => r() < 0.5 ? x : y;
    c.kon = r() < 0.5 ? 'kvinna' : 'man';
    for (const s of ['huvudform', 'ora', 'nasa', 'oga', 'ogonbryn', 'mun']) c.del[s] = r() < 0.1 ? radAv(r, s, 'barn', c.kon) : fran(a.del[s], b.del[s]);
    const far = a.kon === 'man' ? a : b.kon === 'man' ? b : null;
    c.anlag = { skagg: far && far.del.skagg && r() >= 0.1 ? far.del.skagg : radAv(r, 'skagg', 'man', 'man') };
    c.hud = r() < 0.1 ? hudSlump(r) : fran(a.hud, b.hud);
    c.har = r() < 0.1 ? Math.floor(r() * PR.farger.har.length) : fran(a.har, b.har);
    c.ogon = r() < 0.1 ? Math.floor(r() * PR.farger.oga.length) : fran(a.ogon, b.ogon);
    c.del.frisyr = radAv(r, 'frisyr', 'barn', c.kon);
    c.anlag.frisyr = radAv(r, 'frisyr', c.kon, c.kon);
    c.humor = viktat(r, [['glad', 3], ['nojd', 3], ['lugn', 3], ['ledsen', 1]]);
    return c;
  }
  const somUng = c => { const u = JSON.parse(JSON.stringify(c)); u.alder = 'ung'; u.del.frisyr = c.anlag.frisyr; if (u.kon === 'man') u.del.skagg = c.anlag.skagg; return u; };

  // ---------- skaparen ----------
  let p = lagra.las('skapare-person') || slumpPerson(slumpFran(7), { alder: 'vuxen' });
  const ny = neutral('kvinna');
  p = { ...ny, ...p, del: { ...ny.del, ...(p.del || {}) }, klader: { ...ny.klader, ...(p.klader || {}) }, lagen: {}, lager: null, rynkor: null };
  let gratt = false, gangRikt = 'fram', spelar = !matchMedia('(prefers-reduced-motion: reduce)').matches, gangSteg = 0, gangTimer = null;
  const andrat = () => { lagra.skriv('skapare-person', p); ritaSkaparen(); };

  const GRUPPER = [
    ['Mallen och färgerna', ['mall', 'hud', 'har', 'ogon']],
    ['Ansiktet', ['huvudform', 'ora', 'nasa', 'oga', 'ogonbryn', 'mun']],
    ['Håret och huvudet', ['frisyr', 'skagg', 'huvudbonad', 'smycke']],
  ];
  const STEGNAMN = { mall: 'Mall', hud: 'Hudton', har: 'Hårfärg', ogon: 'Ögonfärg' };
  function stegText(k) {
    if (k === 'mall') { const L = ['kvinna', 'man', 'barn']; return [MALL[mallAv(p)].namn, L.indexOf(mallAv(p)) + 1, 3]; }
    if (k === 'hud' || k === 'har' || k === 'ogon') { const lista = PR.farger[k === 'ogon' ? 'oga' : k]; const namn = k === 'har' && ALDER[p.alder].grattHar && mallAv(p) !== 'barn' ? lista[p[k]].namn + ' (grått nu)' : lista[p[k]].namn; return [namn, p[k] + 1, lista.length]; }
    const lista = alternativ(k, mallAv(p), p.kon), id = effektiva(p)[k], i = lista.indexOf(id ?? null);
    return [id ? DEL[id].namn : SORT[k].valfri, i + 1, lista.length];
  }
  function stega(k, d) {
    if (k === 'mall') {
      const L = ['kvinna', 'man', 'barn'], m = L[(L.indexOf(mallAv(p)) + d + 3) % 3];
      if (m === 'barn') p.alder = 'barn'; else { p.kon = m; if (p.alder === 'barn') p.alder = 'ung'; }
    } else if (k === 'hud' || k === 'har' || k === 'ogon') { const n = PR.farger[k === 'ogon' ? 'oga' : k].length; p[k] = (p[k] + d + n) % n; }
    else { const lista = alternativ(k, mallAv(p), p.kon), i = lista.indexOf(effektiva(p)[k] ?? null); p.del[k] = lista[(i + d + lista.length) % lista.length]; }
    andrat();
  }
  const stegRad = (k, namn) => `<div class="sk-steg"><span class="sk-namn">${namn}</span><button type="button" data-steg="${k}" data-d="-1" aria-label="Föregående: ${namn}">‹</button><output id="sk-ut-${k}" aria-live="polite"></output><button type="button" data-steg="${k}" data-d="1" aria-label="Nästa: ${namn}">›</button></div>`;
  const chips = (k, namn, lista) => `<div class="sk-rad"><span class="sk-namn">${namn}</span><div class="sk-chips" role="group" aria-label="${namn}">${lista.map(([v, t]) => `<button type="button" data-chip="${k}" data-v="${v}">${t}</button>`).join('')}</div></div>`;
  function byggValjare() {
    let html = '';
    for (const [rubrik, nycklar] of GRUPPER) html += `<div class="sk-grupp"><h3>${rubrik}</h3>${nycklar.map(k => stegRad(k, STEGNAMN[k] || SORT[k].en)).join('')}</div>`;
    html += `<div class="sk-grupp"><h3>Läget</h3>
      ${chips('humor', 'Humör', PR.humor.map(h => [h.id, h.namn]))}
      ${chips('kon', 'Kön', [['kvinna', 'Kvinna'], ['man', 'Man']])}
      ${chips('alder', 'Ålder', PR.aldrar.map(a => [a.id, a.namn]))}
      ${chips('skonhet', 'Skönhet', PR.skonhet.map(s => [s.niva, s.namn]))}</div>`;
    html += `<div class="sk-grupp"><h3>Skador och kropp</h3>${stegRad('arr', 'Ärr')}${stegRad('blamarke', 'Blåmärke')}
      ${chips('forband', 'Förband', delarAv('forband').map(d => [d.id, d.namn]))}
      ${chips('flagga', 'Kroppen', [['ogonlapp', 'Ögonlapp'], ['sjuk', 'Sjuk'], ['kyla', 'Kyla'], ['blod', 'Blod']])}</div>`;
    html += `<div class="sk-grupp"><h3>Kläder och redskap</h3>
      ${chips('rock', 'Rock', [['', 'Ingen'], ...DEL['plagg-rock'].material.map(m => [m, MATERIAL[m].namn])])}
      ${chips('plagg', 'Mer', [['skor', 'Skor'], ['balte', 'Bälte'], ['axelrem', 'Axelrem'], ['ryggsack', 'Ryggsäck']])}
      ${stegRad('redskap', 'Redskap')}</div>`;
    $('#sk-val').innerHTML = html;
  }
  function visaValjare() {
    for (const k of ['mall', 'hud', 'har', 'ogon', ...VALJ]) {
      const ut = $('#sk-ut-' + k); if (!ut) continue;
      const [namn, i, n] = stegText(k);
      ut.innerHTML = `${namn} <small>${i}/${n}</small>`;
    }
    document.querySelectorAll('#sk-val [data-chip]').forEach(b => {
      const k = b.dataset.chip, v = b.dataset.v;
      const pa = k === 'kon' ? p.kon === v : k === 'humor' ? p.humor === v : k === 'alder' ? p.alder === v : k === 'skonhet' ? String(p.skonhet) === v : k === 'forband' ? p.forband.includes(v)
        : k === 'flagga' ? !!p[v] : k === 'rock' ? (p.klader.rock || '') === v : k === 'plagg' ? !!p.klader[v] : false;
      b.setAttribute('aria-pressed', String(pa));
    });
  }
  function chip(k, v) {
    if (k === 'kon') p.kon = v;
    if (k === 'humor') p.humor = v;
    if (k === 'alder') p.alder = v;
    if (k === 'skonhet') p.skonhet = +v;
    if (k === 'forband') p.forband = p.forband.includes(v) ? p.forband.filter(x => x !== v) : [...p.forband, v];
    if (k === 'flagga') p[v] = !p[v];
    if (k === 'rock') p.klader.rock = v || null;
    if (k === 'plagg') p.klader[v] = !p.klader[v];
    andrat();
  }
  function ritaSkaparen() {
    visaValjare();
    const por = $('#sk-portratt'), fig = $('#sk-figur');
    tillCanvas(portratt(p, { gratt }), por, 4);
    tillCanvas(kartBild(p, 'fram', 'sta', 'hanga', { gratt }), fig, 8);
    $('#sk-text').textContent = beskriv(p);
    // alla lägen
    const tab = $('#sk-lagen'); tab.textContent = ''; tab.append(lagesTabell(p, { gratt }));
    const lig = $('#sk-ligga'); lig.textContent = '';
    for (const [t, o] of [['Ligger', {}], ['Ligger under fällen', { tacke: true }]]) {
      const f = document.createElement('figure'); f.append(duk(kartBild(p, 'fram', 'sta', 'hanga', { gratt, ligga: true, slutna: true, ...o }), 3, t));
      f.insertAdjacentHTML('beforeend', `<figcaption>${t}</figcaption>`); lig.append(f);
    }
    ritaGang();
  }
  // gången i rörelse: gångsteg 1, stå, gångsteg 2, stå
  const GANG = [['gang1', 'gang1'], ['sta', 'hanga'], ['gang2', 'gang2'], ['sta', 'hanga']];
  function ritaGang() {
    const [ben, arm] = GANG[gangSteg % 4];
    tillCanvas(kartBild(p, gangRikt, ben, arm, { gratt }), $('#sk-gang'), 6);
    document.querySelectorAll('[data-gangrikt]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.gangrikt === gangRikt)));
    $('#sk-spela').textContent = spelar ? 'Stanna' : 'Gå';
    $('#sk-spela').setAttribute('aria-pressed', String(spelar));
  }
  function spela() { clearInterval(gangTimer); if (spelar) gangTimer = setInterval(() => { gangSteg++; ritaGang(); }, 260); }
  function beskriv(q) {
    const del = effektiva(q), m = MALL[mallAv(q)];
    const delar = ['huvudform', 'frisyr', 'skagg', 'huvudbonad'].filter(s => del[s]).map(s => `${SORT[s].en.toLowerCase()}: ${DEL[del[s]].namn.toLowerCase()}`);
    return `${m.namn}, ${ALDER[q.alder].namn.toLowerCase()}, ${HUMOR[q.humor].namn.toLowerCase()}. ${delar.join(', ')}. Hud ${PR.farger.hud[q.hud].namn.toLowerCase()}, hår ${PR.farger.har[q.har].namn.toLowerCase()}, ögon ${PR.farger.oga[q.ogon].namn.toLowerCase()}.`;
  }

  // föräldrarna och fem barn; tjugo bybor
  let foraldraFro = 11, barnFro = 21, byFro = 31, somUnga = false;
  let foraldrar = [slumpPerson(slumpFran(foraldraFro), { kon: 'kvinna', alder: 'vuxen' }), slumpPerson(slumpFran(foraldraFro + 1), { kon: 'man', alder: 'vuxen' })];
  const kopia = q => JSON.parse(JSON.stringify(q));
  function personKnapp(q, etikett, skala = 2) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sk-person';
    b.append(duk(portratt(q, { gratt }), skala, etikett)); b.title = 'Visa i skaparen';
    b.addEventListener('click', () => { p = { ...kopia(q), lagen: {}, lager: null, rynkor: null }; andrat(); $('#skapare').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
    return b;
  }
  function ritaFamilj() {
    ['#sk-mor', '#sk-far'].forEach((s, i) => { const e = $(s); e.textContent = ''; e.append(personKnapp(foraldrar[i], i ? 'Förälder 2' : 'Förälder 1')); });
    const r = slumpFran(barnFro), lista = $('#sk-barn'); lista.textContent = '';
    for (let i = 0; i < 5; i++) { const c = barnAv(foraldrar[0], foraldrar[1], r); lista.append(personKnapp(somUnga ? somUng(c) : c, 'Barn ' + (i + 1))); }
    $('#sk-somunga').setAttribute('aria-pressed', String(somUnga));
  }
  function ritaByn() {
    const r = slumpFran(byFro), lista = $('#sk-byn'); lista.textContent = '';
    for (let i = 0; i < 20; i++) lista.append(personKnapp(slumpPerson(r), 'Bybo ' + (i + 1), 1));
  }

  // ---------- databasen: Björns svar (samlingen val) och de sparade kombinationerna ----------
  let DBS = null; const SVARDEL = {}; let KOMBOS = [];
  async function anslut() {
    const st = [$('#gr-status'), $('#sk-sparstatus')].filter(Boolean);
    st.forEach(e => { e.textContent = 'Ansluter till sidans databas …'; });
    try { DBS = await window.claude?.use?.('db'); } catch (e) { DBS = null; }
    if (!DBS) { st.forEach(e => { e.textContent = 'Svaren och kombinationerna går bara att spara när sidan är öppen i Claude och du är inloggad.'; }); visaGranskning(); visaKombos(); return; }
    if ($('#gr-status')) $('#gr-status').textContent = 'Ditt svar sparas direkt.'; $('#sk-sparstatus').textContent = '';
    DBS.collection('val').onSnapshot(snap => {
      for (const k of Object.keys(SVARDEL)) delete SVARDEL[k];
      snap.docs.forEach(d => { if (d.exists && d.id.startsWith('del-')) SVARDEL[d.id.slice(4)] = d.data(); });
      visaGranskning();
    }, () => { $('#sk-sparstatus').textContent = 'Kontakten med databasen bröts. Ladda om sidan.'; });
    DBS.collection('kombinationer').onSnapshot(snap => {
      KOMBOS = snap.docs.filter(d => d.exists).map(d => ({ id: d.id, ...d.data() })).sort((a, b) => String(b.nar).localeCompare(String(a.nar)));
      visaKombos();
    }, () => { $('#sk-sparstatus').textContent = 'Kontakten med databasen bröts. Ladda om sidan.'; });
    visaGranskning(); visaKombos();
  }
  async function sparaKombo() {
    const ta = $('#sk-kommentar'), st = $('#sk-sparstatus');
    if (!DBS) { st.textContent = 'Det går bara att spara när sidan är öppen i Claude och du är inloggad.'; return; }
    const person = kopia({ ...p, lagen: undefined, lager: undefined, rynkor: undefined });
    try { await DBS.collection('kombinationer').add({ person, kommentar: ta.value.trim(), text: beskriv(p), nar: new Date().toISOString() }); ta.value = ''; st.textContent = 'Sparat.'; }
    catch (e) { st.textContent = 'Kunde inte spara. Har du rätt att ändra sidan?'; }
  }
  function visaKombos() {
    const lista = $('#sk-sparade'); lista.textContent = '';
    if (!KOMBOS.length) { lista.innerHTML = '<p class="not">Inga sparade kombinationer än.</p>'; return; }
    for (const k of KOMBOS.slice(0, 12)) {
      const f = document.createElement('div'); f.className = 'sk-kombo';
      const n0 = neutral('kvinna'), q = { ...n0, ...k.person, del: { ...n0.del, ...(k.person?.del || {}) }, klader: { ...n0.klader, ...(k.person?.klader || {}) }, lagen: {}, lager: null, rynkor: null };
      f.append(personKnapp(q, 'Sparad kombination', 1));
      const t = document.createElement('p'); t.innerHTML = `<b>${new Date(k.nar).toLocaleDateString('sv-SE')}</b>`; t.append(document.createTextNode(k.kommentar || k.text || ''));
      f.append(t); lista.append(f);
    }
  }

  // ---------- granskningsläget ----------
  // ett kort per del, i registrets ordning (den ordning delarna ritas): mallarna, ansiktet, färgerna, håret och resten
  const KORT = [];
  for (const s of PR.sorter) {
    if (s.rader === 'mallar') PR.mallar.forEach(m => KORT.push({ id: 'mall-' + m.id, sort: s, rad: m, namn: m.namn, ritad: m.ritad || 0, mallar: [m.id] }));
    else if (s.rader?.startsWith('farger.')) { const k = s.rader.split('.')[1]; PR.farger[k].forEach((f, i) => KORT.push({ id: 'farg-' + k + '-' + f.id, sort: s, rad: f, i, namn: f.namn, ritad: f.ritad || 0 })); }
    else delarAv(s.id).forEach(d => KORT.push({ id: d.id, sort: s, rad: d, namn: d.namn, ritad: d.ritad || 0 }));
  }
  // fas 5:s bilder i förväg (steg 5.2.4): en sort per slag, ett kort per bild; kortens id är sak-<id>
  for (const s of BILDER.sorter) { const so = { ...s, bild: true }; BILDER.bilder.filter(b => b.sort === s.id).forEach(b => KORT.push({ id: 'sak-' + b.id, sort: so, rad: b, namn: b.namn, ritad: b.ritad || 0 })); }
  // Claudes förslag (se FORSLAG_PA): ett kort per förslag med förslaget bredvid hur det ser ut nu. ritad räknas upp när förslaget görs om.
  const FORSLAG_SORT = { id: 'forslag', namn: 'Claudes förslag', en: 'Förslag', steg: '5.2.2', forslag: true };
  const medForslag = (id, f) => { FORSLAG_PA.add(id); try { return f(); } finally { FORSLAG_PA.delete(id); } };
  const FORSLAG = [
  ];
  for (const f of FORSLAG) KORT.push({ id: 'forslag-' + f.id, sort: FORSLAG_SORT, rad: f, namn: f.namn, ritad: f.ritad });
  KORT.forEach((k, i) => {
    k.forebild = !k.sort.forslag && (i === 0 || KORT[i - 1].sort.id !== k.sort.id);
    if (k.sort.bild || k.sort.forslag) { k.vem = []; return; }
    if (k.mallar) { k.vem = k.mallar.map(m => ({ mall: m, kon: m === 'man' ? 'man' : 'kvinna' })); return; }
    const t = k.rad.sort ? konAv(k.rad) : 'bada', barn = k.rad.sort ? barnOk(k.rad) : true;
    k.kon = k.rad.sort ? t : null; k.barn = barn;
    k.vem = [...(t === 'bada' ? ['kvinna', 'man'] : [t]).map(m => ({ mall: m, kon: m })), ...(barn ? [{ mall: 'barn', kon: t === 'man' ? 'man' : 'kvinna' }] : [])];
  });
  // granskningen visar bara de nya delarna (ny: true i portratt.json) som Björn inte godkänt än; de godkända ligger i skaparen
  const GKORT = KORT.filter(k => k.ritad > 0 && k.rad?.ny);
  let grFilter = lagra.las('granskning-filter') || 'obesvarade', grId = lagra.las('granskning-kort') || GKORT[0]?.id, grVantar = null;
  const svarFor = k => { const s = SVARDEL[k.id]; return s && (s.ritad ?? 0) === k.ritad ? s : null; };
  const lage = k => { const s = svarFor(k); return !s ? 'obesvarad' : s.svar === 'ja' || s.svar === 'nej' ? s.svar : 'kommentar'; };
  const synlig = k => grFilter === 'alla' || lage(k) === 'obesvarad' || k.id === grId;
  function granskPerson(k, mall, kon = mall === 'man' ? 'man' : 'kvinna') {
    const q = neutral(mall); q.kon = kon;
    // delarna kortet visas med; ett smycke kan ha egna efter sin plats (örhängen med kort hår så att öronen syns, 5.2.2.4)
    const med = { ...(k.sort.granskaMed || {}), ...(k.rad.plats && k.sort.granskaMedPlats?.[k.rad.plats] || {}) };
    for (const [s, id] of Object.entries(med)) if (DEL[id] && passar(DEL[id], mall, kon)) q.del[s] = id;
    switch (k.sort.id) {
      case 'mall': break;
      case 'hudton': q.hud = k.i; break;
      case 'harfarg': q.har = k.i; break;
      case 'ogonfarg': q.ogon = k.i; break;
      case 'skonhet': q.lager = [k.rad.id]; if (k.rad.id === 'skon-tander') q.humor = 'glad'; break;
      case 'rynkor': q.rynkor = k.rad.steg; q.alder = 'vuxen'; break;
      case 'forband': q.forband = [k.rad.id]; break;
      case 'ogonlapp': q.ogonlapp = true; break;
      case 'klader': q.klader = { rock: k.rad.plagg === 'rock' ? k.rad.material[0] : null, skor: k.rad.plagg === 'skor', balte: k.rad.plagg === 'balte', axelrem: k.rad.plagg === 'axelrem', ryggsack: k.rad.plagg === 'ryggsack', krokar: k.rad.plagg === 'balte' ? 2 : 0 }; break;
      default: q.del[k.sort.id] = k.rad.id;
    }
    return q;
  }
  function bildRad(rubrik, bilder) {
    const g = document.createElement('div'); g.className = 'gr-mall';
    g.insertAdjacentHTML('beforeend', `<b>${rubrik}</b>`);
    const r = document.createElement('div'); r.className = 'gr-rad';
    for (const [B, skala, text] of bilder) { const f = document.createElement('figure'); f.append(duk(B, skala, text)); f.insertAdjacentHTML('beforeend', `<figcaption>${text}</figcaption>`); r.append(f); }
    g.append(r); return g;
  }
  // ---------- fas 5:s bilder (steg 5.2.4): sakens kartbild i sitt sammanhang, som den syns i spelet ----------
  // tecknen är porträttens fasta färger (jord2, kol0 …); kontur och skuggning ritas i bilden, skuggan på marken av programmet
  const tonAv = ch => { const t = PR.tecken[ch]; return t && /\d$/.test(t) ? P.i(t.slice(0, -1), +t.slice(-1)) : -1; };
  function sakBild(id, data = BILDFILER[id]) {
    if (!data?.rader) return null;
    const w = Math.max(...data.rader.map(r => r.length)), h = data.rader.length, B = Bild(w, h, P);
    data.rader.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') B.satt(x, y, tonAv(ch)); }));
    return B;
  }
  // spelets bild av saken nu (GAMLA, ur src/ikoner.ts via bildstil/gamla.ts; körs när nya rader läggs till, de godkända tas bort ur gamla.json), med varje färg till närmaste i paletten
  function gammalBild(id) {
    const g = GAMLA[id]; if (!g) return null;
    const w = Math.max(...g.rader.map(r => r.length)), h = g.rader.length, B = Bild(w, h, P), f = {};
    for (const [k, v] of Object.entries(g.pal)) f[k] = P.av(v);
    g.rader.forEach((r, y) => [...r].forEach((ch, x) => { if (f[ch] !== undefined) B.satt(x, y, f[ch]); }));
    return B;
  }
  // klistrar in en bild; med skugga faller den snett nedåt till höger på marken (guiden)
  function klistra(M, S, x0, y0, skugga = true) {
    if (!S) return;
    if (skugga) for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) if (S.px[y * S.w + x] >= 0 && !(S.px[(y + 1) * S.w + x + 1] >= 0 && x + 1 < S.w && y + 1 < S.h)) M.morka(x0 + x + 1, y0 + y + 1);
    for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { const v = S.px[y * S.w + x]; if (v >= 0) M.satt(x0 + x, y0 + y, v); }
  }
  // en ruta (16 × 16) markeras med ljusa hörn, så att storleken mot rutan syns
  function rutHorn(M, x0, y0) { for (const [a, b] of [[0, 0], [15, 0], [0, 15], [15, 15]]) M.satt(x0 + a, y0 + b, P.i('ben', 2)); }
  // symbolerna (steg 5.2.4.2): panelens och textens symboler, 16 × 16 punkter både i panelen och i textraderna (Björn efter
  // version 91 av bildstilen). De visas på panelens mörka och ljusa bakgrund och bredvid de symboler Björn redan valt
  const SYM_REF = ['s_mat', 'a_vatten', 'l_fara', 'handslag', 'silver', 'i_stark', 'm_torka', 'r_fiende'];
  const arSymbol = id => !!BILDER.sorter.find(s => s.id === BILDER.bilder.find(b => b.id === id)?.sort)?.symbol;
  const fylld = (w, h, ramp, ton) => { const M = Bild(w, h, P); for (let i = 0; i < M.px.length; i++) M.px[i] = P.i(ramp, ton); return M; };
  function symbolRad(lista, bg = ['kol', 1]) {
    const M = fylld(lista.length * 20 + 4, 24, ...bg); lista.forEach((S, i) => klistra(M, S, 4 + i * 20 + ((16 - S.w) >> 1), 4 + ((16 - S.h) >> 1), false)); return M;
  }
  const refSymboler = () => SYM_REF.filter(k => IKONER.PIX[k]).map(k => { const r = IKONER.PIX[k], B = Bild(r[0].length, r.length, P); ritaIkon(B, k, 0, 0); return B; });
  function symbolSammanhang(id, S) {
    const ut = [];
    ut.push(['I panelen (mörk bakgrund)', symbolRad([S]), 4]);
    ut.push(['På ljus bakgrund', symbolRad([S], ['ben', 2]), 4]);
    ut.push(['Bredvid symbolerna Björn redan valt', symbolRad([...refSymboler().slice(0, 4), S]), 3]);
    const rad = BILDER.bilder.find(b => b.id === id), andra = BILDER.bilder.filter(b => b.id !== id && arSymbol(b.id) && BILDFILER[b.id]?.rader).slice(0, 6).map(b => sakBild(b.id));
    if (andra.length) ut.push(['Bredvid de andra nya symbolerna', symbolRad([...andra, S]), 3]);
    return ut;
  }
  // stationerna och lägerelden (steg 5.2.4.3): på marken med rutorna markerade nertill, med stenringen under när raden har
  // ett lager under (under), och bredvid en stående människa
  const arStation = id => !!BILDER.sorter.find(s => s.id === BILDER.bilder.find(b => b.id === id)?.sort)?.station;
  function stationSammanhang(id, S) {
    const rad = BILDER.bilder.find(b => b.id === id), U = rad?.under && BILDFILER[rad.under] ? sakBild(rad.under) : null, ut = [];
    // möblerna står på trägolvet (inne), golven läggs bredvid sig själva (monster)
    const golv = rad?.inne && BILDFILER.golv_tra ? sakBild('golv_tra') : null;
    if (rad?.monster) { const M = markBild(56, 40, P, 400, 420); for (let x = 4; x < 52; x += 16) for (let y = 4; y < 36; y += 16) klistra(M, S, x, y); ut.push(['Lagt bredvid sig självt, tre × två rutor', M, 4]); return ut; }
    const pa = (lager, titel) => {
      const W = Math.max(...lager.map(B => B.w)), H = Math.max(...lager.map(B => B.h)), M = markBild(W + 8, H + 8, P, 400, 420);
      if (golv) for (let x = 0; x < W + 8; x += 16) for (let y = 0; y < H + 8; y += 16) klistra(M, golv, x, y);
      for (let tx = 0; tx * 16 < W; tx++) for (let ty = 0; (ty + 1) * 16 <= H; ty++) rutHorn(M, 4 + tx * 16, 4 + H - 16 * (ty + 1));
      lager.forEach((B, i) => klistra(M, B, 4 + ((W - B.w) >> 1), 4 + H - B.h, i === lager.length - 1));
      ut.push([titel, M, 4]);
    };
    const un = BILDER.bilder.find(b => b.id === rad?.under)?.namn?.toLowerCase();
    if (U) { pa([U, S], rad.under === 'lagereld_ring' ? 'Med stenring' : 'På ' + un); pa([S], rad.under === 'lagereld_ring' ? 'Utan stenring' : 'Ensam'); } else pa([S], golv ? 'På trägolvet' : 'På marken');
    if (rad?.medManniska) {
      const q = neutral('man'), F = kartFigur(q, 'fram', 'sta', 'hanga'), lag = U ? [U, S] : [S], SW = Math.max(...lag.map(B => B.w)), SH = Math.max(...lag.map(B => B.h));
      const W = F.w + SW + 14, H = Math.max(F.h, SH) + 8, M = markBild(W, H, P, 410, 430);
      klistra(M, F, 4, H - F.h - 3); lag.forEach(B => klistra(M, B, F.w + 8 + ((SW - B.w) >> 1), H - B.h - 4)); ut.push(['Bredvid en människa', M, 3]);
    }
    return ut;
  }
  function sakSammanhang(id, data) {
    const S = sakBild(id, data); if (!S) return [];
    if (arSymbol(id)) return symbolSammanhang(id, S);
    if (arStation(id)) return stationSammanhang(id, S);
    const ut = [];
    // ensam på marken, mitt i en ruta
    { const n = Math.max(16, S.w + 4, S.h + 4), M = markBild(n + 8, n + 8, P, 400, 420); rutHorn(M, 4 + ((n - 16) >> 1), 4 + ((n - 16) >> 1)); klistra(M, S, 4 + ((n - S.w) >> 1), 4 + ((n - S.h) >> 1)); ut.push(['Ensam på marken (hörnen visar en ruta)', M, 4]); }
    // högen: en till fyra, efter hur full den är; det som bara läggs ett och ett på en ruta (redskapen och kläderna, stack 1
    // i spelet) får ingen hög (Björn: de kan bara stackas en och en)
    const forsk = [[0, 0], [Math.max(2, S.w >> 1), -1], [-1, Math.max(2, S.h >> 1)], [Math.max(2, S.w >> 1) - 1, Math.max(2, S.h >> 1) + 1]];
    const rad = BILDER.bilder.find(b => b.id === id), ensam = rad?.ensam || BILDER.sorter.find(s => s.id === rad?.sort)?.ensam;
    if (!ensam) for (let n = 1; n <= 4; n++) {
      const W = Math.max(20, S.w + (S.w >> 1) + 8), H = Math.max(20, S.h + (S.h >> 1) + 9), M = markBild(W, H, P, 430, 410);
      const bx = (W - S.w - (S.w >> 1)) >> 1, by = (H - S.h - (S.h >> 1)) >> 1;
      forsk.slice(0, n).sort((a, b) => a[1] - b[1]).forEach(([dx, dy]) => klistra(M, S, bx + dx, by + dy + 1));
      ut.push([`Högen, ${['en', 'två', 'tre', 'fyra'][n - 1]}`, M, 4]);
    }
    // i stationen: på slöjdbänken
    { const M = markBild(40, 38, P, 380, 400); ritaSlojdbank(M, 4, 4, P, true); klistra(M, S, 27 - (S.w >> 1), Math.max(2, 21 - S.h), true); ut.push(['På slöjdbänken', M, 4]); }
    // när den bärs: framför kroppen, i kartfigurens storlek
    { const q = neutral('man'), F = kartFigur(q, 'fram', 'sta', 'bara'), W = Math.max(F.w, S.w) + 8, H = F.h + Math.max(0, S.h - 8) + 8, M = markBild(W, H, P, 420, 400);
      const fx = (W - F.w) >> 1, fy = H - F.h - 3; klistra(M, F, fx, fy, false); klistra(M, S, fx + 7 - (S.w >> 1), fy + 12 - (S.h >> 1), false); ut.push(['Bärs', M, 4]); }
    // bredvid en stående människa, så att storleken kan jämföras (medManniska på raden; Björn efter version 90 av bildstilen)
    if (BILDER.bilder.find(b => b.id === id)?.medManniska) {
      const q = neutral('man'), F = kartFigur(q, 'fram', 'sta', 'hanga'), W = F.w + S.w + 14, H = Math.max(F.h, S.h) + 8, M = markBild(W, H, P, 410, 430);
      klistra(M, F, 4, H - F.h - 3); klistra(M, S, F.w + 8, H - S.h - 4); ut.push(['Bredvid en människa', M, 4]);
    }
    return ut;
  }
  function sakBilder(k) {
    const ut = document.createElement('div'), data = BILDFILER[k.rad.id]; ut.className = 'gr-bilder';
    ut.append(bildRad('Som i spelet', sakSammanhang(k.rad.id).map(([t, B, s]) => [B, s, t])));
    const stor = [[sakBild(k.rad.id), 10, 'Nu, tio gånger större']];
    if (data?.forra) stor.push([sakBild(k.rad.id, data.forra), 10, 'Förra versionen']);
    const g = gammalBild(k.rad.id);
    if (g) stor.push([g, 10, `I spelet i dag (${g.w} × ${g.h} punkter), som den nya ritas om efter`]);
    ut.append(bildRad('Nu bredvid ' + (data?.forra ? 'förra versionen och ' : '') + 'bilden i spelet i dag', stor));
    if (data?.forra) ut.append(bildRad('Förra versionen som i spelet', sakSammanhang(k.rad.id, data.forra).map(([t, B, s]) => [B, s, t])));
    // det tillagade bredvid det otillagade, eller en annan referens (bredvid på raden; Björn efter version 90 av bildstilen)
    const ref = k.rad.bredvid && BILDER.bilder.find(b => b.id === k.rad.bredvid);
    if (ref && BILDFILER[ref.id]) {
      const M = markBild(Math.max(ref.w, k.rad.w) * 2 + 16, Math.max(ref.h, k.rad.h) + 10, P, 400, 420);
      klistra(M, sakBild(ref.id), 4, 5); klistra(M, sakBild(k.rad.id), Math.max(ref.w, k.rad.w) + 10, 5);
      ut.append(bildRad(`Bredvid ${ref.namn.toLowerCase()} (till vänster) som jämförelse`, [[M, 6, `${ref.namn} och ${k.rad.namn.toLowerCase()}`], [sakBild(ref.id), 10, ref.namn + ', tio gånger större'], [sakBild(k.rad.id), 10, k.rad.namn + ', tio gånger större']]));
    }
    // alla varianter av plagget: samma form, en palett per material (variantAv på raden; Björn efter version 92 av bildstilen)
    const grund = k.rad.variantAv || (BILDER.bilder.some(b => b.variantAv === k.rad.id) ? k.rad.id : null);
    if (grund) {
      const alla = BILDER.bilder.filter(b => (b.id === grund || b.variantAv === grund) && BILDFILER[b.id]);
      ut.append(bildRad('Alla varianter av plagget: samma form, olika material', alla.map(b => [sakBild(b.id), 10, b.namn])));
    }
    return ut;
  }
  function granskBilder(k) {
    if (k.sort.bild) return sakBilder(k);
    if (k.sort.forslag) {
      const ut = document.createElement('div'); ut.className = 'gr-bilder';
      const forslag = medForslag(k.rad.id, () => k.rad.bilder()), nu = k.rad.bilder();
      ut.append(bildRad('Förslaget', forslag.flatMap(([t, rad]) => rad.map(([B, sk, tt]) => [B, sk, rad.length > 1 ? t + ', ' + tt.toLowerCase() : t]))));
      ut.append(bildRad('Som det ser ut nu', nu.flatMap(([t, rad]) => rad.map(([B, sk, tt]) => [B, sk, rad.length > 1 ? t + ', ' + tt.toLowerCase() : t]))));
      return ut;
    }
    const ut = document.createElement('div'); ut.className = 'gr-bilder';
    const lagen = k.sort.lagen ? LAGEN[k.sort.lagen] : null;
    if (k.sort.id === 'mall') {
      const q = granskPerson(k, k.rad.id);
      ut.append(bildRad('I porträttet', [[portratt(q, { bara: 'mall' }), 2, 'Mallen ensam, med den runda huvudformen'], [portratt(q, { bara: 'mall', zoner: true }), 2, 'Fästpunkterna och zonerna'], [portratt(q), 2, 'Med det neutrala ansiktet']]));
      const z = document.createElement('p'); z.className = 'not';
      z.textContent = 'Zonerna: skallen gul, luggen grön, sidorna mörkgröna, öronen röda, ögonen blå och munnens ruta orange. De ljusa korsen är fästpunkterna: ögonen, ögonbrynen, näsan, munnen, öronen, håret och huvudbonaden (överst), skägget, halsbandet och redskapet.';
      ut.append(z);
      const g = document.createElement('div'); g.className = 'gr-mall'; g.insertAdjacentHTML('beforeend', '<b>På kartan: kroppen utan delar, i alla riktningar och lägen</b>');
      g.append(lagesTabell(granskPerson(k, k.rad.id), { bara: 'mall' }));
      ut.append(g);
      ut.append(bildRad('Liggande', [[kartBild(q, 'fram', 'sta', 'hanga', { ligga: true, slutna: true, bara: 'mall' }), 3, 'Ligger'], [kartBild(q, 'fram', 'sta', 'hanga', { ligga: true, slutna: true, tacke: true, bara: 'mall' }), 3, 'Ligger under fällen']]));
      return ut;
    }
    // den förra ritningen (Björn efter 5.2.2.7: den gamla versionen ska alltid stå bredvid, så att det syns vad som ändrats)
    const forra = DELAR[k.id]?.forra || null;
    const medForra = f => { const nu = DELAR[k.id]; DELAR[k.id] = { ...nu, ...forra, man: forra.man, barn: forra.barn }; try { return f(); } finally { DELAR[k.id] = nu; } };
    const vemNamn = v => v.mall === 'barn' && k.kon && k.kon !== 'bada' ? (v.kon === 'man' ? 'Barn (pojke)' : 'Barn (flicka)') : MALL[v.mall].namn;
    for (const v of k.vem) {
      const mall = v.mall, bilder = [];
      if (lagen) for (const l of lagen) {
        const q = granskPerson(k, mall, v.kon);
        q.lagen[k.sort.id] = l.id;
        if (k.sort.id === 'mun') { const h = PR.humor.find(x => x.mun === l.id); if (h) q.humor = h.id; }
        bilder.push([portratt(q), 2, l.namn]);
      }
      else {
        bilder.push([portratt(granskPerson(k, mall, v.kon)), 2, forra ? 'Nu' : vemNamn(v)]);
        if (forra) bilder.push([medForra(() => portratt(granskPerson(k, mall, v.kon))), 2, 'Förra versionen']);
      }
      ut.append(bildRad(lagen ? vemNamn(v) + ': ' + (k.sort.id === 'mun' ? 'munnen i sina sex lägen, med ögonen och ögonbrynen i samma humör' : 'i alla fyra lägen') : vemNamn(v), bilder));
      // en del i flera lägen: den förra versionen i en rad direkt under, i samma lägen
      if (lagen && forra) ut.append(bildRad(vemNamn(v) + ': förra versionen', lagen.map(l => { const q = granskPerson(k, mall, v.kon); q.lagen[k.sort.id] = l.id; if (k.sort.id === 'mun') { const h = PR.humor.find(x => x.mun === l.id); if (h) q.humor = h.id; } return [medForra(() => portratt(q)), 2, l.namn]; })));
    }
    if (k.sort.harfarger) {
      const v0 = k.vem[0], bilder = [0, 2, 4, 5].map(i => { const q = granskPerson(k, v0.mall, v0.kon); q.har = i; return [portratt(q), 2, PR.farger.har[i].namn]; });
      ut.append(bildRad('I fyra hårfärger', bilder));
    }
    if (k.sort.karta) {
      const mall = k.vem[0].mall, q = granskPerson(k, mall, k.vem[0].kon);
      const lista = k.sort.id === 'redskap' ? [['fram', 'sta', 'hanga', 'Framifrån'], ['sida', 'sta', 'lyfta', 'Lyfter'], ['sida', 'sta', 'sla', 'Slår'], ['fram', 'sta', 'bara', 'Bär']]
        : k.sort.id === 'mall' ? [['fram', 'sta', 'hanga', 'Framifrån'], ['bak', 'sta', 'hanga', 'Bakifrån'], ['sida', 'sta', 'hanga', 'Från sidan'], ['sida', 'gang1', 'gang1', 'Går'], ['fram', 'sitta', 'hanga', 'Sitter']]
          : k.sort.id === 'klader' ? [['fram', 'sta', 'hanga', 'Framifrån'], ['bak', 'sta', 'hanga', 'Bakifrån'], ['sida', 'sta', 'hanga', 'Från sidan'], ['sida', 'gang1', 'gang1', 'Går']]
            : [['fram', 'sta', 'hanga', 'Framifrån'], ['bak', 'sta', 'hanga', 'Bakifrån'], ['sida', 'sta', 'hanga', 'Från sidan']];
      const bilder = lista.map(([r, b, a, t]) => [kartBild(q, r, b, a), 4, t]);
      if (k.sort.id === 'mall') bilder.push([kartBild(q, 'fram', 'sta', 'hanga', { ligga: true, slutna: true }), 4, 'Ligger']);
      ut.append(bildRad('På kartan' + (MALL[mall] && k.vem.length > 1 ? ' (' + MALL[mall].namn.toLowerCase() + ')' : ''), bilder));
    } else ut.insertAdjacentHTML('beforeend', '<p class="not">Syns inte på kartan.</p>');
    return ut;
  }
  // korten man har sett, så att Förra går tillbaka till kortet man nyss var på, också när det är besvarat
  // (Björn efter 5.2.2.3: förut hoppade Förra över det besvarade kortet till ett helt annat)
  const grSett = [];
  function flytta(steg, svarat = false) {
    if (steg < 0 && grSett.length) { grId = grSett.pop(); lagra.skriv('granskning-kort', grId); visaGranskning(true); return; }
    const fran = grId, i = GKORT.findIndex(k => k.id === grId);
    for (let n = 1; n <= GKORT.length; n++) {
      const k = GKORT[(i + steg * n + GKORT.length * n) % GKORT.length];
      if (grFilter === 'alla' || lage(k) === 'obesvarad') { grId = k.id; break; }
      if (svarat && n === GKORT.length) break;
    }
    if (steg > 0 && grId !== fran) grSett.push(fran);
    lagra.skriv('granskning-kort', grId); visaGranskning(true);
  }
  let senastVisad = null;
  function visaGranskning(nyttKort = false) {
    if (!$('#grkort')) return;
    const alla = GKORT.length, obesv = GKORT.filter(k => lage(k) === 'obesvarad').length;
    document.querySelectorAll('[data-grfilter]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.grfilter === grFilter)));
    $('#gr-antal-obesvarade').textContent = obesv; $('#gr-antal-alla').textContent = alla;
    // sorterna med hur många som är godkända
    const sorter = $('#gr-sorter'); sorter.textContent = '';
    for (const s of [...new Set(GKORT.map(k => k.sort))]) {
      const ks = GKORT.filter(k => k.sort === s); if (!ks.length) continue;
      const ja = ks.filter(k => lage(k) === 'ja').length, kom = ks.filter(k => ['kommentar', 'nej'].includes(lage(k))).length;
      const b = document.createElement('button'); b.type = 'button'; b.dataset.grsort = s.id;
      b.className = ja === ks.length ? 'klar' : kom ? 'kommenterad' : '';
      b.innerHTML = `${s.namn} <small>${ja}/${ks.length}</small>`;
      if (GKORT.find(k => k.id === grId)?.sort === s) b.setAttribute('aria-current', 'true');
      sorter.append(b);
    }
    let k = GKORT.find(x => x.id === grId) || GKORT[0];
    const kort = $('#grkort');
    if (!k) { kort.className = 'grkort'; kort.innerHTML = '<p>Inget att granska just nu.</p>'; senastVisad = null; return; }
    if (grFilter === 'obesvarade' && !obesv && lage(k) !== 'obesvarad') {
      kort.className = 'grkort'; kort.innerHTML = '<p>Alla kort är besvarade.</p><p><button type="button" class="gr-knapp" data-grfilter="alla">Visa alla kort</button></p>'; senastVisad = null; return;
    }
    const st = lage(k), s = SVARDEL[k.id], forra = !svarFor(k) && s && s.kommentar ? s.kommentar : k.rad.forra || null;
    const synliga = GKORT.filter(synlig), pos = synliga.indexOf(k) + 1;
    const nav = `<nav class="gr-nav" aria-label="Bläddra bland korten"><button type="button" class="gr-knapp" data-grsteg="-1">‹ Förra</button><span>${pos} av ${synliga.length}</span><button type="button" class="gr-knapp" data-grsteg="1">Nästa ›</button></nav>`;
    if (nyttKort || senastVisad !== k.id || !kort.querySelector('.gr-bilder')) {
      const vad = k.sort.forslag ? k.rad.vad : k.sort.symbol ? `${k.namn} (ersätter ${(k.rad.tecken || []).join(' ')} i spelet): ${k.rad.vad}. Symbolen är 16 × 16 punkter, både i panelen och i textraderna (steg 5.2.4.2).` : k.sort.bild ? `${k.namn}: ${k.rad.vad}. Kartbilden är ${k.rad.w} × ${k.rad.h} punkter i sin naturliga storlek mot rutan (16 punkter), och den ritas alltid i den storleken: på högen, i stationen, på marken och när den bärs (steg 5.1.2.1).`
        : k.sort.id === 'mall' ? k.rad.vad + ' Mallen är kroppen, halsen, axlarna och skallen, med fästpunkterna där delarna sitter och zonerna som maskerna döljer.'
        : k.rad.toner ? `Färgen ${k.namn.toLowerCase()}: tonerna ${k.rad.toner.join(', ')} ur paletten, på det neutrala ansiktet.`
          : `${k.sort.en} på ett helt ansikte, där resten är detsamma för alla delar av sorten.`;
      kort.innerHTML = `${nav}<header><span class="typ">${k.sort.namn} · steg ${k.sort.steg}${k.kon ? ' · ' + KONTEXT[k.kon] + (k.barn ? '' : ', inte barn') : ''}${k.forebild ? ' · förebild' : ''}${k.ritad ? '' : ' · grå platshållare'}</span>
        <h3>${k.sort.bild ? k.namn : k.sort.en + ': ' + k.namn}</h3><p class="not">${vad}${k.ritad ? (k.sort.id === 'mall' ? ' Mallen är ritad; ansiktets delar och håret på bilderna är ännu grå platshållare.' : '') : ' Delen är inte ritad än: bilden är en platshållare, och ett svar nu gäller bara platshållaren.'}</p>
        ${forra ? `<p class="forra">Din kommentar förra gången: ${forra.replace(/</g, '&lt;')}</p>` : ''}</header>
        <div class="gr-svar"><div class="gr-svarknappar"><button type="button" class="gr-ja" data-grsvar="ja">Ja</button><button type="button" class="gr-nej" data-grsvar="nej">Nej</button></div>
        <label for="gr-kommentar">Kommentar: vad ska ändras?</label><textarea id="gr-kommentar" rows="3" placeholder="Skriv gärna vad som ska ändras, till exempel: munnen ska vara bredare när hon är glad"></textarea>
        <button type="button" class="gr-knapp" data-grsvar="kommentar">Skicka kommentaren</button></div>
        <p class="gr-sparat" aria-live="polite"></p>${nav}`;
      kort.querySelector('header').after(granskBilder(k));
      const ta = kort.querySelector('#gr-kommentar'); ta.value = svarFor(k)?.kommentar || '';
      senastVisad = k.id;
    } else kort.querySelectorAll('.gr-nav span').forEach(e => { e.textContent = `${pos} av ${synliga.length}`; });
    kort.className = 'grkort ' + st;
    const sparat = kort.querySelector('.gr-sparat'), sv = svarFor(k);
    sparat.textContent = grVantar === k.id ? 'Sparar …' : sv ? (sv.svar === 'ja' ? 'Godkänd.' : sv.svar === 'nej' ? 'Nej: ritas om.' : 'Kommentaren är sparad.') + ' ' + new Date(sv.nar).toLocaleString('sv-SE', { dateStyle: 'short', timeStyle: 'short' }) : '';
    kort.querySelectorAll('[data-grsvar]').forEach(b => { b.disabled = !DBS; b.setAttribute('aria-pressed', String(sv?.svar === b.dataset.grsvar)); });
    kort.querySelector('#gr-kommentar').disabled = !DBS;
  }
  async function svara(svar) {
    const k = KORT.find(x => x.id === grId); if (!k || !DBS) return;
    const ta = $('#gr-kommentar'), kommentar = ta ? ta.value.trim() : '';
    if (svar === 'kommentar' && !kommentar) { $('#grkort .gr-sparat').textContent = 'Skriv först vad som ska ändras.'; ta?.focus(); return; }
    const data = { svar, kommentar, nar: new Date().toISOString(), ritad: k.ritad, del: k.id };
    SVARDEL[k.id] = data; grVantar = k.id; visaGranskning();
    try { await DBS.doc('val/del-' + k.id).set(data); grVantar = null; visaGranskning(); setTimeout(() => { if (grId === k.id) flytta(1, true); }, 450); }
    catch (e) { grVantar = null; delete SVARDEL[k.id]; visaGranskning(); $('#grkort .gr-sparat').textContent = 'Kunde inte spara. Har du rätt att ändra sidan?'; }
  }

  // ---------- att starta ----------
  function starta() {
    if (!$('#skapare')) return;
    byggValjare();
    const riktn = $('#sk-riktning');
    const RN = { fram: 'Söderut', bak: 'Norrut', sida: 'Österut', vast: 'Västerut' };
    riktn.innerHTML = PR.karta.riktningar.map(r => `<button type="button" data-gangrikt="${r.id}">${RN[r.id] || r.namn}</button>`).join('');
    document.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.steg) stega(t.dataset.steg, +t.dataset.d);
      else if (t.dataset.chip) chip(t.dataset.chip, t.dataset.v);
      else if (t.dataset.gangrikt) { gangRikt = t.dataset.gangrikt; ritaGang(); }
      else if (t.id === 'sk-spela') { spelar = !spelar; spela(); ritaGang(); }
      else if (t.id === 'sk-slumpa') { p = slumpPerson(slumpFran((Math.random() * 2 ** 31) | 0)); andrat(); }
      else if (t.id === 'sk-gratt') { gratt = !gratt; t.setAttribute('aria-pressed', String(gratt)); ritaSkaparen(); ritaFamilj(); ritaByn(); }
      else if (t.id === 'sk-spara') sparaKombo();
      else if (t.dataset.forelder) { const i = +t.dataset.forelder; foraldrar[i] = t.dataset.hur === 'ta' ? { ...kopia(p), lagen: {}, lager: null, rynkor: null } : slumpPerson(slumpFran(++foraldraFro * 7 + i), { kon: i ? 'man' : 'kvinna', alder: 'vuxen' }); ritaFamilj(); }
      else if (t.id === 'sk-nyabarn') { barnFro++; ritaFamilj(); }
      else if (t.id === 'sk-somunga') { somUnga = !somUnga; ritaFamilj(); }
      else if (t.id === 'sk-nyaby') { byFro++; ritaByn(); }
      else if (t.dataset.grfilter) { grFilter = t.dataset.grfilter; lagra.skriv('granskning-filter', grFilter); if (grFilter === 'obesvarade' && GKORT.length && lage(GKORT.find(k => k.id === grId) || GKORT[0]) !== 'obesvarad') flytta(1, true); else visaGranskning(true); }
      else if (t.dataset.grsort) { if (grId) grSett.push(grId); grId = GKORT.find(k => k.sort.id === t.dataset.grsort && (grFilter === 'alla' || lage(k) === 'obesvarad'))?.id || GKORT.find(k => k.sort.id === t.dataset.grsort).id; lagra.skriv('granskning-kort', grId); visaGranskning(true); $('#grkort').scrollIntoView({ block: 'start' }); }
      else if (t.dataset.grsteg) { flytta(+t.dataset.grsteg); if (t.closest('.gr-nav:last-child')) $('#grkort').scrollIntoView({ block: 'start' }); }
      else if (t.dataset.grsvar) svara(t.dataset.grsvar);
    });
    ritaSkaparen(); ritaFamilj(); ritaByn(); spela();
    if (!GKORT.some(k => k.id === grId)) grId = GKORT[0]?.id;
    visaGranskning(true);
    anslut();
  }
  starta();
  // för skriptet som ritar med API:t (bildstil/api/rita.mjs): det öppnar sidan, lägger in en ny del och tar bilden
  // för skriptet som ritar fas 5:s bilder (bildstil/api/bilder.mjs)
  const pngAv = (B, skala) => { const c = document.createElement('canvas'); tillCanvas(B, c, 0); const s = document.createElement('canvas'); s.width = B.w * skala; s.height = B.h * skala; const g = s.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, s.width, s.height); return s.toDataURL('image/png').split(',')[1]; };
  window.BILDERNA = {
    // sakens bild i sitt sammanhang: alla bilderna på en rad, fyra gånger större
    sammanhang(id, data) {
      const l = sakSammanhang(id, data || undefined); if (!l.length) return null;
      const G = 6, W = l.reduce((s, [, B]) => s + B.w + G, 0), H = Math.max(...l.map(([, B]) => B.h)), A = Bild(W, H, P);
      for (let i = 0; i < A.px.length; i++) A.px[i] = P.i('kol', 0);
      let x = 0; for (const [, B] of l) { klistra(A, B, x, 0, false); x += B.w + G; }
      return pngAv(A, 4);
    },
    // scenen i dagsljus: de godkända bilderna (marken, granarna, slöjdbänken, kistan, lägerelden och sakerna i dag)
    scen() { return pngAv(ritaScen(P, { tid: 'dag' }), 3); },
    // spelets bild av saken i dag, åtta gånger större (som den nya ritas om efter)
    gammal(id) { const g = gammalBild(id); return g ? pngAv(g, 8) : null; },
    // symbolerna Björn redan valt, fyra gånger större (underlag för symbolernas förebild)
    symboler() { return pngAv(symbolRad(refSymboler()), 4); },
    // tecknen som färger (för spelets PAL)
    hex() { return Object.fromEntries([...BILDER.tecken].map(ch => [ch, P.cols[tonAv(ch)].hex])); },
    prova(id, data) { BILDFILER[id] = data; },
  };
  // en bybo på kartan till sidans bilder (sporterna och dragkampen i valdelen): samma person för samma frö
  // rövaren på kartan: en vuxen ur samma frö, med rock (så att bålen och armarna är kläder), utan huvudbonad och redskap;
  // efter ritar det som gör honom till rövare
  // småbarnet i hel skala (steg 5.5.5), med SMABARN_KARTA ovan
  window.SMABARN = (fro, rikt, ben, arm, liten = true) => { const p = slumpPerson(slumpFran(fro), { alder: 'barn' }); return kartFigur(p, rikt, ben, arm, { smabarn: liten }); };
  // rövaren (förslag, steg 6.6.12): en bybo med rövarens luva eller duk, ett mörkt slitet skinn och ibland ett ärr,
  // i porträttet (kvinna och man) och på kartan framifrån, från sidan, bakifrån och i ett gångsteg
  window.ROVAREN = (bonad, rock, arr) => {
    const gor = mall => { const p = neutral(mall); p.alder = 'vuxen'; p.humor = 'arg'; p.del.huvudbonad = bonad; p.klader = { rock, skor: true, balte: true }; if (arr && mall === 'man') p.del.arr = PR.delar.find(d => d.sort === 'arr')?.id || null; if (mall === 'man') p.del.skagg = PR.delar.find(d => d.sort === 'skagg' && d.ritad > 0)?.id || null; return p; };
    const k = gor('kvinna'), m = gor('man');
    return { portratt: [portratt(k), portratt(m)], karta: [kartFigur(m, 'fram', 'sta', 'hanga'), kartFigur(m, 'sida', 'sta', 'hanga'), kartFigur(m, 'bak', 'sta', 'hanga'), kartFigur(m, 'sida', 'gang1', 'gang1'), kartFigur(k, 'fram', 'sta', 'hanga')] };
  };
  window.BYBO = (fro, rikt, ben, arm, redskap, klader) => { const p = slumpPerson(slumpFran(fro), { alder: 'vuxen' }); if (redskap !== undefined) p.del.redskap = redskap; if (klader) Object.assign(p.klader, klader); return kartFigur(p, rikt, ben, arm); }; // redskap: en del ur portratt.json (null = inget)
  window.PORTRATTEN = { portratt, kartBild, neutral, granskPerson, KORT, medForslag, provaDel(id, data) { DELAR[id] = data; }, png(B, skala = 4) { const c = document.createElement('canvas'); tillCanvas(B, c, 0); const s = document.createElement('canvas'); s.width = B.w * skala; s.height = B.h * skala; const g = s.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, s.width, s.height); return s.toDataURL('image/png'); } };
})();
