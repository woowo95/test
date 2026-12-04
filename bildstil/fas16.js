// fas 16: ryktena och det okända på världskartan som ett prickmönster utan period (steg 16.1.116). Tre fält i rad: det byn
// känner (bara papperet), ryktena (skiffer 3 på varannan punkt) och det okända (ben 2 på var fjärde). Överst som i dag och
// som efter steget i full storlek, nederst samma kartbit fyra gånger förminskad, som när kartan är utzoomad
(() => {
  const H = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const FALT = 32, Z = 4;
  const punkt = (ny, falt, X, Y) => falt === 0 ? false : ny ? H(X, Y, 0x9e1c) < (falt === 1 ? 0.5 : 0.25) : falt === 1 ? (X + Y) % 2 === 0 : X % 2 === 0 && Y % 2 === 0;
  VAL.push({ id: 'f16_prickar', namn: 'Ryktena och det okända på världskartan', typ: 'janej', slag: [], vad: 'Steg 16.1.116: det okända (blekt) och ryktena (grått) ritas med ett fast prickmönster utan period, i stället för ett regelbundet rutmönster. Utzoomad viker det regelbundna mönstret ihop sig till släta fyrkanter i ett rutnät; det nya blir ett jämnt korn. Andelen färgade punkter är densamma. Från vänster: det byn känner, ryktena och det okända. Första raden är i dag och andra efter steget, i full storlek. Tredje och fjärde raden är samma sak fyra gånger förminskad, som när kartan är utzoomad. Säg ja om mönstret får vara kvar, eller nej med en kommentar.', versioner: [
    { text: 'Rad 1: i dag. Rad 2: efter steget. Rad 3 och 4: samma sak utzoomad.', w: 3 * FALT + 8, h: 4 * FALT + 20, rita: (B, P) => {
      const papper = P.i('ben', 3), farg = [papper, P.i('skiffer', 3), P.i('ben', 2)];
      const pix = (ny, X, Y) => { const f = Math.floor(X / (FALT * Z) * 1) % 3; return punkt(ny, f, X, Y) ? farg[f] : papper; };
      [false, true].forEach((ny, r) => { // full storlek
        for (let y = 0; y < FALT; y++) for (let x = 0; x < 3 * FALT; x++) { const f = Math.floor(x / FALT); B.satt(4 + x, 4 + r * (FALT + 4) + y, punkt(ny, f, x, y) ? farg[f] : papper); }
      });
      [false, true].forEach((ny, r) => { // fyra gånger förminskad: medelvärdet av 4 × 4 punkter, närmaste färg i paletten
        for (let y = 0; y < FALT; y++) for (let x = 0; x < 3 * FALT; x++) {
          const s = [0, 0, 0];
          for (let dy = 0; dy < Z; dy++) for (let dx = 0; dx < Z; dx++) { const X = x * Z + dx, Y = y * Z + dy, c = P.cols[pix(ny, X, Y)].rgb; s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; }
          const hex = '#' + s.map(v => Math.round(v / (Z * Z)).toString(16).padStart(2, '0')).join('');
          B.satt(4 + x, 4 + (2 + r) * (FALT + 4) + y, P.av(hex));
        }
      });
    } },
  ] });
})();

// fas 16: lederna och gradnätet på pergamentkartan (steg 16.1.117). Till vänster i dag, till höger efter steget. Överst land med
// en stig, en led och en väg; nederst havet med gradnätet
(() => {
  const W = 72, H = 40;
  VAL.push({ id: 'f16_leder', namn: 'Lederna och gradnätet på världskartan', typ: 'janej', slag: [], vad: 'Steg 16.1.117: lederna är det tydligaste bruna på världskartan, och gradnätet i havet är en svag bakgrund. I dag är alla leder en prickad linje en punkt bred, och gradnätet ritas i bruna block som ser ut som leder ut i havet. Efter steget får lederna samma bredd och färg som på den vanliga kartan (stigen smal, leden bredare och vägen bredast och ljus), fortfarande streckade som bläck, och gradnätet ritas med en ljus punkt per steg och glesare ringar. Till vänster i dag, till höger efter steget; överst land med en stig, en led och en väg, nederst havet. Säg ja om det får vara kvar, eller nej med en kommentar.', versioner: [
    { text: 'Vänster: i dag. Höger: efter steget. Överst lederna, nederst gradnätet i havet.', w: 2 * W + 12, h: 2 * H + 12, rita: (B, P) => {
      const papper = P.i('ben', 3), hav = P.i('skiffer', 3), led = { stig: [P.i('jord', 2), 1], led: [P.i('jord', 3), 2], vag: [P.i('ben', 2), 3] };
      [0, 1].forEach(ny => {
        const ox = 4 + ny * (W + 4);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { B.satt(ox + x, 4 + y, papper); B.satt(ox + x, 8 + H + y, hav); }
        ['stig', 'led', 'vag'].forEach((k, n) => { // tre vågräta leder
          const [c, b] = ny ? led[k] : [P.i('jord', 3), 1], y0 = 8 + n * 12;
          for (let x = 4; x < W - 4; x++) if ((x - 4) % 4 < 2) for (let d = 0; d < b; d++) B.satt(ox + x, 4 + y0 + d - Math.floor(b / 2), c);
        });
        // gradnätet: en båge och två ekrar
        const cx = W / 2, cy = H + 30, R = 34;
        const prick = (x, y) => { const X = Math.round(x), Y = Math.round(y); if (Y < 0 || Y >= H || X < 0 || X >= W) return; if (ny) B.satt(ox + X, 8 + H + Y, papper); else for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 4; dx++) if (Y + dy < H && X + dx < W) B.satt(ox + X + dx, 8 + H + Y + dy, P.i('jord', 1)); };
        const steg = ny ? 1 : 4;
        for (let k = 0; k < 200; k++) { const a = Math.PI + k / 200 * Math.PI, t = k * Math.PI * R / 200; if (Math.floor(t / steg / 2) % 2 === 0 || !ny && Math.floor(t / 4) % 2 === 0) prick(cx + Math.cos(a) * R - (ny ? 0 : 2), cy + Math.sin(a) * R - (ny ? 0 : 2)); }
        for (const a of [-2.2, -0.95]) for (let t = 0; t < 60; t += steg) if (Math.floor(t / (ny ? 4 : 4)) % 2 === 0) prick(cx + Math.cos(a) * t - (ny ? 0 : 2), cy + Math.sin(a) * t - (ny ? 0 : 2));
      });
    } },
  ] });
})();

