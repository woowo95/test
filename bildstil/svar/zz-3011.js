// Björns svar 2026-11-30: de valda korten byggs in i steg 13.10.1. Läses efter zz-2511*.js. Ja i ett ja/nej-kort är val 1.
// Drejskivan, sågen och tunnan är Björns egna ritningar, lagda sist bland versionerna i bilder/<id>.json
(() => {
  const B = (val, text) => ({ val, steg: '13.10.1', text: text ? text + ' Byggs in i steg 13.10.1.' : undefined });
  Object.assign(BESLUT, {
    bild_brunn: B(2), bild_jarnskold: B(1), bild_oljelampa: B(3), bild_sang: B(1), bild_ullsax: B(1),
    f11_vagnsvrak: B(1), f12_roll_ledare: B(3), f12_sym_gaspa: B(1), f13_cider: B(1), f13_fyrfat_eld: B(1),
    f13_roll_rovare: B(2), f13_surkal: B(1),
    bild_drejskiva: B(4, 'Din egen ritning av drejskivan.'),
    bild_sag: B(4, 'Din egen ritning av sågen.'),
    bild_tunna: B(10, 'Din egen ritning av tunnan.'),
  });
  if (BESLUT.bild_stol) BESLUT.bild_stol.text = 'Stolen framifrån (version 1) och från sidan (ritningen på kortet Stolen från alla håll) är valda; bakifrån ritas om. Byggs in i steg 13.10.1.';
})();
