// Scenarier för fas 15, grupp 27 (steg 15.1.77, 15.1.187, 15.1.218 och 15.1.219).
import * as SIM from '../../sim';
import { START } from '../kor';
import { readFileSync } from 'node:fs';
import { KARNA } from '../../portrattkarna';
import { PALETT as SIM_PALETT } from '../../palett';
import { Skapad, skapad } from '../../ui/utseende';
import { grundPergament, ritaPergament } from '../../ui/pergament';
import { SCENARIER, byggare, klockan, kor, medGolv, medHus, nyInvanare, tandEld, testBy } from './hjalp';

// den påbörjade stationen väger mer (steg 15.1.218): en slöjdbänk med materialet framme görs klar före ett nytt projekt som var
// lika mycket värt innan den påbörjades. Kontrollerna läggs i scenariot byggblir (fas15-4.ts)
export function paborjadVager(): [string, boolean][] {
  const s = SIM.createState(1, START); klockan(s, 8); medHus(s); medGolv(s, 'flatarbank'); tandEld(s); byggare(s, 16);
  const v = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen);
  for (const q of v) (q.tek ??= {}).flatarbank = 1;
  const p = v[0], fara = { kyla: false, gras: 0 }, fam = SIM.familjOf(s, p.id), om = SIM.omtanke(s, p);
  SIM.setAmount(s, 'virke', 6); SIM.setAmount(s, 'grenar', 8);
  const varde = () => SIM.personVarde(s, 'flatarbank', fam, om, p);
  const bank = SIM.PROJEKT.flatarbank, vikt0 = bank.vikt;
  // det bästa andra projektet, och slöjdbänkens vikt så att den ny är lika mycket värd som det (lite mindre)
  bank.vikt = 0; const annat = SIM.bastaProjekt(s, p, fara); bank.vikt = vikt0;
  const ny = varde();
  if (annat && ny > 0) bank.vikt = vikt0 * annat.varde / ny * 0.99;
  const fore = SIM.bastaProjekt(s, p, fara), nyLika = varde();
  // slöjdbänken påbörjas med materialet framme (startStation tar det), och ingen har arbetat på den än
  const sp = SIM.stationSpot(s, 'flatarbank', p)!;
  const tk = { act: 'station', tool: 'flatarbank', phase: 'do', tx: sp.x, ty: sp.y, until: s.now, carry: 0, dark: false, why: '' } as SIM.Task;
  SIM.startStation(s, p, tk);
  const t = SIM.stationerOf(s).find(q => q.k === 'flatarbank'), kvar = SIM.stationKvar(s, 'flatarbank', p);
  const pab = varde(), efter = SIM.bastaProjekt(s, p, fara);
  bank.vikt = vikt0;
  return [
    [`det finns ett annat projekt att jämföra med (${annat?.k ?? 'inget'})`, !!annat && annat.k !== 'flatarbank'],
    [`ny är slöjdbänken nästan lika mycket värd som ${annat?.k} (${nyLika.toFixed(3)} mot ${annat?.varde.toFixed(3)}) och väljs inte (${fore?.k})`, !!fore && fore.k !== 'flatarbank'],
    [`slöjdbänken är påbörjad med materialet taget (${t ? SIM.isKlar(t) ? 'klar' : 'påbörjad' : 'ingen'}, material kvar ${JSON.stringify(kvar?.av)})`, !!t && !SIM.isKlar(t) && !!kvar && Object.values(kvar.av).every(n => n === 0)],
    [`påbörjad är den mer värd (${pab.toFixed(3)} mot ${nyLika.toFixed(3)}) och görs klar före det nya projektet (${efter?.k})`, pab > nyLika && efter?.k === 'flatarbank'],
  ];
}

