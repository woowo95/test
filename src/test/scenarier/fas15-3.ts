// Scenarier för fas 15, grupp 3 (grundvärdet, steg 15.1.30–15.1.56).
import * as SIM from '../../sim';
import { SCENARIER } from './hjalp';
import { START } from '../kor';
import { foretagBy } from './fas14';

const v = (k: string) => SIM.grundvarde(k), t = (x: number) => SIM.kortTal(x);

SCENARIER.prisniva = {
  text: 'Steg 15.1.30: påslaget per teknisk nivå räknas bara för de nivåer saken ligger över sitt högsta material. En tunika av lin är värd mindre än en ringbrynja, odlade grödor mer än samlade bär, och varje sak med högre rang är värd mer än den sämre i samma grupp',
  kor: () => {
    const fel: string[] = [];
    for (const k of SIM.SAK_LIST) {
      const r = SIM.SAKER[k]!.rang ?? 0;
      if (r > 0) for (const j of SIM.SAK_LIST) if ((SIM.SAKER[j]!.rang ?? 0) < r && SIM.gruppOf(j) === SIM.gruppOf(k) && v(k) <= v(j)) fel.push(`${k} ${t(v(k))} mot ${j} ${t(v(j))}`);
    }
    return [
      [`en tunika av lin (${t(v('tunika_lintyg'))}) är värd mindre än en ringbrynja (${t(v('ringbrynja_jarn'))})`, v('tunika_lintyg') < v('ringbrynja_jarn')],
      [`lintyget (${t(v('lintyg'))}) är värt omkring 17, inte omkring 100`, v('lintyg') > 10 && v('lintyg') < 30],
      [`odlat korn (${t(v('korn'))}) är värt mer än samlade bär (${t(v('bar'))})`, v('korn') > v('bar')],
      [`järnyxan (${t(v('jarnyxa'))}) är värd mer än flintyxan (${t(v('yxa'))}) men inte åtta gånger så mycket`, v('jarnyxa') > v('yxa') && v('jarnyxa') < 6 * v('yxa')],
      [`järnpilen (${t(v('jarnpilar'))}) är värd mer än flintpilen (${t(v('pilar'))})`, v('jarnpilar') > v('pilar')],
      [`varje sak med högre rang är värd mer än den sämre i samma grupp${fel.length ? ': ' + fel.join(', ') : ''}`, fel.length === 0],
    ];
  },
};

