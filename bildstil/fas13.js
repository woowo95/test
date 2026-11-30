// fas 13: färgerna på kläderna (steg 13.3.2). Sju färger: fem ur ramperna som finns (gult = senap, rött = rost, brunt = jord,
// svart = kol, grönt = oliv) och två nya dämpade ramper, blått och lila, med samma ljushet i varje ton som de andra. Kortet
// visar en kolonist i varje färg på gräset på dagen, i skymningen och på natten, med spelets mörker (src/palett.ts, MORKARE).
(() => {
  const NY = { bla: ['#1c2e49', '#2e4a71', '#4d6b98', '#728db8'], lila: ['#382540', '#593c64', '#7b5b89', '#9b7fab'] };
  const MORK = {"natt": {"#24201d": "#24201d", "#2f261d": "#24201d", "#372f25": "#24201d", "#474138": "#24201d", "#3f2415": "#24201d", "#5e3c24": "#24201d", "#7d5b40": "#233035", "#987e62": "#233035", "#694902": "#24201d", "#906f0f": "#233035", "#b2921b": "#474138", "#d8b25f": "#3e5156", "#521100": "#24201d", "#742a01": "#24201d", "#a14808": "#233035", "#bd753e": "#233035", "#353204": "#24201d", "#4b4f00": "#24201d", "#647025": "#233035", "#898b4c": "#233035", "#21290d": "#24201d", "#21310e": "#24201d", "#324726": "#24201d", "#505e3e": "#24201d", "#233035": "#24201d", "#3e5156": "#24201d", "#61767a": "#233035", "#8a9c9e": "#474138", "#7e7362": "#233035", "#a0947d": "#474138", "#bdb39b": "#3e5156", "#dad0bb": "#3e5156", "#1c2e49": "#24201d", "#2e4a71": "#24201d", "#4d6b98": "#233035", "#728db8": "#233035", "#382540": "#24201d", "#593c64": "#24201d", "#7b5b89": "#233035", "#9b7fab": "#233035"}, "skymn": {"#24201d": "#24201d", "#2f261d": "#24201d", "#372f25": "#24201d", "#474138": "#24201d", "#3f2415": "#24201d", "#5e3c24": "#2f261d", "#7d5b40": "#372f25", "#987e62": "#474138", "#694902": "#2f261d", "#906f0f": "#324726", "#b2921b": "#505e3e", "#d8b25f": "#7d5b40", "#521100": "#24201d", "#742a01": "#3f2415", "#a14808": "#5e3c24", "#bd753e": "#5e3c24", "#353204": "#24201d", "#4b4f00": "#21290d", "#647025": "#324726", "#898b4c": "#4b4f00", "#21290d": "#24201d", "#21310e": "#24201d", "#324726": "#21290d", "#505e3e": "#372f25", "#233035": "#24201d", "#3e5156": "#233035", "#61767a": "#474138", "#8a9c9e": "#3e5156", "#7e7362": "#474138", "#a0947d": "#505e3e", "#bdb39b": "#61767a", "#dad0bb": "#7e7362", "#1c2e49": "#24201d", "#2e4a71": "#1c2e49", "#4d6b98": "#1c2e49", "#728db8": "#3e5156", "#382540": "#24201d", "#593c64": "#382540", "#7b5b89": "#382540", "#9b7fab": "#3e5156"}};
  const RAMP = { senap: ['#694902', '#906f0f', '#b2921b', '#d8b25f'], rost: ['#521100', '#742a01', '#a14808', '#bd753e'], jord: ['#3f2415', '#5e3c24', '#7d5b40', '#987e62'], kol: ['#24201d', '#2f261d', '#372f25', '#474138'], oliv: ['#353204', '#4b4f00', '#647025', '#898b4c'], ...NY };
  const FARGER = [['gult', 'senap'], ['rött', 'rost'], ['brunt', 'jord'], ['svart', 'kol'], ['grönt', 'oliv'], ['blått', 'bla'], ['lila', 'lila']];
  // en kolonist i en tunika av färgen: huvudet, håret, tunikan i rampens toner (ljus åt vänster), benen och fötterna
  const FIG = ['....hhhh....', '...hhhhhh...', '...hsssss...', '...ssssss...', '....ssss....', '..TTttttTT..', '.TTtttttttT.', '.sTtttttttTs', '.sTtttttttTs', '..TttMtttT..', '..TtttttttT..', '..TtttttttT.', '...TttttT...', '...jj..jj...', '...jj..jj...', '...kk..kk...'];
  const HEX = { h: '#5e3c24', s: '#bd753e', j: '#3f2415', k: '#24201d' };
  VAL.push({ id: 'f13_farger', namn: 'Kläderna i sju färger', typ: 'janej', vad: 'Steg 13.3.2: kläderna kan färgas i sju färger. Fem har en ramp som redan finns (gult, rött, brunt, svart och grönt), och blått och lila får två nya dämpade ramper med samma ljushet i varje ton som de andra, så att paletten får 40 färger. Här står en kolonist i varje färg på gräset: överst på dagen, i mitten i skymningen och nederst på natten, med spelets mörker. Ser lila fult ut stryks den. Säg ja om färgerna får vara kvar, eller nej med en kommentar om vad som ska ändras.', versioner: [
    { text: 'Från vänster: gult, rött, brunt, svart, grönt, blått och lila. Dagen, skymningen och natten.', w: 7 * 16 + 8, h: 3 * 20 + 8, rita: (B, P) => {
      const cols = P.cols, idx = new Map(cols.map((c, i) => [c.hex, i]));
      const ix = hex => { if (!idx.has(hex)) { const rgb = hex2rgb(hex); cols.push({ hex, rgb, lab: rgb2lab(rgb) }); idx.set(hex, cols.length - 1); } return idx.get(hex); };
      const gras = '#647025';
      for (let rad = 0; rad < 3; rad++) {
        const m = h => rad === 0 ? h : rad === 1 ? MORK.skymn[h] ?? h : MORK.natt[h] ?? h;
        for (let y = 0; y < 20; y++) for (let x = 0; x < B.w; x++) B.satt(x, 4 + rad * 20 + y, ix(m(gras)));
        FARGER.forEach(([, r], n) => {
          const t = RAMP[r], pal = { ...HEX, t: r === 'kol' ? t[2] : t[2], T: r === 'kol' ? t[0] : t[1], M: t[3] };
          FIG.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.' && pal[ch]) B.satt(6 + n * 16 + x, 6 + rad * 20 + y, ix(m(pal[ch]))); }));
        });
      }
    } },
  ] });
})();

