// Scenarier för grupp 52 av fas 15: striden avgörs av kroppen, modet och avsikten (steg B.22–B.26).
import * as SIM from '../../sim';
import { SCENARIER } from './hjalp';

type K = SIM.Uppstallning['kampar'][number];
const mk = (id: number, sida: 0 | 1, vapen: SIM.Vapen, o: Partial<K> = {}, st: Partial<K['st']> = {}): K => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10, ...st }, vapen, klader: [], fart: 1, x: sida ? 11 : 9, y: 7, ...o });
// försöken i striderna: för kämpen id hur många anfall hen gjorde och hur många som träffade, och hur många anfall mot hen hen kom undan (parerade eller duckade)
function forsok(sts: SIM.Strid[], id: number) {
  let slag = 0, traff = 0, mot = 0, undan = 0;
  for (const st of sts) for (const h of SIM.slagen(st)) {
    if (h.kast) continue;
    if (h.fran === id) { slag++; if (h.utfall === 'traff' || h.utfall === 'tog') traff++; }
    if (h.mot === id) { mot++; if (h.utfall === 'parera' || h.utfall === 'duck') undan++; }
  }
  return { traff: traff / Math.max(1, slag), undan: undan / Math.max(1, mot), slag, mot };
}

SCENARIER.skadadkamp = {
  text: 'Steg B.22: striden har ingen egen ork. Den skadade träffar sämre, värjer sig sämre och slår svagare, efter smärtan och vilka delar som är skadade. En bybo med ett brutet ben mot en frisk som är lika skicklig, 300 gånger: den friska träffar oftare och kommer undan oftare',
  kor: () => {
    const sts: SIM.Strid[] = [];
    for (let i = 0; i < 300; i++) {
      const st = SIM.nyStrid({ avsikt: 'slagsmal', w: 20, h: 14, kampar: [mk(1, 0, 'hand', {}, { mod: 20 }), mk(2, 1, 'hand', {}, { mod: 20 })] }, i * 7919 + 3);
      st.kampar[0].skador.push({ d: 'benV', k: 'benbrott', g: 0.5, ny: 0 });
      for (let n = 0; n < 240 && !st.slut; n++) SIM.stridSteg(st); // en minut på klockan
      sts.push(st);
    }
    const sk = forsok(sts, 1), fr = forsok(sts, 2);
    const st = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: [mk(1, 0, 'kniv'), mk(2, 1, 'kniv')] }, 1), [a, b] = st.kampar;
    const hel = SIM.kroppTraff(a);
    a.skador.push({ d: 'armH', k: 'krossar', g: 0.8, ny: 0 });
    const arm = SIM.kroppTraff(a), ben = SIM.kroppTraff(Object.assign(b, { skador: [{ d: 'benH', k: 'krossar', g: 0.8, ny: 0 }] }));
    return [
      ['striden har ingen ork längre (kämpen saknar talet)', !('ork' in st.kampar[0])],
      [`den friska träffar oftare (${(100 * fr.traff).toFixed(0)} % av ${fr.slag} anfall mot ${(100 * sk.traff).toFixed(0)} % av ${sk.slag})`, fr.traff > sk.traff && sk.slag > 100],
      [`den friska kommer undan oftare (${(100 * fr.undan).toFixed(0)} % av ${fr.mot} anfall mot ${(100 * sk.undan).toFixed(0)} % av ${sk.mot})`, fr.undan > sk.undan && sk.mot > 100],
      [`en skadad vapenarm träffar sämre än ett skadat ben, och ingen skada bäst (${hel.toFixed(2)}, ben ${ben.toFixed(2)}, arm ${arm.toFixed(2)})`, hel === 1 && arm < ben && ben < hel],
    ];
  },
};