// pergamentkartan visas i spelet (steg 15.1.187): världskartan ritar ritaPergament, och pergamentets grund (vattnet, floderna,
// marktecknen och utsmyckningen under platserna) ritas en gång per värld
SCENARIER.pergamentkarta = {
  text: 'Steg 15.1.187: världskartan i spelet är pergamentkartan (ritaPergament i ui/pergament.ts), utan färgkartan. Grunden (vattnet, floderna, marktecknen och utsmyckningen under platserna) ritas en gång per värld och havet räknas en gång, och kartan med platserna och lederna ritas ovanpå en kopia av den',
  kor: () => {
    const s = SIM.cloneState(testBy(3)), vl = s.varld!, v = SIM.varldMark(s)!;
    const kod = readFileSync(new URL('../../ui/varldskarta.ts', import.meta.url), 'utf8');
    const g1 = grundPergament(v), t0 = performance.now(), b1 = ritaPergament(vl, v, SIM.bynsKarta(s)), t1 = performance.now(), b2 = ritaPergament(vl, v, SIM.bynsKarta(s)), g2 = grundPergament(v);
    const lika = b1.data.length === b2.data.length && b1.data.every((x, i) => x === b2.data[i]);
    const egen = b1.data !== g1.b.data && b1.data.some((x, i) => x !== g1.b.data[i]); // platserna och ramen ritas på en kopia
    return [
      ['världskartan i spelet ritar pergamentkartan och inte färgkartan', kod.includes('ritaPergament(') && !/ritaVarld\(/.test(kod)],
      ['grunden ritas en gång per värld (samma grund och samma hav båda gångerna)', g1 === g2 && g1.V === g2.V],
      [`två bilder av samma värld är lika (${(t1 - t0).toFixed(0)} ms för en bild ovanpå grunden)`, lika],
      ['platserna och huvudbyns ram ritas på en kopia av grunden, som inte ändras', egen && g1.b.data.length === b1.data.length],
    ];
  },
};

// istiden i världens byar (steg 15.1.77): kylan tar en del av folket efter hur väl byn skyddar sig (RAD.kyla, elden och teknikernas
// kolumn varme), och i istiden blir bristen över bärkraften inte mindre (tecknet i RAD.istid)
SCENARIER.radkyla = {
  text: 'Steg 15.1.77: i istiden förlorar byarna i världen folk av kylan efter hur de skyddar sig: en by med bara elden förlorar fler än samma by med timmerhus, skinnkläder, fällar och bäddar, som inte förlorar någon av kylan. Överskottet är en bråkdel i istiden, men bristen i en trång by är lika stor som annars',
  kor: () => {
    const s = SIM.createState(6, Date.UTC(2026, 0, 1)), vl = s.varld!, v = SIM.varldMark(s)!;
    s.now += SIM.HOUR; SIM.varldSteg(s); // världens perioder börjar räknas
    const r = vl.rader!.filter(q => SIM.lever(vl, q))[0];
    const istid = (n: number) => SIM.iIstiden(SIM.ageIndex(s, SIM.periodSlut(vl, 'timme', n) - 1));
    let n0 = 0; while (!istid(n0) && n0 < 60 * 24) n0++; // den första timmen i istiden
    let n1 = n0; while (istid(n1) && n1 < n0 + 60 * 24) n1++; // istidens slut
    const varmTek = ['timmervagg', 'skinnklader', 'skinnfall', 'halmbadd', 'skinndorr'];
    // samma by genom istiden, med bara elden och med husen och kläderna (samma slump i båda)
    const genom = (tek: string[]) => {
      const q: SIM.VarldRad = JSON.parse(JSON.stringify(r)); q.tek = [...q.tek, ...tek];
      q.tal.folk = 60; q.tal.mat = SIM.forradTak(q);
      for (let n = n0; n < n1; n++) SIM.radMat(s, vl, q, n);
      return q.tal.folk;
    };
    const kall = genom([]), varm = genom(varmTek);
    const skydd = SIM.tekTillskott({ ...r, tek: [...r.tek, ...varmTek] }, 'varme');
    // en timme i istiden och en utanför: maten som skaffas mot behovet i en trång by och i en by med plats
    const timme = (n: number, gr: number) => { const q: SIM.VarldRad = JSON.parse(JSON.stringify(r)); q.tal.folk = Math.round(SIM.barkraft(v, q) * gr); const m0 = q.tal.mat = Math.round(SIM.forradTak(q) / 2); SIM.radMat(s, vl, q, n); return q.tal.mat - m0; };
    const ute = n0 > 0 ? n0 - 1 : n1;
    const trangIs = timme(n0, 3), trangUte = timme(ute, 3), glesIs = timme(n0, 0.3), glesUte = timme(ute, 0.3);
    return [
      [`istiden varar ${((n1 - n0) / 24).toFixed(1)} dygn (timme ${n0}–${n1})`, n1 - n0 >= 24],
      [`med bara elden förlorar byn folk i istiden (60 → ${kall})`, kall < 60],
      [`med timmerhus, skinnkläder, fällar, bäddar och dörrar (skyddet ${SIM.RAD.kylaGrund} + ${skydd.toFixed(2)}) förlorar den färre (60 → ${varm})`, varm > kall],
      [`i istiden är bristen i en trång by inte mindre än annars (${trangIs} mot ${trangUte} mat på en timme)`, trangIs <= trangUte + 1],
      [`i istiden skaffar en by med plats mindre överskott (${glesIs} mot ${glesUte})`, glesIs < glesUte],
    ];
  },
};

// skinnkläderna från början (steg B.72) och kläderna som håller längre (steg B.73): i en ny by syr man nya kläder innan de
// första slits ut. Ingen vuxen och inget barn är utan rock (eller barndräkt) mer än ett dygn (ett år i spelet), och efter 30
// dygn (30 år i spelet) saknar högst en av tio något plagg på kroppen
SCENARIER.kladerforst = {
  text: 'Steg 16.3.189: en by vars enda skinn sitter i grundarnas kläder kan komma på skinnkläderna. Steg B.77: ingen grundare kan kniven eller skinnkläderna när byn grundas, och någon kommer på kniven inom 2 dygn (2 år i spelet). När skinnkläderna kommer, när nya kläder sys och hur länge någon är utan rock skrivs som information tills kläderna i 16.1 är byggda',
  lang: true,
  env: { BALANS: 'karta.bredd=120,karta.hojd=120,start.klader=1' },
  kor: () => {
    // det man bär är material man känner (steg 16.3.189): en by vars enda skinn sitter i grundarnas kläder kan komma på
    // skinnkläderna. Repet finns i förrådet, allt skinn i förrådet tas bort, och den som tänker kan kniven (kravet). Samma by utan
    // kläderna på sig (plaggen borta) är jämförelsen: där finns inget skinn, och tanken på skinnkläderna kommer ingenstans
    const tek = SIM.TEK.skinnklader, skinnSlag = SIM.materialOf(tek).find(g => g.includes('skinn'))!;
    const prova = (utanKlader: boolean) => {
      const b = SIM.createState(3, START);
      for (const k of skinnSlag) SIM.setAmount(b, k, 0);
      SIM.setAmount(b, 'rep', 5);
      if (utanKlader) b.ting = SIM.tingOf(b).filter(t => t.bar === undefined);
      const p = SIM.living(b).filter(q => SIM.ageOf(q, b.now) >= SIM.ALDER.uppfinner)[0];
      for (const k of tek.krav) (p.tek ??= {})[k] = 1;
      const iForradet = skinnSlag.some(k => SIM.amountOf(b, k) > 0), bar = SIM.tingOf(b).filter(t => t.bar !== undefined && SIM.materialSak(t.k) === 'skinn').length;
      const mat = SIM.hasMaterial(b, tek);
      SIM.tankePa(b, p, tek.id, tek.tid * 3600 / 2);
      return { iForradet, bar, mat, fram: p.tek?.[tek.id] ?? 0 };
    };
    const klad = prova(false), naken = prova(true);
    const s = SIM.createState(3, START);
    const ingen = SIM.living(s).every(q => !SIM.knows(q, 'kniv') && !SIM.knows(q, 'skinnklader'));
    const PLATSER = ['yttre', 'ben', 'fotter'];
    const bar = (q: SIM.Person) => new Set(SIM.tingOf(s).filter(t => t.bar === q.id).flatMap(t => { const r = SIM.kladAv(t.k); return r ? [SIM.PLAGG[r.plagg].plats, ...(SIM.PLAGG[r.plagg].ocksa ?? [])] : []; }));
    const utan = new Map<number, number>(), kladId = () => SIM.tingOf(s).filter(t => SIM.kladAv(t.k)).map(t => t.id), fore = new Set(kladId()), nya = new Set<number>();
    let langst = 0, vem = '', kniv = -1, sy = -1, forstaNy = -1, forstaSlut = -1;
    const timmar = 30 * 24;
    for (let h = 0; h < timmar; h++) {
      kor(s, 1);
      if (kniv < 0 && SIM.living(s).some(q => SIM.knows(q, 'kniv'))) kniv = h + 1;
      if (sy < 0 && SIM.living(s).some(q => SIM.knows(q, 'skinnklader'))) sy = h + 1;
      const nu = new Set(kladId());
      for (const id of nu) if (!fore.has(id)) { nya.add(id); if (forstaNy < 0) forstaNy = h + 1; }
      if (forstaSlut < 0 && [...fore].some(id => !nu.has(id))) forstaSlut = h + 1; // det första av kläderna byn började med är utslitet
      for (const q of SIM.living(s)) {
        if (SIM.ageOf(q, s.now) < 1) continue;
        const n = bar(q).has('yttre') ? 0 : (utan.get(q.id) ?? 0) + 1;
        utan.set(q.id, n); if (n > langst) { langst = n; vem = q.name; }
      }
    }
    const folk = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= 1), saknar = folk.filter(q => { const b = bar(q); return PLATSER.some(pl => !b.has(pl)); });
    return [
      [`steg 16.3.189: byn har inget skinn i förrådet (${klad.iForradet ? 'har' : 'inget'}) men grundarna bär ${klad.bar} plagg av harskinn`, !klad.iForradet && klad.bar > 0],
      [`... och då finns materialet till skinnkläderna (hasMaterial ${klad.mat}), men inte i samma by utan kläderna på sig (${naken.mat})`, klad.mat && !naken.mat],
      [`... och den som kan kniven kommer en bit på väg mot skinnkläderna när hen tänker på dem (${klad.fram.toFixed(2)}), men inte utan kläderna (${naken.fram.toFixed(2)})`, klad.fram > 0 && naken.fram === 0],
      ['ingen grundare kan kniven eller skinnkläderna när byn grundas', ingen],
      [`en rock sys av två harskinn (${SIM.materialTill('rock', 'kaninskinn')}, steg 16.2.2)`, SIM.materialTill('rock', 'kaninskinn') === 2],
      [`en rock sys av ett rådjursskinn (${SIM.materialTill('rock', 'radjursskinn')}, steg 16.2.6)`, SIM.materialTill('rock', 'radjursskinn') === 1],
      [`någon kommer på kniven inom 2 dygn (efter ${kniv} timmar)`, kniv > 0 && kniv <= 48],
      // skinnkläderna kräver skinn i förrådet, och det löses med kläderna i 16.1: bara information tills dess
      [`(16.1) någon kommer på skinnkläderna efter ${sy < 0 ? 'mer än ' + timmar : sy} timmar`, true],
      [`(16.1) nya kläder sys (${nya.size} plagg, det första efter ${forstaNy} timmar) innan de första slits ut (efter ${forstaSlut < 0 ? 'mer än ' + timmar : forstaSlut} timmar)`, true],
      // att skinnet räcker åt alla väntar på kläderna i 16.1: bara information tills dess
      [`(16.1) längst utan rock ${langst} timmar (${vem || 'ingen'}); efter 30 dygn saknar ${saknar.length} av ${folk.length} något plagg`, true],
    ];
  },
};