// fas 13: grafernas symbol (steg 13.10.15). Delen Graferna i stenen Byns tal lånade pilen för ökning. Visad som en knapp i panelen
(() => {
  const L = { k: 'ben1', r: 'rost1', R: 'rost2', j: 'jord1', J: 'jord2', d: 'kol0' };
  VAL.push({ id: 'f13_graf', namn: 'Grafernas symbol', typ: 'tre', slag: ['symbol'], vad: 'Steg 13.10.15: delen Graferna i stenen Byns tal visade pilen som betyder ökning. Den får en egen symbol. Bilden visar den som en knapp i panelen.', versioner: [
    symbolKnapp('En linje som stiger, faller och stiger igen, mellan två axlar.', [
      '................',
      '.k..............',
      '.k...........kk.',
      '.k..........krrk',
      '.k.........krrk.',
      '.k..kk....krrk..',
      '.k.krrk..krrk...',
      '.k.krrrkkrrk....',
      '.kkrrkrrrrk.....',
      '.krrk.krrk......',
      '.krk...kk.......',
      '.kk.............',
      '.k..............',
      '.kkkkkkkkkkkkkk.',
      '................',
      '................',
    ], L),
    symbolKnapp('En kurva på ett utrullat pergament.', [
      '................',
      '.ddddddddddddd..',
      'dJjjjjjjjjjjjjd.',
      'djddddddddddddd.',
      '.dJJJJJJJJJJJJd.',
      '.dJJJJJJJJJJRJd.',
      '.dJJJJJJJJJRRJd.',
      '.dJJJJJJJJJRJJd.',
      '.dJJJRRJJJRRJJd.',
      '.dJJRRRRJRRJJJd.',
      '.dJRRJJRRRJJJJd.',
      '.dJRJJJJJJJJJJd.',
      '.dddddddddddddjd',
      '.djjjjjjjjjjjjJd',
      '..ddddddddddddd.',
      '................',
    ], { ...L, j: 'jord2', J: 'jord3', R: 'rost1' }),
    symbolKnapp('En käpp med fyra skåror som växer åt höger, som man räknade med förr.', [
      '................',
      '................',
      '................',
      '................',
      '.dd.dd.dd.dd.dd.',
      'dJJdJJdJJ.JJ.JJd',
      'dJJJJJdJJdJJdJJd',
      'djjjjjjjjdjjdjjd',
      'djjjjjjjjdjjdjjd',
      'djjjjjjjjjjjdjjd',
      'djjjjjjjjjjjdjjd',
      '.dddddddddddddd.',
      '................',
      '................',
      '................',
      '................',
    ], { ...L, j: 'jord2', J: 'jord3' }),
  ] });
})();