// fas 16: platshållarna från 15.1 i tre versioner var (steg 16.1.137): färdernas tecken, byarnas tecken med märkena, hycklaren,
// oxen och hästen och skyltarna öppet, stängt och kö. Varje version visas i sitt sammanhang: tecknen på en bit av
// pergamentkartan (16 punkter per ruta), hycklaren vid en kolonists namn, djuren på gräset och i djurets ruta och skyltarna i
// husets ruta
(() => {
  const { ell, linje, tri, poly, och, utan, rakt, former, lagg, bredd, gras } = window.F7;
  const L = { o: 'kol0', k: 'kol0', K: 'kol2', w: 'ben3', W: 'ben2', v: 'ben1', j: 'jord1', J: 'jord2', l: 'jord3', e: 'jord0', y: 'senap3', Y: 'senap2', u: 'senap1',
    r: 'rost2', R: 'rost1', q: 'rost3', n: 'rost0', g: 'oliv1', G: 'oliv2', h: 'oliv3', s: 'skiffer1', S: 'skiffer2', t: 'skiffer3', b: 'barr1' };
  const T = (lista, kontur = true) => former(16, 16, lista, kontur); // ett tecken eller en symbol, 16 × 16
  const rad = s => s.map(r => r.padEnd(16, '.')); // färdiga rader fylls ut till 16
  // ---------- sammanhangen ----------
  // en bit av pergamentkartan med en streckad led genom, och tecknen på var sin ruta (rutorna har en tom ruta emellan)
  const KARTA = (text, rutor) => ({ text, w: rutor.length * 20 + 4, h: 24, rita: (B, P) => {
    const papper = P.i('ben', 3), led = P.i('jord', 3);
    for (let y = 0; y < 24; y++) for (let x = 0; x < rutor.length * 20 + 4; x++) B.satt(x, y, papper);
    for (let x = 0; x < rutor.length * 20 + 4; x++) if (x % 4 < 2) { B.satt(x, 20, led); B.satt(x, 21, led); }
    rutor.forEach((lager, i) => { for (const r of lager) lagg(B, r, L, 4 + i * 20, 4, false); });
  } });
  // en rad i panelen (spelets mörka panel): bilder och ord bredvid varandra; ett ord skrivs med en liten bokstavsform
  const BOKST = { U: ['1.1', '1.1', '1.1', '1.1', '111'], L: ['1..', '1..', '1..', '1..', '111'], F: ['111', '1..', '11.', '1..', '1..'], E: ['111', '1..', '11.', '1..', '111'], I: ['1', '1', '1', '1', '1'], R: ['11.', '1.1', '11.', '1.1', '1.1'], A: ['.1.', '1.1', '111', '1.1', '1.1'], S: ['.11', '1..', '.1.', '..1', '11.'], K: ['1.1', '1.1', '11.', '1.1', '1.1'] };
  const ord = (B, s, x, y, c) => { for (const ch of s) { const g = BOKST[ch]; g.forEach((r, j) => [...r].forEach((v, i) => { if (v === '1') for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) B.satt(x + i * 2 + a, y + j * 2 + b, c); })); x += g[0].length * 2 + 2; } return x; };
  const PANEL = (text, w, rader, h = 24) => ({ text, w, h: rader.length * h, rita: (B, P) => {
    const bg = P.i('kol', 1), ram = P.i('kol', 2);
    for (let y = 0; y < rader.length * h; y++) for (let x = 0; x < w; x++) B.satt(x, y, bg);
    rader.forEach((delar, n) => {
      for (let x = 0; x < w; x++) B.satt(x, n * h + h - 1, ram);
      let x = 4;
      for (const d of delar) {
        if (typeof d === 'string') x = ord(B, d, x, n * h + 7, P.i('ben', 3)) + 4;
        else if (d.ikon) { ritaIkon(B, d.ikon, x, n * h + 4); x += 20; }
        else { lagg(B, d, L, x, n * h + 4, false); x += bredd(d) + 4; }
      }
    });
  } });

  // ---------- färdernas tecken: flocken, karavanen, packdjuret och sällskapet ----------
  const pers = (cx, kropp, y0 = 0, b = 1.5) => [[ell(cx, 3 + y0, 1.5, 1.5), 'q'], [rakt(cx - b, 5.6 + y0, cx + b, 10 + y0), kropp], [linje([[cx - 0.4, 10 + y0], [cx - 1.4, 14]], 0.6), 'e'], [linje([[cx + 0.4, 10 + y0], [cx + 1.4, 14]], 0.6), 'e']];
  const figurer = {
    flock: T([...[[2, 1], [7, 0], [12, 1]].flatMap(([cx, y0]) => [...pers(cx, 'R', y0, 1), [linje([[cx + 2, 13], [cx + 2, 2.5]], 0.45), 'J'], [tri([cx + 1.3, 2.6], [cx + 2.7, 2.6], [cx + 2, 0]), 'S']])]),
    karavan: T([[utan(ell(5.5, 7, 5, 3.5), rakt(0, 7, 16, 16)), 'W'], [rakt(0.5, 7, 10.5, 10.5), 'J'], [rakt(0.5, 7, 10.5, 8), 'l'], [ell(3, 11.5, 1.9, 1.9), 'k'], [ell(8.5, 11.5, 1.9, 1.9), 'k'], [ell(3, 11.5, 0.6, 0.6), 'J'], [ell(8.5, 11.5, 0.6, 0.6), 'J'],
      [linje([[10.5, 9], [12, 9]], 0.5), 'j'], [ell(13.3, 8.5, 2.2, 1.6), 'e'], [ell(15, 6.8, 0.9, 1.1), 'e'], [linje([[12.3, 9.5], [12.3, 13.5]], 0.5), 'e'], [linje([[14.3, 9.5], [14.3, 13.5]], 0.5), 'e']]),
    packdjur: T([[ell(6, 8.5, 4.5, 2.3), 'J'], [linje([[9, 7.5], [10.5, 5]], 1.2), 'J'], [ell(11, 4.5, 1.4, 1.1), 'J'], ...[2.5, 4.5, 7.5, 9.5].map(x => [linje([[x, 10], [x, 13.5]], 0.5), 'e']), [rakt(3, 4.5, 9, 7.5), 'r'], [rakt(5.5, 4.5, 6.5, 7.5), 'Y'],
      [linje([[11.5, 5], [13, 6.5]], 0.3), 'e'], [ell(14.3, 3.5, 1.3, 1.3), 'q'], [rakt(13.5, 5, 15.5, 10), 'G'], [linje([[14.3, 10], [13.5, 14]], 0.5), 'e'], [linje([[14.8, 10], [15.5, 14]], 0.5), 'e']]),
    sallskap: T([...pers(5.5, 'G'), ...pers(11.5, 'r'), [linje([[4.5, 7], [1.5, 2.5]], 0.5), 'J'], [ell(1.7, 2.2, 1.5, 1.4), 'l']]),
  };
  // spåren: fotsteg (två punkter snett), hovar (block) och hjulspår i bläck, snett uppåt åt höger, med en pil i änden
  const SP = (...lager) => { const g = Array.from({ length: 16 }, () => Array(16).fill('.')), p = (x, y, c) => { if (x >= 0 && y >= 0 && x < 16 && y < 16) g[y][x] = c; };
    for (const f of lager) f(p); return g.map(r => r.join('')); };
  const fotspar = (x0, y0, n) => p => { for (let i = 0; i < n; i++) { const x = x0 + i * 3 + (i % 2), y = y0 - i * 3 + (i % 2); p(x, y, 'e'); p(x + 1, y - 1, 'e'); } };
  const hovspar = (x0, y0, n) => p => { for (let i = 0; i < n; i++) { const x = x0 + i * 3, y = y0 - i * 3; p(x, y, 'j'); p(x + 1, y, 'j'); p(x, y - 1, 'j'); } };
  const hjulspar = (x0, y0) => p => { for (let i = 0; i < 12; i++) if (i % 3 < 2) p(x0 + i, y0 - i, 'e'); };
  const pil = (x, y, c = 'e') => p => { p(x - 2, y, c); p(x - 1, y, c); p(x, y, c); p(x, y + 1, c); p(x, y + 2, c); p(x - 1, y + 1, c); };
  const spar = {
    flock: SP(fotspar(0, 15, 4), fotspar(3, 15, 4), fotspar(0, 11, 3), p => { for (const [x, y] of [[10, 5], [11, 4], [12, 3], [13, 2], [14, 1], [12, 1], [13, 1], [14, 2], [14, 3], [12, 2], [13, 3]]) p(x, y, 'R'); p(9, 6, 'J'); p(8, 7, 'J'); }),
    karavan: SP(hjulspar(1, 14), hjulspar(4, 15), hovspar(3, 15, 4), pil(15, 1)),
    packdjur: SP(fotspar(0, 14, 4), hovspar(4, 15, 4), pil(15, 1)),
    sallskap: SP(fotspar(0, 14, 4), fotspar(3, 15, 4), pil(15, 1)),
  };
  // emblemen: en sak som står för färden
  const emblem = {
    flock: T([[linje([[2, 14], [13, 3]], 0.6), 'J'], [linje([[14, 14], [3, 3]], 0.6), 'J'], [tri([12, 1.5], [15, 1], [14.5, 4]), 'S'], [tri([4, 1.5], [1, 1], [1.5, 4]), 'S'], [ell(8, 9, 3.8, 3.8), 'R'], [ell(8, 9, 1.1, 1.1), 'Y']]),
    karavan: T([[utan(ell(8, 8, 6.8, 6.8), ell(8, 8, 4.8, 4.8)), 'J'], ...[0, 1, 2, 3].map(i => { const a = i * Math.PI / 4; return [linje([[8 - Math.cos(a) * 5, 8 - Math.sin(a) * 5], [8 + Math.cos(a) * 5, 8 + Math.sin(a) * 5]], 0.5), 'j']; }), [ell(8, 8, 1.6, 1.6), 'e']]),
    packdjur: T([[ell(8, 5, 4.5, 2.4), 'J'], [rakt(3.5, 4, 12.5, 5), 'l'], [rakt(2.5, 6, 13.5, 7), 'e'], [ell(4, 10.5, 2.6, 3.4), 'W'], [ell(12, 10.5, 2.6, 3.4), 'W'], [rakt(3, 8.5, 5, 9.5), 'v'], [rakt(11, 8.5, 13, 9.5), 'v']]),
    sallskap: T([[linje([[3, 15], [11, 4]], 0.7), 'J'], [ell(11.5, 4, 3, 2.6), 'r'], [tri([12, 1.5], [15, 0], [14, 3]), 'r'], [linje([[10, 5], [13, 3.5]], 0.4), 'R']]),
  };
  const fard = ['flock', 'karavan', 'packdjur', 'sallskap'];
  VAL.push({ id: 'f16_fardtecken', namn: 'Färdernas tecken på världskartan', typ: 'tre', slag: [], vad: 'Steg 16.1.137: tecknen för färderna på världskartan, en ruta stort (16 punkter). Från vänster: flocken (beväpnad, på väg att anfalla), karavanen (med vagn), packdjuret och sällskapet till fots. Visas på en bit av pergamentkartan med en led. I dag är de enkla figurer (platshållare från 15.1.79).', versioner: [
    KARTA('Figurerna: de som färdas, från sidan på väg åt höger. Flocken i rött med spjut, karavanen med en täckt vagn och ett dragdjur, packdjuret lett av en vandrare och sällskapet två vandrare med ett knyte.', fard.map(k => [figurer[k]])),
    KARTA('Spåren: det färden lämnar efter sig, i bläck snett uppåt åt höger. Flocken många fotsteg och en röd spjutspets, karavanen två hjulspår med hovar emellan, packdjuret fotsteg bredvid hovar, sällskapet två rader fotsteg och en pil.', fard.map(k => [spar[k]])),
    KARTA('Emblemen: en sak som står för färden. Flocken korsade spjut bakom en röd sköld, karavanen ett vagnshjul, packdjuret en packsadel med två säckar, sällskapet en vandringsstav med ett knyte.', fard.map(k => [emblem[k]])),
  ] });

  // ---------- byarnas tecken i tre storlekar, märkena för hållningen och kriget ----------
  const gavel = (x, y, w) => [[rakt(x, y, x + w, y + 4), 'J'], [rakt(x, y, x + w, y + 1), 'l'], [rakt(x + 0.5, y + 4, x + w - 0.5, y + 7), 'W'], [rakt(x + w / 2 - 0.5, y + 5, x + w / 2 + 0.5, y + 7), 'e']];
  const ring = (cx, cy, rx, ry, port = false) => [[utan(utan(ell(cx, cy, rx, ry), ell(cx, cy, rx - 1.2, ry - 1.1)), port ? rakt(cx - 1, cy, cx + 1, 16) : () => false), (x, y) => Math.floor(x + y) % 2 ? 'J' : 'e']];
  const tak = (x, y) => [[rakt(x, y, x + 4, y + 1), 'l'], [rakt(x, y + 1, x + 4, y + 2), 'J'], [rakt(x, y + 2, x + 4, y + 3), 'W']];
  const hydda = (cx, cy, r) => [[utan(ell(cx, cy + 1.5, r - 0.4, r * 0.65), rakt(0, 0, 16, cy + 1)), 'W'], [ell(cx, cy, r, r * 0.7), 'u'], [ell(cx, cy - 0.5, r * 0.35, r * 0.3), 'Y'], [rakt(cx - 0.5, cy + r * 0.7 - 0.3, cx + 0.5, cy + r * 0.7 + 1.5), 'e']];
  const by = {
    gavel: { hus: T(gavel(2.5, 5, 11)), hus2: T([...gavel(1, 3, 8), ...gavel(7.5, 8, 8)]), hus3: T([...gavel(0.5, 1.5, 7), ...gavel(8.5, 2.5, 7), ...gavel(4, 8.5, 8)]),
      van: rad(['kkk', 'kGGk', 'kGGGk', 'kGGk', 'kkk', 'k', 'k']), ovan: rad(['kkk', 'kRRk', 'kRRRk', 'kRRk', 'kkk', 'k', 'k']), krig: rad(['', '', '', '', '', '', '', '', '', '', 'k...k', 'ksksk', '.ksk', 'kYkYk', 'Yk.kY', 'k...k']) },
    gard: { hus: T([...ring(8, 9.5, 5, 4), ...tak(6, 8)]), hus2: T([...ring(8, 9, 6.6, 5.2), ...tak(3.5, 6), ...tak(8.5, 8.5)]), hus3: T([...ring(8, 8.5, 7.6, 6.6, true), ...tak(3, 4), ...tak(9, 3.5), ...tak(5.5, 8.5)]),
      van: rad(['kkkkk', 'kGGGk', 'kGGGk', 'kGGGk', '.kGk', '..k']), ovan: rad(['kkkkk', 'kRRRk', 'kRRRk', 'kRRRk', '.kRk', '..k']), krig: rad(['', '', '', '', '', '', '', '', '', '', '..k', '.kYk', '.kYk', 'kRYRk', 'kRRRk', '.kkk']) },
    hydda: { hus: T(hydda(8, 8, 5)), hus2: T([...hydda(5, 6, 3.6), ...hydda(11, 9.5, 3.6)]), hus3: T([...hydda(4.5, 5, 3.4), ...hydda(11.5, 5, 3.4), ...hydda(8, 10.5, 3.6)]),
      van: rad(['..k', '.kGk', 'kGGGk', '.kGk', '..k']), ovan: rad(['..k', '.kRk', 'kRRRk', '.kRk', '..k']), krig: rad(['', '', '', '', '', '', '', '', '', '', '..k', '.kRk', '.kRk', 'kRRRk', '..J', '..J']) },
  };
  const rand = rader => rader.map((r, y) => [...r].map((c, x) => c !== '.' ? c : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dx, dy]) => (rader[y + dy] || '')[x + dx] > '.') ? 'w' : '.').join(''));
  const byKarta = (text, b) => KARTA(text, [[b.hus], [b.hus2], [b.hus3], [b.hus2, rand(b.van)], [b.hus3, rand(b.ovan), rand(b.krig)]]);
  VAL.push({ id: 'f16_bytecken', namn: 'Byarnas tecken på världskartan', typ: 'tre', slag: [], vad: 'Steg 16.1.137: byarnas tecken på världskartan, en ruta stort, i tre storlekar efter hur många som bor där (till 15, till 40 och fler). Märket i rutans övre vänstra hörn säger om byn är vänlig (grönt) eller ovänlig (rött), och märket nere till vänster att den är i krig. Från vänster: liten, mellan, stor, mellan och vänlig, stor och ovänlig i krig. I dag är det enkla hus och fyrkanter (platshållare från 15.1.80).', versioner: [
    byKarta('Gavelhusen: ett, två och tre hus snett uppifrån, taket och en ljus vägg med dörr. Märket är en vimpel på en stång, kriget två korsade svärd.', by.gavel),
    byKarta('Gärdet: byn ovanifrån som en ring av pålar runt taken; ringen växer med byn och den stora har en port. Märket är en sköld, kriget en låga.', by.gard),
    byKarta('Hyddorna: runda hyddor med halmtak och en ljus vägg, en, två och tre. Märket är en romb, kriget en röd spjutspets.', by.hydda),
  ] });

  // ---------- hycklaren: symbolen vid en kolonists namn ----------
  const hyck = [
    T([[linje([[3, 14.5], [11, 14], [12.5, 11.5], [10.5, 9.5], [5, 9.5], [3.5, 7.5], [5, 5.5], [9, 5.5]], 1.2), (x, y) => Math.floor(x + y) % 3 ? 'G' : 'g'], [ell(10.5, 5, 2.2, 1.7), 'G'], [rakt(10.5, 4, 11.5, 5), 'Y'], [linje([[12.5, 5.5], [14.5, 5.5]], 0.4), 'R'], [rakt(14.5, 4.5, 15.5, 5.5), 'R'], [rakt(14.5, 6, 15.5, 7), 'R']]),
    T([[ell(10, 6.5, 4.5, 5.5), 'S'], [rakt(11.5, 4, 12.5, 5), 'k'], [rakt(10.5, 9.5, 13.5, 10.5), 'k'], [rakt(12.5, 10.5, 13.5, 11.5), 'k'], [rakt(10.5, 10.5, 11.5, 11.5), 'k'], [ell(6.5, 8.5, 4.3, 5), 'w'], [rakt(4, 7, 5, 8), 'k'], [rakt(8, 7, 9, 8), 'k'], [rakt(4, 11, 9, 12), 'k'], [rakt(3, 10, 4, 11), 'k'], [rakt(9, 10, 10, 11), 'k'], [linje([[5, 13.5], [3, 15.5]], 0.6), 'J']]),
    T([[linje([[3, 15], [5.8, 10]], 1), 'J'], [linje([[8.2, 7.6], [10, 4]], 1), 'J'], [linje([[10, 4], [10.8, 1.8], [13, 1.2], [14.5, 2.6], [14, 5]], 0.9), 'Y'], [rakt(6, 9, 7, 10), 'l'], [rakt(5, 8, 6, 9), 'l'], [rakt(7, 9, 8, 10), 'l'], [rakt(8, 9, 9, 10), 'l']]),
  ];
  VAL.push({ id: 'f16_hycklare', namn: 'Hycklaren', typ: 'tre', slag: [], vad: 'Steg 16.1.137: symbolen vid namnet på den som har ryktet att vara en hycklare: en präst som brutit mot ett av trons bud. 16 punkter, i panelen bredvid namnet. I dag en enkel orm (platshållare från 15.1.127).', versioner: [
    PANEL('Ormen: en orm i en slinga med en kluven röd tunga.', 52, [[hyck[0], 'ULF']]),
    PANEL('Masken: ett ljust leende ansikte på en pinne, hållet framför ett mörkt surt.', 52, [[hyck[1], 'ULF']]),
    PANEL('Den brutna staven: prästens stav med den gyllene kroken, bruten i två delar.', 52, [[hyck[2], 'ULF']]),
  ] });

  // ---------- skyltarna öppet, stängt och kö i husets ruta ----------
  const skylt = {
    dorr: [T([[rakt(3.5, 2, 12.5, 15), 'e'], [rakt(4.5, 3, 11.5, 15), 'Y'], [rakt(5.5, 4, 10.5, 15), 'y'], [poly([[11.5, 3], [14.5, 1.5], [14.5, 15.5], [11.5, 15]]), 'J']]),
      T([[rakt(3.5, 2, 12.5, 15), 'e'], [rakt(4.5, 3, 11.5, 15), 'J'], [rakt(6.5, 3, 7.5, 15), 'j'], [rakt(9, 3, 10, 15), 'j'], [rakt(1.5, 8, 14.5, 10), 'S']]),
      T([2.5, 8, 13.5].flatMap((x, i) => [[utan(ell(x, 13, 2.4, 3.2), rakt(0, 14, 16, 16)), i === 1 ? 'G' : 'r'], [ell(x, 6.5 + (i === 1 ? -1 : 0), 1.7, 1.7), 'q']]))],
    stang: [T([[rakt(1.5, 0.5, 2.5, 15.5), 'e'], [rakt(1.5, 1, 14.5, 2), 'e'], [rakt(5, 2, 6, 4), 'k'], [rakt(12, 2, 13, 4), 'k'], [rakt(3.5, 4, 14.5, 11), 'l'], [rakt(3.5, 4, 14.5, 5), 'J'], [utan(ell(9, 7.5, 2.4, 2.4), ell(9, 7.5, 1.2, 1.2)), 'G']]),
      T([[rakt(1.5, 0.5, 2.5, 15.5), 'e'], [rakt(1.5, 1, 14.5, 2), 'e'], [rakt(5, 2, 6, 4), 'k'], [poly([[3.5, 4], [14.5, 7], [14.5, 14], [3.5, 11]]), 'J'], [linje([[6, 6], [12, 11.5]], 0.6), 'R'], [linje([[12, 7], [6, 10.5]], 0.6), 'R']]),
      T([[3, 12.5], [8, 8.5], [13, 4.5]].flatMap(([x, y]) => [[ell(x, y, 2.6, 1.7), 'r'], [ell(x, y, 1.4, 1.4), 'e']]))],
    lucka: [T([[rakt(0.5, 3, 15.5, 15.5), 'J'], [rakt(0.5, 7, 15.5, 8), 'j'], [rakt(0.5, 12, 15.5, 13), 'j'], [rakt(3.5, 5, 12.5, 10), 'e'], [rakt(2.5, 0.5, 13.5, 3), 'l'], [linje([[4, 3], [4, 5]], 0.4), 'e'], [rakt(2.5, 10, 13.5, 12), 'W'], [ell(6, 9, 1.3, 1.1), 'Y'], [ell(9.5, 9, 1.5, 1.1), 'r']]),
      T([[rakt(0.5, 3, 15.5, 15.5), 'J'], [rakt(0.5, 7, 15.5, 8), 'j'], [rakt(0.5, 12, 15.5, 13), 'j'], [rakt(3.5, 5, 12.5, 11), 'l'], [rakt(3.5, 7.5, 12.5, 8.5), 'J'], [utan(ell(8, 9.5, 1.5, 1.5), ell(8, 9.5, 0.6, 0.6)), 'k'], [rakt(6.5, 10.5, 9.5, 13.5), 'S'], [rakt(7.5, 11.5, 8.5, 12.5), 'k']]),
      T([[rakt(3.5, 0.5, 12.5, 2), 'J'], [rakt(3.5, 14, 12.5, 15.5), 'J'], [poly([[4.5, 2], [11.5, 2], [8.5, 8], [7.5, 8]]), 'W'], [poly([[7.5, 8], [8.5, 8], [11.5, 14], [4.5, 14]]), 'W'], [poly([[6, 4], [10, 4], [8.5, 7.5], [7.5, 7.5]]), 'Y'], [poly([[7.5, 10], [8.5, 10], [11, 14], [5, 14]]), 'Y']])],
  };
  const skyltRad = s => [[{ ikon: 'hus' }, s[0], s[1], s[2]]];
  VAL.push({ id: 'f16_skyltar', namn: 'Skyltarna öppet, stängt och kö', typ: 'tre', slag: [], vad: 'Steg 16.1.137: symbolerna i husets ruta för en affär: om verksamheten har öppet eller stängt, och hur många som står i kö. 16 punkter. Från vänster: huset, öppet, stängt och kön. I dag en gyllene och en stängd dörr och tre små figurer (platshållare från 15.1.163).', versioner: [
    PANEL('Dörren: öppet är en dörr på vid gavel med varmt ljus inne, stängt en dörr med en bom tvärs över, och kön tre som väntar.', 92, skyltRad(skylt.dorr)),
    PANEL('Skylten på stången: öppet är skylten med en grön krans, stängt skylten som hänger snett i en kedja med ett rött kryss, och kön ovanifrån: tre huvuden med axlar på rad.', 92, skyltRad(skylt.stang)),
    PANEL('Luckan: öppet är luckan uppfälld över disken med varor på, stängt luckan nerfälld med ett hänglås, och kön ett timglas.', 92, skyltRad(skylt.lucka)),
  ] });

  // ---------- oxen och hästen: på gräset bredvid en kolonist, och i djurets ruta ----------
  const DW = 28, DH = 20;
  const ben = (xs, y0, y1, r, lut = []) => xs.map((x, i) => [linje([[x, y0], [x + (lut[i] || 0), y1]], r), 'e']);
  const kropp = (ton, skugga) => (x, y) => y > 11.6 ? skugga : ton;
  const djur = {
    stå: {
      oxe: former(DW, DH, [[ell(16, 9, 9, 4.6), kropp('j', 'e')], [ell(11, 5.8, 3.2, 2), 'j'], [linje([[6, 8], [10, 8]], 2.8), 'j'], [ell(5, 8, 3, 2.6), 'j'], [ell(3.2, 9.8, 1.8, 1.4), 'J'], [linje([[4.5, 5.6], [2.8, 3.5], [3.6, 1.2]], 0.6), 'w'], [linje([[6, 5.6], [7.8, 3.5], [7.2, 1.2]], 0.6), 'w'],
        ...ben([9, 13, 19, 23], 12, 18.5, 0.9), [linje([[24.5, 7], [26, 14]], 0.5), 'e'], [ell(26, 14.5, 0.8, 1.2), 'e']]),
      hast: former(DW, DH, [[ell(16, 9, 8, 3.8), kropp('W', 'v')], [linje([[10, 7.5], [6.5, 3.5]], 2.2), 'W'], [linje([[6.5, 3.5], [2.5, 6.5]], 1.5), 'W'], [tri([6, 0.6], [7.2, 2.5], [5.4, 2.5]), 'W'], [linje([[11, 5.5], [7.2, 1.6]], 0.8), 'K'],
        ...ben([10, 13, 19.5, 22.5], 11.5, 18.5, 0.7), [linje([[23.5, 7], [26, 9.5], [25.5, 15]], 1), 'K']]),
    },
    beta: {
      oxe: former(DW, DH, [[ell(16, 8.5, 9, 4.4), kropp('j', 'e')], [ell(11.5, 5.6, 3, 1.8), 'j'], [linje([[10, 8], [5.5, 14]], 2.6), 'j'], [ell(4.5, 15.5, 2.6, 2.2), 'j'], [ell(3, 17, 1.6, 1.2), 'J'], [linje([[5.5, 13.5], [7.5, 12]], 0.6), 'w'], [linje([[3.5, 13.8], [2, 12.3]], 0.6), 'w'],
        ...ben([9.5, 13.5, 19, 23], 11.5, 18.5, 0.9), [linje([[24.5, 7], [25.8, 14]], 0.5), 'e'], [ell(25.8, 14.5, 0.8, 1.2), 'e']]),
      hast: former(DW, DH, [[ell(16, 8.5, 8, 3.8), kropp('W', 'v')], [linje([[10, 8], [5.5, 14.5]], 2), 'W'], [linje([[5.5, 14.5], [3.5, 17.5]], 1.5), 'W'], [linje([[10.5, 6], [5.5, 12.5]], 0.8), 'K'],
        ...ben([10, 13, 19.5, 22.5], 11, 18.5, 0.7), [linje([[23.5, 7], [26.5, 10], [26, 16]], 1), 'K']]),
    },
    sele: {
      oxe: former(DW, DH, [[ell(16, 9, 9, 4.6), kropp('j', 'e')], [linje([[6, 9], [10, 8]], 2.8), 'j'], [ell(4.5, 9.6, 3, 2.4), 'j'], [ell(2.6, 11, 1.6, 1.3), 'J'], [linje([[4.5, 7.5], [3.5, 5.5]], 0.6), 'w'], [linje([[6, 7.5], [7, 5.5]], 0.6), 'w'],
        [rakt(6.5, 4.5, 11.5, 6), 'l'], [rakt(7.5, 6, 8.5, 11), 'J'], [linje([[11, 6], [27, 8]], 0.4), 'e'],
        ...ben([9, 13, 19, 23], 12, 18.5, 0.9, [-2.5, 2, -2, 2.5])]),
      hast: former(DW, DH, [[ell(16, 9, 8, 3.8), kropp('W', 'v')], [linje([[10, 8], [5.5, 6]], 2.2), 'W'], [linje([[5.5, 6], [2, 8.5]], 1.5), 'W'], [tri([5.5, 3], [6.5, 5], [4.6, 5]), 'W'], [linje([[10, 6.2], [6, 4.5]], 0.7), 'K'],
        [utan(ell(8.5, 7.5, 2, 3.2), ell(8.5, 7.5, 0.8, 2)), 'r'], [linje([[10, 8.5], [27, 9]], 0.4), 'e'],
        ...ben([10, 13, 19.5, 22.5], 11.5, 18.5, 0.7, [-2.5, 2, -2, 2.5]), [linje([[23.5, 7], [26.5, 8.5], [26.5, 13]], 1), 'K']]),
    },
  };
  const visaDjur = (text, d) => ({ text, w: 96, h: 70, rita: (B, P) => {
    gras(B, 0, 0, 96, 32);
    lagg(B, d.oxe, L, 4, 6); lagg(B, d.hast, L, 34, 6); ritaPerson(B, 0, 70, 5);
    const bg = P.i('kol', 1), ram = P.i('kol', 2);
    for (let y = 32; y < 70; y++) for (let x = 0; x < 96; x++) B.satt(x, y, P.i('kol', 0));
    [d.oxe, d.hast].forEach((r, i) => {
      const x0 = 4 + i * 46, y0 = 36;
      for (let y = 0; y < 30; y++) for (let x = 0; x < 42; x++) B.satt(x0 + x, y0 + y, x === 0 || y === 0 || x === 41 || y === 29 ? ram : bg);
      lagg(B, r, L, x0 + 7, y0 + 3, false);
      for (let x = 0; x < 30; x++) B.satt(x0 + 6 + x, y0 + 25, x < (i ? 22 : 15) ? P.i('oliv', 2) : P.i('kol', 2));
    });
  } });
  VAL.push({ id: 'f16_tamdjur', namn: 'Oxen och hästen', typ: 'tre', slag: [], vad: 'Steg 16.1.137: oxen och hästen, som drar släden, vagnen och plogen. Från sidan som kon, ungefär lika stora. Överst på gräset bredvid en kolonist, nederst i djurets ruta (med mättnaden under). I dag är de kons bild i andra färger (platshållare från 15.1.150).', versioner: [
    visaDjur('Stående: oxen tung med puckel och lyrformade horn, hästen med upprest hals, svart man och svans.', djur.stå),
    visaDjur('Betande: båda med huvudet nere i gräset; oxen med korta horn.', djur.beta),
    visaDjur('I sele, i steg: oxen med ett ok över nacken och hästen med en röd bogkrage, båda med dragremmen bakåt och benen i steg.', djur.sele),
  ] });
})();