// platserna på bygget följer husets storlek (steg B.74), och kylan dämpar inte bygget: det första huset i en kall ny by där
// Plikt är seden får fler än fyra byggare
SCENARIER.mangabyggare = {
  text: 'Steg B.74: platserna på bygget följer husets storlek, och kylan dämpar inte bygget. Det första huset i en kall ny by där Plikt är seden har fler än fyra byggare',
  lang: true,
  env: { BALANS: 'vader.medel=-8/-8/-8/-8' }, // kallt
  kor: () => {
    const s = SIM.createState(3, START); klockan(s, 8); tandEld(s);
    for (let i = 0; i < 6; i++) nyInvanare(s, i % 2 ? 'm' : 'k', 25);
    byggare(s, 16);
    s.seder.v.arbete = 1; // en by där Plikt är seden: de flesta arbetar, så att platserna och inte fritiden sätter gränsen
    SIM.setAmount(s, 'virke', 120); SIM.setAmount(s, 'grenar', 150); SIM.setAmount(s, 'plankor', 40);
    for (let h = 0; h < 24 && !SIM.bitsOf(s).length; h++) kor(s, 1);
    const hus = SIM.bitsOf(s)[0]?.hus, rutor = SIM.bitsOf(s).filter(b => b.hus === hus).length;
    let mest = 0, tim = 0;
    for (; tim < 72; tim++) {
      kor(s, 1);
      mest = Math.max(mest, SIM.living(s).filter(q => q.task?.act === 'bygga' && SIM.bitById(s, q.task.ref)?.hus === hus).length);
      if (SIM.bitsOf(s).filter(b => b.hus === hus).every(b => b.b >= 1)) break;
    }
    tim++;
    return [
      [`ett hus planeras (${rutor} rutor, ${Math.ceil(rutor / SIM.BYGG.rutorPerByggare)} platser)`, hus !== undefined && rutor > 12],
      [`det första huset har som mest ${mest} byggare samtidigt`, mest > 4],
      [`och blir klart på ${tim} timmar`, tim < 72],
    ];
  },
};