// fas 13: hornet, järnpilarna, det syrade och torkade och plogen (steg 13.4.1, 13.4.2, 13.6.1, 13.6.2 och 13.7.2). Varje bild
// är former i ordning (den senare ovanpå), och det som ritats får en mörk kant.
(() => {
  // former: en lista av [(x, y) => sant inne, ton eller (x, y) => ton]
  const linje = (x0, y0, x1, y1, r) => (x, y) => { const dx = x1 - x0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - x0 - t * dx, y - y0 - t * dy) <= r; };
  const oval = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  const ring = (cx, cy, rx, ry, b) => (x, y) => oval(cx, cy, rx, ry)(x, y) && !oval(cx, cy, rx - b, ry - b)(x, y);
  // en båge av punkter med en radie som går från r0 till r1
  const bage = (pkt, r0, r1) => (x, y) => { const n = 40; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, [a, b, c] = pkt; const px = u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], py = u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]; if (Math.hypot(x - px, y - py) <= r0 + (r1 - r0) * t) return true; } return false; };
  const bild = (text, w, h, former, kant = 'kol0') => ({ text, w: w + 4, h: h + 4, rita: (B, P) => {
    const i = t => P.i(t.slice(0, -1), +t.slice(-1)), g = new Map(), nyckel = (x, y) => x + ',' + y;
    for (const [f, ton] of former) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f(x, y)) { const c = typeof ton === 'function' ? ton(x, y) : ton; if (c) g.set(nyckel(x, y), c); else g.delete(nyckel(x, y)); }
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
      const c = g.get(nyckel(x, y));
      if (c) B.satt(x + 2, y + 2, i(c));
      else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g.has(nyckel(x + a, y + b)))) B.satt(x + 2, y + 2, i(kant));
    }
  } });
  const KORT = (id, namn, vad, versioner, slag = []) => VAL.push({ id, namn, typ: 'tre', slag, vad, versioner });
  // tonen efter var punkten ligger: ljuset uppe till vänster
  const lj = (a, b, c, k, m1, m2) => (x, y) => { const v = x * k + y; return v < m1 ? a : v < m2 ? b : c; };
  // ritningar som redan finns i spelet, lagda i en version: hex-paletten (bilder/<id>.json) eller tecknen i PORTRATT.tecken,
  // och spegling för ett djur som ska gå åt höger
  const tonAv = (P, t) => P.i(t.slice(0, -1), +t.slice(-1));
  const lagdHex = (B, P, d, x0, y0, byt = {}) => d.rader.forEach((r, y) => [...r].forEach((c, x) => { const t = byt[x + ',' + y]; if (t) B.satt(x0 + x, y0 + y, tonAv(P, t)); else if (d.pal[c]) B.satt(x0 + x, y0 + y, P.av(d.pal[c])); }));
  const lagdTecken = (B, P, rader, x0, y0, spegla = false) => rader.forEach((r, y) => [...(spegla ? [...r].reverse().join('') : r)].forEach((c, x) => { const t = c !== '.' && PORTRATT.tecken[c]; if (t) B.satt(x0 + x, y0 + y, tonAv(P, t)); }));
  const flyttad = (B, dx, dy) => ({ w: B.w, h: B.h, P: B.P, satt: (x, y, c) => B.satt(x + dx, y + dy, c) });
  const streck = (B, P, x0, y0, x1, y1, t) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let k = 0; k <= n; k++) B.satt(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), tonAv(P, t)); };
  // spelets stora lerkruka (bilder/lerkruka_stor.json) oförändrad (Björn: "krukan ska vara exakt den krukan som finns i spelet
  // redan"). Bara mynningens fyra punkter (rad 1, x 5–8, där ölet och vinet syns i spelet) får innehållets toner, och ovan är
  // punkter [x, y, ton] som sticker upp över kanten (y under 0)
  const KRUKA = (text, mynning, ovan = []) => ({ text, w: 18, h: 24, rita: (B, P) => {
    const byt = {}; mynning.forEach((t, k) => { byt[(5 + k) + ',1'] = t; });
    lagdHex(B, P, BILDFILER.lerkruka_stor, 2, 5, byt);
    for (const [x, y, t] of ovan) B.satt(2 + x, 5 + y, tonAv(P, t));
  } });

  KORT('f13_dryckeshorn', 'Dryckeshornet', 'Steg 13.4.1: ett dryckeshorn skrapat ur ett djurhorn. Den som dricker öl, mjöd, cider eller vin dricker ur det. Ligger snett, med mynningen uppåt.', [
    bild('Ett böjt horn som det är, ljust vid mynningen och mörkt i spetsen.', 16, 16, [
      [bage([[12, 3], [12, 13], [2, 13]], 3, 0.7), (x, y) => x < 5 ? 'jord0' : x < 8 ? 'ben0' : x + y < 20 && y < 8 ? 'ben3' : x > 11 && y > 5 ? 'ben1' : 'ben2'],
      [oval(12, 3, 3, 1.4), 'jord0'], [oval(12, 2.6, 2, 0.6), 'kol1']]),
    bild('Ett nästan rakt horn med en bred kant av järn, ett järnband på mitten och en knopp i spetsen.', 18, 18, [
      [bage([[13, 4], [9, 9], [4, 14]], 3.2, 1.2), (x, y) => x - y > 1 && x + y < 19 ? 'jord3' : y - x > 2 ? 'jord1' : 'jord2'],
      [linje(11, 2, 16, 7, 1.3), 'skiffer2'], [linje(12, 1.6, 15.6, 5.2, 0.6), 'skiffer3'],
      [linje(6.5, 9.5, 9.5, 12.5, 0.7), 'skiffer1'], [oval(3, 15, 1.8, 1.8), 'skiffer2'], [oval(2.6, 14.6, 0.6, 0.6), 'skiffer3']]),
    bild('Ett kort, starkt böjt horn i en bärrem av läder, med skum i mynningen.', 18, 16, [
      [ring(9, 6, 7, 5.4, 1.1), 'jord1'],
      [bage([[14, 8], [10, 17], [3, 8]], 2.7, 0.8), (x, y) => x < 5 ? 'kol3' : x > 11 ? 'ben3' : y > 11 ? 'ben1' : 'ben2'],
      [oval(14, 7, 3, 1.5), 'ben3'], [oval(13, 6.4, 1.2, 0.8), 'ben2'], [linje(5, 8.6, 6.6, 12, 0.6), 'jord0'], [linje(11, 10, 12, 13, 0.6), 'jord0']]),
  ]);

  // en pil står upprätt som pilarna med flinta i spelet (bilder/pilar.json): spetsen överst, skaftet och fjädrarna nederst.
  // Kartbilden är en enda pil; knippet blir bara stacken i förrådet. Tecknen: k kontur, t skaftet, G F och w W fjädrarna,
  // r skåran, n m l flintan och 3 2 1 järnet
  const PILTON = { k: 'kol0', t: 'jord2', r: 'jord0', G: 'rost2', F: 'rost1', w: 'ben3', W: 'ben2', n: 'kol3', m: 'kol2', l: 'kol1', 3: 'skiffer3', 2: 'skiffer2', 1: 'skiffer1' };
  const SKAFT = n => Array(n).fill('..ktk..');
  const FJADER = ['.kGtFk.', 'kGGtFFk', 'kGGtFFk', 'kGktkFk', '.kkrkk.', '...k...'];
  const FLINTPIL = ['...k...', '..knk..', '.knmlk.', '.knmlk.', 'knmmllk', '.kkkkk.', ...SKAFT(8), ...FJADER];
  const lagdPil = (B, P, rader, x0, y0) => rader.forEach((s, y) => [...s].forEach((c, x) => { if (PILTON[c]) B.satt(x0 + x, y0 + y, tonAv(P, PILTON[c])); }));
  const ENPIL = (text, rader) => { const h = 4 + Math.max(rader.length, FLINTPIL.length);
    return { text: text + ' Till vänster pilen med flinta, också den en enda pil.', w: 22, h, rita: (B, P) => {
      lagdPil(B, P, FLINTPIL, 2, h - 2 - FLINTPIL.length); lagdPil(B, P, rader, 16 - (rader[0].length - 1) / 2, h - 2 - rader.length); } }; };
  KORT('f13_jarnpilar', 'Järnpilarna', 'Steg 13.4.2: pilar med spetsar av järn, som skadar mer än pilarna med flinta. Varje version är en enda pil som står som pilarna i spelet, med spetsen uppåt; knippet med flera pilar blir bara stacken i förrådet. Bredvid står pilen med flinta, också den som en enda pil (kortet Pilen med flinta). Din kommentar förra gången: ”nej. Dem ser inte snygga ut. och flintapilarna borde bara visas som en pil när det inte ligger i en stack”', [
    ENPIL('Ett brett blad som ett löv, ljust på vänster sida, med en holk runt skaftet.', ['...k...', '..k3k..', '.k321k.', 'k33211k', 'k32211k', '.k321k.', '..k2k..', '..k1k..', ...SKAFT(6), ...FJADER]),
    ENPIL('En lång smal nål med en krage nederst, som går genom en brynja, och längre fjädrar.', ['...k...', '..k3k..', '..k3k..', '..k2k..', '..k2k..', '..k2k..', '..k2k..', '.k111k.', ...SKAFT(6), '.kGtFk.', 'kGGtFFk', 'kGGtFFk', 'kGGtFFk', 'kGktkFk', '.kkrkk.', '...k...']),
    ENPIL('En bred spets med långa hullingar som pekar bakåt, och vita fjädrar.', ['....k....', '...k3k...', '..k332k..', '.k32221k.', 'k32k2k21k', 'kk.k1k.kk', ...[...SKAFT(8), '.kwtWk.', 'kwwtWWk', 'kwwtWWk', 'kwktkWk', '.kkrkk.', '...k...'].map(r => '.' + r + '.')]),
  ]);
  VAL.push({ id: 'f13_flintpil', namn: 'Pilen med flinta', typ: 'janej', slag: [], vad: 'Pilarna med flinta: kartbilden blir en enda pil med spetsen uppåt, som järnpilarna, och knippet med tre pilar blir bara stacken i förrådet. Spetsen, skaftet och de röda fjädrarna är som i dag. Din kommentar på järnpilarna: ”flintapilarna borde bara visas som en pil när det inte ligger i en stack”', versioner: [
    { text: 'En pil med en spets av slagen flinta, ur knippet som finns i spelet.', w: 11, h: 4 + FLINTPIL.length, rita: (B, P) => lagdPil(B, P, FLINTPIL, 2, 2) }] });
  const STR = [[2, 8, 8, 5], [5, 10, 12, 8], [7, 5, 14, 8], [3, 10, 9, 8], [9, 10, 15, 10], [6, 7, 11, 5], [4, 6, 10, 10]];
  // surkålen ligger kvar i krukan den syrats i (steg 13.10.44): spelets stora lerkruka, oförändrad, med kålen i mynningen
  KORT('f13_surkal', 'Surkålen', 'Steg 13.6.2: strimlad kål som syrats i en stor lerkruka och ligger kvar i den. Ett blekt gulgrönt, som skiljer den från den färska kålen. Krukan är spelets stora lerkruka, oförändrad; bara mynningen är ny.', [
    KRUKA('Krukan full till kanten med strimlorna, blekt gulgröna med ljusa ränder.', ['ben3', 'oliv3', 'senap3', 'oliv2']),
    KRUKA('Kålen pressad under en flat sten som sticker upp över kanten.', ['oliv3', 'skiffer2', 'skiffer2', 'oliv2'],
      [[5, -1, 'skiffer3'], [6, -1, 'skiffer2'], [7, -1, 'skiffer2'], [8, -1, 'skiffer1'], [5, -2, 'kol0'], [6, -2, 'kol0'], [7, -2, 'kol0'], [8, -2, 'kol0'], [4, -1, 'kol0'], [9, -1, 'kol0']]),
    KRUKA('Kålen i en liten hög över kanten, med strimlor som hänger ut.', ['oliv3', 'senap3', 'oliv3', 'oliv2'],
      [[5, -1, 'oliv3'], [6, -1, 'ben3'], [7, -1, 'senap3'], [8, -1, 'oliv2'], [6, -2, 'oliv3'], [7, -2, 'oliv3'], [4, -1, 'kol0'], [9, -1, 'kol0'], [5, -2, 'kol0'], [8, -2, 'kol0'], [6, -3, 'kol0'], [7, -3, 'kol0']]),
  ]);

  KORT('f13_surfisk', 'Surfisken', 'Steg 13.6.2: fisk som syrats i en stor lerkruka. Blek och mjuk, till skillnad från den torkade fisken.', [
    bild('Två bleka fiskar bredvid varandra med huvudet kvar, skavfötters.', 20, 13, [
      [oval(8, 3.5, 6.5, 2.4), (x, y) => y < 3 ? 'ben3' : 'ben2'], [linje(14, 3.5, 17.5, 1.5, 0.9), 'ben1'], [linje(14, 3.5, 17.5, 5.5, 0.9), 'ben1'], [oval(3.2, 3, 0.6, 0.6), 'kol0'], [linje(5, 2, 5, 5, 0.5), 'ben0'],
      [oval(11, 9, 6.5, 2.4), (x, y) => y < 8.5 ? 'ben3' : 'ben2'], [linje(5, 9, 1.5, 7, 0.9), 'ben1'], [linje(5, 9, 1.5, 11, 0.9), 'ben1'], [oval(15.8, 8.5, 0.6, 0.6), 'kol0'], [linje(14, 7.5, 14, 10.5, 0.5), 'ben0']]),
    bild('Filéer i tre rullar, staplade, med rött i mitten.', 15, 14, [
      ...[[4, 10], [10.5, 10], [7.2, 4.4]].flatMap(([a, b]) => [[oval(a, b, 3.3, 3), (x, y) => x + y < a + b ? 'ben3' : 'ben2'], [oval(a, b, 2, 1.7), 'skiffer2'], [oval(a, b, 1.3, 1), 'rost3']])]),
    bild('En kluven fisk utbredd, med ryggraden synlig och saltet på.', 20, 14, [
      [oval(8, 3.6, 6.8, 2.8), 'ben3'], [oval(8, 9.4, 6.8, 2.8), 'ben2'], [oval(1.4, 6.5, 2.4, 1.8), 'ben1'], [oval(1.2, 6, 0.6, 0.5), 'kol0'], [linje(14, 6.5, 18, 2.8, 1), 'skiffer2'], [linje(14, 6.5, 18, 10.2, 1), 'skiffer2'], [linje(4, 6.5, 16, 6.5, 0.6), 'rost3'],
      ...[4, 7, 10, 13].flatMap(x => [[linje(x, 4.5, x + 1, 3, 0.4), 'ben0'], [linje(x, 8.5, x + 1, 10, 0.4), 'ben0']])]),
  ]);

  KORT('f13_torrsvamp', 'Den torkade svampen', 'Steg 13.6.1: svamp som torkat på torkställningen. Mörkare och skrynkligare än den färska.', [
    bild('Skivor trädda på ett snöre.', 20, 12, [
      [bage([[1, 2], [10, 13], [19, 2]], 0.5, 0.5), 'ben1'],
      ...[[4, 4.6], [8, 7.2], [12, 7.2], [16, 4.6]].flatMap(([a, b]) => [[oval(a, b, 1.8, 2.8), 'jord1'], [oval(a - 0.4, b - 0.6, 1, 1.8), 'ben1']])]),
    bild('En liten hög av hopkrympta hattar.', 16, 12, [
      ...[[4, 8.5], [11.5, 8.5], [7.8, 4.6]].flatMap(([a, b]) => [[oval(a, b, 3.7, 2.6), 'jord1'], [linje(a - 2, b - 0.6, a + 1, b - 1.4, 0.6), 'jord2'], [linje(a - 0.5, b + 1.2, a + 2, b + 0.6, 0.5), 'jord0']])]),
    bild('Två skivor rakt igenom, med hattens och fotens form kvar.', 20, 13, [
      ...[[5, 1], [14, 2]].flatMap(([a, b]) => [[oval(a, 4 + b, 4.4, 3.2), (x, y) => y > 5 + b ? null : 'jord1'], [linje(a, 5 + b, a, 10, 1.4), 'ben1'], [linje(a - 3, 4.6 + b, a + 3, 4.6 + b, 0.6), 'ben0'], [linje(a - 0.5, 6 + b, a - 0.5, 9, 0.5), 'ben2']])]),
  ]);

  KORT('f13_torrappel', 'De torkade äpplena', 'Steg 13.6.1: äpplen som skurits och torkat på torkställningen.', [
    bild('Ringar med hål, trädda på ett snöre.', 22, 13, [
      [bage([[1, 2], [11, 14], [21, 2]], 0.5, 0.5), 'ben1'],
      ...[[5, 5.6], [11, 8], [17, 5.6]].flatMap(([a, b]) => [[oval(a, b, 2.9, 3.3), 'rost1'], [oval(a, b, 2.1, 2.5), 'senap3'], [oval(a, b, 0.9, 1), 'jord1']])]),
    bild('En hög av klyftor med det röda skalet kvar.', 18, 13, [
      ...[[4.5, 9], [12.5, 9.4], [8.5, 4.6]].flatMap(([a, b], n) => [[oval(a, b, 4, 2.7), (x, y) => y > b + 0.8 ? 'rost1' : y < b - 1 ? 'senap3' : 'senap2'], [oval(a - 0.5, b - 0.6, 0.6, 0.5), 'jord1']])]),
    bild('Ringar staplade på en pinne, snett.', 18, 18, [
      [linje(1, 16, 16, 1, 0.7), 'jord2'],
      ...[4.5, 7.5, 10.5, 13].flatMap(t => [[linje(t - 2.4, 17 - t - 2.4, t + 2.4, 17 - t + 2.4, 0.9), 'senap2'], [linje(t - 2.4, 17 - t - 2.4, t - 1.2, 17 - t - 1.2, 0.9), 'senap3'], [oval(t + 2.4, 17 - t + 2.4, 0.8, 0.8), 'rost1']])]),
  ]);

  KORT('f13_torrrolleka', 'Den torkade röllekan', 'Steg 13.6.1: rölleka som torkat på torkställningen. Används som den färska till te, förband och salva.', [
    bild('En bukett upp och ner, hopbunden upptill som den hängt.', 14, 19, [
      [linje(7, 0, 7, 4, 0.9), 'oliv1'], [linje(7, 4, 2.5, 13, 0.9), 'oliv2'], [linje(7, 4, 11.5, 13, 0.9), 'oliv1'], [linje(7, 4, 7, 14, 0.9), 'oliv2'], [linje(5.5, 4.4, 8.5, 4.4, 0.9), 'ben2'],
      [oval(2.6, 14, 2.4, 1.9), 'ben1'], [oval(11.4, 14, 2.4, 1.9), 'ben0'], [oval(7, 16, 2.6, 2), 'ben1'], [linje(1.6, 13.4, 3, 13.4, 0.5), 'ben2'], [linje(6, 15.4, 8, 15.4, 0.5), 'ben2']]),
    bild('En smulad hög av blad och blomkorgar.', 18, 11, [
      [oval(8.5, 7.5, 8, 3), 'oliv1'], [oval(8, 5.5, 5, 3), 'oliv2'],
      ...[[3, 7], [7, 4], [11, 5.4], [14, 8], [9, 8], [5.6, 6]].map(([a, b], n) => [oval(a, b, 0.9, 0.8), n % 2 ? 'ben2' : 'ben1']), ...[[2, 9, 5, 8], [10, 9, 13, 8.4], [6, 8, 8, 6]].map(([a, b, c, d]) => [linje(a, b, c, d, 0.5), 'jord1'])]),
    bild('En lång kvist som ligger snett, med torkade blad och små blomkorgar i toppen.', 20, 18, [
      [linje(2, 16, 13, 6, 0.9), 'jord2'], ...[[5, 13, 1, 11], [5, 13, 8, 16], [9, 10, 5, 7], [9, 10, 12, 13]].map(([a, b, c, d]) => [linje(a, b, c, d, 1), 'oliv2']),
      [linje(13, 6, 11, 3, 0.6), 'jord2'], [linje(13, 6, 17, 8, 0.6), 'jord2'],
      ...[[10.5, 2.6], [14, 1.8], [17, 4], [17.5, 8], [13.8, 5]].flatMap(([a, b], n) => [[oval(a, b, 1.8, 1.5), n % 2 ? 'ben2' : 'ben1'], [oval(a - 0.4, b - 0.4, 0.7, 0.6), 'ben3']])]),
  ]);

  // plogen från sidan, dragen åt höger: oxen eller hästen går framför. Åt andra håll vrids den i spelet
  // varje plog visas förspänd: överst bakom oxen, under bakom hästen (de godkända, f10_oxe v1 speglad så att den går åt höger,
  // och f10_hast v3), med draget från plogens främre ände till djurets bog
  const SPANN = (v, fram) => { const djur = () => [[FORSLAG.f10_oxe.versioner[0].bilder[0].rader, true], [FORSLAG.f10_hast.versioner[2].bilder[0].rader, false]];
    const w = v.w + 35, h = 2 * 27 + 2;
    return { text: v.text + ' Överst bakom oxen, under bakom hästen.', w, h, rita: (B, P) => djur().forEach(([rader, spegla], n) => {
      const fot = (n + 1) * 27, ax = v.w + 1, dw = rader[0].length, dh = rader.length;
      v.rita(flyttad(B, 0, fot - v.h + 1), P);
      lagdTecken(B, P, rader, ax, fot - dh, spegla);
      const bx = ax + (spegla ? Math.round(dw * 0.3) : Math.round(dw * 0.15)), by = fot - Math.round(dh * 0.55);
      streck(B, P, fram[0], fot - v.h + 1 + fram[1], bx, by, 'jord1');
    }) }; };
  KORT('f13_plog', 'Plogen', 'Steg 13.7.2: plogen dras av oxen eller hästen och gräver upp fältet fortare än spaden. Bilden visar den när den dras åt höger, där djuret går; vänster hålls av den som plöjer. Varje plog visas förspänd bakom oxen och hästen. Tre helt nya plogar, ritade bara utifrån texten. Din kommentar förra gången: ”det ser inte alls bra ut gör om alla utan förlaga”', [
    bild('Ett krokårder: åsen är en enda krokig stam som böjer ner i en kort fot med en järnspets som rispar jorden, och bak en stör att hålla i med ett tvärhandtag.', 42, 22, [
      [linje(4, 2, 9, 18, 1), 'jord2'], [linje(1, 2, 7, 1, 0.8), 'jord3'],
      [bage([[9, 17], [15, 8], [40, 7]], 1.6, 1), (x, y) => y < 8 ? 'jord3' : 'jord2'],
      [linje(8, 18, 16, 20, 1.3), 'jord1'], [linje(15, 19.6, 21, 20.6, 0.9), 'skiffer2'], [linje(16, 19.2, 20, 19.8, 0.4), 'skiffer3'],
      [oval(24, 20.5, 1.6, 0.9), 'jord0']]),
    bild('Ett sulårder: en lång plan sula som glider längs fårans botten med en järnbill fram, ett handtag snett bakåt och åsen fäst mitt på sulan, stöttad av en pinne.', 42, 22, [
      [linje(5, 19, 24, 19, 1.3), (x, y) => y < 19 ? 'jord3' : 'jord1'],
      [(x, y) => x >= 23 && x <= 29 && Math.abs(y - 19) <= 1.6 - (x - 23) * 0.25, (x, y) => y < 19 ? 'skiffer3' : 'skiffer1'],
      [linje(6, 18, 1, 3, 1.1), 'jord3'], [oval(1.4, 2.4, 1.3, 1.1), 'jord2'],
      [linje(11, 18, 40, 9, 1.2), 'jord2'], [linje(12, 16.6, 39, 8.2, 0.4), 'jord3'],
      [linje(19, 18, 19, 13.4, 0.8), 'jord1']]),
    bild('En plog med vändskiva: en rak ås högt upp, två handtag bak, och under åsen ett järnskär med en böjd bräda bakom som vänder upp torven i en vält.', 42, 22, [
      [linje(1, 3, 12, 15, 0.9), 'jord1'], [linje(4, 1, 15, 14, 1), 'jord3'], [linje(2, 7, 7, 6, 0.6), 'jord2'],
      [linje(12, 8, 40, 8, 1.3), (x, y) => y < 8 ? 'jord3' : 'jord2'],
      [linje(18, 8, 18, 17, 1), 'jord2'],
      [bage([[11, 19], [14, 13], [21, 12]], 2, 1.2), (x, y) => x + y < 28 ? 'jord3' : 'jord1'],
      [(x, y) => y >= 17.5 && y <= 20.5 && x >= 13 && x <= 26 - (20.5 - y) * 1.5, (x, y) => y < 19 ? 'skiffer3' : 'skiffer1'],
      [oval(30, 19.5, 2.4, 1.3), 'jord0'], [oval(34, 20, 1.2, 0.8), 'jord0']]),
  ].map((v, n) => SPANN(v, [[42, 9], [42, 11], [42, 10]][n])));
  // ciderns färg (steg 13.4.1): spelets stora lerkruka, oförändrad (Björn: "krukan ska vara exakt den krukan som finns i spelet
  // redan"), som ölet och vinet i spelet: bara mynningens fyra punkter är cidern, ljust gulgrön utan ölets skum
  VAL.push({ id: 'f13_cider', namn: 'Ciderns färg', typ: 'janej', slag: [], vad: 'Steg 13.4.1: cidern är gulgrön, ljusare och grönare än ölet, så att de skiljs åt i krukor och horn. Krukan är spelets stora lerkruka, exakt som den är; bara cidern i mynningen är ny.', versioner: [KRUKA('Spelets stora lerkruka med cidern i mynningen: ljust gulgrön, utan ölets skum.', ['senap3', 'oliv3', 'oliv3', 'oliv2'])] });

  // spjälan (steg B.36) på spelets egen kartfigur (window.BYBO, samma som blodet): överst på underbenet, under på underarmen,
  // framifrån, från sidan och bakifrån, i spelets storlek till vänster och dubbelt så stor till höger. LEM är delens punkter
  // på figuren (14 × 20): x0, x1, y0, y1 för underbenet och underarmen i varje riktning
  const LEM = { ben: { fram: [8, 9, 16, 18], sida: [6, 7, 15, 18], bak: [4, 5, 16, 18] }, arm: { fram: [11, 11, 10, 14], sida: [6, 6, 10, 14], bak: [2, 2, 10, 14] } };
  const SPJ = (text, lagg) => ({ text, w: 146, h: 94, rita: (B, P) => {
    if (!window.BYBO) return;
    const gras = P.i('oliv', 2); for (let y = 0; y < 94; y++) for (let x = 0; x < 146; x++) B.satt(x, y, gras);
    ['ben', 'arm'].forEach((lem, rad) => ['fram', 'sida', 'bak'].forEach((rikt, n) => {
      const F = window.BYBO(22, rikt, 'sta', 'hanga', null, { rock: 'harskinn' }), m = new Map();
      lagg(LEM[lem][rikt], rikt, (x, y, t) => m.set(x + ',' + y, t));
      const yo = 4 + rad * 46;
      for (const [s, x0, y0] of [[1, 4 + n * 16, yo + F.h], [2, 54 + n * 30, yo]]) {
        for (let x = 2; x < F.w - 2; x++) for (let k = 0; k < s; k++) for (let j = 0; j < s; j++) B.morka(x0 + x * s + k, y0 + F.h * s + j);
        for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) {
          const t = m.get(x + ',' + y), c = t ? tonAv(P, t) : F.px[y * F.w + x];
          if (c === undefined || c < 0) continue;
          for (let k = 0; k < s; k++) for (let j = 0; j < s; j++) B.satt(x0 + x * s + k, y0 + y * s + j, c);
        }
      }
    }));
  } });
  KORT('f13_spjala', 'Spjälan', 'Steg B.36: spjälan på ett brutet ben eller en bruten arm, av två grenar och en remsa. Den ritas på delen på kartan så länge den sitter på. Här på spelets egen kolonist: överst på underbenet, under på underarmen, framifrån, från sidan och bakifrån, i spelets storlek och dubbelt så stor. Din kommentar förra gången: ”dethär känns helt bortkopplat från hur det ser ut i spelet. Karaktären och kroppdelen finns inte i spelet”', [
    SPJ('Två ljusa pinnar längs var sin sida av benet eller armen, bundna med ett ljust band på mitten.', ([x0, x1, y0, y1], _r, s) => {
      for (let y = y0 - 1; y <= y1; y++) { s(x0 - 1, y, 'ben1'); s(x1 + 1, y, 'ben1'); }
      const mitt = Math.round((y0 + y1) / 2); for (let x = x0 - 1; x <= x1 + 1; x++) s(x, mitt, 'ben3'); }),
    SPJ('Lindat: remsan virad tätt runt hela underbenet eller underarmen, så att den blir tjockare och ljus, och pinnarnas ändar sticker upp ovanför.', ([x0, x1, y0, y1], _r, s) => {
      for (let y = y0; y <= y1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) s(x, y, x === x0 - 1 || x === x1 + 1 ? 'ben1' : y % 2 ? 'ben3' : 'ben2');
      s(x0 - 1, y0 - 1, 'jord2'); s(x1 + 1, y0 - 1, 'jord2'); }),
    SPJ('En enda bred pinne av skalad gren framför, bunden med två mörka läderremmar; bakifrån syns bara remmarna.', ([x0, x1, y0, y1], r, s) => {
      if (r !== 'bak') for (let y = y0 - 1; y <= y1; y++) { s(x0, y, 'senap3'); if (x1 > x0) s(x1, y, 'senap2'); }
      for (const y of [y0, y1]) for (let x = x0 - 1; x <= x1 + 1; x++) s(x, y, 'jord0'); }),
  ]);
})();