// ---------- steg 16.1.144: hantverkets hammare och slaktens kniv över huvudet ----------
// Symbolerna över huvudet är 8 × 8 punkter i en mörk rundad ruta (10 × 10) ovanför kolonisten, som i spelet (ui/manniskor.ts).
// Tecknen: w ljust (#dad0bb), a grått (#8a9c9e), r blod (rost). Varje version visas över en kolonist på gräset och tre gånger förstorad bredvid.
(() => {
  const { gras } = window.F7;
  const farg = (P, c) => c === 'w' ? P.fran('#dad0bb') : c === 'a' ? P.fran('#8a9c9e') : c === 'r' ? P.i('rost', 1) : -1;
  const sym = (B, P, rader, x0, y0, s = 1) => rader.forEach((r, y) => [...r].forEach((c, x) => { const f = farg(P, c); if (f >= 0) for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) B.satt(x0 + x * s + i, y0 + y * s + j, f); }));
  const ruta = (B, P, x0, y0, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const hörn = (x === 0 || x === w - 1) && (y === 0 || y === h - 1); if (!hörn) B.satt(x0 + x, y0 + y, P.i('kol', 0)); } };
  // en kolonist på gräset med symbolen i rutan över huvudet, och symbolen tre gånger förstorad till höger
  const visa = (B, P, rader, x0, n) => {
    gras(B, x0, 0, 56, 40);
    ritaPerson(B, n, x0 + 5, 16);
    ruta(B, P, x0 + 7, 3, 10, 10); sym(B, P, rader, x0 + 8, 4);
    ruta(B, P, x0 + 26, 7, 28, 28); sym(B, P, rader, x0 + 28, 9, 3);
  };
  const kort = (text, rader, n) => ({ text, w: 56, h: 40, rita: (B, P) => visa(B, P, rader, 0, n) });

  const hammare = [
    '...ww...',
    '..www...',
    '.www....',
    'wwwaa...',
    'ww..aa..',
    '.....aa.',
    '......aa',
    '.......a',
  ];
  VAL.push({ id: 'f16_hammare', namn: 'Hantverkets symbol: hammaren', typ: 'janej', slag: [], vad: 'Steg 16.1.144: symbolen över huvudet på den som gör hantverk (a_hantverk) blir en hammare i stället för ett vitt T, så att man ser på kartan vem som arbetar med händerna. Matlagningen får matens symbol och slakten en kniv (kortet Slaktens kniv). Överst i dag, nederst efter steget: över en kolonist på gräset, och tre gånger förstorad till höger. Säg ja om hammaren får bli symbolen, eller nej med en kommentar.', idag: 'Ett vitt T.', versioner: [
    { text: 'Överst i dag (ett vitt T), nederst hammaren: snett som den hålls i ett slag: ett avlångt ljust huvud uppe till vänster och ett grått skaft ner mot höger.', w: 56, h: 80, rita: (B, P) => {
      const B1 = { satt: (x, y, i) => B.satt(x, y, i), morka: (x, y) => B.morka(x, y), P };
      visa(B1, P, IKONER.PIX.a_hantverk, 0, 2);
      const B2 = { satt: (x, y, i) => B.satt(x, y + 40, i), morka: (x, y) => B.morka(x, y + 40), P };
      visa(B2, P, hammare, 0, 2);
    } },
  ] });

  VAL.push({ id: 'f16_kniv', namn: 'Slaktens kniv', typ: 'tre', slag: [], vad: 'Steg 16.1.144: symbolen över huvudet på den som slaktar eller avlivar ett djur (a_kniv), så att man ser på kartan vem som slaktar och vem som lagar mat (matens symbol). 8 punkter som de andra symbolerna för arbete, i den mörka rutan ovanför kolonisten; tre gånger förstorad till höger. I dag en enkel kniv snett (platshållare).', versioner: [
    kort('Rak kniv snett uppåt: ett ljust blad med spetsen uppe till höger och ett grått skaft.', [
      '.......w',
      '......ww',
      '.....ww.',
      '....ww..',
      '...ww...',
      '..aw....',
      '.aa.....',
      'aa......',
    ], 0),
    kort('Böjd slaktkniv på tvären: skaftet till vänster och ett brett blad vars egg böjer sig upp mot spetsen.', [
      '........',
      '........',
      '.......w',
      '......ww',
      '....wwww',
      'aaawwwww',
      'aaawwww.',
      '........',
    ], 1),
    kort('Kniven med spetsen nedåt och blod som droppar från spetsen.', [
      '......aa',
      '.....aa.',
      '....ww..',
      '...ww...',
      '..w.....',
      '.r......',
      'rr......',
      'rr......',
    ], 3),
  ] });
})();

