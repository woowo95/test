// fas 16: högbilderna som var större än rutan (steg 16.1.167), omritade så att de ryms: rutan är 16
// punkter bred och en hög får nå högst 3 punkter över den (hogRam i src/ui/hogram.ts). De nya bilderna ligger i
// hogbilder.json tills Björn sagt ja; då flyttar hogtillspelet.cjs dem till bilder/<id>.json och kortet försvinner. Varje bild visas på gräset i sin ruta (de ljusa
// hörnen), och kälken också med fören åt höger, som när den dras österut.
// Läses efter bilder/ (BILDFILER), för bilden som den är i dag
(() => {
  const { gras } = window.F7, RUTA = 16;
  // P.av: färgen precis som i spelet
  const lagg = (B, { rader, pal }, x0, y0) => rader.forEach((rad, y) => [...rad].forEach((ch, x) => { if (ch !== '.' && pal[ch]) B.satt(x0 + x, y0 + y, B.P.av(pal[ch])); }));
  const medsols = ({ rader, pal }) => ({ pal, rader: Array.from({ length: rader[0].length }, (_, y) => Array.from({ length: rader.length }, (_, x) => rader[rader.length - 1 - x][y]).join('')) });
  // rutans hörn, och bilden där spelet lägger den i rutan: mitt i, med 3 punkter över rutan att nå upp i
  const iRuta = (B, b, x0, y0) => {
    const n = RUTA - 1; for (const [x, y] of [[0, 0], [n, 0], [0, n], [n, n]]) B.satt(x0 + x, y0 + y, B.P.i('ben', 3));
    const w = b.rader[0].length, h = b.rader.length, ryms = w <= RUTA && h <= RUTA + 3; // en som inte ryms läggs mitt i rutan, som i spelet
    lagg(B, b, x0 + ((RUTA - w) >> 1), y0 + ((RUTA - (ryms ? 3 : 0) - h) >> 1));
  };
  // scenen i spelets storlek: bilden i sin ruta, kälken också dragen åt höger, en kolonist och godkända saker bredvid
  const FOT = 28, SAKER = ['huggen_sten', 'ved', 'yxa'];
  const scen = (b, vriden, bredvid) => ({ w: 86, h: 34, rita: B => {
    gras(B); iRuta(B, b, 6, FOT - RUTA); let x = 30;
    if (vriden) { const v = medsols(b); lagg(B, v, x, FOT - v.rader.length); x += v.rader[0].length + 4; }
    const F = window.BYBO(1, 'fram', 'sta', 'hanga', null);
    for (let yy = 0; yy < F.h; yy++) for (let xx = 0; xx < F.w; xx++) { const c = F.px[yy * F.w + xx]; if (c >= 0) B.satt(x + xx, FOT - F.h + yy, c); }
    x += F.w + 3;
    for (const o of vriden ? SAKER.slice(0, 1).map(id => BILDFILER[id]) : bredvid || SAKER.map(id => BILDFILER[id])) { if (x + o.rader[0].length > B.w - 1) break; lagg(B, o, x, FOT - o.rader.length); x += o.rader[0].length + 3; }
  } });
  const kort = (id, namn, vad, idag, text, vriden, syskon) => HOGBILDER[id] && VAL.push({ id: 'f16_hog_' + id, namn, typ: 'janej', slag: [], vad, idagText: idag,
    idag: scen(BILDFILER[id], vriden, syskon && [BILDFILER[syskon]]), versioner: [{ text, ...scen(HOGBILDER[id], vriden, syskon && [HOGBILDER[syskon] || BILDFILER[syskon]]) }] });
  kort('byggsten', 'Byggstenen, så att den ryms i rutan', 'Steg 16.1.167: byggstenen är bredare än sin ruta (18 punkter mot rutans 16) och går in över grannrutorna. Den är omritad i 14 × 11 punkter: samma huggna block med ljus ovansida och mörkare framsida, men mindre och med färre mejselmärken. De ljusa hörnen visar rutan. Bredvid står en kolonist, den huggna stenen och ved.',
    '18 × 14 punkter, går ut på båda sidorna.', '14 × 11 punkter, ryms i rutan.', false);
  kort('kalke', 'Kälken, så att den ryms i rutan', 'Steg 16.1.167: kälken är för lång för sin ruta (22 punkter, och högst 19 ryms). Den är omritad i 14 × 19 punkter: lika bred, med samma medar, tvärslåar och dragrep, men med kortare flak och kortare rep. De ljusa hörnen visar rutan. Bredvid är samma kälke när den dras åt höger, en kolonist och den huggna stenen.',
    '14 × 22 punkter, går ut nedanför rutan.', '14 × 19 punkter, ryms i rutan.', true);
  // sakerna som ligger i högar: samma bild som förut, omritad i mindre storlek; pilarna visas bredvid sitt syskon
  const matt = b => `${b.rader[0].length} × ${b.rader.length}`;
  for (const [id, namn, vad, syskon] of [
    ['bjornskinn', 'Björnskinnet', 'Samma utbredda fäll med huvudet och klorna kvar, men smalare.'],
    ['gadda', 'Gäddan', 'Samma långa, prickiga fisk med röda fenor, men kortare.'],
    ['benlim', 'Benlimmet', 'Samma breda, låga skål med en droppe över kanten, men mindre.'],
    ['lintyg', 'Lintyget', 'Samma vikta tyger med det röda bandet om högen, men mindre: den vävda ovansidan och tre veck under.'],
    ['pilar', 'Pilen', 'Samma pil med svart flintspets och röda fjädrar, med kortare skaft. Bredvid ligger järnpilen, omritad på samma sätt.', 'jarnpilar'],
    ['jarnpilar', 'Järnpilen', 'Samma pil med brett blad av järn, med kortare skaft. Bredvid ligger flintpilen, omritad på samma sätt.', 'pilar'],
    ['malt', 'Maltet', 'Samma korg full av gyllene korn, men mindre.'],
    ['ull', 'Ullen', 'Samma lockiga fäll med tofsar i hörnen, men mindre.'],
    ['lok_nagra', 'Löken, några', 'Samma tre rödbruna lökar med grön blast och ljusa rötter, men mindre och tätare.', 'lok'],
    ['lok_manga', 'Löken, många', 'Samma pyramid av sex rödbruna lökar med grön blast, men mindre och tätare.', 'lok'],
    ['pilar_nagra', 'Pilarna, några', 'Samma knippe med tre pilar, den mittersta högst, men med mindre spetsar och fjädrar. Bredvid ligger en ensam pil.', 'pilar'],
    ['pilar_manga', 'Pilarna, många', 'Samma bild som några pilar, som du valde förut, men med mindre spetsar och fjädrar. Bredvid ligger en ensam pil.', 'pilar'],
    ['torrgras_manga', 'Höstacken', 'Samma stack med en stör i toppen, men två punkter lägre.'],
    ['fjadrar', 'Fjädern', 'Samma vita fjäder med svart spets, med lite kortare skaft.'],
    ['tjara', 'Tjäran', 'Samma kagge av stavar med vidjeband, men två punkter lägre.'],
    ['ylle', 'Ylletyget', 'Samma rullade gula tyg, men tre punkter lägre.'],
    ['notter', 'Nötterna', 'Samma hasselnötter i en hög med ett blad bredvid, men sex nötter i stället för åtta.'],
  ]) if (HOGBILDER[id]) kort(id, namn + `, så att ${/^(notter|pilar_.*)$/.test(id) ? 'de' : /et$/.test(namn) ? 'det' : 'den'} ryms i rutan`, `Steg 16.1.167: bilden är större än sin ruta och går in över grannrutorna. ${vad} De ljusa hörnen visar rutan.`,
    `${matt(BILDFILER[id])} punkter, går ut ur rutan.`, `${matt(HOGBILDER[id])} punkter, ryms i rutan.`, false, syskon);
})();