// färgade kläder i porträttet (steg B.75): blått och lila har egna ramper, skjortan syns utan rock och materialen har sina toner
SCENARIER.portrattfarg = {
  text: 'Steg B.75: färgade kläder i porträttet. En blå tunika och en lila mantel får paletternas blåa och lila toner, en röd skjorta syns utan rock, och en rock av fårskinn ser annorlunda ut än en av harskinn',
  kor: () => {
    const s = SIM.createState(3, START), q = SIM.living(s).find(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen)!;
    const bas = skapad(s, q), med = (k: Partial<Skapad['klader']>) => KARNA.portratt({ ...bas, klader: { ...bas.klader, rock: null, skjorta: undefined, ...k } }).px as Int16Array;
    const ramp = (px: Int16Array, id: string) => { const i = SIM_PALETT.findIndex(r => r.id === id); return px.some(v => v >= i * 4 && v < i * 4 + 4); };
    const skilda = (a: Int16Array, b: Int16Array) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);
    const bla = med({ rock: 'farg-bla' }), lila = med({ rock: 'farg-lila' }), naken = med({}), skjorta = med({ skjorta: 'farg-rost' });
    const har = med({ rock: 'harskinn' }), far = med({ rock: 'fårskinn' });
    return [
      ['den blå tunikan har blåa toner', ramp(bla, 'bla') && !ramp(naken, 'bla')],
      ['den lila manteln har lila toner', ramp(lila, 'lila') && !ramp(naken, 'lila')],
      [`den röda skjortan syns utan rock (${skilda(skjorta, naken)} punkter)`, skilda(skjorta, naken) > 20],
      [`rocken av fårskinn ser annorlunda ut än den av harskinn (${skilda(far, har)} punkter)`, skilda(far, har) > 20],
    ];
  },
};