// ---------- steg 16.1.159: en möbel som bärs ----------
// Den som flyttar en möbel (baraStation) bär den med båda händerna. Bybon är mannen ur 7.1 (BYBO), 14 × 20 punkter:
// huvudet rad 1–6, bålen 7–12, benen 13–18, bålen x 4–9 och armarna x 2 och 11. Möbeln läggs som punkter på figuren:
// bakom (syns bara utanför figuren), over (ovanpå) och pa (bara på figuren, som ett rep över bröstet). Västerut är
// sidan speglad, som kartfiguren. Varje version visar halmbädden och kistan i alla fyra riktningar på gräset.
(() => {
  const { gras } = window.F7;
  const RIKT = ['sida', 'vast', 'fram', 'bak'];
  const LEG = { Y: 'senap3', y: 'senap2', u: 'senap1', J: 'jord2', j: 'jord1', G: 'jord3', a: 'skiffer2', r: 'jord3' };
  const fg = (P, s) => P.i(s.slice(0, -1), +s.slice(-1));
  const spr = (rader, dx, dy, spegel) => { const ut = []; rader.forEach((r, y) => [...r].forEach((ch, x) => { if (LEG[ch]) ut.push([spegel ? 13 - (dx + x) : dx + x, dy + y, LEG[ch]]); })); return ut; };
  // möblerna
  const M = {
    baddLigg: ['YyYYyYyYYyYy', 'yYuyYYuYyYuY', 'JJJJJJJJJJJJ'],
    baddStaFram: ['JJJJJJJJ', 'JYyYYyYJ', 'JyYuyYyJ', 'JYyYYuYJ', 'JyYyYyYJ', 'JYuYyYyJ', 'JyYYyYuJ', 'JYyYuyYJ', 'JyYyYYyJ', 'JJJJJJJJ'],
    baddStaSida: ['JJJ', 'JYJ', 'JyJ', 'JYJ', 'JuJ', 'JYJ', 'JyJ', 'JYJ', 'JyJ', 'JJJ'],
    rulleLang: ['.yYyYrYyYYyrYyY.', 'yYuyYryYuyYryYuy', 'YyYYyrYyYyYrYyYu', '.uyuyruyuyuruyu.'],
    rulleAnde: ['.yY.', 'yuYy', 'YYuy', '.yY.'],
    kistaFram: ['jjjjjjjjjj', 'jGGGGGGGGj', 'jaaaaaaaaj', 'jJJJaaJJJj', 'jJJJJJJJJj', 'jJJJJJJJJj', 'jjjjjjjjjj'],
    kistaSida: ['jjjjjjj', 'jGGGGGj', 'jaaaaaj', 'jJJJJJj', 'jJJJJJj', 'jJJJJJj', 'jjjjjjj'],
    kistaRygg: ['jjjjjjjjjj', 'jGrGGGGrGj', 'jaraaaaraj', 'jJrJJJJrJj', 'jJrJJJJrJj', 'jJrJJJJrJj', 'jJrJJJJrJj', 'jjrjjjjrjj'],
    kistaRyggSida: ['jjjjj', 'jGGGj', 'jaaaj', 'jJJJj', 'jJJJj', 'jJJJj', 'jJJJj', 'jjjjj'],
  };
  // var möbeln sitter, i varje version och riktning: { bakom, over, pa }; hander: handens punkter läggs över möbeln
  const handPkt = (r, y) => r === 'fram' ? [[2, y], [11, y]] : r === 'bak' ? [] : [[r === 'vast' ? 3 : 10, y]];
  const VERS = [
    { arm: 'bara', text: 'Lågt i händerna framför sig: halmbädden plant och kistan i höftens höjd, så att bålen och ansiktet syns. Bakifrån skymmer kroppen möbeln och bara kanterna sticker ut.',
      lagg: (sak, r) => {
        const sp = r === 'vast';
        if (sak === 'badd') return r === 'sida' || r === 'vast' ? { over: spr(M.baddLigg, 8, 9, sp) } : r === 'fram' ? { over: spr(M.baddLigg, 1, 9) } : { bakom: spr(M.baddLigg, 1, 9) };
        return r === 'sida' || r === 'vast' ? { over: spr(M.kistaSida, 8, 8, sp) } : r === 'fram' ? { over: spr(M.kistaFram, 2, 8) } : { bakom: spr(M.kistaFram, 2, 8) };
      } },
    { arm: 'bara', hander: true, text: 'Högt mot bröstet i famnen: halmbädden på högkant och kistan uppe vid hakan, så att den täcker bålen och händerna syns vid sidorna. Tydligast att något tungt bärs.',
      lagg: (sak, r) => {
        const sp = r === 'vast';
        if (sak === 'badd') return r === 'sida' || r === 'vast' ? { over: spr(M.baddStaSida, 9, 5, sp) } : r === 'fram' ? { over: spr(M.baddStaFram, 3, 6) } : { bakom: spr(M.baddStaFram, 3, 6) };
        return r === 'sida' || r === 'vast' ? { over: spr(M.kistaSida, 8, 6, sp) } : r === 'fram' ? { over: spr(M.kistaFram, 2, 6) } : { bakom: spr(M.kistaFram, 2, 6) };
      } },
    { arm: 'bara', rep: true, text: 'På ryggen: halmbädden rullad och bunden tvärs över axlarna, kistan på ryggen i ett rep som händerna håller i framför bröstet. Framifrån syns möbeln över axlarna, bakifrån hela.',
      lagg: (sak, r) => {
        const sp = r === 'vast', rep = r === 'fram' ? spr(['r....r', 'r....r', 'r....r'], 4, 7) : [];
        if (sak === 'badd') return r === 'sida' || r === 'vast' ? { bakom: spr(M.rulleAnde, 1, 6, sp) } : r === 'fram' ? { bakom: spr(M.rulleLang, -1, 5), pa: rep } : { over: spr(M.rulleLang, -1, 5) };
        return r === 'sida' || r === 'vast' ? { bakom: spr(M.kistaRyggSida, 0, 4, sp) } : r === 'fram' ? { bakom: spr(M.kistaFram, 2, 3), pa: rep } : { over: spr(M.kistaRygg, 2, 4) };
      } },
  ];
  // kartfiguren med möbeln; konturen läggs runt möbeln där den sticker ut utanför figuren
  function figur(B, P, F, x0, y0, { bakom = [], over = [], pa = [] }, hander) {
    if (!F) return;
    const K = 8, W = F.w + 2 * K, H = F.h + 2 * K, g = new Array(W * H).fill(-1), fig = new Array(W * H).fill(false), egen = new Array(W * H).fill(false);
    const i = (x, y) => (y + K) * W + x + K, inne = (x, y) => x >= -K && y >= -K && x < F.w + K && y < F.h + K;
    for (const [x, y, c] of bakom) if (inne(x, y)) { g[i(x, y)] = fg(P, c); egen[i(x, y)] = true; }
    for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) { const c = F.px[y * F.w + x]; if (c >= 0) { g[i(x, y)] = c; fig[i(x, y)] = true; egen[i(x, y)] = false; } }
    for (const [x, y, c] of over) if (inne(x, y)) { g[i(x, y)] = fg(P, c); if (!fig[i(x, y)]) egen[i(x, y)] = true; else fig[i(x, y)] = false; }
    for (const [x, y, c] of pa) if (inne(x, y) && fig[i(x, y)] && F.px[y * F.w + x] !== fg(P, 'kol0')) g[i(x, y)] = fg(P, c);
    const ut = g.slice(), kol = fg(P, 'kol0');
    for (let y = -K; y < F.h + K; y++) for (let x = -K; x < F.w + K; x++) if (g[i(x, y)] < 0 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inne(x + dx, y + dy) && egen[i(x + dx, y + dy)])) ut[i(x, y)] = kol;
    if (hander && F.hand) { const hc = F.px[F.hand[1] * F.w + F.hand[0]]; for (const [x, y] of hander) ut[i(x, y)] = hc; }
    for (let y = -K; y < F.h + K; y++) for (let x = -K; x < F.w + K; x++) { const c = ut[i(x, y)]; if (c >= 0) B.satt(x0 + x, y0 + y, c); }
    for (let x = 3; x < F.w - 3; x++) B.morka(x0 + x, y0 + F.h); // skuggan under fötterna
  }
  const SW = 36, SH = 34, w = 4 * SW + 4, h = 2 * SH + 4;
  const kort = v => ({ text: v.text, w, h, rita: (B, P) => {
    gras(B, 0, 0, w, h);
    ['badd', 'kista'].forEach((sak, rad) => RIKT.forEach((r, n) => {
      const F = window.BYBO ? window.BYBO(1, r, 'sta', v.arm, null) : null;
      figur(B, P, F, 2 + n * SW + 7, 4 + rad * SH + 9, v.lagg(sak, r), v.hander && sak === 'kista' || v.hander && r === 'fram' ? handPkt(r, 9) : null);
    }));
  } });
  VAL.push({ id: 'f16_bara_mobel', namn: 'En möbel som bärs', typ: 'tre', slag: [], vad: 'Steg 16.1.159: hur en kolonist ser ut när hen flyttar en möbel, med båda händerna och armarna i läget bära. Överst halmbädden, nederst kistan, i alla fyra riktningar: österut, västerut, framifrån och bakifrån. I dag ritas möbelns egen bild förminskad (7 punkter) vid handen (platshållare).', versioner: VERS.map(kort) });
})();