// fas 13: rövarnas symbol vid namnet på kartan (steg B.62): 8 × 8 punkter till vänster om namnet, som har en egen rostfärg
(() => {
  const PAL = { o: '#24201d', r: '#a14808', R: '#742a01', b: '#dad0bb', k: '#4f4a42', j: '#7d5b40' };
  const VID = (text, rader) => ({ text, w: 40, h: 16, rita: (B, P) => {
    const g = P.i('oliv', 2); for (let y = 0; y < 16; y++) for (let x = 0; x < 40; x++) B.satt(x, y, g);
    rader.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') B.satt(4 + x, 4 + y, P.av(PAL[ch])); }));
    for (let x = 14; x < 36; x++) for (let y = 5; y < 11; y++) B.satt(x, y, P.av(y === 5 || y === 10 || x % 4 === 3 ? '#24201d' : '#bd753e')); // namnet som en rand i skyltens egen färg
  } });
  VAL.push({ id: 'f13_roll_rovare', namn: 'Rövarens symbol vid namnet', typ: 'tre', slag: ['symbol'], vad: 'Steg B.62: en rövare som byn sett får en symbol till vänster om namnet, 8 × 8 punkter, och namnet i rostrött i stället för benvitt, så att man ser vilka som är fienden. I spelet är det nu hotmärket (platshållare). Bilden visar symbolen på gräset och namnet som en rostfärgad rand bredvid.', versioner: [
    VID('Hotmärket: en röd trekant med ett utropstecken, samma varning som vid larmet.', ['...oo...', '..orro..', '..obbo..', '.orbbro.', '.orbbro.', 'orrrrrro', 'orrbbrro', 'oooooooo']),
    VID('Två korslagda klingor med skaften nedåt.', ['b......b', 'bb....bb', '.bb..bb.', '..bbbb..', '...bb...', '.rb..br.', '.jr..rj.', 'j......j']),
    VID('Rövaren själv: en mörk huva med en skugga och två ljusa ögon.', ['..oooo..', '.oRRRRo.', 'oRrrrrRo', 'oRooooRo', 'oobooboo', 'oRooooRo', '.oRRRRo.', '..oooo..']),
  ] });
})();

