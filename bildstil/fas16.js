// fas 16: ryktena och det okända på världskartan som ett prickmönster utan period (steg 16.1.116). Tre fält i rad: det byn
// känner (bara papperet), ryktena (skiffer 3 på varannan punkt) och det okända (ben 2 på var fjärde). Överst som förut och
// som i dag i full storlek, nederst samma kartbit fyra gånger förminskad, som när kartan är utzoomad
(() => {
  const H = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const FALT = 32, Z = 4;
  const punkt = (ny, falt, X, Y) => falt === 0 ? false : ny ? H(X, Y, 0x9e1c) < (falt === 1 ? 0.5 : 0.25) : falt === 1 ? (X + Y) % 2 === 0 : X % 2 === 0 && Y % 2 === 0;
  VAL.push({ id: 'f16_prickar', namn: 'Ryktena och det okända på världskartan', typ: 'janej', slag: [], vad: 'Steg 16.1.116: det okända (blekt) och ryktena (grått) ritas med ett fast prickmönster utan period, i stället för ett regelbundet rutmönster. Utzoomad viker det regelbundna mönstret ihop sig till släta fyrkanter i ett rutnät; det nya blir ett jämnt korn. Andelen färgade punkter är densamma. Från vänster: det byn känner, ryktena och det okända. Första raden är som det var förut och andra som spelet ritar det i dag, i full storlek. Tredje och fjärde raden är samma sak fyra gånger förminskad, som när kartan är utzoomad. Säg ja om mönstret får vara kvar, eller nej med en kommentar.', versioner: [
    { text: 'Rad 1: förut. Rad 2: i dag. Rad 3 och 4: samma sak utzoomad.', w: 3 * FALT + 8, h: 4 * FALT + 20, rita: (B, P) => {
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

// fas 16: lederna och gradnätet på pergamentkartan (steg 16.1.117). Till vänster förut, till höger i dag. Överst land med
// en stig, en led och en väg; nederst havet med gradnätet
(() => {
  const W = 72, H = 40;
  VAL.push({ id: 'f16_leder', namn: 'Lederna och gradnätet på världskartan', typ: 'janej', slag: [], vad: 'Steg 16.1.117: lederna är det tydligaste bruna på världskartan, och gradnätet i havet är en svag bakgrund. Förut var alla leder en prickad linje en punkt bred, och gradnätet ritades i bruna block som såg ut som leder ut i havet. I dag har lederna samma bredd och färg som på den vanliga kartan (stigen smal, leden bredare och vägen bredast och ljus), fortfarande streckade som bläck, och gradnätet är en ljus punkt per steg med glesare ringar. Till vänster förut, till höger i dag; överst land med en stig, en led och en väg, nederst havet. Säg ja om det får vara kvar, eller nej med en kommentar.', versioner: [
    { text: 'Vänster: förut. Höger: i dag. Överst lederna, nederst gradnätet i havet.', w: 2 * W + 12, h: 2 * H + 12, rita: (B, P) => {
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

// fas 16: platshållarna från 15.1 i tre versioner var (steg 16.1.137): färdernas tecken, byarnas tecken med märkena, hycklaren
// och skyltarna öppet, stängt och kö (oxen är vald i f10_oxe, och hästen har kortet f10_hast_storlek). Varje version visas i sitt sammanhang: tecknen på en bit av
// pergamentkartan (16 punkter per ruta), hycklaren vid en kolonists namn och skyltarna i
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

// fas 16: innerhörnet i ett hus av flera rektanglar (steg 16.3.4). Ett L-hus med ett innerhörn, ritat med spelets egen
// timmervägg (timmerbild.ts) och med kallmuren som Björn valde (f10_stenvagg)
(() => {
  const DATA = {"timmer":["{\"a\":\"#647025\",\"b\":\"#3f2415\",\"c\":\"#5e3c24\",\"d\":\"#7d5b40\",\"e\":\"#7e7362\",\"f\":\"#a0947d\",\"g\":\"#987e62\",\"h\":\"#a07446\"}","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddddddddcbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbcddddddddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcdeffffedcbccccccccccccccccccccccccccccccccccccccccccccccccccccbcdeffffedcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabdffeffeffdbddddddddddddddccddddddddddccddddddddddddddddddccddddbdffeffeffdbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaadefffeefffedddddddddddddddddddddccddddccdddddddddddddddddddddddddefffeefffedaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaadfeffffffefdggggggggggggggggggggggggggggggggggggggggggggggggggggdfeffffffefdaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaadffefeefeffdccggggggggggggggggggggggggggggccccggggggggggggggggggdffefeefeffdaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaadffefeefeffdggggggggggggggggggggggggggggggggggggggggggggggggggggdffefeefeffdaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaadfeffffffefdggggggccggggggggggggggggggggggggggggggccggggggggggggdfeffffffefdaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaadefffeefffedddddddddccddccddddddddddddddddddddddddddccddccdddddddefffeefffedaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabdffeffeffdbddddddddddddccddddddccddddddddddddddddddddddccddddddbdffeffeffdbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcdeffffedcbccccccccccccccccccccccccccccccccccccccccccccccccccccbcdeffffedcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddddddddcbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbcddddddddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcccggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcccggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggccddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggccddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcccggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcccggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcccggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcccggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcccggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcccggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddccggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddddddddcbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbcddddddddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggcccbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcdeffffedcbccccccccccccccccccccccccccccccccccccbcdeffffedcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbdffeffeffdbddddddddddddddccddddddddddccddddddddbdffeffeffdbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhdefffeefffedddddddddddddddddddddccddddccdddddddddefffeefffedaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhdfeffffffefdggggggggggggggggggggggggggggggggggggdfeffffffefdaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggccddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhdffefeefeffdccggggggggggggggggggggggggggggccccggdffefeefeffdaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcccggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhdffefeefeffdggggggggggggggggggggggggggggggggggggdffefeefeffdaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcccggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhdfeffffffefdggggggccggggggggggggggggggggggggggggdfeffffffefdaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhdefffeefffedddddddddccddccdddddddddddddddddddddddefffeefffedaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbdffeffeffdbddddddddddddccddddddccddddddddddddddbdffeffeffdbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcdeffffedcbccccccccccccccccccccccccccccccccccccbcdeffffedcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddddddddcbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbcddddddddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcccggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcccggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggccddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggccddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcccggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcccggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcccggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcccggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcccggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcccggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddccggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddccggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggcccbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggcccbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggccddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggccddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcccggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcccggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcccggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcccggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcccggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcccggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggggddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggggddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddggccddcbhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhbcddggccddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddddddddcbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbhhhhhhhhhhhhhhhhhhhhbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbcddddddddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcdeffffedcbcccccccccccccccccccccccccccccccbffhhhhhhhhhhhhhhhhffbcccccccccccccccccccccccccccccccccccccccccccccccbcdeffffedcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabdffeffeffdbddddddddddddddccddddddddddccdddbffhhhhhhhhhhhhhhhhffbdddddccddddddddddddddddddccddddddddddccddddddddbdffeffeffdbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaadefffeefffedddddddddddddddddddddccddddccdddbffhhhhhhhhhhhhhhhhffbcddddccddddddddddddddddddddddddccddddccdddddddddefffeefffedaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaadfeffffffefdgggggggggggggggggggggggggggggggbffhhhhhhhhhhhhhhhhffbgggggggggggggggggggggggggggggggggggggggggggggggdfeffffffefdaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaadffefeefeffdccggggggggggggggggggggggggggggcbffhhhhhhhhhhhhhhhhffbgggggggggccccggggggggggggggggggggggggggggccccggdffefeefeffdaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaadffefeefeffdgggggggggggggggggggggggggggggggbffhhhhhhhhhhhhhhhhffbgggggggggggggggggggggggggggggggggggggggggggggggdffefeefeffdaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaadfeffffffefdggggggccgggggggggggggggggggggggbffhhhhhhhhhhhhhhhhffbgggggggggggggggggccggggggggggggggggggggggggggggdfeffffffefdaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaadefffeefffedddddddddccddccdddddddddddddddddbffhhhhhhhhhhhhhhhhffbdddddddddddddddddddccddccdddddddddddddddddddddddefffeefffedaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabdffeffeffdbddddddddddddccddddddccdddddddddbffhhhhhhhhhhhhhhhhffbcddddddddddddddddddddddccddddddccddddddddddddddbdffeffeffdbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcdeffffedcbcccccccccccccccccccccccccccccccbffhhhhhhhhhhhhhhhhffbcccccccccccccccccccccccccccccccccccccccccccccccbcdeffffedcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaabcddddddddcbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbhhhhhhhhhhhhhhhhhhhhbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbcddddddddcbaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaahhhhhhhhhhhhhhhhhhhhaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaahhhhhhhhhhhhhhhhhhhhaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"]};
  const rita = k => (B, P) => { const pal = JSON.parse(DATA[k][0]); DATA[k].slice(1).forEach((r, y) => { for (let x = 0; x < r.length; x++) B.satt(x, y, P.av(pal[r[x]])); }); };
  const W = DATA.timmer[1].length, H = DATA.timmer.length - 1;
  VAL.push({ id: 'f16_innerhorn_timmer', namn: 'Innerhörnet i timmerväggen', typ: 'janej', slag: [], vad: 'Steg 16.3.4: ett hus kan bli ett L av två rektanglar, och då får väggen ett innerhörn, där väggen viker in mot huset. Här knuttas stockarna i innerhörnet som i ytterhörnen, med stockändarna mitt på rutan, och golvet syns runt knuten på insidan. Ett L-hus med en dörröppning. Säg ja om det får vara så, eller nej med en kommentar.', versioner: [
    { text: 'Ett L-hus av timmer: innerhörnet är knuten mitt på den högra väggen.', w: W, h: H, rita: rita('timmer') },
  ] });
  // L-huset av kallmuren: bitarna är tagna ruta för ruta (16 punkter) ur den valda bilden. En vågrät vägg är bildens översta vägg
  // (första, mittersta och sista rutan), en lodrät är vänster- eller högerväggen. De vågräta går genom hörnen, också innerhörnet
  const kallmur = (B, P) => {
    const M = FORSLAG.f10_stenvagg.versioner[0].bilder.find(b => b.namn === 'stenvagg_kallmur_hus').rader, R = 16;
    window.F7.gras(B);
    const satt = (x, y, ch) => { const t = PORTRATT.tecken[ch]; if (t) B.satt(x, y, P.i(t.slice(0, -1), +t.slice(-1))); };
    const golv = (x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) B.satt(x, y, P.i('jord', 3)); };
    golv(R + 7, R + 7, 5 * R + 8, 6 * R + 7); golv(5 * R + 7, 3 * R + 7, 8 * R + 8, 6 * R + 7); golv(4 * R, 6 * R, 5 * R + 2, 6 * R + 14);
    const lodratt = (rx, y0, y1, hoger) => { for (let y = y0; y < y1; y++) for (let x = hoger ? 3 : 2; x < (hoger ? 14 : 13); x++) satt(rx * R + x, y, M[13 + (y - 13) % R][(hoger ? 48 : 0) + x]); };
    const vagratt = (r0, r1, ry, oppen) => { for (let r = r0; r <= r1; r++) for (let y = 2; y < 13; y++) for (let x = r === r0 ? 2 : 0; x < (r === r1 && !oppen ? 14 : R); x++)
      satt(r * R + x, ry * R + y, oppen && r === r1 && x === R - 1 ? 'Q' : M[y][(r === r0 ? 0 : r === r1 && !oppen ? 48 : 16) + x]); };
    lodratt(1, R + 13, 6 * R + 2, false); lodratt(5, R + 13, 3 * R + 2, true); lodratt(8, 3 * R + 13, 6 * R + 2, true);
    vagratt(1, 5, 1); vagratt(5, 8, 3); vagratt(1, 3, 6, true); vagratt(5, 8, 6);
  };
  VAL.push({ id: 'f16_innerhorn_sten', namn: 'Innerhörnet i stenväggen', typ: 'janej', slag: [], vad: 'Steg 16.3.4: stenväggen i ett L-hus, med kallmuren av ojämna stenar som du valde. Stenarna ligger omlott i alla hörn, också i innerhörnet där väggen viker in mot huset, utan någon särskild hörnsten. I spelet är stenväggen i dag en platshållare. Säg ja om innerhörnet får vara så, eller nej med en kommentar.', versioner: [
    { text: 'Ett L-hus av kallmur: innerhörnet är där den övre högra väggen möter den vågräta.', w: W, h: H, rita: kallmur },
  ] });
})();

// fas 16: den klinade väggen (steg 16.3.638), på samma hela hus som stenfoten (STENFOT). Leran följer rummets kant: d är
// avståndet från golvets kant (1 och uppåt in över väggen, 0 och nedåt ut på golvet), så att den går hel runt hörnen och är lika
// bred hela vägen. Stora rummet är klinat runt om; i lilla rummet slutar leran i en ojämn kant på båda sidorna
(() => {
  const M = typeof STENFOT === 'undefined' ? null : STENFOT;
  if (!M) return;
  const h = window.F7.hash;
  // rummens golv i punkter, dörrarna (med karmarna och golvet närmast) och raden där leran slutar på en vägg som bara är klinad till en del
  const RUM = [{ x0: 30, y0: 30, x1: 97, y1: 97 }, { x0: 110, y0: 30, x1: 129, y1: 97, slut: 52 }];
  const DORRAR = [{ x0: 62, y0: 93, x1: 81, y1: 112 }, { x0: 93, y0: 62, x1: 114, y1: 81 }];
  const iDorr = (x, y) => DORRAR.some(q => x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1);
  // runda: hörnens rundning i punkter (0 = skarpa hörn)
  const avstand = (r, x, y, runda) => {
    const ax = Math.min(x - r.x0, r.x1 - x), ay = Math.min(y - r.y0, r.y1 - y);
    if (runda && ax < runda && ay < runda) return Math.round(Math.hypot(runda - ax, runda - ay) - runda);
    return -Math.min(ax, ay);
  };
  const hus = (inat, utat, runda, ton) => (B, P) => {
    window.F7.gras(B);
    const full = new Uint8Array(M.w * M.h);
    M.rader.forEach((rad, y) => [...rad].forEach((c, x) => { if (c !== '.') { B.satt(x, y, P.av(M.farger[parseInt(c, 36)])); full[y * M.w + x] = 1; } }));
    for (const r of RUM) for (let y = r.y0 - inat; y <= r.y1 + inat; y++) for (let x = r.x0 - inat; x <= r.x1 + inat; x++) {
      const d = avstand(r, x, y, runda);
      if (d > inat || d < -utat || iDorr(x, y)) continue;
      // den ojämna kanten: leran tar slut olika långt ner för varje punkt in mot rummet
      const over = r.slut ? y - (r.slut + [0, 1, 5, 7, 4, 8, 6, 2, 0, -1][inat - d]) : -9;
      if (over > 0) continue;
      const langs = Math.min(x - r.x0, r.x1 - x) < Math.min(y - r.y0, r.y1 - y) ? y : x + 200; // platsen längs väggen
      const t = ton(d, langs, x, y);
      if (t) B.satt(x, y, over === 0 && t[0] === 'ben' ? P.i('ben', 0) : P.i(...t));
    }
    // skuggan på gräset åt höger och nedåt, som husets i spelet
    for (let y = 2; y < M.h; y++) for (let x = 2; x < M.w; x++) if (!full[y * M.w + x] && (full[(y - 1) * M.w + x - 1] || full[(y - 2) * M.w + x - 2])) B.morka(x, y);
  };
  // 1: struken. En tunn, rak yta som slutar vid golvet, med skarpa hörn och svaga drag efter brädan
  const struken = hus(4, 0, 0, (d, l, x, y) => d === 0 ? ['jord', 0] : d === 4 ? ['ben', 3] : d === 1 ? ['ben', 1] : h(l >> 3, d, 4) < 0.14 ? ['ben', 1] : ['ben', 2]);
  // 2: tryckt för hand. Ett tjockt, mjukt lager med rundade hörn, grunda gropar efter handflatan och en underkant som böljar
  // ut på golvet, olika långt för varje tag
  const tryckt = hus(5, 2, 5, (d, l) => {
    const tag = Math.floor(l / 7), i = l - tag * 7, ut = h(tag, 1, 9) < 0.5 ? 1 : 0, kant = -ut + (i === 0 || i === 6 ? 1 : 0);
    if (d < kant) return d === kant - 1 ? ['jord', 0] : null;
    if (d === kant) return ['jord', 3];
    if (d === 5) return ['ben', 1];
    return (d === 2 || d === 3) && i >= 2 && i <= 4 ? (i === 2 || d === 3 ? ['ben', 1] : ['ben', 2]) : d >= 3 ? ['ben', 3] : ['ben', 2];
  });
  // 3: sockeln. Ett tunt lager upptill och en tjock, ljus list av lera längs golvet, med en skarp skugga emellan
  const sockel = hus(4, 4, 6, d => d === 4 ? ['ben', 2] : d >= 2 ? ['ben', 1] : d === 1 ? ['jord', 1] : d >= -1 ? ['ben', 3] : d === -2 ? ['ben', 2] : d === -3 ? ['jord', 3] : ['jord', 0]);
  VAL.push({ id: 'f16_klinad', namn: 'Den klinade väggen', typ: 'tre', stor: true, slag: [], vad: 'Steg 16.3.638: ett timmerhus med lera kletad på väggarnas insida, i spelets storlek. Leran tätar springorna, så att rummet håller värmen bättre och väggen tar eld trögare inifrån. Det stora rummet är klinat runt om. I det lilla rummet är man inte klar: där slutar leran i en ojämn kant på båda sidorna. Tre helt nya förslag; tills du valt ser väggen ut som vanligt timmer.', versioner: [
    { text: 'Struken: ett tunt, rakt lager som dragits slätt med en bräda, med skarpa hörn. Leran stannar på väggen och golvet är fritt.', rita: struken },
    { text: 'Tryckt för hand: ett tjockare, mjukt lager med rundade hörn och grunda gropar efter handflatorna. Underkanten böljar lite ut på golvet.', rita: tryckt },
    { text: 'Sockel: ett tunt lager på väggen och en tjock list av lera längs golvet, som ett lågt steg runt rummet.', rita: sockel },
  ].map(v => ({ ...v, w: M.w, h: M.h, stor: true, liten: true })) });
})();

// fas 16: lergolvet och stengolvet (steg 16.3.13). Fyra gånger fyra golvrutor, 8 × 8 punkter per ruta som spelets golv, i tre
// versioner var
(() => {
  const W = 32, H = 32;
  const h = (x, y, k) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
  const yta = f => (B, P) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) B.satt(x, y, P.av(f(x, y))); };
  // lergolvet: slätt och stampat, med strimmor efter handen, eller med halm i
  const lerSlat = yta((x, y) => h(x, y, 1) < 0.08 ? '#a07446' : h(x, y, 2) < 0.12 ? '#c9a878' : '#b8956a');
  const lerStrimmor = yta((x, y) => ((x + Math.floor(y / 3)) % 6 === 0) ? '#a07446' : h(x, y, 3) < 0.1 ? '#c9a878' : '#b8956a');
  const lerHalm = yta((x, y) => h(x, y, 4) < 0.1 && h(x + 1, y, 4) < 0.5 ? '#dad0bb' : h(x, y, 5) < 0.1 ? '#a07446' : '#b8956a');
  // stengolvet: kvadratiska hällar, oregelbundna flata stenar eller små kullerstenar
  const stenHallar = yta((x, y) => (x % 8 === 0 || y % 8 === 0) ? '#5e5a4e' : h(Math.floor(x / 8), Math.floor(y / 8), 6) < 0.5 ? '#a0947d' : '#8f8672');
  const stenFlata = yta((x, y) => { const fx = Math.floor((x + (Math.floor(y / 6) % 2) * 5) / 10), fy = Math.floor(y / 6); return ((x + (Math.floor(y / 6) % 2) * 5) % 10 === 0 || y % 6 === 0) ? '#5e5a4e' : h(fx, fy, 7) < 0.4 ? '#bdb39a' : '#a0947d'; });
  const stenKuller = yta((x, y) => { const cx = x % 4, cy = y % 4; return (cx === 0 || cy === 0) ? '#5e5a4e' : (cx === 1 && cy === 1) ? '#bdb39a' : h(Math.floor(x / 4), Math.floor(y / 4), 8) < 0.5 ? '#a0947d' : '#8f8672'; });
  VAL.push({ id: 'f16_lergolv', namn: 'Lergolvet', typ: 'tre', slag: [], vad: 'Steg 16.3.13: ett golv av stampad lera, som suger upp smutsen så att fläckarna bleknar dubbelt så fort. Billigare än trägolv och finare än jord.', versioner: [
    { text: 'Slätt lergolv: jämnt stampat, med några ljusa och mörka prickar.', w: W, h: H, rita: lerSlat },
    { text: 'Lergolv med strimmor: spåren efter handen som slätade leran går snett över golvet.', w: W, h: H, rita: lerStrimmor },
    { text: 'Lergolv med halm: små ljusa halmstrån blandade i leran.', w: W, h: H, rita: lerHalm },
  ] });
  VAL.push({ id: 'f16_stengolv', namn: 'Stengolvet', typ: 'tre', slag: [], vad: 'Steg 16.3.13: ett golv av byggsten, som nästan inte slits och inte tar eld, men är kallt att sova på utan bädd.', versioner: [
    { text: 'Hällar: en kvadratisk sten per ruta, i två gråtoner, med mörka fogar.', w: W, h: H, rita: stenHallar },
    { text: 'Flata stenar: avlånga stenar i förband, som murade, med ljusa och grå stenar.', w: W, h: H, rita: stenFlata },
    { text: 'Kullersten: små runda stenar tätt intill varandra, med en ljus topp på varje.', w: W, h: H, rita: stenKuller },
  ] });
  // golvet i mönster (steg 16.3.15): ett fint trägolv eller stengolv, 2 × 2 rutor. Plankorna ligger längs rummets långa sida
  const trad = (x, y) => (y % 4 === 3 || (x + Math.floor(y / 4) * 7) % 16 === 0) ? '#8a5e34' : h(x, y, 3) < 0.1 ? '#8f6f4a' : '#a07446';
  const kant = (x, y, b) => x < b || y < b || x >= W - b || y >= H - b;
  const ramSmal = yta((x, y) => kant(x, y, 2) ? (kant(x, y, 1) ? '#6b4a2a' : '#8a5e34') : trad(x, y));
  const ramBred = yta((x, y) => kant(x, y, 4) ? ((x + y) % 4 === 0 ? '#6b4a2a' : '#7d5b40') : trad(x, y));
  const ramMork = yta((x, y) => kant(x, y, 3) ? (x < 3 || x >= W - 3 ? (y % 4 === 3 ? '#4f3520' : '#6b4a2a') : (x % 4 === 3 ? '#4f3520' : '#6b4a2a')) : trad(x, y));
  const fisk = (bredd) => yta((x, y) => { const band = Math.floor(y / bredd) % 2, d = band ? x + y : x - y + 64; return d % (bredd * 2) === 0 ? '#6b4a2a' : (Math.floor(d / (bredd * 2)) % 2 ? '#a07446' : '#8f6f4a'); });
  const fiskSmal = fisk(4), fiskBred = fisk(6);
  const fiskRam = yta((x, y) => kant(x, y, 2) ? '#6b4a2a' : (() => { const band = Math.floor(y / 4) % 2, d = band ? x + y : x - y + 64; return d % 8 === 0 ? '#6b4a2a' : (Math.floor(d / 8) % 2 ? '#a07446' : '#c9a878'); })());
  const stenSchack = yta((x, y) => (x % 8 === 0 || y % 8 === 0) ? '#5e5a4e' : (Math.floor(x / 8) + Math.floor(y / 8)) % 2 ? '#8f9c9e' : '#a0947d');
  const stenDiagonal = yta((x, y) => { const u = x + y, v = x - y + 64; return (u % 11 === 0 || v % 11 === 0) ? '#5e5a4e' : (Math.floor(u / 11) + Math.floor(v / 11)) % 2 ? '#bdb39a' : '#7e7362'; });
  const stenRam = yta((x, y) => kant(x, y, 4) ? ((x % 4 === 0 || y % 4 === 0) ? '#5e5a4e' : '#8f9c9e') : ((x % 8 === 4 || y % 8 === 4) ? '#5e5a4e' : h(Math.floor(x / 8), Math.floor(y / 8), 9) < 0.5 ? '#a0947d' : '#bdb39a'));
  VAL.push({ id: 'f16_golvram', namn: 'Det fina trägolvet', typ: 'tre', slag: [], vad: 'Steg 16.3.15: en trägolvsruta av kvaliteten fin ligger med en ram längs väggarna, och rummet blir finare.', versioner: [
    { text: 'Smal ram: en mörk list längs väggen, plankorna innanför som vanligt.', w: W, h: H, rita: ramSmal },
    { text: 'Bred ram: en bred bård av mörkare trä längs väggen.', w: W, h: H, rita: ramBred },
    { text: 'Tvärlagd ram: korta plankor tvärs längs väggen, i mörkt trä.', w: W, h: H, rita: ramMork },
  ] });
  VAL.push({ id: 'f16_fiskben', namn: 'Fiskbensgolvet', typ: 'tre', slag: [], vad: 'Steg 16.3.15: en trägolvsruta som blev ett mästerverk eller bättre ligger i fiskben.', versioner: [
    { text: 'Smalt fiskben: korta plankor i sicksack, två trätoner.', w: W, h: H, rita: fiskSmal },
    { text: 'Brett fiskben: bredare plankor i större sicksack.', w: W, h: H, rita: fiskBred },
    { text: 'Fiskben med ram: smalt fiskben med en mörk list längs kanten och ljusare trä.', w: W, h: H, rita: fiskRam },
  ] });
  VAL.push({ id: 'f16_stenmonster', namn: 'Det fina stengolvet', typ: 'tre', slag: [], vad: 'Steg 16.3.15: en stengolvsruta av kvaliteten fin eller bättre ligger i rutor av två slags sten.', versioner: [
    { text: 'Schackrutor: kvadratiska hällar i grå och blågrå sten om vartannat.', w: W, h: H, rita: stenSchack },
    { text: 'Snedrutor: rutorna ligger på snedden, i ljus och mörk sten.', w: W, h: H, rita: stenDiagonal },
    { text: 'Ram av blågrå sten: små stenar längs kanten och stora hällar i två toner innanför.', w: W, h: H, rita: stenRam },
  ] });
  // stockarna i en timmervägg, bakgrunden på korten för prydnaderna, målningen och åldern
  const stock = (x, y) => (y % 6 === 0) ? '#3f2415' : (y % 6 === 1) ? '#8f6f4a' : h(x, Math.floor(y / 6), 4) < 0.15 ? '#5e3c24' : '#7d5b40';
  // målarfärgen (steg 16.3.17): en mellanstor lerkruka med färgen i, här blå (vejde), 16 × 16 punkter
  const KW = 16, KH = 16;
  const kruka = (yta) => (B, P) => {
    for (let y = 0; y < KH; y++) for (let x = 0; x < KW; x++) {
      const cx = x - 7.5, rad = y < 3 ? 0 : y < 5 ? 5.5 : y < 12 ? 6.5 - Math.max(0, y - 9) * 0.6 : 4.5;
      if (y >= 3 && y < 15 && Math.abs(cx) <= rad) B.satt(x, y, P.av(Math.abs(cx) > rad - 1 ? '#6b4a2a' : (x + y) % 5 === 0 ? '#8a5e34' : '#a07446'));
      const f = yta(x, y); if (f) B.satt(x, y, P.av(f));
    }
  };
  const blaa = ['#2b3f63', '#3b5a87', '#5c7fae'];
  const krukSlat = kruka((x, y) => y === 4 && x >= 3 && x <= 12 ? blaa[x % 3 === 0 ? 2 : 1] : y === 3 && x >= 4 && x <= 11 ? blaa[1] : undefined);
  const krukPinne = kruka((x, y) => (y === 4 && x >= 3 && x <= 12) || (y === 3 && x >= 4 && x <= 11) ? blaa[1] : (x === 10 + Math.floor((4 - y) / 2) && y >= 0 && y <= 3) ? '#7d5b40' : undefined);
  const krukDropp = (B, P) => { // en lägre, bredare kruka med en pensel av tagel över kanten och färg som runnit långt
    for (let y = 0; y < KH; y++) for (let x = 0; x < KW; x++) {
      const cx = x - 7.5, rad = y < 6 ? 0 : y < 8 ? 7 : 7.5 - Math.max(0, y - 12) * 0.8;
      if (y >= 6 && y < 15 && Math.abs(cx) <= rad) B.satt(x, y, P.av(Math.abs(cx) > rad - 1 ? '#6b4a2a' : '#a07446'));
      if ((y === 7 && x >= 1 && x <= 14) || (y === 6 && x >= 2 && x <= 13)) B.satt(x, y, P.av(blaa[(x + y) % 2 ? 1 : 2]));
      if ((x === 3 && y >= 8 && y <= 12) || (x === 12 && y >= 8 && y <= 10)) B.satt(x, y, P.av(blaa[0]));
      if (y === 5 - Math.floor((x - 6) / 3) && x >= 6 && x <= 15) B.satt(x, y, P.av('#7d5b40'));
      if (x >= 4 && x <= 6 && y >= 5 && y <= 7) B.satt(x, y, P.av('#d8b25f'));
    }
  };
  VAL.push({ id: 'f16_malarfarg', namn: 'Målarfärgen', typ: 'tre', slag: [], vad: 'Steg 16.3.17: en mellanstor lerkruka med målarfärg, blandad av växter och talg vid örtköket. Färgen syns i krukan (här blå, av vejde).', versioner: [
    { text: 'Slät yta: färgen står jämn i krukan, med en ljusare glans.', w: KW, h: KH, rita: krukSlat },
    { text: 'Med pinne: en rörpinne står i färgen.', w: KW, h: KH, rita: krukPinne },
    { text: 'Låg kruka med pensel: en bredare kruka, en pensel av tagel över kanten och färg som runnit ner längs sidan.', w: KW, h: KH, rita: krukDropp },
  ] });
  // snideriet (steg 16.3.19): ett par snidade dörrposter och ett gavelhuvud, 16 × 16 punkter
  const TRAK = '#3f2415', TRAM = '#5e3c24', TRAL = '#8f6f4a', TRAN = '#7d5b40';
  const sak = (f) => (B, P) => { for (let y = 0; y < KH; y++) for (let x = 0; x < KW; x++) { const c = f(x, y); if (c) B.satt(x, y, P.av(c)); } };
  const post = (x0, x, y, m) => x >= x0 && x <= x0 + 2 && y >= 1 && y <= 14 ? (x === x0 || x === x0 + 2 ? TRAK : m(y)) : undefined;
  const postRand = sak((x, y) => post(3, x, y, y => y % 3 === 0 ? TRAM : TRAN) ?? post(10, x, y, y => y % 3 === 0 ? TRAM : TRAN));
  const vriden = (x0, x, y) => { const o = [0, 1, 1, 0][y % 4]; return x >= x0 + o && x <= x0 + o + 3 && y >= 1 && y <= 14 ? (x === x0 + o || x === x0 + o + 3 ? TRAK : (x + y) % 3 === 0 ? TRAL : TRAN) : undefined; };
  const postFlata = sak((x, y) => vriden(1, x, y) ?? vriden(10, x, y));
  const postKnopp = sak((x, y) => { const r = Math.hypot(x - 7.5, y - 7); if (y <= 7 && r >= 5 && r <= 7.5) return r > 6.8 || r < 5.6 ? TRAK : (x % 2 ? TRAL : TRAN); return y > 7 && y <= 14 && ((x >= 0 && x <= 2) || (x >= 13 && x <= 15)) ? (x === 0 || x === 2 || x === 13 || x === 15 ? TRAK : TRAN) : undefined; });
  VAL.push({ id: 'f16_dorrposter', namn: 'De snidade dörrposterna', typ: 'tre', slag: [], vad: 'Steg 16.3.19: ett par dörrposter snidade vid snickarbänken. De sätts upp vid husets dörr i nästa steg.', versioner: [
    { text: 'Ränder: två raka poster med tvärgående skåror.', w: KW, h: KH, rita: postRand },
    { text: 'Vridna poster: bredare poster som slingrar sig, med ljusa skåror.', w: KW, h: KH, rita: postFlata },
    { text: 'Portal: posterna möts i en snidad båge över dörren.', w: KW, h: KH, rita: postKnopp },
  ] });
  const huvud = (f) => sak((x, y) => { const dx = x - 8, dy = y - 8; return f(x, y, dx, dy); });
  const gavelDrake = huvud((x, y) => (y >= 4 && y <= 8 && x >= 3 + (8 - y) && x <= 13) ? (x === 11 && y === 5 ? TRAK : y === 4 || x === 13 ? TRAK : TRAN) : (x >= 3 && x <= 5 && y >= 8 && y <= 14) ? (x === 3 || x === 5 ? TRAK : TRAN) : (y === 3 && x >= 9 && x <= 11) ? TRAK : undefined);
  const gavelHjort = huvud((x, y) => (Math.abs(x - 8) <= 2 && y >= 6 && y <= 14) ? (Math.abs(x - 8) === 2 ? TRAK : (y === 8 && x !== 8) ? TRAK : TRAN) : ((y <= 5 && y >= 1) && (Math.abs(x - 8) === 6 - y || (y === 2 && (x === 3 || x === 13)))) ? TRAL : undefined);
  const gavelKors = huvud((x, y, dx, dy) => (Math.abs(dx + dy) <= 1 || Math.abs(dx - dy) <= 1) && Math.abs(dx) <= 6 && Math.abs(dy) <= 6 ? (Math.abs(dx) >= 5 && dy < -4 ? TRAL : (Math.abs(dx + dy) === 1 || Math.abs(dx - dy) === 1) ? TRAK : TRAN) : undefined);
  VAL.push({ id: 'f16_gavelhuvud', namn: 'Gavelhuvudet', typ: 'tre', slag: [], vad: 'Steg 16.3.19: ett djurhuvud snidat vid snickarbänken, som sätts på husets gavel i nästa steg.', versioner: [
    { text: 'Drakhuvud: ett långt huvud med gap och öga på en hals.', w: KW, h: KH, rita: gavelDrake },
    { text: 'Hjorthuvud: ett smalt huvud rakt framifrån med ljusa horn.', w: KW, h: KH, rita: gavelHjort },
    { text: 'Korsade vindskivor: två brädor i kors med hästhuvuden i topparna.', w: KW, h: KH, rita: gavelKors },
  ] });
  // prydnaderna på huset (steg 16.3.20): en ytterdörr i en timmervägg (2 × 2 rutor) med dörrposterna, och gaveln med huvudet
  const vaggMed = (f) => yta((x, y) => f(x, y) ?? (x >= 12 && x <= 19 && y >= 6 ? (y % 6 === 0 ? '#2a2018' : '#4a3a2a') : stock(x, y)));
  const portRak = vaggMed((x, y) => (x >= 8 && x <= 11 || x >= 20 && x <= 23) ? ((x === 8 || x === 11 || x === 20 || x === 23) ? TRAK : y % 4 === 0 ? TRAM : TRAL) : undefined);
  const portBage = vaggMed((x, y) => { const r = Math.hypot(x - 15.5, y - 10); if (y <= 10 && r >= 5 && r <= 8.5) return r < 5.8 || r > 7.8 ? TRAK : TRAL; return y > 10 && (x >= 8 && x <= 11 || x >= 20 && x <= 23) ? ((x === 8 || x === 11 || x === 20 || x === 23) ? TRAK : TRAN) : undefined; });
  const portRund = vaggMed((x, y) => { for (const cx of [9.5, 21.5]) { const r = Math.hypot(x - cx, (y % 8) - 3.5); if (r <= 3.2) return r > 2.4 ? TRAK : r < 1.2 ? TRAL : TRAN; } return undefined; });
  VAL.push({ id: 'f16_dorrpost_vagg', namn: 'Dörrposterna vid dörren', typ: 'tre', slag: [], vad: 'Steg 16.3.20: de snidade dörrposterna uppsatta på var sida om en ytterdörr. Rummet innanför blir finare.', versioner: [
    { text: 'Raka poster med skåror på var sida om dörren.', w: W, h: H, rita: portRak },
    { text: 'Portal: posterna går ihop i en snidad båge över dörren.', w: W, h: H, rita: portBage },
    { text: 'Rundlar: snidade runda skivor i rad längs dörrens sidor.', w: W, h: H, rita: portRund },
  ] });
  const gavelMed = (f) => yta((x, y) => f(x, y) ?? (y >= 18 ? stock(x, y) : '#647025'));
  const gavDrake = gavelMed((x, y) => (y >= 8 && y < 18 && x >= 12 && x <= 15) ? (x === 12 || x === 15 ? TRAK : TRAN) : (y >= 4 && y <= 8 && x >= 12 && x <= 24 - (y - 4)) ? (y === 4 || (x === 20 && y === 6) ? TRAK : TRAN) : undefined);
  const gavHorn = gavelMed((x, y) => (y >= 8 && y < 18 && Math.abs(x - 15.5) <= 3) ? (Math.abs(x - 15.5) > 2 || (y === 11 && Math.abs(x - 15.5) > 0.5) ? TRAK : TRAN) : (y >= 1 && y < 8 && Math.abs(Math.abs(x - 15.5) - (9 - y)) <= 0.6) ? TRAL : undefined);
  const gavKors = gavelMed((x, y) => { const u = x - 15.5, v = 18 - y; return v >= 0 && v <= 16 && (Math.abs(u - v + 4) <= 1.2 || Math.abs(-u - v + 4) <= 1.2) ? (v > 11 ? TRAL : TRAN) : undefined; });
  VAL.push({ id: 'f16_gavel_vagg', namn: 'Gavelhuvudet på huset', typ: 'tre', slag: [], vad: 'Steg 16.3.20: det snidade gavelhuvudet sticker upp över husets gavel, längst från dörren.', versioner: [
    { text: 'Drakhuvud på hals som sträcker sig ut över gaveln.', w: W, h: H, rita: gavDrake },
    { text: 'Hjorthuvud med ljusa horn rakt upp över gaveln.', w: W, h: H, rita: gavHorn },
    { text: 'Korsade vindskivor som sticker upp i ett kryss över gaveln.', w: W, h: H, rita: gavKors },
  ] });
  // de målade prydnaderna (steg 16.3.21): dörrposterna och gavelhuvudet i röd målarfärg (krapp), en version av varje
  const RODA = ['#521100', '#a14808', '#bd753e'];
  const portMalad = vaggMed((x, y) => (x >= 8 && x <= 11 || x >= 20 && x <= 23) ? ((x === 8 || x === 11 || x === 20 || x === 23) ? TRAK : y % 4 === 0 ? RODA[0] : (y % 4 === 2 ? RODA[2] : RODA[1])) : undefined);
  const gavMalad = gavelMed((x, y) => (y >= 8 && y < 18 && x >= 12 && x <= 15) ? (x === 12 || x === 15 ? TRAK : RODA[1]) : (y >= 4 && y <= 8 && x >= 12 && x <= 24 - (y - 4)) ? (y === 4 || (x === 20 && y === 6) ? TRAK : (x + y) % 4 === 0 ? RODA[2] : RODA[1]) : undefined);
  VAL.push({ id: 'f16_dorrpost_malad', namn: 'De målade dörrposterna', typ: 'janej', slag: [], vad: 'Steg 16.3.21: dörrposterna målade med målarfärg (här röd). Prydnaden räknas ett kvalitetssteg finare tills färgen bleknat.', versioner: [
    { text: 'Röda dörrposter med ljusa och mörka band i skårorna.', w: W, h: H, rita: portMalad },
  ] });
  VAL.push({ id: 'f16_gavel_malad', namn: 'Det målade gavelhuvudet', typ: 'janej', slag: [], vad: 'Steg 16.3.21: gavelhuvudet målat med målarfärg (här rött).', versioner: [
    { text: 'Rött drakhuvud med ljusa fjäll över gaveln.', w: W, h: H, rita: gavMalad },
  ] });
  // den målade väggen (steg 16.3.18): en timmervägg sedd uppifrån, rummet nedanför; sidan mot rummet är målad, här blå
  const malYta = (f) => yta((x, y) => f(x, y) ?? stock(x, y));
  const malHel = malYta((x, y) => y >= H / 2 ? ((y % 6 === 0) ? blaa[0] : h(x, Math.floor(y / 6), 8) < 0.2 ? blaa[2] : blaa[1]) : undefined);
  const malBard = malYta((x, y) => y >= H / 2 ? (y >= H - 6 ? ((x + y) % 6 === 0 ? '#d8b25f' : '#a14808') : (y % 6 === 0 ? blaa[0] : blaa[1])) : undefined);
  const malSliten = malYta((x, y) => y >= H / 2 && h(Math.floor(x / 3), Math.floor(y / 3), 11) > 0.35 ? (y % 6 === 0 ? blaa[1] : blaa[2]) : undefined);
  VAL.push({ id: 'f16_malad', namn: 'Den målade väggen', typ: 'tre', slag: [], vad: 'Steg 16.3.18: väggens sida mot rummet är målad med målarfärg. Rummet blir finare, och färgen bleknar på 20 år i spelet.', versioner: [
    { text: 'Hel färg: sidan mot rummet är jämnt blå, stockarnas fogar syns mörkare.', w: W, h: H, rita: malHel },
    { text: 'Med bård: blå vägg med en röd bård med gula prickar närmast golvet.', w: W, h: H, rita: malBard },
    { text: 'Nött färg: färgen har flagnat i fläckar och timret syns igenom.', w: W, h: H, rita: malSliten },
  ] });
  // husen åldras (steg 16.3.22): en timmervägg i fyra delar, från ny till 56 år, och en lagad bit i den äldsta som är ljus
  const MORK = { '#8f6f4a': '#7d5b40', '#7d5b40': '#5e3c24', '#5e3c24': '#3f2415', '#3f2415': '#2a2018' };
  const aldrad = yta((x, y) => { const steg = Math.floor(x / 8), lagad = steg === 3 && y >= 12 && y < 24, c = stock(x, y);
    const n = lagad ? 0 : steg; return n >= 3 || (n > 0 && h(x >> 2, y >> 1, 7) < n / 3) ? MORK[c] ?? c : c; });
  VAL.push({ id: 'f16_aldras', namn: 'Husen åldras', typ: 'janej', slag: [], vad: 'Steg 16.3.22: timret mörknar i tre steg, efter 7, 21 och 56 år i spelet. En vägg som lagats eller byggts upp igen är ljus tills den åldrats.', versioner: [
    { text: 'Från vänster: ny vägg, efter 7, 21 och 56 år. Mitt i den äldsta sitter en ljus lagad bit.', w: W, h: H, rita: aldrad },
  ] });
  // den leriga stigen (steg 16.3.23): en bar stig genom gräset när marken är blöt, mörkare jord och pölar
  const lerYta = (f) => yta((x, y) => { const s = y >= 9 && y <= 22; if (!s) return h(x, y, 3) < 0.2 ? '#4f5a1e' : '#647025'; return f(x, y) ?? (h(x, y, 5) < 0.12 ? '#3f2415' : '#4a3a2a'); });
  const lerPolar = lerYta((x, y) => { for (const [cx, cy, r] of [[7, 14, 3.2], [19, 18, 2.6], [26, 12, 2.2]]) { const d = Math.hypot((x - cx) / 1.6, y - cy); if (d <= r) return d > r - 0.8 ? '#4a5a5e' : '#61767a'; } return undefined; });
  const lerHjul = lerYta((x, y) => (y === 12 || y === 13 || y === 18 || y === 19) ? (h(x >> 2, y, 6) < 0.5 ? '#61767a' : '#2a2018') : undefined);
  const lerSpar = lerYta((x, y) => { const k = x % 7, rad = Math.floor(x / 7) % 2 ? 13 : 17; if (k >= 1 && k <= 3 && y >= rad && y <= rad + 2) return k === 2 && y === rad + 1 ? '#72878a' : '#2a2018'; return h(x >> 1, y >> 1, 9) < 0.15 ? '#61767a' : undefined; });
  VAL.push({ id: 'f16_lerstig', namn: 'Den leriga stigen', typ: 'tre', slag: [], vad: 'Steg 16.3.23: när marken är blöt blir den bara stigen lerig och man går långsammare där. En färdig väg bromsar inte, varken i leran eller i snön.', versioner: [
    { text: 'Pölar: mörk jord med grå vattenpölar längs stigen.', w: W, h: H, rita: lerPolar },
    { text: 'Hjulspår: två fåror i leran med vatten i.', w: W, h: H, rita: lerHjul },
    { text: 'Fotspår: trampade spår i leran, och små pölar.', w: W, h: H, rita: lerSpar },
  ] });
})();

// fas 16: hönan som ett eget djur (steg 16.3.60). Förut var hönsen en flock, och bilden hade två höns. Nu är varje höna ett tamdjur
// som går för sig, så bilden blir en höna: de två hönorna ur Björns bild var för sig (den ljusa och den bruna), utan gräset, från
// sidan åt båda hållen. Överst förut (två höns i en bild), nederst i dag, fyra hönor på gräset
(() => {
  const { gras } = window.F7;
  const hel = IKONER.PIX.kb_hons, pal = IKONER.PAL.kb_hons || {};
  if (!hel) return;
  const DELAR = [[0, 12, 2, 13, true], [12, 24, 0, 14, false]]; // kolumner och rader för den ljusa (tittar västerut) och den bruna (österut)
  const hona = (v, mot) => { const [a, b, y0, y1, vast] = DELAR[v], r = hel.slice(y0, y1).map(x => x.slice(a, b).replace(/[PXO]/g, '.')); return vast === (mot === 'vast') ? r : r.map(x => [...x].reverse().join('')); };
  const ritaRader = (B, rader, x0, y0) => rader.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.' && pal[ch]) B.satt(x0 + x, y0 + y, B.P.fran(pal[ch])); }));
  VAL.push({ id: 'f16_hona', namn: 'Hönan, en i varje bild', typ: 'janej', slag: [], vad: 'Steg 16.3.60: varje höna är ett eget djur som går för sig i byn, pickar, tar några steg och springer undan den som kommer nära. Bilden med två höns är därför delad i två: den ljusa och den bruna hönan var för sig, utan gräset, från sidan åt båda hållen (framåt syns hon från sidan, bakåt västerut).', versioner: [
    { text: 'Överst: förut, två höns i en bild. Nederst: i dag, den ljusa och den bruna hönan åt båda hållen.', w: 80, h: 48, rita: (B, P) => {
      gras(B);
      ritaRader(B, hel, 28, 2);
      [[0, 'sida'], [0, 'vast'], [1, 'sida'], [1, 'vast']].forEach(([v, h], i) => ritaRader(B, hona(v, h), 4 + i * 19, 28));
    } },
  ] });
})();

// fas 16: fälten ritas i marken (steg 16.3.28). Marken är spelets egen (ui/mark.ts), skriven av bildstil/faltmark.ts till
// faltmark.json: gräs, en stig, ett oröjt, ett röjt och ett grävt fält och ett fält där stegen möts, och ett hus av timmer
// bredvid (enkelt ritat här, bara som sammanhang), i spelets storlek
(() => {
  const M = typeof FALTMARK === 'undefined' ? null : FALTMARK;
  if (!M) return;
  VAL.push({ id: 'f16_faltmark', namn: 'Fälten i marken', typ: 'janej', slag: [], vad: 'Steg 16.3.28: fälten ritas inte längre som bruna fyrkanter ovanpå gräset utan i marken, punkt för punkt som gräset och stigarna. Överst från vänster: ett fält som ska röjas (gräs med en kant), ett röjt fält (ljus jord utan fåror) och ett grävt fält (mörka fåror som löper obrutna längs raderna). Nederst ett fält där grävd, röjd och oröjd jord möts, stigen och ett hus. Kanten mot gräset är mjuk och ojämn, hörnen är rundade och en smal ren av nött gräs går runt fältet. Grödorna, staketet och fågelskrämman ritas ovanpå som förut. Säg ja om fälten får se ut så, eller nej med en kommentar.', versioner: [
    { text: 'Fälten i sina tre steg, ett fält där stegen möts, stigen och ett hus, i spelets storlek.', w: M.w, h: M.h, rita: (B, P) => {
      M.rader.forEach((rad, y) => [...rad].forEach((ch, x) => { const k = M.tecken.indexOf(ch); B.satt(x, y, P.i(M.ramper[k >> 2], k & 3)); }));
      // huset: timmerväggar 3 × 2 rutor med en dörr, ovanpå marken till höger om stigen
      const x0 = 11 * 16, y0 = 5 * 16, w = 3 * 16, h = 2 * 16 + 8;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const kant = x < 2 || x >= w - 2 || y < 2 || y >= h - 2, fog = y % 4 === 3;
        B.satt(x0 + x, y0 + y, kant ? P.i('jord', 0) : fog ? P.i('jord', 1) : (x + (y >> 2) * 5) % 11 === 0 ? P.i('jord', 1) : P.i('jord', 2));
      }
      for (let y = h - 14; y < h; y++) for (let x = 20; x < 28; x++) B.satt(x0 + x, y0 + y, x === 20 || x === 27 ? P.i('kol', 1) : P.i('jord', 0));
    } },
  ] });
})();

// fas 16: symbolen för det som nyss hänt i byn, raden under vågen i Seder och Styre (steg 16.3.324)
(() => {
  const L = { o: 'kol0', k: 'kol2', j: 'jord1', J: 'jord2', b: 'jord3', w: 'ben3', W: 'ben2', y: 'senap2', Y: 'senap3', R: 'rost3', s: 'skiffer2', S: 'skiffer3', q: 'skiffer1' };
  const ruta = (text, rader) => ({ text, w: 20, h: 20, rita: B => { // symbolen på panelens botten
    for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) B.satt(x, y, B.P.i('ben', 2));
    ritaSprite(B, rader, L, 2, 2);
  } });
  VAL.push({ id: 'f16_sym_nyss', sym: 'sym_nyss', namn: 'Det som nyss hänt i byn', typ: 'tre', slag: [], vad: 'Steg 16.3.324: symbolen för raden "Det som nyss hänt i byn" under vågen i Seder och i Styres vågskålar: följderna av det byn nyss varit med om, som bleknar med tiden, till exempel att tre stupat i strid och byn dras mot fred. 16 punkter på panelens botten. I dag ett enkelt timglas (platshållare).', versioner: [
    ruta('Timglaset: sanden har börjat rinna, det mesta är kvar upptill.', [
      '................', '..oooooooooooo..', '..obbbbbbbbbJo..', '...oooooooooo...', '...owYYYYYyWo...', '...owYYYYYyWo...', '....owYYYyWo....', '.....owYyWo.....',
      '......oYyo......', '.....owYWWo.....', '....owwYWWWo....', '...owwwYWWWWo...', '...owYYYYyyWo...', '...oooooooooo...', '..obbbbbbbbbJo..', '..oooooooooooo..']),
    ruta('Ringarna på vattnet: en droppe har fallit och ringarna går utåt och ebbar ut.', [
      '.......oo.......', '......oSSo......', '......oSso......', '.......oo.......', '................', '.....oooooo.....', '...oossssssoo...', '..osSSSSSSSSso..',
      '.osSssssssssSso.', 'osSsssSSSSsssSso', 'osSssSqqqqSssSso', 'osSsssSSSSsssSso', '.osSssssssssSso.', '..osSSSSSSSSso..', '...oossssssoo...', '.....oooooo.....']),
    ruta('Det nysläckta ljuset: veken glöder ännu och röken stiger.', [
      '.........q......', '........qq......', '.......qq.......', '.......qq.......', '........qq......', '.........q......', '........R.......', '.......ok.......',
      '.....oooooo.....', '.....owwWWo.....', '.....owwwWo.....', '.....owWwWo.....', '.....owwwWwo....', '..oooowwwWoooo..', '..obbbbJJJJjjo..', '...oooooooooo...']),
  ] });
})();

// fas 16: stenfoten (steg 16.3.637), på ett helt hus som spelet ritar det (STENFOT, skriven av bildstil/stenfot.ts). Foten
// ligger längs väggens yttersida: framifrån längs hela underkanten, på sidorna en smal kant utåt, ingen längs den övre väggen
// (där döljer väggen den) och ingen på innerväggen. Stenen har palettens skiffer
(() => {
  const M = typeof STENFOT === 'undefined' ? null : STENFOT;
  if (!M) return;
  const h = window.F7.hash;
  // husets yttermått i punkter (V, H: rutans kanter där foten slutar, O och N: väggens överkant och fotens nedersta rad) och dörren
  const V = 16, H = M.w - 17, O = 18, N = M.h - 17, dorr = M.plan[M.plan.length - 2].indexOf('O') * 16, iDorr = x => x >= dorr && x < dorr + 16;
  // en sten med rundade hörn (r punkter), ljus uppe till vänster och mörk nere till höger, med en mörk kant där den ligger mot nästa
  const sten = (satt, x0, y0, w, hh, r, ton) => {
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      const ax = Math.min(x, w - 1 - x), ay = Math.min(y, hh - 1 - y);
      if (ax + ay < r) continue;
      const ljus = r > 1 ? (y <= hh * 0.3 && x < w * 0.7) || (x <= w * 0.2 && y < hh * 0.6) : y === 0 && x < w - 2, mork = ax + ay === r && y > hh / 2 || y === hh - 1 || x === w - 1;
      satt(x0 + x, y0 + y, ljus ? (r > 1 ? ton + 1 : 3) : mork ? (r > 1 ? ton - 1 : 1) : ton);
    }
  };
  // delar en sträcka i stenar av växlande längd (min till max), så att den sista aldrig blir en flisa
  const dela = (a, b, min, max, fro) => {
    const ut = [];
    for (let x = a, i = 0; x <= b; i++) { let l = min + Math.floor(h(i, fro, 3) * (max - min + 1)); if (b + 1 - x - l < min) l = b + 1 - x; ut.push([x, l]); x += l; }
    return ut;
  };
  const hus = fot => (B, P) => {
    window.F7.gras(B);
    const full = new Uint8Array(M.w * M.h), satt = (x, y, ton) => { B.satt(x, y, P.i('skiffer', ton)); full[y * M.w + x] = 1; };
    M.rader.forEach((rad, y) => [...rad].forEach((c, x) => { if (c !== '.') { B.satt(x, y, P.av(M.farger[parseInt(c, 36)])); full[y * M.w + x] = 1; } }));
    fot(satt);
    // skuggan på gräset åt höger och nedåt, som husets i spelet
    for (let y = 2; y < M.h; y++) for (let x = 2; x < M.w; x++) if (!full[y * M.w + x] && (full[(y - 1) * M.w + x - 1] || full[(y - 2) * M.w + x - 2])) B.morka(x, y);
  };
  // 1: kallmuren. Två skift små stenar omlott med mörka springor, en rak låg mur
  const mur = hus(satt => {
    const skift = (y, fro) => { for (const [a, b] of [[V, dorr - 1], [dorr + 16, H]]) for (const [x, l] of dela(a, b, 4, 7, fro + a)) { for (let i = 0; i < l; i++) for (let j = 0; j < 4; j++) satt(x + i, y + j, 0); sten(satt, x, y, l - 1, 3, 0, h(x, y, 5) < 0.4 ? 1 : 2); } };
    for (const x of [V, H - 3]) for (const [y, l] of dela(O, N - 8, 4, 6, x)) { for (let i = 0; i < 4; i++) for (let j = 0; j < l; j++) satt(x + i, y + j, 0); sten(satt, x + (x === V ? 0 : 1), y, 3, l - 1, 0, h(x, y, 5) < 0.4 ? 1 : 2); }
    skift(N - 7, 1); skift(N - 3, 2);
  });
  // 2: markstenarna. Stora runda stenar av olika storlek, sida vid sida, med de största under knutarna
  const block = hus(satt => {
    for (const x of [V, H - 4]) for (const [y, l] of dela(O, N - 10, 8, 12, x + 1)) { for (let j = 1; j < l + 1; j++) for (let i = 1; i < 4; i++) satt(x + i, y + j, 0); sten(satt, x, y, 5, l, 2, 2); }
    for (const [a, b] of [[V + 10, dorr - 1], [dorr + 16, H - 10]]) for (const [x, l] of dela(a, b, 8, 13, a)) {
      const hh = 6 + Math.floor(h(x, 1, 8) * 3);
      for (let i = -1; i <= l; i++) for (let j = 2; j < 5; j++) if (!iDorr(x + i)) satt(x + i, N - j, 0);
      sten(satt, x, N + 1 - hh, l, hh, 3, h(x, 2, 8) < 0.35 ? 1 : 2);
    }
    sten(satt, V, N - 10, 11, 11, 3, 2); sten(satt, H - 10, N - 10, 11, 11, 3, 2);
  });
  // 3: hällarna. En rak sockel av långa flata hällar som sticker ut: ljus ovansida, mörk framkant, och en trappsten vid dörren
  const hall = hus(satt => {
    const kant = (x, y, ovan, skarv) => satt(x, y, skarv ? (ovan ? 1 : 0) : ovan ? 3 : 1);
    for (const x of [V, H - 3]) for (const [y, l] of dela(O, N - 6, 14, 22, x + 2)) for (let j = 0; j < l; j++) for (let i = 0; i < 4; i++) kant(x + i, y + j, x === V || i < 3, j === l - 1);
    for (const [x, l] of dela(V, H, 15, 24, 4)) for (let i = 0; i < l; i++) for (let j = 0; j < 6; j++) kant(x + i, N - 5 + j, j < 3, i === l - 1);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 17; x++) if (!((x === -1 || x === 16) && (y === 0 || y === 7))) satt(dorr + x, N - 1 + y, y < 5 ? (h(x >> 2, y >> 1, 6) < 0.2 ? 2 : 3) : y === 5 ? 1 : 0);
  });
  VAL.push({ id: 'f16_stenfot', namn: 'Stenfoten', typ: 'tre', stor: true, slag: [], vad: 'Steg 16.3.637: ett timmerhus på en fot av sten, i spelets storlek. Foten läggs först och håller väggen torr, så den slits tre tiondelar så fort som en vanlig timmervägg. Den syns längs husets framkant och som en smal kant på sidorna, inte på väggen mellan rummen. Tills du valt ser väggen ut som vanligt timmer.', versioner: [
    { text: 'Kallmuren: en låg rak mur av två skift små stenar, lagda omlott med mörka springor.', rita: mur },
    { text: 'Markstenarna: stora runda stenar av olika storlek sida vid sida, de största under knutarna.', rita: block },
    { text: 'Hällarna: en slät sockel av långa flata hällar som sticker ut under timret, med en trappsten framför dörren.', rita: hall },
  ].map(v => ({ ...v, w: M.w, h: M.h, stor: true, liten: true })) });
})();
