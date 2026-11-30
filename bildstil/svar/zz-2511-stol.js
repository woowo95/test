// Stolen från alla håll (2026-11-25): den valda stolen (v1) framifrån bredvid den nya ritningen från sidan och bakifrån, på ett
// ja/nej-kort. Korten Stolen från sidan och Stolen bakifrån (bild_stol_sida, bild_stol_bak) ersätts av det här kortet
(() => {
  const ids = ['stol', 'stol_sida', 'stol_bak'];
  const rader = (id, n) => id === 'stol' ? BILDFILER.stol.versioner[0].rader : id === 'stol_sida' ? BILDFILER.stol_sida.versioner[0].rader : BILDFILER.stol_bak.versioner[n].rader;
  VAL.push({ id: 'bild_stol_hall', namn: 'Stolen från alla håll', typ: 'tre',
    vad: 'Ritad för hand: den valda stolen (version 1) framifrån till vänster och från sidan i mitten, som du sagt ja till, och tre nya sätt att rita den bakifrån till höger. Din kommentar förra gången: ”ja till första och andra. Stolen bakifrån ser inte bra ut”',
    versioner: ["Bakifrån: ryggbrädans baksida över hela bredden med en tvärslå, stolparna under den och fällen på sitsen mellan och utanför stolparna, sitsens bakre kant och de två bakre benen.", "Bakifrån med stolparna närmast: de bakre stolparna går hela vägen upp förbi brädan med en knopp överst, och brädan syns bakom dem; fällen på sitsen under.", "Bakifrån med fällen slängd över ryggbrädan, så att den hänger ner över baksidan, och sitsens fäll under."].map((text, n) => ({ text, w: 2 + 14 + 4 + 14 + 4 + 14 + 2, h: 24,
      rita: B => ids.forEach((id, i) => { const S = KONTROLL.bildAvRader(rader(id, n));
        for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { const v = S.px[y * S.w + x]; if (v >= 0) B.satt(2 + i * 18 + x, 2 + y, v); } }) })) });
  // de gamla korten för sidan och baksidan kommer inte tillbaka (tas bort i delaVal)
  ['bild_stol_sida', 'bild_stol_bak'].forEach(id => (window.INBYGGT ||= new Set()).add(id));
})();