SCENARIER.djurvarde = {
  text: 'Steg 15.1.31 och 16.3.94: ett fällt eller slaktat djur är värt summan av det som slaktas ur det, för de vilda och de tama, och djuren höjer inte golvet för nivån. Ett levande tamdjur är värt det som slaktas ur det: kons och fårets värde följer slakten (raden i DJUR), byns rikedom och förmögenheten räknar det, och en ny art får sitt värde utan ett eget tal',
  kor: () => {
    const fel: string[] = [], djur = Object.values(SIM.DJUR as Record<string, SIM.Djurart>).filter(d => d.kniv);
    for (const d of djur) { const delar = SIM.varuVarde(d.slakt) / d.mat; if (Math.abs(v(d.sak) - delar) > 0.01) fel.push(`${d.sak} ${t(v(d.sak))} mot delarna ${t(delar)}`); }
    const delar = (k: string) => { const d = djur.find(x => x.sak === k)!; return t(SIM.varuVarde(d.slakt) / d.mat); };
    // steg 16.3.94: de levande tamdjuren
    const tv = SIM.tamVarde;
    const D = SIM.DJUR as unknown as Record<string, SIM.Djurart>;
    // värdet med en rad i DJUR ändrad (mer kött ur slakten), och raden tillbaka efteråt
    const merKott = (art: string, n: number) => {
      const r = D[art]!, kott = (r as { kott: string }).kott, slakt = r.slakt as Record<string, number>, fore = slakt[kott]!;
      slakt[kott] = fore + n; SIM.nyaVarden();
      try { return { djur: tv(art as SIM.TamArtId), lev: v(SIM.tamArt(art as SIM.TamArtId).lev!), kott: v(kott) }; } finally { slakt[kott] = fore; SIM.nyaVarden(); }
    };
    const ko0 = tv('ko'), far0 = tv('far'), ko1 = merKott('ko', 10), far1 = merKott('far', 5);
    // byns rikedom och ägarens förmögenhet: en ko till räknas med artens värde
    const s = SIM.createState(3, START), p = SIM.living(s).find(q => !q.gast && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    const r0 = SIM.rikedom(s), f0 = SIM.formogenhetDelar(s, p.id).redskap;
    SIM.nyttTamdjur(s, 'ko', p.x + 1, p.y, p.id, s.now - 3 * SIM.DAY);
    const rik = SIM.rikedom(s) - r0, form = SIM.formogenhetDelar(s, p.id).redskap - f0;
    // en ny art med fältet slaktas och utan värde
    const T = SIM.TAMDJUR as unknown as Record<string, SIM.TamArt>;
    T.urtest = { namn: 'Uroxe', ord: ['en', 'uroxe', 'uroxar', 'uroxen'], foder: ['torrgras'], bete: 'gras', liv: 15, vuxen: 2, ikon: 'radjur', ater: 2, slaktas: 'slaktko' };
    let ny: number;
    try { ny = tv('urtest' as SIM.TamArtId); } finally { delete T.urtest; }
    const nara = (a: number, b: number) => Math.abs(a - b) < 1e-6;
    return [
      [`vargen (${t(v('varg'))}, delarna ${delar('varg')}) och rådjuret (${t(v('radjur'))}, delarna ${delar('radjur')}) är värda sina delar`, !fel.some(x => /^(varg|radjur) /.test(x))],
      [`det slaktade fåret (${t(v('slaktfar'))}, delarna ${delar('slaktfar')}) och kon (${t(v('slaktko'))}) räknas likadant`, !fel.some(x => /^slakt/.test(x))],
      [`varje djur som slaktas är värt sina delar${fel.length ? ': ' + fel.join(', ') : ''}`, fel.length === 0 && djur.length >= 10],
      [`en varg (${t(v('varg'))}) är värd mer än en kanin (${t(v('vilt') * SIM.KANIN)})`, v('varg') > v('vilt') * SIM.KANIN],
      [`djuren höjer inte golvet: odlat korn är värt ${t(v('korn'))}, inte omkring 40`, v('korn') < 5],
      [`kon är värd det som slaktas ur den (${ko0.toFixed(1)} = slaktad ko ${v('slaktko').toFixed(1)}), och den levande kon lika mycket (${v('levko').toFixed(1)})`, nara(ko0, v('slaktko')) && nara(v('levko'), ko0) && ko0 !== 60],
      [`fåret är värt det som slaktas ur det (${far0.toFixed(1)} = slaktat får ${v('slaktfar').toFixed(1)}), och det levande fåret lika mycket (${v('levfar').toFixed(1)})`, nara(far0, v('slaktfar')) && nara(v('levfar'), far0) && far0 !== 25],
      [`tio bitar kött till ur kon höjer kons värde med köttets (${ko0.toFixed(1)} → ${ko1.djur.toFixed(1)}, kött ${ko1.kott.toFixed(1)}), också den levande varans (${ko1.lev.toFixed(1)})`, nara(ko1.djur - ko0, 10 * ko1.kott) && nara(ko1.lev, ko1.djur)],
      [`fem bitar kött till ur fåret höjer fårets värde med köttets (${far0.toFixed(1)} → ${far1.djur.toFixed(1)})`, nara(far1.djur - far0, 5 * far1.kott) && nara(far1.lev, far1.djur)],
      [`raden tillbaka ger värdet tillbaka (${tv('ko').toFixed(1)}, ${tv('far').toFixed(1)})`, nara(tv('ko'), ko0) && nara(tv('far'), far0)],
      [`en ko till höjer byns rikedom (${rik.toFixed(1)}) och ägarens förmögenhet (${form.toFixed(1)}) med kons värde`, nara(rik, ko0) && nara(form, ko0)],
      [`en ny art med fältet slaktas och inget eget tal är värd sin slaktsak (${ny.toFixed(1)})`, ny > 0 && nara(ny, v('slaktko'))],
      [`hästen och hönan, som köps och inte slaktas, behåller 80 och 4 (${tv('hast')}, ${tv('hona')}, levande ${v('levhast')}, ${v('levhons')})`, tv('hast') === 80 && tv('hona') === 4 && v('levhast') === 80 && v('levhons') === 4],
      [`hunden är värd lika mycket som en slaktad get (${tv('hund').toFixed(1)} = ${v('slaktget').toFixed(1)})`, nara(tv('hund'), v('slaktget'))],
    ];
  },
};

SCENARIER.skinnvarde = {
  text: 'Steg 15.1.32: ett skinn är värt efter hur många bitar det ger, och vargtänder och djurhorn är värda som ben. Ett björnskinn är värt mer än ett harskinn, och ett halsband av vargtänder minst lika mycket som ett av ben',
  kor: () => [
    [`ett björnskinn (${t(v('bjornskinn'))}) är värt mer än ett harskinn (${t(v('skinn'))})`, v('bjornskinn') > v('skinn')],
    [`ett vargskinn (${t(v('vargskinn'))}) är värt dubbelt så mycket som ett harskinn och en kohud (${t(v('kohud'))}) tre gånger`, Math.abs(v('vargskinn') - 2 * v('skinn')) < 0.01 && Math.abs(v('kohud') - 3 * v('skinn')) < 0.01],
    [`en vargtand (${t(v('vargtand'))}) och ett djurhorn (${t(v('djurhorn'))}) är värda som ett ben (${t(v('ben'))})`, Math.abs(v('vargtand') - v('ben')) < 0.01 && Math.abs(v('djurhorn') - v('ben')) < 0.01],
    [`ett halsband av vargtänder (${t(v('halsband_tandband'))}) är värt minst lika mycket som ett av ben (${t(v('halsband_benband'))})`, v('halsband_tandband') >= v('halsband_benband') - 0.01],
    [`en mask av vargskinn (${t(v('mask_vargskinn'))}) är inte billigare än en av harskinn (${t(v('mask_kaninskinn'))})`, v('mask_vargskinn') >= v('mask_kaninskinn') - 0.01],
    [`kohuden höjer inte kläderna: en mantel av harskinn är värd ${t(v('mantel_kaninskinn'))}`, v('mantel_kaninskinn') <= v('mantel_kohud') + 0.01 && v('mantel_kaninskinn') < 20],
  ],
};

SCENARIER.rattvarde = {
  text: 'Steg 15.1.33: varje rätt får sitt grundvärde ur ingredienserna och arbetet, och en finare måltid får ett påslag. En rätt är värd mer än sina ingredienser, och en fest mer än en vardagsrätt',
  kor: () => {
    const ratter = SIM.RATT_SAKER, fel: string[] = [];
    for (const k of ratter) { const u = SIM.rattUr(k); if (!u) { fel.push(`${k} utan recept`); continue; } const ing = SIM.varuVarde(u.av) / u.ger; if (!(v(k) > ing)) fel.push(`${k} ${t(v(k))} mot ingredienserna ${t(ing)}`); }
    const lagade = ratter.filter(k => SIM.rattInfo(k)?.niva === 'lagad'), fester = ratter.filter(k => SIM.rattInfo(k)?.niva === 'fest');
    const maxLagad = Math.max(...lagade.map(v)), minFest = Math.min(...fester.map(v));
    const gryta = SIM.rattId('kott', 'gryta', 'lagad'), fin = SIM.rattId('kott', 'gryta', 'fin');
    return [
      [`varje rätt (${ratter.length}) är värd mer än sina ingredienser per portion${fel.length ? ': ' + fel.slice(0, 5).join(', ') : ''}`, fel.length === 0],
      [`köttgrytan (${t(v(gryta))}) är värd mer än det råa köttet (${t(v('kott'))}), och den fina (${t(v(fin))}) mer än den lagade`, v(gryta) > v('kott') && v(fin) > v(gryta)],
      [`den billigaste festen (${t(minFest)}) är värd mer än den dyraste vardagsrätten (${t(maxLagad)})`, minFest > maxLagad],
    ];
  },
};

SCENARIER.vatskevarde = {
  text: 'Steg 15.1.34: varje vätska får ett grundvärde ur det den görs av och arbetet, så att en full kruka öl, vin, mjöd, cider, mjölk, saft eller sprit är värd mer än den tomma krukan, och osten räknar mjölken bland sitt material',
  kor: () => {
    const s = SIM.createState(1, START), p = SIM.living(s)[0]!, fel: string[] = [];
    const krukaMed = (v: SIM.VatskaId) => { const k = (SIM.VATSKOR[v].i as string[]).find(x => x.startsWith('lerkruka'))!, t = SIM.addTool(s, k, p); const tom = SIM.tingVarde(t); SIM.fyllVatska(s, v, 99, t); return { tom, full: SIM.tingVarde(t), k }; };
    const rader: string[] = [];
    for (const v of ['ol', 'vin', 'mjod', 'cider', 'mjolk', 'saft', 'sprit'] as SIM.VatskaId[]) { const r = krukaMed(v); rader.push(`${v} ${t(r.full)} mot ${t(r.tom)}`); if (!(r.full > r.tom)) fel.push(v); }
    const ystaUr = SIM.varuVarde({ mjolk: SIM.TILLVERKA.ysta.vatska!.n });
    return [
      [`en full kruka är värd mer än den tomma (${rader.join(', ')})`, fel.length === 0],
      [`en del öl (${t(v('ol'))}) har ett värde ur maltet och arbetet`, v('ol') > 0],
      [`spriten (${t(v('sprit'))}) är värd mer än vinet den bränns av (${t(v('vin'))})`, v('sprit') > v('vin')],
      [`osten (${t(v('ost'))}) är värd mer än mjölken den görs av (${t(ystaUr)})`, v('ost') > ystaUr && ystaUr > 0],
      [`vattnet (${t(v('vatten'))}) är inget arbete och värt inget`, v('vatten') === 0],
    ];
  },
};

SCENARIER.smafel = {
  text: 'Steg 15.1.35: små fel i värdena. Flintpilarna ger 4 i receptet, gäddan 2 kött, skrotet är värt järnet minus arbetet att smida om det, det skrivna bladet pergamentet och skrivandet, krappen har ett fast värde och färgväxterna står bland skinnen och ullen',
  kor: () => {
    const omsmide = SIM.JARNSAK.omMin / 60, skrot = (v('jarn') - omsmide) / SIM.JARNSAK.omSkrot;
    return [
      [`flintpilarna ger ${SIM.RECEPT.pilar.ger} som järnpilarna (${SIM.RECEPT.jarnpilar.ger}) och tillverkningen (${SIM.TILLVERKA.gor_pilar.n})`, SIM.RECEPT.pilar.ger === 4 && SIM.TILLVERKA.gor_pilar.n === 4],
      [`en flintpil (${t(v('pilar'))}) är billigare än en järnpil (${t(v('jarnpilar'))})`, v('pilar') < v('jarnpilar')],
      [`gäddan ger ${SIM.RECEPT.gaddkott.ger} kött, som rensningen (${SIM.DJUR.gadda.slakt.gaddkott})`, SIM.RECEPT.gaddkott.ger === SIM.DJUR.gadda.slakt.gaddkott],
      [`skrotet (${t(v('jarnskrot'))}) är värt järnet (${t(v('jarn'))}) minus arbetet, delat på skrotet (${t(skrot)})`, Math.abs(v('jarnskrot') - skrot) < 0.01 && v('jarnskrot') > 1],
      [`ett skrivet blad (${t(v('blad'))}) är värt mer än pergamentet (${t(v('pergament'))})`, v('blad') > v('pergament')],
      [`krappen har ett fast värde (${t(v('krapp'))}) som saltet (${t(v('salt'))})`, SIM.SAKER.krapp!.varde !== undefined && v('krapp') > 0],
      [`färgväxterna står bland skinnen och ullen`, ['vejde', 'krapp', 'mara'].every(k => (SIM.VARUGRUPPER.skinn.saker as readonly string[]).includes(k)) && !['vejde', 'krapp', 'mara'].some(k => (SIM.VARUGRUPPER.dryck.saker as readonly string[]).includes(k))],
    ];
  },
};

SCENARIER.gastfel = {
  text: 'Steg 15.1.56: ett köp vid disken som faller för en gäst (varan kom aldrig fram) räknas som ett besök, så att gästen inte ställer sig i kön igen och igen för samma vara: en gäst vars vara inte går att nå går hem efter några försök',
  kor: () => {
    const { s, p, f, r: rum, disk, fin } = foretagBy(), k = SIM.klanerOf(s).find(q => q.rad !== undefined)!, rad = s.varld!.rader!.find(q => q.nr === k.rad)!;
    for (const q of SIM.living(s)) q.task = undefined;
    // ägaren säljer en enda mat: testbyns ägare kan ha flera, och gästen prövar var och en en gång (det som föll lockar inte igen)
    for (const m of SIM.FOOD) { const n = SIM.ownsId(s, p.id, m); if (m !== fin && n > 0) SIM.use(s, undefined, m, n, true, p.id); }
    k.inst = 0; s.finhet = { ...s.finhet, [SIM.rumNyckel(rum)]: 0.5 }; rad.tal.silver = 200; // som i scenariot foretagsgast
    const g = SIM.nyForetagsgast(s, f, k, 'rik')!, o = SIM.koPlats(s, disk); g.x = o.x; g.y = o.y; g.hunger = 0.4;
    let forsok = 0;
    for (let i = 0; i < 40 && g.gast!.fas !== 'gar'; i++) {
      SIM.foretagsgastSteg(s, 1);
      const r = f.ko?.find(q => q.p === g.id);
      if (g.gast!.gor !== 'ko' || !r) continue;
      p.x = 1; p.y = 1; // den som betjänar står långt från maten: varan kommer aldrig fram
      f.ko = f.ko!.filter(q => q !== r);
      if (!SIM.kopVid(s, f, g, r, p)) forsok++;
    }
    return [
      [`gästen ställde sig i kön och köpet föll (${forsok} gånger)`, forsok >= 1],
      [`gästen går hem efter några försök (${forsok}; varan som inte gick att få lockar inte igen) i stället för att köa igen och igen`, g.gast!.fas === 'gar' && forsok <= 2],
      [`besöken räknas (${g.gast!.gjort ?? 0})`, (g.gast!.gjort ?? 0) === forsok],
    ];
  },
};
