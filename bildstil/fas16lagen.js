// fas 16: de valda stationerna i lägen och håll som Björn inte sett (steg 16.3.410): tre som spelet redan visar, hopsatta av hans
// valda bilder (ja eller nej), och fyra som saknar en vald bild (tre versioner; stolen bakifrån har redan kortet bild_stol_hall). Ritningarna ligger i lagenbilder.json, en lista med
// versioner per bild, och är gjorda av den valda bildens delar och färger. Läses efter bilder/ (BILDFILER)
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
  const kort = (id, typ, namn, vad, texter, rita, idag, slag = []) => L[id] && VAL.push({ id: 'f16_lage_' + id, namn, typ, slag, vad, ...(idag ? { idagText: idag[0], idag: idag[1] } : {}), versioner: L[id].map((b, i) => ({ text: texter[i], ...rita(b) })) });
  const inne = (...fler) => b => rad(b, golv, fler), ute = (...fler) => b => rad(b, gras, fler);

  kort('smedja_v', 'janej', 'Smedjan, vriden', 'Smedjan när den står på höjden (två gånger tre rutor). Den är hopsatt av delarna i smedjan du valde: ässjan överst, bälgen med pipen in i glöden och städet på sin stubbe nedanför. Bredvid står en kolonist och smedjan du valde.', ['Vriden, av samma delar.'], ute(FILER.smedja));
  kort('stenhuggarplats_v', 'janej', 'Stenhuggarplatsen, vriden', 'Stenhuggarplatsen när den står på höjden (två gånger tre rutor). Den är hopsatt av delarna i den du valde: bocken med stenen överst, och de råa stenarna och de färdiga blocken framför. Bredvid står en kolonist och den du valde.', ['Vriden, av samma delar.'], ute(FILER.stenhuggarplats));
  kort('harden_kall', 'janej', 'Härden när den inte brinner', 'Härden du valde, men släckt: lågorna, glöden och röken är borta och kolet är kallt och mörkt. Bredvid står en kolonist och härden när den brinner.', ['Släckt, med kallt kol.'], inne(FILER.harden));

  kort('vagga_tom', 'tre', 'Vaggan när den är tom', 'Vaggan du valde har ett barn i sig, och det syns också när ingen ligger i den. Det här är samma vagga utan barn. Bredvid står en kolonist och vaggan med barnet, som fortsätter visas när ett barn ligger där.',
    ['En slät madrass av tyg.', 'Bäddad med halm som sticker upp över kanten.', 'En röd filt som hänger ut över framkanten.'], inne(FILER.vagga), undefined, ['innehall']);
  // dörren sitter i en timmervägg som går uppåt: väggen ovanför och under, golvet till vänster och gräset till höger
  const vagg = b => ({ w: 64, h: 48, rita: B => {
    gras(B); const g = FILER.golv_tra; for (let y = 0; y < 48; y++) for (let x = 0; x < 24; x++) B.satt(x, y, B.P.av(g.pal[g.rader[y % 16][x % 16]]));
    for (let y = 0; y < 48; y++) if (y < 16 || y >= 32) for (let x = 0; x < 16; x++) B.satt(16 + x, y, B.P.i('jord', x === 0 || x === 15 ? 0 : [3, 2, 2, 1][(x >> 2) % 4]));
    for (let y = 16; y < 32; y++) for (let x = 24; x < 32; x++) B.satt(x, y, B.P.av(g.pal[g.rader[y % 16][x % 16]]));
    lagg(B, b, 16, 16); bybo(B, 40, 40);
  } });
  kort('lasdorr_v', 'tre', 'Den låsta dörren i en vägg som går uppåt', 'Den låsta dörren du valde syns framifrån. I en vägg som går uppåt ser man dörren från kanten, och där visar spelet trädörren med ett handtag av järn. Bredvid står en kolonist.',
    ['En låsplatta av järn med nyckelhål, som på dörren du valde.', 'Ett järnband och ett hänglås på utsidan.', 'En järnbom tvärs över dörren och järnband upptill och nertill.'], vagg);
  kort('bryggkar_cider', 'tre', 'Cidern i bryggkaret', 'Vinet, ölet, svagdrickan och mjödet har var sin färg i bryggkaret, men cidern visar i dag vinets bild. Karet är det du valde. Bredvid står en kolonist och karet med öl.',
    ['Klar gulgrön cider med små bubblor.', 'Cider som jäser, med ljust skum längs kanterna.', 'Cider med hela äpplen och bitar som flyter.'], inne(FILER.bryggkar_ol));
  // rutorna under stationen är markerade i hörnen
  const rutor = b => { const h = b.rader.length, w = b.rader[0].length; return { w: 104, h: 48, rita: B => {
    gras(B); const x0 = 14, y0 = 10; for (const x of [0, 16, 32, 47]) for (const y of [0, 16, 31]) B.satt(x0 + x, y0 + y, B.P.i('ben', 3));
    lagg(B, b, x0 + ((48 - w) >> 1), y0 + 32 - h); bybo(B, 82, 42);
  } }; };
  kort('stenhuggarplats_liten', 'tre', 'Stenhuggarplatsen, så att den ryms', 'Stenhuggarplatsen du valde är ritad på fyra gånger tre rutor, men i spelet står den på tre gånger två, så stenarna sticker ut på sidorna. De tre versionerna ryms i sina rutor (de ljusa punkterna) och har samma stenar, block och färger.',
    ['Samma bock, med stenarna och blocken framför.', 'En kortare bock till vänster, och blocken staplade till höger.', 'Stenen ligger lågt på två stockar, med en klubba framför.'], rutor, ['63 × 36 punkter, går ut på sidorna.', rutor(FILER.stenhuggarplats)]);
})();