// fas 13: blodet på den som är blodig (steg B.67): porträttet till vänster, figuren på kartan framifrån, från sidan och bakifrån
// till höger, i spelets storlek och en gång uppförstorad. Blodet ligger i formens egna skuggor: en mörk punkt får den mörka rosten
(() => {
  const BILD = (text, mal, karta) => ({ text, w: 104, h: 68, rita: (B, P) => {
    const PR = window.PORTRATTEN; if (!PR || !window.BYBO) return;
    const gras = P.i('oliv', 2); for (let y = 0; y < 68; y++) for (let x = 66; x < 104; x++) B.satt(x, y, gras);
    const ljus = c => { const r = P.cols[c].rgb; return r[0] + r[1] + r[2]; };
    const m = PR.neutral('man'); m.alder = 'vuxen'; m.klader = { rock: 'harskinn', skor: true, balte: false };
    const Q = PR.portratt(m); Q.plats = { ox: 2, oy: 2 };
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const c = Q.px[y * 64 + x]; if (c < 0) continue;
      const fig = !Q.figur || Q.figur[y * 64 + x], oga = y >= 26 && y <= 31 && (x >= 23 && x <= 29 || x >= 35 && x <= 41);
      const t = fig && x > 1 && y > 1 && x < 62 && y < 62 && !oga ? mal(x, y) : undefined;
      B.satt(2 + x, 2 + y, t === undefined ? c : P.i('rost', Math.max(0, t - (ljus(c) < 170 ? 1 : 0))));
    }
    ['fram', 'sida', 'bak'].forEach((rikt, n) => {
      const F = window.BYBO(22, rikt, 'sta', 'hanga', null, { rock: 'harskinn' }), x0 = 74 + (n === 1 ? 14 : 0) - (n === 2 ? 0 : 0), y0 = n < 2 ? 8 : 38;
      F.plats = { ox: x0, oy: y0 };
      for (let x = 2; x < F.w - 2; x++) B.morka(x0 + x, y0 + F.h);
      for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) { const c = F.px[y * F.w + x]; if (c < 0) continue; const t = karta(x - F.w / 2, y, rikt, F.h); B.satt(x0 + x, y0 + y, t === undefined ? c : P.i('rost', t)); }
    });
  } });
  const slump = (x, y) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
  // en droppe: en rund klick med radien r
  const i = (x, y, l) => l.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r);
  const strimma = (x, y, l) => l.some(([sx, y0, y1, b]) => y >= y0 && y <= y1 && Math.abs(x - sx - Math.sin(y * 0.4) * 0.8) <= b);
  // figuren på kartan: stänket ur version 2 (Björn: "Blodet ser bra ut på minigubben i version 2")
  const K2 = (dx, y, r) => slump(Math.round(dx) + (r === 'bak' ? 40 : 7), y) < (r === 'bak' ? 0.05 : 0.17) ? (slump(y, dx) < 0.4 ? 0 : 1) : undefined;
  const rinner = (x, y) => slump(x, y) < 0.3 ? 0 : 1;
  const P1 = (x, y) => strimma(x, y, [[22, 15, 44, 1], [25, 13, 33, 1.4], [28, 14, 25, 0.7], [27, 33, 46, 0.6]]) ? rinner(x, y) : y >= 46 && Math.hypot((x - 26) * 1.1, (y - 49) * 0.8) < 8 - slump(x, 0) * 2 || strimma(x, y, [[21, 52, 60, 1], [27, 52, 61, 1.2], [31, 52, 57, 0.6]]) ? 1 : undefined;
  const P2 = (x, y) => i(x, y, [[18, 20, 1.6], [23, 24, 2.2], [27, 35, 1.6], [33, 33, 1.3], [36, 38, 2.4], [41, 35, 1.1], [42, 42, 1.4], [21, 30, 0.8], [30, 22, 0.9], [38, 22, 0.8], [46, 51, 3], [40, 55, 1.8], [51, 56, 2.2], [35, 52, 1.2], [44, 60, 1.5], [28, 57, 1.4], [54, 50, 1], [20, 54, 0.9]]) ? (slump(x, y) < 0.35 ? 0 : 1) : undefined;
  const KOM2 = ' Din kommentar förra gången: ”1 och 2 är bra i porträttet men inte på minigubben. Gör också fler versioner vi kan lägga in. Blodet ser bra ut på minigubben i version 2 men inte porträttet”. Alla versioner har nu stänket ur version 2 på figuren; porträtten 1 och 2 är kvar och tre nya har kommit till.';
  VAL.push({ id: 'f13_blod2', namn: 'Blodig (steg 2)', typ: 'tre', slag: ['manniska'], vad: 'Steg B.67: blodet på den som blött en hel del, på ansiktet och kläderna. I spelet är det nu spridda fläckar (platshållare). Porträttet till vänster, figuren på kartan till höger: framifrån, från sidan och bakifrån.' + KOM2, versioner: [
    BILD('Porträttet ur version 1: blodet rinner från ett sår i hårfästet i strimmor ner över ansiktet, och en våt fläck har runnit ner på bröstet. Figuren med stänket.', P1, K2),
    BILD('Porträttet ur version 2: blodet har stänkt i droppar i en båge snett över ansiktet och bröstet. Figuren med stänket.', P2, K2),
    BILD('Ett sår i ögonbrynet: ett kort rött jack, och en strimma som rinner förbi ögat ner till käken; några droppar på bröstet. Figuren med stänket.',
      (x, y) => y >= 21 && y <= 25 && x >= 37 && x <= 44 && Math.abs(y - 23 - (x - 40) * 0.2) < 1.1 ? (slump(x, y) < 0.4 ? 0 : 1) : strimma(x, y, [[43, 24, 44, 0.9], [40, 24, 26, 0.5]]) ? rinner(x, y) : i(x, y, [[43, 48, 1.1], [41, 53, 1.3], [46, 56, 1.6], [38, 58, 1]]) ? 1 : undefined, K2),
    BILD('Näsblod: två strimmor ur näsan över munnen och hakan, och små droppar som fallit på bröstet. Figuren med stänket.',
      (x, y) => strimma(x, y, [[30.5, 37, 47, 0.8], [33.5, 37, 43, 0.6]]) ? rinner(x, y) : y >= 40 && y <= 41 && x >= 29 && x <= 35 ? 1 : i(x, y, [[31, 50, 1], [29, 54, 1.4], [34, 57, 1.1], [27, 60, 0.9]]) ? 1 : undefined, K2),
    BILD('Ett sår ovanför örat: blodet har runnit nedför sidan av huvudet och halsen och gjort en fläck på axeln. Figuren med stänket.',
      (x, y) => i(x, y, [[17, 24, 2]]) ? (slump(x, y) < 0.5 ? 0 : 1) : strimma(x, y, [[16.5, 25, 42, 1], [19, 42, 50, 0.7]]) ? rinner(x, y) : y >= 51 && Math.hypot((x - 18) * 0.8, (y - 56) * 1.1) < 4.5 - slump(x, 1) * 1.5 ? 1 : undefined, K2),
  ] });
  // steg 3, måttligt (Björn: "för överdrivet"): tydligt mer än steg 2, men huden och kläderna syns mest
  const ruta = (d, y, l) => l.some(([a, b, c, e]) => d >= a && d <= b && y >= c && y <= e);
  VAL.push({ id: 'f13_blod3', namn: 'Genomblodig (steg 3)', typ: 'tre', slag: ['manniska'], vad: 'Steg B.67: den som blött mycket, så att det syns på avstånd. Tydligt mer än steg 2, men inte dränkt: större fläckar och blod som runnit på några ställen, och huden och kläderna syns mest. I spelet är det nu fläckar över nästan hela figuren (platshållare). Porträttet till vänster, figuren på kartan till höger: framifrån, från sidan och bakifrån. Din kommentar förra gången: ”för överdrivet”', versioner: [
    BILD('Ett sår i huvudet: blodet har täckt ena sidan av pannan, runnit i strimmor nedför kinden och gjort en stor fläck på bröstet.',
      (x, y) => { if (x >= 17 && x <= 31 && y >= 13 && y < 20 + slump(x >> 1, 1) * 3) return slump(x >> 1, y >> 1) < 0.25 ? 0 : 1;
        if (strimma(x, y, [[19, 20, 44, 1], [23.5, 21, 38, 0.8], [28, 21, 26, 0.6]])) return rinner(x, y);
        if (y >= 48 && Math.hypot((x - 24) * 0.9, (y - 55) * 1.1) < 7.5 - slump(x >> 1, y >> 2) * 2.5) return slump(x >> 1, y >> 1) < 0.3 ? 0 : 1;
        if (strimma(x, y, [[20, 58, 63, 0.8], [27, 59, 63, 0.9]])) return 0; },
      (dx, y, r) => { const d = Math.round(dx); if (r === 'bak') return ruta(d, y, [[-3, -1, 1, 3]]) ? 1 : K2(dx, y, r);
        if (ruta(d, y, r === 'sida' ? [[-2, -1, 1, 3], [-1, 0, 7, 10]] : [[-3, -2, 1, 4], [-4, -1, 7, 11]])) return slump(d, y) < 0.3 ? 0 : 1; return K2(dx, y, r); }),
    BILD('Blod ur näsan och munnen: den nedre delen av ansiktet är röd, och blodet har runnit i en lång fläck nedför bröstet.',
      (x, y) => { if (y >= 38 + slump(x, 2) * 3 && y <= 47 && Math.abs(x - 32) < 6 - (y - 38) * 0.15) return slump(x >> 1, y >> 1) < 0.3 ? 0 : 1;
        if (y >= 50 && Math.abs(x - 32 - Math.sin(y * 0.5)) < 7 - (y - 50) * 0.35 + slump(x >> 1, y >> 2) * 2) return slump(x >> 1, y >> 1) < 0.35 ? 0 : 1;
        if (strimma(x, y, [[29, 47, 52, 0.6], [35, 47, 50, 0.6]])) return 1; },
      (dx, y, r) => { const d = Math.round(dx); if (r === 'bak') return K2(dx, y, r);
        if (ruta(d, y, r === 'sida' ? [[0, 1, 4, 4], [0, 1, 7, 11]] : [[-1, 0, 4, 5], [-2, 1, 7, 10], [-1, 0, 11, 12]])) return slump(d, y) < 0.3 ? 0 : 1; return K2(dx, y, r); }),
    BILD('Ett sår i axeln: blodet har gjort axeln och överarmen röda och runnit i strimmor nedåt, och hen har torkat sig så att det är utsmetat på kinden.',
      (x, y) => { if (y >= 49 && Math.hypot((x - 46) * 0.85, y - 55) < 8 - slump(x >> 1, y >> 1) * 3) return slump(x >> 1, y >> 1) < 0.35 ? 0 : 1;
        if (strimma(x, y, [[41, 56, 63, 0.9], [50, 58, 63, 1]])) return 1;
        const t = (x - 39) / 7; if (t >= 0 && t <= 1 && Math.abs(y - (37 + t * 3)) < 1.2 * (1 - t * 0.6) && slump(x, y) > t * 0.5) return 1; },
      (dx, y, r) => { const d = Math.round(dx); if (ruta(d, y, r === 'bak' ? [[-5, -2, 7, 10]] : r === 'sida' ? [[0, 1, 7, 10]] : [[2, 5, 7, 11]])) return slump(d, y) < 0.3 ? 0 : 1; return K2(dx, y, r); }),
  ] });
})();
