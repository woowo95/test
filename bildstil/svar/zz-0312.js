// Nya symboler i system 16.1 (steg 16.1.31 och 16.1.41), tre versioner var: vakten (handlingen Vaktar, i dag ett
// enkelt öga som platshållare) och innehållet i en rätt (huvudingrediensens färg, så att två grötar inte ser likadana ut).
(() => {
  const byt = kort => { const i = VAL.findIndex(s => s.id === kort.id); if (i >= 0) VAL[i] = kort; else VAL.push(kort); };
  const L = {
    o: 'kol0', k: 'kol1', K: 'kol2', x: 'kol3',
    E: 'jord0', j: 'jord1', J: 'jord2', b: 'jord3',
    Z: 'senap0', z: 'senap1', y: 'senap2', Y: 'senap3',
    D: 'rost0', d: 'rost1', r: 'rost2', R: 'rost3',
    H: 'oliv0', h: 'oliv1', g: 'oliv2', G: 'oliv3',
    Q: 'skiffer0', q: 'skiffer1', s: 'skiffer2', S: 'skiffer3',
    V: 'ben0', v: 'ben1', W: 'ben2', w: 'ben3',
  };
  const ruta = (B, rader, legend = L) => {
    for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) B.satt(x, y, B.P.i('oliv', 2));
    ritaSprite(B, rader, legend, 2, 2);
  };

  // ---------- 16.1.31 vakten ----------
  byt({ id: 'f16_vakt', namn: 'Symbolen Vaktar', typ: 'tre',
    vad: 'Handlingen Vaktar (steg 16.1.31): den som håller vakt i byn på natten. Symbolen står över huvudet och i porträttraden. I dag ett enkelt öga som platshållare.',
    versioner: [
      { text: 'Ett vaket öga, öppet och vitt med en mörk pupill, och ögonbrynet rakt ovanför: någon som håller utkik.', w: 20, h: 20, rita: B => ruta(B, [
        '................',
        '................',
        '................',
        '...kkkkkkkkkk...',
        '................',
        '.....oooooo.....',
        '...oowwwwwwoo...',
        '..owwwwSSwwwwo..',
        '.owwwwSkkSwwwwo.',
        '.owwwwSkkSwwwwo.',
        '..owwwwSSwwwwo..',
        '...oowwwwwwoo...',
        '.....oooooo.....',
        '................',
        '................',
        '................',
      ]) },
      { text: 'Ett spjut som står upprätt med en brinnande fackla bredvid: vakten som står kvar vid byn i mörkret.', w: 20, h: 20, rita: B => ruta(B, [
        '.....s..........',
        '....sSs.....y...',
        '....sSs....yRy..',
        '.....s.....yRRy.',
        '.....j......yRy.',
        '.....j.....oDDo.',
        '.....j......jj..',
        '.....j......jj..',
        '.....j......jj..',
        '.....j......jj..',
        '.....j......jj..',
        '.....j......jj..',
        '.....j......jj..',
        '.....j..........',
        '.....j..........',
        '................',
      ]) },
      { text: 'Månskäran över ett öppet öga: den som är vaken medan byn sover.', w: 20, h: 20, rita: B => ruta(B, [
        '.........YYY....',
        '..........YYY...',
        '...........YY...',
        '...........YY...',
        '..........YYY...',
        '.........YYY....',
        '................',
        '.....oooooo.....',
        '...oowwwwwwoo...',
        '..owwwwkkwwwwo..',
        '..owwwwkkwwwwo..',
        '...oowwwwwwoo...',
        '.....oooooo.....',
        '................',
        '................',
        '................',
      ]) },
    ] });

  // ---------- 16.1.41 rätternas innehåll ----------
  // skålen är densamma; innehållet får huvudingrediensens färg (här bärgröt i rött och rotgröt i senap, sida vid sida)
  const skal = (yta, prick, ange) => [
    '................',
    '................',
    '................',
    '................',
    '................',
    ange[0],
    ange[1],
    '..oJJJJJJJJJJo..',
    '.o' + yta + 'o.',
    '.oj' + prick + 'jo.',
    '..ojjjjjjjjjjo..',
    '...ojjjjjjjjo...',
    '....oojjjjoo....',
    '......oooo......',
    '................',
    '................',
  ];
  const tva = (B, a, b) => {
    for (let y = 0; y < 20; y++) for (let x = 0; x < 40; x++) B.satt(x, y, B.P.i('oliv', 2));
    ritaSprite(B, a, L, 2, 2); ritaSprite(B, b, L, 22, 2);
  };
  byt({ id: 'f16_ratt', namn: 'Innehållet i en rätt', typ: 'tre',
    vad: 'Rätterna (steg 16.1.41): innehållet i skålen får huvudingrediensens färg, så att bärgröt och rotgröt syns skilda. Varje version visar bärgröten (vänster) och rotgröten (höger).',
    versioner: [
      { text: 'Ytan i skålen har ingrediensens färg, jämn och slät.', w: 40, h: 20, rita: B => tva(B,
        skal('rrrrrrrrrrrr', 'jjjjjjjjjj', ['................', '................']),
        skal('yyyyyyyyyyyy', 'jjjjjjjjjj', ['................', '................'])) },
      { text: 'Gröten är ljus, och bitar av ingrediensen ligger ovanpå: röda bär eller gula rotbitar.', w: 40, h: 20, rita: B => tva(B,
        skal('WWRWWWrWWRWW', 'jjjjjjjjjj', ['................', '....R...r.R.....']),
        skal('WWYWWWyWWYWW', 'jjjjjjjjjj', ['................', '.....Y..y..Y....'])) },
      { text: 'Ytan har ingrediensens färg med en ljusare rand mot kanten, och ånga stiger upp: en varm rätt.', w: 40, h: 20, rita: B => tva(B,
        skal('RrrrrrrrrrrR', 'jjjjjjjjjj', ['......w..w......', '.....w..w.......']),
        skal('YyyyyyyyyyyY', 'jjjjjjjjjj', ['......w..w......', '.....w..w.......'])) },
    ] });
})();
