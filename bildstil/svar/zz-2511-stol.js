// Stolen från alla håll (2026-11-25): den valda stolen (v1) framifrån bredvid den nya ritningen från sidan och bakifrån, på ett
// ja/nej-kort. Korten Stolen från sidan och Stolen bakifrån (bild_stol_sida, bild_stol_bak) ersätts av det här kortet
(() => {
  const ids = ['stol', 'stol_sida', 'stol_bak'];
  const rader = (id, n) => id === 'stol' ? BILDFILER.stol_fram.rader : id === 'stol_sida' ? BILDFILER.stol_sida.rader : BILDFILER.stol_bak.versioner[n].rader; // framifrån och från sidan är inbyggda (steg 16.3.410)
  // Björn 2026-11-30: "den ser för hög ut bakifrån": en ny ritning bakifrån, lägre, på ett ja/nej-kort. Fötterna står på samma rad
  VAL.push({ id: 'bild_stol_hall', namn: 'Stolen från alla håll', typ: 'janej',
    vad: 'Ritad för hand: den valda stolen (version 1) framifrån till vänster och från sidan i mitten, som du sagt ja till, och bakifrån till höger, nu lägre: ryggbrädan är närmast när man ser stolen bakifrån, så den når inte lika högt upp i bilden som framifrån, och sitsens fäll syns bortom den. Din kommentar förra gången: ”den ser för hög ut bakifrån”',
    versioner: [{ text: 'Lägre bakifrån: ryggbrädan är närmast och når inte lika högt som framifrån; överst syns sitsens fäll bortom brädan, under brädans överkant fällen mellan stolparna, sitsens bakre slå och de två bakre benen.', w: 2 + 14 + 4 + 14 + 4 + 14 + 2, h: 24,
      rita: B => ids.forEach((id, i) => { const S = KONTROLL.bildAvRader(rader(id, 0)), y0 = 2 + 20 - S.h;
        for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { const v = S.px[y * S.w + x]; if (v >= 0) B.satt(2 + i * 18 + x, y0 + y, v); } }) }] });
  // de gamla korten för sidan och baksidan kommer inte tillbaka (tas bort i delaVal)
  ['bild_stol_sida', 'bild_stol_bak'].forEach(id => (window.INBYGGT ||= new Set()).add(id));
})();