SCENARIER.modgrad = {
  text: 'Steg B.23: stridsmodet sjunker efter hur svårt såret är (en skråma skrämmer inte, ett djupt sår mycket), av underläget nära en själv och av vänner som faller eller flyr, och hålls uppe av vad som står på spel (STRIDSPEL) och av personens mod, lika för alla. En bybo med en skråma står kvar, en med ett djupt sår flyr, och i samma läge flyr en rövare som kommit för bytet oftare än den som försvarar sitt hem',
  kor: () => {
    // ett sår av graden g på armen, och ett steg i striden: står hen kvar?
    const sar = (skada0: number) => {
      const st = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: [mk(1, 0, 'hand'), mk(2, 1, 'kniv')] }, 7), [b, a] = st.kampar;
      SIM.TRAFFDEL_PROV.del = 'armV'; SIM.traffa(st, a, b, skada0, 'hugg'); SIM.TRAFFDEL_PROV.del = undefined;
      SIM.stridSteg(st);
      return { lage: b.lage, g: Math.max(...b.skador.map(w => w.g)) };
    };
    const skrama = sar(0.1), djupt = sar(0.9);
    // underläget nära en själv: ensam mot tre som står bredvid eller långt borta
    const ensam = (x: number) => SIM.vagarSlass({ avsikt: 'skada', w: 40, h: 14, kampar: [mk(1, 0, 'kniv', { x: 9 }), mk(2, 1, 'kniv', { x, y: 6 }), mk(3, 1, 'kniv', { x, y: 7 }), mk(4, 1, 'kniv', { x, y: 8 })] });
    // en vän flyr: modet sjunker för den som står kvar
    const st = SIM.nyStrid({ avsikt: 'skada', w: 40, h: 14, kampar: [mk(1, 0, 'kniv', { x: 5 }), mk(2, 0, 'kniv', { x: 5, y: 9 }), mk(3, 1, 'kniv', { x: 35 })] }, 3);
    const fore = st.kampar[0].modNu; st.kampar[1].modNu = -1; SIM.stridSteg(st);
    const vanFlydde = st.kampar[1].lage === 'flykt' ? fore - st.kampar[0].modNu : 0;
    // samma strid 300 gånger: den ena försvarar sitt hem och den andra har kommit för bytet, och sedan tvärtom
    let flyrHem = 0, flyrByte = 0;
    for (let i = 0; i < 300; i++) for (const [s1, s2] of [['hem', 'byte'], ['byte', 'hem']] as const) {
      const x = SIM.stridTillSlut(SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: [mk(1, 0, 'kniv', { spel: s1 }), mk(2, 1, 'kniv', { spel: s2 })] }, i * 7919 + 1));
      for (const k of x.kampar) if (k.lage === 'flykt' || k.lage === 'borta') { if (k.spel === 'hem') flyrHem++; else flyrByte++; }
    }
    const rov = SIM.STRIDSLAG.rovare.kampe!, s = SIM.createState(1, 0), rovare = { id: -7, gast: true } as unknown as SIM.Person;
    s.rovare = { id: 3, folk: [rovare.id] } as unknown as SIM.Rovarflock; // rövaren hör till ett gäng (steg 16.3.359)
    return [
      [`med en skråma (grad ${skrama.g.toFixed(2)}) står hen kvar`, skrama.lage === 'strid' && skrama.g < SIM.HALSA.skrama],
      [`med ett djupt sår (grad ${djupt.g.toFixed(2)}) flyr hen`, djupt.lage === 'flykt'],
      [`ensam mot tre som står bredvid vågar hen mindre än mot tre långt borta (${ensam(11).toFixed(2)} mot ${ensam(35).toFixed(2)})`, ensam(11) < ensam(35)],
      [`modet sjunker när en vän flyr (${vanFlydde.toFixed(3)})`, vanFlydde > 0.02],
      [`den som kommit för bytet flyr oftare än den som försvarar sitt hem (${flyrByte} mot ${flyrHem} gånger av 600)`, flyrByte > flyrHem * 1.2],
      ['i en strid med rövare försvarar byborna sitt hem och rövarna har kommit för ett byte', rov(s, rovare, { typ: 'rovare', flock: 3 }).spel === 'byte' && rov(s, {} as SIM.Person, { typ: 'rovare', flock: 3 }).spel === 'hem'],
    ];
  },
};

