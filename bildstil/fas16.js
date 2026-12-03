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
