// fas 16: bilderna som väntar på Björns svar efter ett nej (hästen, stolen bakifrån, järnyxan, löken, plogen) och stationen som
// fått en ny storlek (stenhuggarplatsen på höjden, steg 16.3.467), tre versioner var, och maten som i dag lånar en annan saks bild
// (steg 16.3.488), en version var. Ritningarna ligger i lagenbilder.json, en lista
// med versioner per bild, och flyttas till bilder/<id>.json när en är vald. Kortet försvinner när raden tas bort ur lagenbilder.json.
// Läses efter bilder/ (BILDFILER)
(() => {
  const { gras } = window.F7, L = LAGENBILDER, FILER = { ...BILDFILER, ...(window.LAGENFILER || {}) };
  // P.av: färgen precis som i spelet
  const lagg = (B, { rader, pal }, x0, y0) => rader.forEach((rad, y) => [...rad].forEach((ch, x) => { if (ch !== '.' && pal[ch]) B.satt(x0 + x, y0 + y, B.P.av(pal[ch])); }));
  // golvet är spelets trägolv, en ruta upprepad
  const golv = B => { const g = FILER.golv_tra; for (let y = 0; y < B.h; y++) for (let x = 0; x < B.w; x++) { const r = g.rader[y % g.rader.length]; B.satt(x, y, B.P.av(g.pal[r[x % r.length]])); } };
  const bybo = (B, x, fot) => { const F = window.BYBO(1, 'fram', 'sta', 'hanga', null); for (let y = 0; y < F.h; y++) for (let k = 0; k < F.w; k++) { const c = F.px[y * F.w + k]; if (c >= 0) B.satt(x + k, fot - F.h + y, c); } };
  // bilden, en kolonist och godkända saker bredvid, alla med foten på samma rad
  const rad = (b, mark, fler = []) => { const alla = [b, ...fler], h = Math.max(24, ...alla.map(o => o.rader.length)) + 8, fot = h - 4; return { w: alla.reduce((s, o) => s + o.rader[0].length + 4, 0) + 24, h, rita: B => {
    mark(B); let x = 4;
    alla.forEach((o, i) => { lagg(B, o, x, fot - o.rader.length); x += o.rader[0].length + 4; if (!i) { bybo(B, x, fot); x += 18; } });
  } }; };
  const kort = (id, typ, namn, vad, texter, rita, idag, kortId = 'f16_lage_' + id, slag = []) => L[id] && VAL.push({ id: kortId, namn, typ, slag, vad, ...(idag ? { idagText: idag[0], idag: idag[1] } : {}), versioner: L[id].map((b, i) => ({ text: texter[i], ...rita(b) })) });
  const ute = (...fler) => b => rad(b, gras, fler);

  // hästarna och plogen: förlagorna är fria bilder på opengameart.org, som bara studerats; ingen är kopierad
  const oxe = { pal: FILER.tam_oxe_1.pal, rader: FILER.tam_oxe_1.rader.map(r => [...r].reverse().join('')) };
  kort('hast', 'tre', 'Hästen: tre nya efter förlagor', 'Tre helt nya hästar från sidan, ritade efter hästar i pixelkonst som jag studerat på opengameart.org: LPC Horses av bluecarrot16 (stående och i skritt), Animated Horse av ScratchIO, Pixel Horse av alizard och 2d Pixel Horse Walk av ColdOneK. Därifrån kommer proportionerna: benen är halva höjden med en tydlig lucka mellan fram- och bakbenen, halsen är hög med manen som en mörk massa, bröstet är djupt och buken uppdragen. Ingen bild är kopierad. Storleken är den du godkänt. Bredvid står en kolonist och oxen.',
    ['En smäcker ridhäst: brun med svart man och svans, står med högt huvud.', 'En nordisk häst: kraftig hals och kropp, kortare ben, ljus gråbrun med ljus man och svans.', 'En arbetshäst i skritt: mörkbrun med svart man, vit bläs och strumpa, sänkt huvud och ett lyft framben.'], b => rad(b, gras, [oxe]), undefined, 'f10_hast_storlek');
  // stolen bakifrån står söder om bordet, med ryggen mot den som tittar
  kort('stol_bak', 'tre', 'Stolen bakifrån', 'Stolen framifrån och från sidan har du sagt ja till; bara baksidan är ny. Förlagan är stolarna i LPC Wooden Furniture på opengameart.org: bakifrån är en stol lägre än framifrån, ryggen sitter direkt på sitsen och bara lite av benen syns. Här är stolen 13–14 punkter hög mot 20 framifrån. På bilden står stolen framifrån norr om bordet, den nya söder om det, och stolen från sidan bredvid.',
    ['Samma bräda som framifrån, med fällen synlig i springan under.', 'En smal bräda överst och fyra pinnar ner till sitsen.', 'Fällen hänger över ryggen.'], b => { const f = FILER.stol_fram, F = FILER.bord; return { w: 84, h: 66, rita: B => {
      golv(B); lagg(B, f, 22, 5); lagg(B, F, 14, 21); lagg(B, b, 22, 21 + F.rader.length + 2); lagg(B, FILER.stol_sida, 48, 21 + F.rader.length - 6); bybo(B, 64, 58);
    } }; }, undefined, 'bild_stol_hall');
  kort('jarnyxa', 'tre', 'Järnyxan', 'Järnyxan ligger snett som flintyxan, men huvudet är smitt: ett brett blad av järn med smal hals vid skaftet, ljus slipad egg, och skaftets topp sticker upp genom hålet. Förlagan är yxorna i 16x16 Weapon RPG Icons på opengameart.org. Bredvid ligger flintyxan, järnhackan och lien, som du valt.',
    ['Vedyxa: ett böjt blad och en trubbig nacke på andra sidan skaftet.', 'Skäggyxa: bladet drar ner längs skaftet, med en lång egg.', 'Yxa med hammare: ett mindre blad och en tung nacke att slå med.'], ute(FILER.yxa, FILER.jarnhacka, FILER.lie), undefined, 'bild_jarnyxa');
  const iRuta = fler => b => { const x0 = 8, y0 = 10, w = b.rader[0].length, h = b.rader.length; return { w: 92, h: 34, rita: B => {
    gras(B); for (const [x, y] of [[0, 0], [15, 0], [0, 15], [15, 15]]) B.satt(x0 + x, y0 + y, B.P.i('ben', 3));
    lagg(B, b, x0 + ((16 - w) >> 1), y0 + ((13 - h) >> 1)); bybo(B, 32, 28); let x = 52; for (const o of fler) { lagg(B, o, x, 28 - o.rader.length); x += o.rader[0].length + 4; }
  } }; };
  kort('lok_nagra', 'tre', 'Löken, några', 'Några lökar i en hög, som ryms i rutan (de ljusa punkterna). Ritade på nytt med runda huvuden, ljus glans uppe till vänster och rottråden nertill. Bredvid står en kolonist, en ensam lök och kålen.',
    ['Tre lösa lökar, en ovanpå två.', 'En knippa: tre lökar bundna i blasten.', 'Tre lökar på rad med blasten kvar på två av dem.'], iRuta([FILER.lok, FILER.kal]), undefined, 'f16_hog_lok_nagra');
  kort('lok_manga', 'tre', 'Löken, många', 'Många lökar i en hög, som ryms i rutan (de ljusa punkterna). Samma lökar som på kortet för några, men mindre. Bredvid står en kolonist, en ensam lök och kålen.',
    ['En pyramid av sex lökar.', 'En lökfläta: sex lökar längs en fläta av blast.', 'En stor knippa bunden i blasten.'], iRuta([FILER.lok, FILER.kal]), undefined, 'f16_hog_lok_manga');
  // rutorna under stationen är markerade i hörnen
  kort('stenhuggarplats_v', 'tre', 'Stenhuggarplatsen på höjden', 'Stenhuggarplatsen är nu fyra gånger tre rutor, som du skrev, och liggande är den bilden du valde. När den står på höjden är den tre gånger fyra rutor (de ljusa punkterna). Stenen ligger på två bockar och ses från kortsidan. Bredvid står en kolonist och den liggande.',
    ['Stenen i mitten, de råa stenarna till vänster och de färdiga blocken till höger.', 'Stenen till vänster, blocken staplade till höger och de råa stenarna framför.', 'Stenen till höger, de råa stenarna och de färdiga blocken till vänster.'], b => { const w = b.rader[0].length, h = b.rader.length, x0 = 6, y0 = 6; return { w: 146, h: 76, rita: B => {
      gras(B); for (const x of [0, 16, 32, 47]) for (const y of [0, 16, 32, 48, 63]) B.satt(x0 + x, y0 + y, B.P.i('ben', 3));
      lagg(B, b, x0 + ((48 - w) >> 1), y0 + ((64 - h) >> 1)); bybo(B, 60, 70); lagg(B, FILER.stenhuggarplats, 80, 34);
    } }; });
  // plogen drags åt höger: överst efter oxen med oket över nacken, under efter hästen med bogträ
  kort('plog', 'tre', 'Plogen', 'Plogen när den dras åt höger, förspänd bakom oxen och hästen. Den går nära djuret, och draget följer djurets sida hela vägen fram: till oket över oxens nacke och till bogträet runt hästens hals. Till vänster plogen för sig. Hästen är den tredje på kortet för hästen.',
    ['Årder: en krokig ås, ett handtag och en liten järnspets som rispar jorden.', 'Plog med vändskiva: två handtag, en bräda som vänder torven och ett järnskär.', 'Hjulplog: en rak ås som bärs av ett hjul, med järnskär under.'], b => { const s = b.scener.map(r => ({ rader: r, pal: b.pal })), w = Math.max(...s.map(o => o.rader[0].length)), h1 = s[0].rader.length, h2 = s[1].rader.length; return { w: w + 38, h: h1 + h2 + 12, rita: B => {
      gras(B); lagg(B, b, 4, h1 - b.rader.length + 4); lagg(B, s[0], 34, 4); lagg(B, s[1], 34, h1 + 8);
    } }; }, undefined, 'f13_plog');
  // maten som i dag visar en annan saks bild (steg 16.3.488): en version var, ja eller nej, med den lånade bilden som idag
  const mat = (id, namn, lanar, lanarNamn, text, ...fler) => kort(id, 'janej', namn, namn + ' har ingen egen bild i spelet utan ser ut som ' + lanarNamn + '. Här är en egen bild i samma storlek som den andra maten på kartan. Bredvid står en kolonist och ' + (fler.length > 1 ? 'mat' : 'en sak') + ' du redan sagt ja till.',
    [text], ute(...fler.map(f => FILER[f])), ['Idag: ' + lanarNamn, ute(...fler.map(f => FILER[f]))(FILER[lanar])], 'f16_mat_' + id);
  mat('svinkott', 'Griskött', 'vargkott', 'vargköttet', 'En skiva skinka: en bred vit fettkant, ljust kött och benet mitt i.', 'radjurkott', 'farkott');
  mat('kokott', 'Nötkött', 'vargkott', 'vargköttet', 'En bit med ett T-format ben: rött kött på båda sidor om benet och en fettkant runt.', 'radjurkott', 'farkott');
  mat('braxkott', 'Braxenkött', 'gaddkott', 'gäddköttet', 'En hög filé som smalnar mot stjärten, med braxens guldbruna skinn nertill.', 'gaddkott', 'mortkott');
  mat('sikkott', 'Sikkött', 'gaddkott', 'gäddköttet', 'En låg, lång filé med sikens blågrå skinn upptill.', 'gaddkott', 'mortkott');
  mat('saltkott', 'Saltkött', 'torrkott', 'torkat kött', 'Ett fyrkantigt stycke rött kött med vita saltkorn.', 'torrkott', 'vargkott');
  mat('rokkott', 'Rökt kött', 'torrkott', 'torkat kött', 'En mörk rökt bit bunden med snöre, med en ögla att hänga den i.', 'torrkott', 'vargkott');
  mat('saltfisk', 'Saltfisk', 'torrfisk', 'torkad fisk', 'En uppfläkt fisk, vit av salt, med ryggbenet i mitten.', 'torrfisk', 'surfisk');
  mat('rokfisk', 'Rökt fisk', 'torrfisk', 'torkad fisk', 'En hel fisk, guldbrun av röken.', 'torrfisk', 'surfisk');
  mat('mjol', 'Mjöl', 'artfron', 'ärtfröna', 'En liten öppen säck med vitt mjöl överst.', 'korn');
  mat('kalfron', 'Kålfrön', 'artfron', 'ärtfröna', 'Tre små runda, mörkbruna frön.', 'artfron', 'linfron');
  // nästa omgång (steg 16.3.488), i ordning efter hur ofta saken låg framme i två byar i tre dygn (tre år i spelet) var
  const saker = (id, namn, lanarNamn, text, ...fler) => kort(id, 'janej', namn, namn + ' har ingen egen bild i spelet utan ser ut som ' + lanarNamn + '. Här är en egen bild i samma storlek som det andra på kartan. Bredvid står en kolonist och något du redan sagt ja till.',
    [text], ute(...fler.map(f => FILER[f])), ['Idag: ' + lanarNamn, ute(...fler.map(f => FILER[f]))(L.idag[id])], 'f16_sak_' + id);
  saker('appelplanta', 'Äppelplantan', 'det vuxna äppelträdet', 'Ett litet skott med några blad och en jordklump runt rötterna, färdigt att planteras.', 'jordgubbsplanta');
  saker('vildsvindel', 'Vildsvinsstycket', 'ett stycke rådjur', 'En bog med mörk, borstig svål, snittytan åt vänster och klöven nertill.', 'radjurdel');
  saker('kompost', 'Komposten', 'latrinen', 'En låg hög mörk jord med strån och rester av löv.', 'kompost_station');
  saker('kulting', 'Kultingen', 'den vuxna grisen', 'En liten gris, hälften så lång som den vuxna.', 'tam_gris_1');
  saker('slaktfar', 'Det slaktade fåret', 'ett fällt rådjur', 'Fåret ligger ner med huvudet mot marken och benen framför sig.', 'tam_far_1', 'radjur');
  saker('slaktget', 'Den slaktade geten', 'ett fällt rådjur', 'Geten ligger ner med huvudet mot marken och benen framför sig.', 'tam_get_1', 'radjur');
  saker('slaktko', 'Den slaktade kon', 'en levande ko', 'Kon ligger ner med huvudet mot marken och benen framför sig.', 'tam_ko_1', 'radjur');
  saker('slaktgris', 'Den slaktade grisen', 'en levande gris', 'Grisen ligger ner med huvudet mot marken och benen framför sig.', 'tam_gris_1', 'radjur');
  saker('torrgadda', 'Torkad gädda', 'annan torkad fisk', 'En lång torkad fisk med gäddans spetsiga nos.', 'torrfisk', 'surfisk');
  saker('torrmort', 'Torkad mört', 'annan torkad fisk', 'En liten torkad fisk.', 'torrfisk', 'surfisk');
  saker('grillgadda', 'Grillad gädda', 'annan grillad fisk', 'En lång grillad fisk med brända ränder.', 'grillfisk');
  saker('grillmort', 'Grillad mört', 'annan grillad fisk', 'En liten grillad fisk med brända ränder.', 'grillfisk');
  saker('rokelse', 'Rökelse', 'en korg', 'En liten hög gula klumpar.', 'artfron', 'lerkruka_liten');
  saker('brannolja', 'Brännolja', 'en korg', 'En liten lerkruka med gul olja synlig i öppningen.', 'lerkruka_liten');
  saker('ratlin', 'Rått lin', 'en korg', 'En grön knippa stjälkar med frökapslar, bunden på ett ställe.', 'lin');
  // plaggen i de skinn som i dag visar jackan: samma form som det godkända plagget, i skinnets färger
  const SKINN = ['farskinn', 'getskinn', 'radjursskinn', 'svinskinn', 'kohud'];
  const plagg = (id, namn, forlaga) => L[id + '_farskinn'] && kort(id + '_farskinn', 'janej', namn + ' i fem skinn', namn + ' av får, get, rådjur, svin och ko visar i dag jackan. Här har de samma form som du redan sagt ja till, i skinnets färger, från vänster i den ordningen. Längst till höger ligger den du godkänt.',
    ['Får, get, rådjur, svin och ko.'], () => rad(L[id + '_' + SKINN[0]][0], gras, [...SKINN.slice(1).map(k => L[id + '_' + k][0]), FILER[forlaga]]), undefined, 'f16_plagg_' + id);
  plagg('byxor', 'Byxorna', 'byxor_lader');
  plagg('mossa', 'Mössan', 'mossa_kaninskinn');
  // korten f16_sak_ och f16_plagg_ är dolda tills Björn svarat på maten (f16_mat_): ta bort raden när de ska visas eller kontrolleras
  VAL.filter(k => /^f16_(sak|plagg)_/.test(k.id)).forEach(k => (window.INBYGGT ||= new Set()).add(k.id));
})();