SCENARIER.dodavsikt = {
  text: 'Steg B.24: avsikten ligger per kämpe, och rövarnas skäl ger den genom en rad i deras register (hämnden vill döda, plundringen kuva). Mot den som vill döda går det inte att ge upp, och inte heller mot ett djur: den rädda flyr. Mot en plundring som vill kuva ger den rädda upp',
  kor: () => {
    // en rädd bybo (modet slut) mot en motståndare: ger hen upp eller flyr?
    const slut = (mot: Partial<K>, avsikt: SIM.Avsikt = 'skada') => {
      const st = SIM.nyStrid({ avsikt, w: 20, h: 14, kampar: [mk(1, 0, 'kniv'), mk(2, 1, 'kniv', mot)] }, 5);
      st.kampar[0].modNu = -1; SIM.stridSteg(st);
      return st.kampar[0].lage;
    };
    const hamnd = slut({ avsikt: 'doda' }), plundring = slut({ avsikt: 'kuva' }), skada = slut({}), varg = slut({ djur: 'varg', vapen: 'vargbett' }, 'slagsmal'), slagsmal = slut({}, 'slagsmal');
    // på kartan: gängets skäl ger rövarnas avsikt
    const s = SIM.createState(1, 0), rov = SIM.STRIDSLAG.rovare.kampe!, gast = { id: -7, gast: true } as unknown as SIM.Person; // hen hör till gänget (steg 16.3.359)
    const med = (skal?: SIM.RadSkal) => { s.rovare = { id: 3, skal, folk: [gast.id] } as unknown as SIM.Rovarflock; return rov(s, gast, { typ: 'rovare', flock: 3 }); };
    return [
      [`mot en hämndräd som vill döda ger ingen upp: den rädda flyr (${hamnd})`, hamnd === 'flykt'],
      [`mot en plundring som vill kuva ger den rädda upp (${plundring})`, plundring === 'ger'],
      [`mot den som vill skada flyr hen som förut (${skada}), och i ett slagsmål ger hen upp (${slagsmal})`, skada === 'flykt' && slagsmal === 'ger'],
      [`mot ett djur går det inte att ge upp, inte ens i ett slagsmål (${varg})`, varg === 'flykt'],
      [`rövarnas skäl ger avsikten: hämnd ${med('hamnd').avsikt}, plundring ${med('plundra').avsikt}, heligt krig ${med('heligt').avsikt}, utan skäl ${med().avsikt}`, med('hamnd').avsikt === 'doda' && med('plundra').avsikt === 'kuva' && med().avsikt === 'kuva' && !!SIM.AVSIKTER[med('heligt').avsikt!]],
    ];
  },
};

