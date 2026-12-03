// fas 16: kubben vid elden (steg 16.1.139), tre idéer. En ruta stor (16 punkter), snett uppifrån som kartan. Versionen visas
// bredvid en kolonist, som de andra stationerna
(() => {
  const FIG = ['....hhhh....', '...hhhhhh...', '...hsssss...', '...ssssss...', '....ssss....', '..TTttttTT..', '.TTtttttttT.', '.sTtttttttTs', '.sTtttttttTs', '..TttMtttT..', '..TtttttttT.', '..TtttttttT.', '...TttttT...', '...jj..jj...', '...jj..jj...', '...kk..kk...'];
  const L = { E: 'jord0', F: 'jord1', G: 'jord2', H: 'jord3', k: 'kol0', b: 'ben2', B: 'ben3', g: 'ben1', r: 'rost1', R: 'rost3', h: 'jord1', s: 'rost3', t: 'ben1', T: 'ben0', j: 'jord0', M: 'oliv3', y: 'senap2' };
  const duk = (w, h) => {
    const g = Array.from({ length: h }, () => Array(w).fill('.'));
    const d = { r: (x, y, b, hh, c) => { for (let j = y; j < y + hh; j++) for (let i = x; i < x + b; i++) if (g[j] && i >= 0 && i < w) g[j][i] = c; return d; },
      p: (c, ...ps) => { for (const [x, y] of ps) if (g[y] && x >= 0 && x < w) g[y][x] = c; return d; },
      // en ellips (snittytan sedd snett uppifrån): kant och yta
      ellips: (cx, cy, rx, ry, kant, yta) => { for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) { const q = Math.hypot(i / (rx + 0.4), j / (ry + 0.4)); if (q <= 1) d.p(q > 0.78 ? kant : yta, [cx + i, cy + j]); } return d; },
      rader: () => g.map(q => q.join('')) };
    return d;
  };
  // kubben på marken och en bybo bredvid (spelets kolonist, så att kontrollen känner igen den och bara prövar kubben)
  const visa = (text, rader) => ({ text, w: rader[0].length + 26, h: 30, rita: B => {
    window.F7.lagg(B, rader, L, 4, 30 - 4 - rader.length, true);
    const F = window.BYBO ? window.BYBO(1, 'fram', 'sta', 'hanga', null) : null;
    if (F) { const x0 = rader[0].length + 8, y0 = 30 - 4 - F.h; for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) { const c = F.px[y * F.w + x]; if (c >= 0) B.satt(x0 + x, y0 + y, c); } }
    else window.F7.lagg(B, FIG, L, rader[0].length + 8, 30 - 4 - FIG.length, true);
  } });
  // 1: en kort rund stock på högkant, barken runt och den ljusa snittytan med årsringar överst
  const k1 = duk(16, 16);
  k1.r(3, 6, 10, 8, 'E').r(4, 6, 8, 8, 'F').r(5, 7, 1, 6, 'G').r(10, 8, 1, 5, 'E').r(7, 9, 1, 3, 'G').r(3, 14, 10, 1, 'E').r(4, 13, 8, 1, 'E');
  k1.ellips(8, 5, 5, 2, 'E', 'B').ellips(8, 5, 3, 1, 'g', 'B').p('g', [8, 5]).p('b', [6, 4], [10, 6]);
  // 2: en kluven halvstock som ligger på marken, den flata sidan upp, barken under
  const k2 = duk(16, 16);
  k2.r(1, 7, 14, 4, 'B').r(1, 7, 14, 1, 'g').r(2, 8, 4, 1, 'b').r(8, 9, 5, 1, 'b').r(1, 11, 14, 2, 'F').r(2, 12, 12, 1, 'E').r(1, 13, 14, 1, 'E');
  k2.r(0, 7, 1, 6, 'E').r(15, 7, 1, 6, 'E').p('G', [3, 11], [7, 11], [11, 12]).r(0, 6, 16, 1, 'E');
  // 3: en tjock kubbe med en ryggstöd urhuggen, som en enkel stol ur en stock, och ett skinn över sitsen
  const k3 = duk(16, 16);
  k3.r(3, 1, 10, 7, 'E').r(4, 1, 8, 6, 'F').r(4, 1, 8, 1, 'G').r(6, 2, 1, 4, 'G');
  k3.ellips(8, 8, 5, 2, 'E', 'r').ellips(8, 8, 3, 1, 'R', 'r').p('y', [6, 8], [10, 8]);
  k3.r(3, 9, 10, 5, 'E').r(4, 10, 8, 4, 'F').r(5, 10, 1, 4, 'G').r(10, 11, 1, 3, 'E').r(4, 14, 8, 1, 'E');
  VAL.push({ id: 'f16_kubbe', namn: 'Kubben vid elden', typ: 'tre', slag: ['station'], vad: 'Steg 16.1.139: kubben, en kort stock att sitta på i ringen runt lägerelden. Huggen ur ett virke med yxan, en ruta stor. Där sitter den som samtalar, berättar och lyssnar vid elden.', versioner: [
    visa('En kort rund stock på högkant, med barken runt och den ljusa snittytan med årsringar överst.', k1.rader()),
    visa('En kluven halvstock som ligger på marken med den flata sidan upp.', k2.rader()),
    visa('En tjock kubbe med ett ryggstöd urhugget, som en enkel stol ur en stock, med ett rött skinn över sitsen.', k3.rader()),
  ] });
})();