// fas 16: skylten vid lagret (steg 16.1.170). Varje lagerplats har en skylt i hörnet närmast byns mitt som visar vad som ligger
// där: mat, bränsle, material, redskap och utlagret (det som hämtas sällan, steg 16.1.175). I dag en platshållare: en stolpe med en
// bräda i sortens färg. Varje version visas på gräset i lagrets ruta, de fem sorterna i rad, bredvid en vedhög för storleken
(() => {
  const { ell, linje, poly, och, rakt, former, lagg, gras, bildfil } = window.F7;
  const L = { k: 'kol0', K: 'kol2', w: 'ben3', W: 'ben2', j: 'jord1', J: 'jord2', l: 'jord3', e: 'jord0', y: 'senap3', Y: 'senap2',
    r: 'rost2', R: 'rost1', G: 'oliv2', g: 'oliv1', s: 'skiffer1', S: 'skiffer2', t: 'skiffer3', b: 'barr1', p: 'rost3' };
  const T = lista => former(16, 16, lista);
  const SORTER = ['mat', 'bränsle', 'material', 'redskap', 'utlagret'];
  // sortens tecken, inbränt, i en ruta 8 × 5 som läggs i (x0, y0) och förstoras k gånger
  const tecken = (sort, x0, y0, ton, k = 1) => {
    const X = x => x, Y = y => y;
    return ({
      mat: [[och(ell(X(3.5), Y(2.5), 2.6, 1.4), poly([[X(5.5), Y(2.5)], [X(8), Y(0.6)], [X(8), Y(4.4)]])), ton]], // en fisk
      bränsle: [[poly([[X(4), Y(-0.5)], [X(6.5), Y(3)], [X(5.5), Y(5)], [X(2.5), Y(5)], [X(1.5), Y(3)]]), ton]], // en låga
      material: [[rakt(X(0.5), Y(1), X(7), Y(4)), ton], [ell(X(7), Y(2.5), 1.2, 1.5), ton]], // en stock
      redskap: [[linje([[X(1), Y(5)], [X(6), Y(0.5)]], 0.5), ton], [poly([[X(4.5), Y(-0.3)], [X(7.8), Y(0.5)], [X(7), Y(3.2)]]), ton]], // en yxa
      utlagret: [[linje([[X(0.5), Y(2.5)], [X(6), Y(2.5)]], 0.5), ton], [poly([[X(5), Y(0)], [X(8), Y(2.5)], [X(5), Y(5)]]), ton]], // en pil utåt
    })[sort].map(([f, c]) => [(x, y) => f((x - x0) / k, (y - y0) / k), c]);
  };
  const FARG = { mat: 'r', bränsle: 'Y', material: 'W', redskap: 't', utlagret: 'G' }, FARG2 = { mat: 'R', bränsle: 'y', material: 'w', redskap: 'S', utlagret: 'g' };
  const bilder = {
    // brädan på stolpen, med sortens tecken inbränt
    brada: SORTER.map(sort => T([[rakt(7, 9, 9, 15.5), 'J'], [rakt(0.5, 0.5, 15.5, 10), 'l'], [rakt(0.5, 0.5, 15.5, 1.5), 'J'], [rakt(0.5, 9, 15.5, 10), 'j'], ...tecken(sort, 2.2, 2, 'e', 1.45)])),
    // ett litet röse av stenar med en av sakerna överst
    rose: SORTER.map(sort => T([[ell(4.5, 13, 3.3, 2.3), 'S'], [ell(11.5, 13, 3.3, 2.3), 's'], [ell(8, 10.5, 3.6, 2.4), 't'], [ell(8, 13.5, 2.5, 2), 'S'],
      ...{
        mat: [[och(ell(7, 5.5, 3.5, 1.8), poly([[9.5, 5.5], [13, 3], [13, 8]])), 't'], [ell(5, 5, 0.6, 0.6), 'k']],
        bränsle: [[rakt(3, 5, 13, 8), 'J'], [ell(13, 6.5, 1.3, 1.5), 'y'], [rakt(4, 3, 12, 5.5), 'j'], [ell(12, 4.2, 1.1, 1.2), 'Y']],
        material: [[rakt(2.5, 5, 13.5, 8), 'l'], [rakt(2.5, 6, 13.5, 6.8), 'J'], [ell(13.5, 6.5, 1.3, 1.5), 'W']],
        redskap: [[linje([[4, 8.5], [11, 3]], 0.6), 'J'], [poly([[9, 1.5], [13.5, 2.5], [12.5, 6.5]]), 'S']],
        utlagret: [[rakt(4, 4, 12, 8.5), 'j'], [rakt(4, 4, 12, 5), 'J'], [rakt(7.5, 4, 8.5, 8.5), 'e'], [rakt(4, 6, 12, 6.8), 'e']],
      }[sort]])),
    // en stake med en vimpel i sortens färg, utan tecken: färgen säger sorten
    vimpel: SORTER.map(sort => T([[rakt(3, 1, 4.5, 15.5), 'e'], [ell(3.75, 15, 2.5, 0.8), 'J'], [poly([[4.5, 1.5], [15, 5], [4.5, 9.5]]), FARG[sort]], [poly([[4.5, 6], [12, 5.3], [4.5, 9.5]]), FARG2[sort]]])),
  };
  const RAD = (text, sk) => ({ text, w: SORTER.length * 24 + 28, h: 30, rita: (B, P) => {
    gras(B, 0, 0, B.w, B.h);
    for (let i = 0; i < SORTER.length; i++) { const x = 4 + i * 24; for (let y = 6; y < 26; y++) for (let d = 0; d < 20; d++) if ((d + y) % 3 === 0) B.morka(x - 2 + d, y); lagg(B, sk[i], L, x, 8); }
    bildfil(B, 'ved', 4 + SORTER.length * 24, 10);
  } });
  VAL.push({ id: 'f16_lagerskylt', namn: 'Skylten vid lagret', typ: 'tre', slag: [], vad: 'Steg 16.1.170: skylten i hörnet av en lagerplats visar vad som ligger där. 16 punkter, i lagrets hörnruta. Från vänster: mat, bränsle, material, redskap och utlagret (det som hämtas sällan och ligger längre ut), och sist en vedhög för storleken. I dag en stolpe med en bräda i sortens färg (platshållare).', versioner: [
    RAD('Brädan: en bräda på en stolpe med sortens tecken inbränt: en fisk, en låga, en stock, en yxa och en pil utåt.', bilder.brada),
    RAD('Röset: några stenar staplade med en av sakerna överst: en fisk, två vedträn, en stock, en yxa och en bunden packe.', bilder.rose),
    RAD('Vimpeln: en stake med en tygvimpel i sortens färg: röd för mat, gul för bränsle, ljus för material, blågrå för redskap och grön för utlagret.', bilder.vimpel),
  ] });
})();
