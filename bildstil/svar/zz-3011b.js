// Björns svar 2026-11-30, inbyggda i steg 15.7.1. Läses efter zz-3011.js. Kolmilan (version 1), pilen med flinta, järnpilarna
// (version 1), spjälan (version 3) och blodet (alla versioner av Blodig och Genomblodig) är inbyggda i spelet och borta ur valdelen.
// Barnkläderna och ringbrynjan är inbyggda som sak (bilden på marken och i förrådet); på kolonisten och i porträttet ritas de när
// kläderna på figuren byggs in, och korten står under Valt tills dess
(() => {
  const B = (val, text) => ({ val, steg: '13.10.1', text: text + ' Byggs in i steg 13.10.1.' });
  Object.assign(BESLUT, {
    bild_barnklader_kaninskinn: B(1, 'Kolten är inbyggd som sak i spelet (steg 15.7.1); på barnet och i porträttet.'),
    bild_ringbrynja_jarn: B(1, 'Ringbrynjan med V-ringningen är inbyggd som sak i spelet (steg 15.7.1); på kolonisten och i porträttet.'),
  });
})();