SCENARIER.djurflykt = {
  text: 'Steg B.25: djuren har inget stridsmod. Varje art i djurens stridsregister (KAMPAR.fly) har tiden tills den flyr när den är hel och när den är svårt skadad, hur långt den följer efter den som flyr och hur länge den slår den som ligger. Haren flyr direkt, björnen flyr inte och släpper den som kommit sex rutor bort (tolv för honan med ungar), vargen biter den som ligger och vargflocken flyr fortare när hälften är borta',
  kor: () => {
    const djur = (art: string, vapen: SIM.Vapen, o: Partial<K> = {}) => mk(2, 1, vapen, { djur: art, namn: art, ...o }, SIM.KAMPAR[art as keyof typeof SIM.KAMPAR].kropp!);
    // haren flyr direkt
    const hs = SIM.nyStrid({ avsikt: 'doda', w: 20, h: 14, kampar: [mk(1, 0, 'kniv'), djur('kanin', 'bett')] }, 3); SIM.stridSteg(hs);
    const haren = hs.kampar[1].lage;
    // björnen flyr inte: hel, och utan mod kvar, står den kvar en minut
    const bs = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: [mk(1, 0, 'hand', { x: 2 }), djur('bjorn', 'bjornram', { x: 18 })] }, 3), bj = bs.kampar[1];
    bj.modNu = -1; for (let i = 0; i < 240; i++) SIM.stridSteg(bs);
    // björnen och den som flyr: följer den efter tre, sju och tretton rutor från där hen vände?
    const folj = (rutor: number, ungar?: true) => {
      const st = SIM.nyStrid({ avsikt: 'skada', w: 40, h: 14, kampar: [mk(1, 0, 'kniv', { x: 5 }), djur('bjorn', 'bjornram', { x: 3, ...(ungar ? { ungar } : {}) })] }, 3), [p, b] = st.kampar;
      p.lage = 'flykt'; p.flyFran = { x: 5, y: 7 }; p.x = 5 + rutor;
      return SIM.foljerEfter(st, b, p);
    };
    // vargen biter den som ligger
    const vs = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: [mk(1, 0, 'kniv', { x: 9 }), djur('varg', 'vargbett', { x: 10 })] }, 9), [liggande] = vs.kampar;
    liggande.lage = 'nere'; liggande.fallT = 0;
    for (let i = 0; i < 80; i++) SIM.stridSteg(vs);
    const bett = vs.logg.filter(r => r.a === 2 && r.b === 1 && r.sl).length;
    // vargflocken: fyra vargar, och sedan två borta
    const fs = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: [mk(1, 0, 'kniv'), ...[2, 3, 4, 5].map(id => ({ ...djur('varg', 'vargbett'), id, y: id + 3 }))] }, 3), v = fs.kampar[1];
    v.skador.push({ d: 'bal', k: 'bett', g: 0.6, ny: 0 });
    const hel = SIM.flyTid(fs, v); fs.kampar[3].lage = 'borta'; fs.kampar[4].lage = 'borta'; const halv = SIM.flyTid(fs, v);
    // vildsvinet vänder sig mot den som skadade det
    const ss = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: [mk(1, 0, 'kniv', { y: 5 }), mk(3, 0, 'kniv', { y: 9 }), djur('vildsvin', 'betar')] }, 3);
    SIM.traffa(ss, ss.kampar[1], ss.kampar[2], 0.2, 'stick');
    return [
      [`haren flyr direkt (${haren})`, haren === 'flykt'],
      [`björnen flyr inte: hel och utan stridsmod står den kvar efter en minut (${bj.lage}; flyr i snitt efter ${SIM.flyTid(SIM.nyStrid({ avsikt: 'skada', w: 9, h: 9, kampar: [djur('bjorn', 'bjornram')] }, 1), SIM.nyStrid({ avsikt: 'skada', w: 9, h: 9, kampar: [djur('bjorn', 'bjornram')] }, 1).kampar[0])} s när den är hel)`, bj.lage === 'strid'],
      [`björnen följer den som flyr tre rutor men släpper hen vid sju (${folj(3)}, ${folj(7)})`, folj(3) && !folj(7)],
      [`honan med ungar följer efter sju rutor men släpper vid tretton (${folj(7, true)}, ${folj(13, true)})`, folj(7, true) && !folj(13, true)],
      [`vargen biter den som ligger (${bett} anfall på 20 sekunder)`, bett > 0],
      [`vargflocken flyr på halva tiden när hälften är borta (${hel.toFixed(1)} s mot ${halv.toFixed(1)} s)`, Math.abs(halv - hel / 2) < 0.01],
      [`vildsvinet vänder sig mot den som skadade det (${ss.kampar[2].vand})`, ss.kampar[2].vand === 3],
      ['människan har ingen rad (hon har modet och avsikten)', !SIM.KAMPAR.manniska.fly],
    ];
  },
};
