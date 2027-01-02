// Scenarier. Behov och val: behov, ved, aktivitet och fritid.
import { halsaKort } from '../../ui/flikar/person';
import { setByn } from '../../ui/lage';
import { Person, createState, getRel, step, living, temperature, nyKalender, amountOf, bordPlats, bordSlag, ryms, isLight, T, FOOD, ageOf, getMap, HOUR, W, tileOf, stat, bynsMitt, gain, takeFuel, ownsAmount, addTo, setAmount, needLadder, MAT, ownFor, takeMaterial, getable, fuelFor, DELA, spar, isWork, ACTS, groundOf, varmeDelar, nyVarme, varmeRaknas, addTool, chooseTask, iSkugga, KROPP, spotFor, shoreOf, torstDelar, drickPlats, areaOf, halsaLage, describe, halsaSteg, skada, blodning, halsa, rorlighet, workRate, OLYCKOR, Act, GANG, HALSA, kanGa, kroppFaktor, hemma, skadeLista, skadeText, delSkada, FORMAGOR, smarta, handighet, NARINGAR, NARING, naringOf, naringNu, naringSjunker, mattnad, sjunker, bristGrad, bristSteg, berattaBrist, onskan, matFangst, matOrdning, takeFood, vilaTim, skorbjugg, NARINGBAL, DODSORSAKER, converse, Naring, STATIONER, TEKNIK, tingOf, vaderNu, type Task } from '../../sim';
import { medvetande } from '../../sim/halsa';
import { BIN } from '../../sim/bin';
import { cloneState, stepIs, stepVader, isCm, vattenGrader, halVal, halMin, drickVal, iIstiden, ageIndex, tidyTools, vilaHellre } from '../../sim';
import * as SIM from '../../sim';
import { BEAT, START, STEG_DYGN, STEG_TIM } from '../kor';
import { testBy, medLagar, medTal, setMat, setFood, kor, korHogst, klockan, tandEld, tomtForrad, treVuxna, bastaJaktruta, SCENARIER, rikBy, tandOchFlinta, vidForradet, medVatten, medBank, valjIProvet } from './hjalp';

SCENARIER.behov = {
  text: 'Behovsstegen: den som behöver något tar sitt eget, sedan byns, ber sedan någon i närheten om det, och stjäl först när hen håller på att dö. Hög empati stjäl aldrig, man stjäl helst av den man inte tycker om, och den bestulne märker det.',
  kor: () => {
    const ny = () => {
      const s = createState(6, START);
      rikBy(s); setMat(s, {});
      const [a, b, c] = treVuxna(s, 0.3);
      s.people = [a, b, c];
      vidForradet(s, a, b, c); // maten tas ur förrådet man står vid (steg 11.1.77)
      return { s, a, b, c };
    };
    // a är hungrig, b har mat men är ingen släkt och ovän: a tar inte b:s mat förrän nöden är stor
    let { s, a, b, c } = ny();
    getRel(s, a, b).op = -30; getRel(s, a, c).op = -30; c.x = 90;
    gain(s, b, 'bar', 5);
    needLadder(s, a, 1e6); const tarInte = ownFor(s, b, MAT) === 5 && a.hunger === 0.3;
    // byns mat går före gåvor och stöld
    addTo(s, 'bar', 2);
    needLadder(s, a, 1); const byns = a.hunger > 0.3 && ownFor(s, b, MAT) === 5;
    // ett barn ber sin förälder, som delar också det sista
    ({ s, a, b, c } = ny());
    a.mother = b.id; a.partner = undefined; a.born = s.now - 10 * SIM.DAY; gain(s, b, 'bar', 1); b.task = { act: 'sova' } as any;
    needLadder(s, a, 1e6); const foralder = a.hunger > 0.3 && ownFor(s, b, MAT) < 0.5;
    // en vän ger det hen har över
    ({ s, a, b, c } = ny());
    getRel(s, a, b).op = 70; b.pot.empati = 20; gain(s, b, 'bar', 6);
    let van = false; for (let i = 0; i < 20 && !van; i++) { a.hunger = 0.3; needLadder(s, a, 1e6); van = a.hunger > 0.3; }
    // stöld i yttersta nöd: mycket hög empati stjäl aldrig, låg empati stjäl när den svälter
    ({ s, a, b, c } = ny());
    getRel(s, a, b).op = -30; gain(s, b, 'bar', 5);
    a.pot.empati = 20; a.hunger = 0; a.health = 0.02;
    needLadder(s, a, 1); const aldrig = ownFor(s, b, MAT) === 5;
    a.pot.empati = 1; a.health = 0.9;
    needLadder(s, a, 1); const stal = ownFor(s, b, MAT) < 5 && a.hunger > 0;
    // den bestulne märker det när hen äter av sitt eget
    const fore = getRel(s, a, b).op; b.hunger = 0.3; needLadder(s, b, 1);
    const marker = getRel(s, a, b).op < fore && !b.stulet;
    // man stjäl helst av den man inte tycker om
    let ovan = 0;
    for (let i = 0; i < 40; i++) {
      ({ s, a, b, c } = ny());
      gain(s, b, 'bar', 5); gain(s, c, 'bar', 5);
      getRel(s, a, b).op = -60; getRel(s, a, c).op = 60; a.pot.empati = 1; a.hunger = 0; a.health = 0.5;
      s.rngs = { dela: i * 7919 + 1 }; a.rngs = { dela: i * 7919 + 1 };
      needLadder(s, a, 1); if (ownFor(s, b, MAT) < 5) ovan++;
    }
    return [
      ['den hungrige tar inte en oväns mat innan nöden är stor', tarInte],
      ['byns mat går före andras', byns],
      ['ett barn får mat av sin förälder, som delar också det sista (och kan väckas)', foralder],
      ['en vän ger av det hen har över', van],
      ['den med mycket hög empati stjäl aldrig, inte ens döende', aldrig],
      ['den med låg empati stjäl när den svälter', stal],
      ['den bestulne märker det och relationen blir sämre', marker],
      [`man stjäl helst av den man inte tycker om (${ovan} av 40)`, ovan >= 28],
    ];
  },
};

SCENARIER.ved = {
  lang: true,
  text: 'Ved, material och redskap i behovsstegen: elden ägs av byn men man eldar bara med byns ved och sin egen. Den som fryser ber om ved, och stjäl den först när kylan håller på att döda. Material till ett arbete tas av sitt eget och byns, som gåva, och sist av andras, efter samma regel som maten (steg 16.3.543). Redskap lånas, ges och byts i samma steg.',
  kor: () => {
    const ny = () => {
      const s = createState(6, START);
      rikBy(s); tomtForrad(s);
      const [a, b, c] = treVuxna(s, 1, q => { q.warm = 1; q.pot.empati = 10; });
      s.people = [a, b, c];
      Object.assign(s.fire, { lit: true, fuel: 0.5, want: 5 });
      return { s, a, b, c };
    };
    // elden: byns ved och sin egen, inte andras
    let { s, a, b, c } = ny();
    getRel(s, a, b).op = 0; gain(s, b, 'ved', 4); gain(s, a, 'grenar', 5); addTo(s, 'ved', 1);
    const fv = fuelFor(s, a), far = Math.abs(fv - 3) < 1e-9; // 1 ved av byns + 5 grenar à 0,4
    takeFuel(s, 3, a);
    const intedras = ownsAmount(s, b, 'ved') === 4 && ownsAmount(s, a, 'grenar') < 1e-9;
    // den som fryser och inte har någon ved får den av en vän
    ({ s, a, b, c } = ny());
    getRel(s, b, a).op = 70; b.pot.empati = 20; gain(s, b, 'ved', 8);
    let fick = false; for (let i = 0; i < 20 && !fick; i++) { a.warm = 0.2; needLadder(s, a, 1e6); fick = ownsAmount(s, a, 'ved') > 0; }
    // i yttersta nöd hämtar den frysande någon annans ved till elden; hög empati gör det aldrig
    ({ s, a, b, c } = ny());
    getRel(s, a, b).op = -30; getRel(s, b, a).op = -30; gain(s, b, 'ved', 4);
    a.warm = 0.05; a.health = 0.02; a.pot.empati = 20; needLadder(s, a, 1);
    const aldrig = a.task?.act !== 'elda';
    a.pot.empati = 1; a.health = 0.5; needLadder(s, a, 1);
    const stjal = a.task?.act === 'elda' && a.task.fran === b.id;
    // material: sitt eget och byns först, sist andras, när behovet är större än empatin delad med 17 (steg 16.3.543): en stöld som märks
    ({ s, a, b, c } = ny());
    getRel(s, a, b).op = -30; getRel(s, b, a).op = -30; c.x = 90;
    gain(s, a, 'flinta', 1); addTo(s, 'flinta', 1); gain(s, b, 'flinta', 3);
    takeMaterial(s, a, 'flinta', 2);
    const egetForst = ownsAmount(s, b, 'flinta') === 3 && ownsAmount(s, a, 'flinta') < 1e-9;
    klockan(s, 9); for (const q of [a, b, c]) q.tek = Object.fromEntries(TEKNIK.map(t => [t.id, 1]));
    SIM.arbetsTimme(s); SIM.projektSaknarRakna(s); const vart = SIM.sakensVarde(s, 'flinta'); // så mycket är arbetet som behöver flintan värt
    takeMaterial(s, a, 'flinta', 1); const vanlig = ownsAmount(s, b, 'flinta') === 3 && !b.stulet;
    a.pot.empati = 1; takeMaterial(s, a, 'flinta', 1);
    const stold = ownsAmount(s, b, 'flinta') === 2 && !!b.stulet?.some(x => x.k === 'flinta' && x.av === a.id && x.n === 1);
    const fore = getRel(s, b, a).op; takeMaterial(s, b, 'flinta', 1);
    const samre = fore - getRel(s, b, a).op, betydde = SIM.stoldBetydde(s, b, 'flinta', 1), marker = betydde > 0 && Math.abs(samre - DELA.stoldOp * betydde) < 1e-9 && !b.stulet;
    a.pot.empati = 20;
    const hogEmp = getable(s, a, 'flinta') === 0;
    // vanliga byar: elden brinner och ingen fryser ihjäl
    let kyla = 0;
    // (det är på vintern man fryser ihjäl: byarna börjar när istiden just kommit, steg 16.3.667)
    for (const seed of [1, 42]) { const v = createState(seed, START); v.kal = SIM.nyKalender(v.now - 14 * SIM.DAY, 3); for (let i = 0; i < 5 * STEG_DYGN; i++) step(v, BEAT); kyla += v.people.filter(q => q.cause === 'av kyla').length; }
    return [
      [`man eldar med byns ved och sin egen (${fv.toFixed(1)} ved, inte grannens 4)`, far],
      ['elden tar inte någon annans ved', intedras],
      ['den som fryser och inte har ved får den av en vän', fick],
      ['den med mycket hög empati tar aldrig någon annans ved, inte ens döende', aldrig],
      ['den som håller på att frysa ihjäl hämtar någon annans ved till elden', stjal],
      ['material tas av sitt eget och byns före andras', egetForst],
      [`en vanlig människa tar inte andras material till ett arbete (värt ${vart.toFixed(2)})`, vart > 0 && vanlig],
      ['den med låg empati tar andras material sist, och det är en stöld', stold],
      [`den bestulne märker det, och relationen blir ${samre.toFixed(1)} sämre efter vad flintan betydde (högst ${DELA.stoldOp})`, marker],
      ['den med mycket hög empati tar inte andras material', hogEmp],
      [`ingen fryser ihjäl i två vanliga byar när istiden börjar, på 5 dygn (5 år i spelet) (${kyla})`, kyla === 0],
    ];
  },
};

SCENARIER.aktivitet = {
  text: 'Man bär hem efter en stunds arbete och går tillbaka till samma plats, bär aldrig för tungt, håller sig nära platsen och går aldrig i vattnet. Bärplockning ger lika mycket som förut',
  kor: () => {
    const s = createState(5, START);
    klockan(s); // mitt på dagen, så att ingen går hem för att det blir mörkt
    setAmount(s, 'ved', 20); tandEld(s, 0.5); // tänd eld och ved i förrådet, så att den som fryser matar elden
    const m = getMap(s.seed);
    let utanfor = 0, vatten = 0, tungt = 0, eldMax = 0, arbete = 0, famnar = 0, delar = 0;
    let prov: Person[] = [];
    spar.pa = true; spar.v = new WeakMap(); // vägen folk går spelas in som i spelet, så att hela vägen kan kontrolleras
    const vatt = (x: number, y: number) => m.tiles[Math.floor(y) * W + Math.floor(x)] === T.Vatten;
    for (let i = 0; i < 10 * 3600 / BEAT; i++) {
      step(s, BEAT);
      // byn behöver mer tändmaterial hela dagen: turen slutar när förrådet räcker, och provet gäller den som går tillbaka efter mer
      if (i % Math.round(3600 / BEAT) === 0) { setAmount(s, 'grenar', 0); setAmount(s, 'torrgras', 0); }
      // en vuxen utanför provet fryser varje timme, så att elden matas som ett sätt att bli varm (VARMA, varme.ts)
      if (i % Math.round(3600 / BEAT) === 0) { const q = living(s).find(p => ageOf(p, s.now) >= 16 && !prov.includes(p)); if (q) q.warm = Math.min(q.warm, KROPP.kallt - 0.05); }
      // en jägare, en som promenerar och en bärplockare, så att alla syns i provet. Den som avbryts (t.ex. för ett samtal) får uppgiften igen
      if (i === 12) prov = living(s).filter(p => ageOf(p, s.now) >= 16).slice(0, 3);
      if (i >= 12 && i < 12 * 7) {
        const c = bynsMitt(s), akt = ['jakt', 'promenad', 'samla'] as const;
        prov.forEach((p, j) => {
          if (p.task?.act === akt[j] || p.died !== undefined) return;
          let x = 0, y = 0;
          for (let r = 7; r < 30; r++) { x = c.x + 0.5 + (j === 1 ? -r : r); y = c.y + 0.5 + (j === 2 ? -r : r) * 0.3; if (!vatt(x, y)) break; }
          if (j === 0) { const b = bastaJaktruta(s, 20, c); if (b) { x = b.x; y = b.y; } } // jägaren går dit det finns mest vilt
          p.task = { act: akt[j], phase: 'go', tx: x, ty: y, until: s.now + 3 * HOUR, carry: 0, why: 'prov', dark: !isLight(s.now) };
        });
      }
      for (const e of s.fire.log) if (e.k === 'fyll' && e.t > s.now - BEAT * 1000) eldMax = Math.max(eldMax, e.n ?? 0); // varje påfyllning i takten
      // bränslet tas ur förrådet i hela saker: bränslevärdet i elden får ha decimaler (en gren är GREN ved, steg 16.3.122), men av varje sort ligger hela saker kvar
      if (s.fire.log.some(e => e.k === 'fyll' && e.t > s.now - BEAT * 1000)) { famnar++; for (const k of SIM.bransleSlag()) if (Math.abs(amountOf(s, k) - Math.round(amountOf(s, k))) > 1e-9) delar++; }
      for (const p of living(s)) {
        const t = p.task, v = spar.v.get(p) ?? [];
        for (let k = 0; k < v.length; k += 3) if (vatt(v[k + 1], v[k + 2])) vatten++;
        // en hel kanin är en sak, fast den räknas som två fällt vilt: den bärs hem hel också av den som är lite svag (steg 2.10.7)
        const helKanin = t?.act === 'jakt' && !t.items && Math.abs(t.carry - SIM.KANIN) < 1e-9;
        if (t?.phase === 'back' && t.act !== 'bara' && !helKanin && !ryms(s, p)(bordSlag(t)) && Object.values(bordSlag(t)).reduce((a, b) => a + b, 0) > bordPlats(s, p) + 1e-6) tungt++; // aldrig mer än som ryms i de fria händerna (steg 6.1.8)
        const r = t?.phase === 'do' && !ACTS[t.act].runda ? ACTS[t.act].vandra?.r : undefined; // hur långt från platsen man rör sig (handlingar.ts); rundan (steg 4.5.6.1) går från ruta till ruta
        // matchen och striden har ingen fast plats: knuffen trycker tillbaka och matchen vandrar med spelarna (steg 15.1.68)
        const iMatch = t?.act === 'sport' || t?.act === 'strid';
        // jägaren som smyger är på väg mot djuret, en vanlig gång på kartan (steg 16.3.400), och jagar flera på samma pass (steg 16.3.432)
        if (t && r && !iMatch && !t.smyg && Math.hypot(p.x - t.tx, p.y - t.ty) > r + 0.6) utanfor++;
        if (t?.phase === 'do' && isWork(t.act)) arbete += BEAT / 3600;
      }
    }
    spar.pa = false;
    const turer = (s.stat?.turer as number) ?? 0;
    // ett arbetspass, följt slag för slag: hen plockar grenar som byn saknar, bär hem bördan och går tillbaka till platsen den plockades på
    const s2 = createState(5, START); klockan(s2, 10); setFood(s2, 400); tandEld(s2);
    const q = living(s2).find(p => ageOf(p, s2.now) >= SIM.ALDER.vuxen)!; Object.assign(q, { hunger: 1, torst: 1, rest: 1, toa: 1, warm: 1, social: 1 });
    const plats = SIM.tandStalle(s2, q, ['grenar'])!; q.x = plats.x; q.y = plats.y;
    const pass = q.task = { act: 'samla', phase: 'do', tx: plats.x, ty: plats.y, until: s2.now + 3 * HOUR, carry: 0, why: 'prov', hamtar: 'grenar', dark: false } as NonNullable<Person['task']>;
    const grenar: { min: (s: SIM.State) => number } = SIM.MATERIALMAL.grenar, min0 = grenar.min; grenar.min = () => 400; // byn vill ha många bördor
    let bar = 0, ater = 0;
    try { for (const till = s2.now + 3 * HOUR; s2.now < till && q.task === pass;) {
      setAmount(s2, 'grenar', 0); step(s2, 1);
      const n = pass.items?.grenar ?? 0;
      if (q.task === pass && n < bar) ater++; // bördan är lämnad, och passet går vidare på platsen
      bar = n;
    } } finally { grenar.min = min0; }
    return [
      [`man bär hem efter en stunds arbete och går tillbaka (${turer} turer på ${Math.round(arbete)} arbetstimmar)`, turer >= 5] /* 74 turer före kilovikten (steg 16.3.295), 10 efter: lika mycket mat samlas (116 och 118), men en börda bär fler lätta saker */,
      [`samma person går tillbaka och fortsätter arbetspasset när bördan är lämnad (${ater} gånger)`, ater >= 1],
      [`ingen bär mer från arbetet än som ryms i de fria händerna (${tungt} för tunga)`, tungt === 0],
      [`man håller sig nära platsen (${utanfor} gånger utanför)`, utanfor === 0],
      [`ingen går ut i vattnet, längs hela vägen (${vatten} punkter i vattnet)`, vatten === 0],
      [`elden matas med det den vill ha och man orkar bära, i hela vedträn och grenar (högst ${eldMax.toFixed(1)} på en gång; ${delar} gånger en del av en sak kvar i förrådet efter ${famnar} påfyllningar; steg 10.2.7)`, eldMax > 0 && famnar > 0 && delar === 0 && eldMax <= Math.max(...SIM.HEARTHS.map(h => h.maxFuel))],
    ];
  },
};

SCENARIER.fritid = {
  lang: true,
  text: 'På fritiden tar folk promenader (de nyfikna och modiga längre bort), badar när det är varmt och sitter vid stranden. Man vilar ut när det är mörkt och på dagen bara när man är mycket trött (steg 2.3.10)',
  kor: () => {
    const folk: { d: number; v: number }[] = [];
    let prom = 0, bad = 0, badVarmt = true, n = 0, strand = 0, strandLand = true;
    const vila = { dag: 0, dagN: 0, natt: 0, nattN: 0 }; // vuxnas tid i vila på dagen och när det är mörkt (steg 2.3.10)
    for (const seed of [5, 6, 7, 8]) { // fyra byar, så att slumpen inte avgör
    const s = createState(seed, START), gang = new Map<number, number>(), sett = new WeakSet<object>();
    s.kal = nyKalender(s.now, 2); // sommar
    setFood(s, 40); setAmount(s, 'ved', 40); // gott ställt, tid över
    kor(s, 4 * 24, s => {
      for (const p of living(s)) {
        const t = p.task;
        // den som vilar för en skada (raden vilaSkadad) räknas inte: det är tröttheten som prövas, och skadorna kommer av striderna.
        // På dagen är en paus när inget annat lockar ingen trötthet (steg 11.1.72); i mörkret räknas all vila vid elden
        if (ageOf(p, s.now) >= 16 && !vilaHellre(p)) { const l = isLight(s.now), v = t?.act === 'vila' && (!l || !t.paus) ? 1 : 0; if (l) { vila.dag += v; vila.dagN++; } else { vila.natt += v; vila.nattN++; } }
        if (t?.phase !== 'do') continue;
        const c = bynsMitt(s), ny = !sett.has(t); sett.add(t); // varje promenad, bad och stund vid stranden räknas en gång
        if (t.act === 'promenad') { if (ny) prom++; gang.set(p.id, Math.max(gang.get(p.id) ?? 0, Math.hypot(t.tx - c.x - 0.5, t.ty - c.y - 0.5))); }
        if (t.act === 'bada') { if (ny) bad++; if (temperature(s) < 14) badVarmt = false; }
        if (t.act === 'strand') { if (ny) strand++; if (getMap(s.seed).tiles[tileOf(p.x, p.y)] === T.Vatten) strandLand = false; }
      }
    });
    // längst bort: de mest nyfikna och modiga mot de minst
    folk.push(...s.people.filter(p => gang.has(p.id)).map(p => ({ d: gang.get(p.id)!, v: stat(p, 'nyfikenhet', s.now) + stat(p, 'mod', s.now) })));
    n = Math.max(n, gang.size);
    }
    folk.sort((a, b) => a.v - b.v);
    const h = Math.floor(folk.length / 2), snitt = (l: { d: number }[]) => l.length ? l.reduce((x, y) => x + y.d, 0) / l.length : 0;
    const lag = snitt(folk.slice(0, h)), hog = snitt(folk.slice(folk.length - h));
    return [
      [`folk tar promenader (${prom} promenader, upp till ${n} personer i en by)`, prom > 5 && n >= 3],
      [`nyfikna och modiga går längre (${hog.toFixed(1)} mot ${lag.toFixed(1)} rutor)`, hog > lag],
      [`folk badar på sommaren (${bad} bad)`, bad >= 2],
      ['man badar bara när det är varmt', badVarmt],
      [`folk sitter vid stranden (${strand} gånger)`, strand >= 2],
      ['den som sitter vid stranden sitter på land', strandLand],
      [`man vilar ut när det är mörkt (${(100 * vila.natt / vila.nattN).toFixed(0)} % av natten) och lite på dagen (${(100 * vila.dag / vila.dagN).toFixed(0)} %)`, vila.natt / vila.nattN > 1.5 * vila.dag / vila.dagN], // nattvakten och samtalen tar ungefär halva natten, så kvoten ligger kring 2 och slumpen flyttar den åt båda hållen
    ];
  },
};
SCENARIER.fritidreg = {
  lang: true,
  text: 'Fritiden som register (steg 12.1.140 och 12.1.189): allt man gör på fritiden, på dagen och på kvällen, är rader i FRITID med en vikt, vad saken kräver, ger och vad som drar dit, och valet är en enda dragning över vikterna',
  kor: () => {
    const ids = SIM.FRITID.map(f => f.id);
    const s = createState(5, START);
    s.kal = nyKalender(s.now, 2); // sommar
    setFood(s, 40); setAmount(s, 'ved', 40); // gott ställt, tid över
    const dag = new Set<string>(), natt = new Set<string>(), ror = new Set<string>(SIM.FRITID.flatMap(f => f.akt));
    kor(s, 48, s => { const ljus = SIM.isLight(s.now); for (const p of living(s)) if (p.task && ror.has(p.task.act)) (ljus ? dag : natt).add(p.task.act); });
    return [
      [`raderna finns (${ids.join(', ')})`, ['lara', 'besokFange', 'gravbesok', 'be', 'skriva', 'lasa', 'vila', 'paus', 'sova', 'bara', 'beratta', 'slakta', 'rensa', 'torka', 'grilla', 'forsok', 'projekt', 'samtal', 'promenad', 'bada', 'strand', 'sport', 'titta'].every(k => ids.includes(k))],
      ['varje rad har en vikt och något som görs', SIM.FRITID.every(f => typeof f.vikt === 'function' && typeof f.gor === 'function')],
      ['varje rad säger vad den kräver, ger och vad som drar dit, och vilka handlingar den kan välja', SIM.FRITID.every(f => f.kraver && f.ger && f.drar && f.akt.length > 0 && f.akt.every(a => a in ACTS))],
      ['raderna gäller på dagen, på kvällen eller båda', SIM.FRITID.some(f => f.nar === 'dag') && SIM.FRITID.some(f => f.nar === 'natt') && SIM.FRITID.some(f => !f.nar)],
      [`på två dygn i en by med tid över väljs flera av raderna på dagen (${[...dag].join(', ')})`, dag.size >= 3],
      [`... och på kvällen (${[...natt].join(', ')})`, natt.size >= 3],
    ];
  },
};

SCENARIER.promenad = {
  lang: true,
  text: 'Promenaden är en riktig runda (steg 6.2.8): man går i vanlig fart mellan några punkter på land runt platsen man valt, ser sig omkring utan att stanna (steg 10.2.80), och går aldrig i vattnet, en vägg eller en station. Ingen svängning i bilden. Sträckorna är långa och raka och vänder sällan (steg 9.2.84)',
  kor: () => {
    let prom = 0, punkter = 0, stopp = 0, land = true, maxR = 0, strackor = 0, vander = 0, langd = 0, valda = 0;
    for (const seed of [5, 6]) {
      const s = createState(seed, START), sett = new Map<object, Set<string>>(), forra = new Map<object, { x: number; y: number }>();
      s.kal = nyKalender(s.now, 2); setFood(s, 40); setAmount(s, 'ved', 40);
      kor(s, 2 * 24, s => {
        for (const p of living(s)) {
          const t = p.task;
          if (t?.act !== 'promenad' || t.phase !== 'do') continue;
          let m = sett.get(t);
          if (!m) { sett.set(t, m = new Set()); prom++; }
          m.add(`${Math.floor(t.tx)},${Math.floor(t.ty)}`); // punkten man går till eller står vid (ett steg är fem minuter, så alla punkter syns inte)
          // varje ny punkt är en sträcka: hur lång (vändningarna räknas i byns statistik, promVander; steg 9.2.84)
          const f = forra.get(t), nx = Math.floor(t.tx), ny = Math.floor(t.ty);
          if (!f) forra.set(t, { x: nx, y: ny });
          else if (f.x !== nx || f.y !== ny) {
            strackor++; langd += Math.hypot(nx - f.x, ny - f.y);
            forra.set(t, { x: nx, y: ny });
          }
          if ((t.plock ?? 0) > 0) stopp++;
          if (t.kring) maxR = Math.max(maxR, Math.hypot(Math.floor(t.tx) - t.kring.x, Math.floor(t.ty) - t.kring.y));
          if (getMap(s.seed).tiles[tileOf(p.x, p.y)] === T.Vatten || SIM.isWall(s, p.x, p.y)) land = false;
        }
      });
      for (const m of sett.values()) punkter += m.size;
      vander += s.stat?.promVander ?? 0; valda += s.stat?.promStracka ?? 0; // varje sträcka räknas när den väljs; provet ovan ser bara var femte minut
    }
    const r = ACTS.promenad.tur!.r;
    return [
      [`folk tar promenader (${prom})`, prom >= 3],
      [`varje promenad går mellan flera punkter (${(punkter / Math.max(1, prom)).toFixed(1)} i snitt)`, punkter >= 2 * prom],
      [`promenaden stannar aldrig på vägen (steg 10.2.80; ${stopp} steg i ett stopp, ${punkter} punkter)`, stopp === 0 && punkter > 0],
      [`punkterna ligger inom ${r} rutor från platsen man valde (längst ${maxR.toFixed(1)})`, maxR <= r + 2], // en punkt i en vägg eller i vattnet flyttas till rutan bredvid
      ['den som promenerar går aldrig i vattnet eller i en vägg', land],
      ['promenaden svänger inte i bilden (ingen vandra i handlingens rad)', !ACTS.promenad.vandra],
      [`sträckorna är långa (${(langd / Math.max(1, strackor)).toFixed(1)} rutor i snitt, minst 4)`, langd / Math.max(1, strackor) >= 4],
      [`riktningen vänder sällan (${vander} av ${valda} sträckor vänder mer än 120 grader, högst en av fem)`, valda > 3 && vander <= valda / 5],
    ];
  },
};

SCENARIER.varm = {
  text: 'Steg 2.3.4: kroppen kan bli varmare än idealet: av solen på sommaren (inte i skugga under ett träd eller i ett hus), av kläderna när det är milt och av att sitta tätt vid elden. Under idealet är det som förut. Den som är för varm svalnar, tar av sig de varma kläderna (bältet sitter kvar), tar inte på sig nya, lockas till bad, och badet kyler. Tröttare blir hen först när hen är extremt varm (steg 2.10.20)',
  lang: true,
  kor: () => {
    const s = createState(5, START);
    s.kal = nyKalender(s.now, 2); klockan(s, 14); // sommar, mitt på dagen
    for (let d = 0; d < 6 && vaderNu(s).moln > 0.1; d++) s.now += 24 * HOUR; // en klar dag (vädret, steg 2.11.1)
    const g = groundOf(s), p = living(s)[0], temp = temperature(s);
    // en ruta utan träd och en under träd
    const fri = (skog: boolean) => { for (let i = 0; i < g.trees.length; i++) if ((g.trees[i] > 0.5) === skog && getMap(s.seed).tiles[i] !== T.Vatten) return i; return -1; };
    const ute = fri(false), skog = fri(true);
    const satt = (i: number) => { p.x = i % W + 0.5; p.y = Math.floor(i / W) + 0.5; };
    satt(ute); const sol = varmeDelar(s, p, 0, new Map(), temp);
    satt(skog); const skugga = varmeDelar(s, p, 0, new Map(), temp);
    let w = 1; satt(ute); for (let h = 0; h < 3; h++) w = nyVarme(w, sol, 1);
    // under idealet som förut: elden, kylan och milt väder, aldrig över idealet
    const v0 = { ...sol, eld: 0.2, kyla: 0.1, mild: 0 };
    const under = Math.abs(nyVarme(0.5, v0, 1) - 0.6) < 1e-9 && nyVarme(0.95, { ...v0, eld: 1 }, 1) === 1;
    // över idealet svalnar man, aldrig under idealet
    const svalnar = nyVarme(1.5, { ...v0, eld: 0, kyla: 0, hetta: 0 }, 1) < 1.5 && nyVarme(1.05, { ...v0, eld: 0, kyla: 0, hetta: 0 }, 1) === 1;
    // personrutan visar det som räknas (varmeRaknas): vid och över idealet blir hettan, det som kyler och att kroppen svalnar
    // lika mycket som värmen ändras på en timme (kodgenomgången 3.10.25)
    const fall = [sol, { ...sol, mild: 0.5, eld: 0.3 }, { ...v0, kyla: 2, eld: 0.1 }, { ...sol, hetta: 0.4 }];
    const rutan = [1, 1.05, 1.2].every(w0 => fall.every(v => { const r = varmeRaknas(w0, v); return Math.abs(Math.max(0, w0 + v.hetta + r.netto - r.svalnar) - nyVarme(w0, v, 1)) < 1e-9; }));
    // vad man har på sig i värmen prövas i scenariot kladval (steg 12.1.149)
    // en tanke när man är för varm, och tröttare först när man är extremt varm (steg 2.10.20)
    // samma person i en kopia av byn med samma arbete ett slag, men bara för varm: bara den extrema värmen skiljer dem åt
    const lik = cloneState(s), pl = lik.people.find(q => q.id === p.id)!;
    for (const q of [p, pl]) { q.rest = 1; q.task = { act: 'ved', phase: 'do', tx: q.x, ty: q.y, until: s.now + HOUR, carry: 0, why: '', dark: false }; } // dark: det är dag, annars tror steget att dagen blivit natt och väljer om
    p.warm = 1.9; pl.warm = (KROPP.forVarm + KROPP.extremVarm) / 2; step(s, 30); step(lik, 30); // en uppdatering av behoven (TAKTER, steg 10.2.14): värmen sjunker sedan
    const trott = 1 - p.rest > (1 - pl.rest) * 1.5, tanke = p.thoughts.some(t => t.text === 'För varm');
    // badet kyler den som är för varm
    let badVarm = 0, maxVarm = 0;
    for (const seed of [5, 6, 7, 8, 10]) { // 8 och 10 sedan steg 2.10.6, då handarbetet flyttade från elden in i byn och by 7 slutade bada varm
      const b = createState(seed, START); b.kal = nyKalender(b.now, 2); klockan(b, 8);
      setFood(b, 40); setAmount(b, 'ved', 40);
      const sett = new WeakSet<object>();
      kor(b, 2 * 24, b => { for (const q of living(b)) { maxVarm = Math.max(maxVarm, q.warm); const t = q.task; if (t?.act === 'bada' && t.phase === 'do' && !sett.has(t)) { sett.add(t); if (q.warm > 1) badVarm++; } } });
    }
    return [
      [`solen värmer på sommaren (${Math.round(temp)} grader, ${sol.sol.toFixed(2)} i timmen, ${w.toFixed(2)} efter tre timmar)`, sol.sol > 0 && w > 1],
      ['under ett träd värmer inte solen', skugga.sol === 0],
      ['under idealet är det som förut', under],
      ['över idealet svalnar man, men aldrig under idealet', svalnar],
      ['personrutans värme vid och över idealet är det som räknas', rutan],
      ['den som är extremt varm blir tröttare och tänker på det', trott && tanke],
      [`folk blir varmare än idealet på sommaren (som mest ${maxVarm.toFixed(2)}) och badar då (${badVarm} bad)`, maxVarm > 1 && badVarm >= 1],
    ];
  },
};

SCENARIER.kladval = {
  text: 'Klädseln efter värmen (steg 12.1.149): varje plaggs värme vägs mot temperaturen, med skyddet, anseendet och kostnaden för att vara naken. Ingen som har kläder går naken i 14 grader, och i hettan åker de varma plaggen av först, ett i taget, medan de lätta som klär kroppen sitter kvar; när det svalnat tas de på igen',
  kor: () => {
    const s = createState(5, START);
    const tid = (ok: (g: number) => boolean) => { for (let h = 0; h < 24 * 400; h++) { const t = s.now + h * HOUR; if (ok(temperature(s, t))) return t; } return -1; };
    const fjorton = tid(g => g >= 13.5 && g <= 14.5), het = tid(g => g >= 25), sval = tid(g => g <= 8);
    const p = living(s)[0]!;
    for (const t of SIM.tingOf(s)) if (t.bar === p.id) t.bar = undefined;
    const pa = (k: string) => { const t = addTool(s, k, p); t.bar = p.id; t.x = t.y = undefined; return t; };
    const rock = pa('rock_vargskinn'), mossa = pa('mossa_kaninskinn'), byxor = pa('byxor_kaninskinn'), skjorta = pa('skjorta_lintyg'), skor = pa('skor_kaninskinn'), balte = pa('balte_rep');
    const alla = [rock, mossa, byxor, skjorta, skor, balte];
    // 14 grader: allt sitter kvar
    s.now = fjorton; for (let i = 0; i < 6; i++) SIM.stepKlader(s);
    const kvar14 = alla.every(t => t.bar === p.id);
    // hettan: ett plagg i taget, det varmaste först
    s.now = het; const ordning: string[] = [];
    for (let i = 0; i < 8; i++) { const fore = alla.filter(t => t.bar === p.id); SIM.stepKlader(s); for (const t of fore) if (t.bar !== p.id) ordning.push(t.k); }
    const lattKvar = byxor.bar === p.id && skjorta.bar === p.id && skor.bar === p.id && balte.bar === p.id;
    // den som bara har rocken tar inte av den, inte ens i hettan: hellre varm än naken
    const q = living(s)[1]!;
    for (const t of SIM.tingOf(s)) if (t.bar === q.id) t.bar = undefined;
    const qRock = addTool(s, 'rock_kaninskinn', q); qRock.bar = q.id; qRock.x = qRock.y = undefined;
    for (let i = 0; i < 4; i++) SIM.stepKlader(s);
    const rockNaken = qRock.bar === q.id;
    // när det svalnat tas de på igen
    s.now = sval; for (let i = 0; i < 4; i++) SIM.stepKlader(s);
    const paIgen = rock.bar !== undefined && mossa.bar === p.id; // rocken tas av den som vill ha den, p eller någon annan i byn
    // i en by i 14 grader: ingen som har kläder blir naken
    const b = SIM.cloneState(testBy(25)); let b14 = -1;
    for (let h = 0; h < 24 * 400 && b14 < 0; h++) { const t = b.now + h * HOUR; const g = temperature(b, t); if (g >= 13.5 && g <= 14.5) b14 = t; }
    // bara plagg som passar räknas: tiden fram till 14 grader kan vara många år i spelet, och den som vuxit ur barnkläderna lämnar dem (steg 13.2.4)
    const tackt = (o: Person) => new Set(SIM.tingOf(b).filter(t => t.bar === o.id && SIM.kladFor(b, o, t.k)).map(t => SIM.NAKEN_PLATS[SIM.SAKER[t.k]?.klad?.plats ?? ''] ).filter(x => x));
    b.now = b14;
    const fore = new Map(living(b).map(o => [o.id, tackt(o)]));
    for (let i = 0; i < 6; i++) SIM.stepKlader(b);
    const blevNaken = living(b).filter(o => [...fore.get(o.id)!].some(d => !tackt(o).has(d)));
    return [
      ['tiderna finns under ett år (14 grader, hetta och svalt)', fjorton > 0 && het > 0 && sval > 0],
      [`i 14 grader sitter alla plaggen kvar`, kvar14],
      [`i hettan (${Math.round(temperature(s, het))} grader) åker de varma av ett i taget, det varmaste först (${ordning.join(', ') || 'inget'})`, ordning[0] === rock.k && ordning.includes(mossa.k) && ordning.indexOf(rock.k) < ordning.indexOf(mossa.k)],
      ['skjortan, byxorna, skorna och bältet sitter kvar i hettan', lattKvar],
      ['den som bara har en rock behåller den i hettan', rockNaken],
      [`när det svalnat (${Math.round(temperature(s, sval))} grader) tas mössan på igen, och rocken bärs (av ${rock.bar === p.id ? p.name : SIM.byId(s, rock.bar ?? -1)?.name ?? 'ingen'})`, paIgen],
      [`i testbyn i 14 grader blir ingen som har kläder naken (${living(b).length} invånare${blevNaken.length ? `; naken: ${blevNaken.map(o => o.name).join(', ')}` : ''})`, b14 > 0 && !blevNaken.length],
    ];
  },
};

SCENARIER.kladvarme = {
  text: 'Kläderna stannar på (steg 12.1.19): tanken "För varm" och lusten att bada följer kroppens värme, utan någon gräns i grader. I vanlig sommarvärme sitter de lätta plaggen kvar, och vad som tas av väljs efter värmen (scenariot kladval, steg 12.1.149)',
  kor: () => {
    const s = createState(5, START);
    const tid = (ok: (g: number) => boolean) => { for (let h = 0; h < 24 * 400; h++) { const t = s.now + h * HOUR; if (ok(temperature(s, t))) return t; } return -1; };
    const ljum = tid(g => g >= 18 && g <= 20), sommar = tid(g => g >= 22 && g <= 26);
    const p = living(s)[0]!;
    s.now = ljum;
    p.warm = KROPP.forVarm + 0.2; const varmKropp = SIM.forVarm(s, p);
    p.warm = KROPP.forVarm - 0.1; const svalKropp = SIM.forVarm(s, p);
    // de lätta plaggen sitter kvar i vanlig sommarvärme
    for (const t of SIM.tingOf(s)) if (t.bar === p.id) t.bar = undefined;
    const pa = (k: string) => { const t = addTool(s, k, p); t.bar = p.id; t.x = t.y = undefined; return t; };
    const latta = [pa('skjorta_lintyg'), pa('byxor_kaninskinn'), pa('skor_kaninskinn')];
    s.now = sommar; for (let i = 0; i < 6; i++) SIM.stepKlader(s);
    const kvar = latta.every(t => t.bar === p.id);
    return [
      ['tiderna finns under ett år (18–20 grader och 22–26 grader)', ljum > 0 && sommar > 0],
      [`i ${Math.round(temperature(s, ljum))} grader är den vars kropp är varm för varm (${varmKropp}), den vars kropp är sval inte (${svalKropp})`, varmKropp && !svalKropp],
      [`i ${Math.round(temperature(s, sommar))} grader sitter skjortan, byxorna och skorna kvar`, kvar],
    ];
  },
};

SCENARIER.skugga = {
  lang: true,
  text: 'Steg 2.3.13, 2.10.20 och 13.8.1: den som är extremt varm i solen söker sig till skuggan under ett träd, ett hus eller vattnet och svalkar sig där, det som kyler mest de närmaste timmarna, så som den som fryser söker sig till elden. Den som bara är för varm arbetar som vanligt. Står hen redan i skugga stannar hen där. I skuggan värmer solen inte, så kroppen svalnar. Den som vilar eller gör handarbete när hen är för varm gör det i skuggan nära elden',
  kor: () => {
    const s = createState(5, START);
    s.kal = nyKalender(s.now, 2); klockan(s, 14); // sommar, mitt på dagen
    const g = groundOf(s), p = living(s)[0], temp = temperature(s), m = getMap(s.seed);
    const fri = (skog: boolean) => { for (let i = 0; i < g.trees.length; i++) if ((g.trees[i] > KROPP.skugga) === skog && m.tiles[i] !== T.Vatten && (skog || g.trees.some((t, j) => t > KROPP.skugga && Math.hypot(j % W - i % W, Math.floor(j / W) - Math.floor(i / W)) < 6))) return i; return -1; };
    const satt = (i: number) => { p.x = i % W + 0.5; p.y = Math.floor(i / W) + 0.5; };
    const fyll = () => { p.rest = 1; p.toa = 1; p.torst = 1; p.hunger = 1; p.social = 1; };
    // för varm men inte extremt: arbetar som vanligt trots värmen (steg 2.10.20)
    satt(fri(false)); fyll(); p.warm = 1.6; chooseTask(s, p);
    const arbetar = p.task!.act !== 'svalka';
    // extremt varm i solen: söker skugga
    satt(fri(false)); fyll(); p.warm = 1.9; chooseTask(s, p);
    const t = p.task!, valde = t.act === 'svalka' || t.act === 'bada', iSkuggan = t.act === 'bada' || iSkugga(s, t.tx, t.ty), avst = t.act === 'bada' ? 0 : Math.hypot(t.tx - p.x, t.ty - p.y), valtSatt = t.act;
    // framme i skuggan värmer solen inte, och kroppen svalnar
    const w0 = p.warm; for (let i = 0; i < 40 && !((p.task?.act === 'svalka' || p.task?.act === 'bada') && p.task.phase === 'do'); i++) step(s, 15); step(s, 60); // framme, och en minut där
    const framme = valtSatt === 'bada' || p.task?.act === 'svalka' && iSkugga(s, p.x, p.y), sol = valtSatt === 'bada' ? 0 : varmeDelar(s, p, 0, new Map(), temperature(s)).sol, svalnar = p.warm < w0;
    // står redan i skugga: stannar där
    satt(fri(true)); fyll(); p.warm = 1.9; chooseTask(s, p);
    const stannar = p.task!.act === 'bada' || p.task!.act === 'svalka' && Math.hypot(p.task!.tx - p.x, p.task!.ty - p.y) < 1;
    // inte för varm: ingen svalka
    satt(fri(false)); fyll(); p.warm = 1; chooseTask(s, p);
    const inte = p.task!.act !== 'svalka';
    // vila och handarbete görs i skuggan nära elden eller byn när man är för varm
    p.warm = 1.6; const vs = spotFor(s, 'vila', p), hs = spotFor(s, 'hantverk', p), f = m.fire;
    const vilaSkugga = iSkugga(s, vs.x, vs.y) && iSkugga(s, hs.x, hs.y) && Math.hypot(hs.x - f.x, hs.y - f.y) <= 11;
    // på kvällen, när solen inte värmer, söker man ingen skugga
    klockan(s, 23); satt(fri(false)); fyll(); p.warm = 1.9; chooseTask(s, p);
    const kvall = p.task!.act !== 'svalka';
    // en by på sommaren: folk svalkar sig sällan, och då i skuggan
    let svalka = 0, iSol = 0, varmTim = 0;
    for (const seed of [5, 6, 7, 8, 9, 10]) {
      const b = createState(seed, START); b.kal = nyKalender(b.now, 2); klockan(b, 8);
      setFood(b, 40); setAmount(b, 'ved', 40);
      const sett = new WeakSet<object>();
      kor(b, 2 * 24, b => { for (const q of living(b)) { if (q.warm > KROPP.forVarm) varmTim += 1 / STEG_TIM; const k = q.task; if (k?.act === 'svalka' && k.phase === 'do' && !sett.has(k)) { sett.add(k); svalka++; if (!iSkugga(b, q.x, q.y)) iSol++; } } });
    }
    return [
      ['den som är för varm men inte extremt varm arbetar trots värmen', arbetar],
      [`den som är extremt varm i solen (${Math.round(temp)} grader) söker skugga eller vatten (${valtSatt})`, valde],
      [`skuggan ligger nära (${avst.toFixed(1)} rutor) under ett träd eller i ett hus`, iSkuggan && avst <= 10.5],
      ['i skuggan eller vattnet värmer solen inte, och kroppen svalnar', framme && sol === 0 && svalnar],
      ['den som redan står i skugga stannar där, om hen inte går och badar', stannar],
      ['den som inte är för varm söker ingen skugga', inte],
      ['den som är för varm vilar och gör handarbete i skuggan nära elden', vilaSkugga],
      ['när solen inte värmer söker man ingen skugga', kvall],
      [`på sommaren svalkar sig folk sällan (${svalka} gånger på ${Math.round(varmTim)} timmar som för varm, högst en gång per tre timmar), och då i skuggan (${iSol} i solen)`, iSol === 0 && svalka * 3 < Math.max(3, varmTim)],
    ];
  },
};

SCENARIER.torst = {
  lang: true,
  text: 'Steg 2.4.1–2.4.2: törsten är ett eget behov. Den växer fortare för den som är för varm eller arbetar tungt, och långsammare i sömnen. Den törstige går och dricker vid vattnet (bär inte hem det) och undviker vatten hen tror är smutsigt; när isen ligger smälter man snö vid elden, och utan eld hugger man upp ett hål i isen. Smutsigt vatten kan ge ont i magen, man lär sig var vattnet är rent och berättar det för andra. Utan vatten tär törsten på hälsan',
  kor: () => {
    const s = createState(5, START);
    s.kal = nyKalender(s.now, 2); klockan(s, 10); // sommar
    const p = living(s)[0], sh = shoreOf(s.seed);
    const fyll = () => Object.assign(p, { rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: 1, task: undefined });
    // takten: vaken, för varm, tungt arbete och sömn
    fyll(); const bas = torstDelar(p).takt;
    p.warm = 1.6; const varm = torstDelar(p).takt; p.warm = 1;
    p.task = { act: 'ved', phase: 'do', tx: p.x, ty: p.y, until: s.now + HOUR, carry: 0, why: '' }; const tungt = torstDelar(p).takt;
    p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + HOUR, carry: 0, why: '' }; const somn = torstDelar(p).takt;
    // törstig: går till stranden och dricker
    fyll(); p.torst = 0.3; chooseTask(s, p);
    const t = p.task!, valde = t.act === 'dricka', vidVatten = sh[tileOf(t.tx, t.ty)] === 1;
    const fore = drickPlats(s, p)!;
    kor(s, 1);
    const torstNu = p.torst, drack = torstNu > 0.7 && (s.stat?.drack ?? 0) >= 1, lard = p.lardomar?.find(l => l.k === 'vatten');
    // tror hen att vattnet där är smutsigt väljer hen ett annat ställe
    p.lardomar = [{ k: 'vatten', a: areaOf(fore.x, fore.y), v: 1, c: 1, t: s.now, led: 0 }];
    const efter = drickPlats(s, p)!, undviker = areaOf(efter.x, efter.y) !== areaOf(fore.x, fore.y);
    // utan vatten tär törsten på hälsan, och då läker man inte
    fyll(); p.torst = 0; const tar = halsaLage(p, s.now) === 'torst';
    // istiden: snö smälts vid elden, och utan eld hugger man upp isen
    const is = createState(6, START); is.kal = nyKalender(is.now, 0); klockan(is, 10); tandEld(is); is.is = { vatten: 0, cm: 3 }; // tunn is: den går att hugga upp med händerna (steg 2.11.3)
    const q = living(is)[0];
    // utan en ledig lerkruka smälts ingen snö (steg 10.2.50)
    Object.assign(q, { rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: 0.3, task: undefined }); chooseTask(is, q);
    const utanKruka = q.task!.act !== 'smalta';
    // med en lerkruka: snön läggs i krukan vid elden, smälter medan man väntar, och den törstige dricker; resten blir kvar i krukan
    const kruka = addTool(is, 'lerkruka_mellan', q); kruka.hos = undefined;
    Object.assign(q, { torst: 0.3, task: undefined }); chooseTask(is, q);
    const sno = q.task!.act === 'smalta';
    let snoIKruka = false;
    for (let k = 0; k < STEG_TIM * 2 && q.task?.act === 'smalta'; k++) { step(is, 300); if (kruka.inne?.v === 'sno') snoIKruka = true; }
    const snoDrack = q.torst > 0.9 && (is.stat?.['smalt sno'] ?? 0) >= 1, kvarN = kruka.inne?.v === 'vatten' ? kruka.inne.n : 0, kvar = kvarN >= 1;
    Object.assign(q, { torst: 0.3, task: undefined }); kruka.inne = undefined; // (vattnet i krukan är en dryck hemma)
    is.fire.lit = false; q.task = undefined; q.warm = 1;
    { const sp = SIM.drickPlats(is, q); if (sp) { q.x = sp.x; q.y = sp.y; } } // vid vattnet: långt bort äter man hellre snö (steg 9.6.18)
    chooseTask(is, q);
    const isen = q.task!.act === 'dricka' && /isen/.test(q.task!.why ?? '');
    // den som håller på att stilla ett behov dras inte med när någon samlar till en match; de andra får frågan
    const fragade = (behov: boolean) => {
      let n = 0;
      for (let fro = 1; fro <= 6; fro++) {
        const m = createState(fro, START); m.kal = nyKalender(m.now, 2); klockan(m, 10); setFood(m, 200); setAmount(m, 'ved', 100);
        const [ropar, ...andra] = living(m).filter(x => ageOf(x, m.now) >= 18);
        for (const x of andra) {
          Object.assign(x, { x: ropar.x, y: ropar.y, rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: behov ? 0.3 : 1, task: undefined });
          if (behov) chooseTask(m, x); else x.task = { act: 'promenad', phase: 'do', tx: x.x, ty: x.y, until: m.now + HOUR, carry: 0, why: '' };
        }
        SIM.sportVal(m, ropar); n += m.sport?.lista?.length ?? 0;
      }
      return n;
    };
    const medBehov = fragade(true), utanBehov = fragade(false);
    // två dygn (två år i spelet) i tre byar: alla dricker, ingen törstar ihjäl, och lärdomarna om vattnet sprids
    let drickor = 0, magont = 0, dog = 0, hort = 0, maxTorstiga = 0;
    for (const seed of [5, 6, 7, 8]) {
      const b = createState(seed, START); setFood(b, 60); setAmount(b, 'ved', 40);
      kor(b, 48, b => { maxTorstiga = Math.max(maxTorstiga, living(b).filter(x => x.torst <= 0).length); });
      drickor += (b.stat?.drack as number ?? 0) + (b.stat?.['smalt sno'] as number ?? 0); magont += b.stat?.['magont av vatten'] as number ?? 0; dog += b.stat?.['dog av törst'] as number ?? 0;
      hort += living(b).flatMap(x => x.lardomar ?? []).filter(l => l.k === 'vatten' && l.src !== undefined).length;
    }
    return [
      [`törsten växer ${bas.toFixed(3)} i timmen, ${varm.toFixed(3)} för den som är för varm, ${tungt.toFixed(3)} i tungt arbete och ${somn.toFixed(3)} i sömnen`, varm > bas && tungt > bas && somn < bas],
      [`den törstige går och dricker (${t.act}) vid vattnet`, valde && vidVatten],
      [`framme dricker hen (törsten ${torstNu.toFixed(2)}) och lär sig hur vattnet är där (${lard ? describe(s, lard).what : 'ingen lärdom'})`, drack && !!lard],
      ['den som tror att vattnet är smutsigt dricker någon annanstans', undviker],
      ['utan vatten tär törsten på hälsan', tar],
      ['i istiden smälts snö vid elden, i en lerkruka', sno && utanKruka],
      [`snön ligger i krukan vid elden medan den smälter, den törstige dricker och vatten blir kvar i krukan (snö i krukan ${snoIKruka}, drack ${snoDrack}, kvar ${kvarN})`, snoIKruka && snoDrack && kvar],
      ['i istiden utan eld hugger man upp isen och dricker', isen],
      [`när någon samlar till en match följer ${utanBehov} av dem som går omkring med, och ${medBehov} av dem som är på väg att dricka`, medBehov === 0 && utanBehov > 0],
      [`på två dygn i fyra byar: ${drickor} gånger drack man, ${magont} fick ont i magen, ${hort} lärdomar om vattnet hade man hört av andra, ${dog} törstade ihjäl (som mest ${maxTorstiga} uttorkade samtidigt)`, drickor > 50 && dog === 0 && hort > 0],
    ];
  },
};

SCENARIER.is = {
  lang: true,
  text: 'Steg 2.11.3: sjön har en egen temperatur som följer luftens långsamt. Isen lägger sig när vattnet kyls under noll, växer i kylan och smälter på våren. Den som fiskar eller dricker hugger först upp ett hål: tunn is med händerna, tjockare med en sten, och yxan, spjutet och spaden tar sig genom all is (tills isborren kommer). Fisket genom hålet är pimpling, och genom ett hål som redan är öppet fiskar man direkt, också när isen är för tjock för det man har',
  kor: () => {
    // 36 dygn (36 år i spelet, drygt fem veckor i verkligheten) från våren, timme för timme: isen i varje tidsålder
    const s = createState(5, START), t0 = s.now;
    let cmIstid = -1, maxCm = 0, varStart = -1, cmVar = -1, varmSommar = 0, forstIs = -1;
    for (let h = 0; h < 36 * 24; h++) {
      s.now = t0 + h * HOUR; stepVader(s); stepIs(s);
      const ai = ageIndex(s), cm = isCm(s);
      if (forstIs < 0 && cm > 0) forstIs = ai;
      if (cmIstid < 0 && iIstiden(ai)) cmIstid = cm;
      if (iIstiden(ai)) maxCm = Math.max(maxCm, cm);
      if (ai === 2) varmSommar = Math.max(varmSommar, vattenGrader(s));
      if (cmIstid >= 0 && !iIstiden(ai) && varStart < 0) varStart = h;
      if (varStart >= 0 && h === varStart + 24) cmVar = cm; // ett dygn in i våren
    }
    // hålet: vad man har avgör hur tjock is man tar sig igenom och hur länge det tar
    const b = createState(6, START); b.kal = nyKalender(b.now, 0); klockan(b, 10);
    const p = living(b)[0];
    setAmount(b, 'sten', 0); for (const k of ['yxa', 'fiskespjut', 'flintspjut', 'benspade']) setAmount(b, k, 0); tidyTools(b);
    const med = (cm: number) => { b.is = { vatten: 0, cm }; return halVal(b, p)?.id ?? 'inget'; };
    const tunn = med(3), mellan = med(10), tjock = med(25);
    Object.assign(p, { rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: 0.3, task: undefined });
    b.fire.lit = false; b.is = { vatten: 0, cm: 25 };
    const ingetVatten = drickVal(b, p) === undefined;
    setAmount(b, 'sten', 1); const sten = med(10);
    setAmount(b, 'yxa', 1); tidyTools(b); const yxa = med(25), minYxa = halMin(b, p, p.x, p.y);
    b.is = { vatten: 0, cm: 25 }; const dryck = drickVal(b, p), yxDryck = !!dryck && /hål i isen med yxan/.test(dryck.why);
    setAmount(b, 'yxa', 0); setAmount(b, 'fiskespjut', 1); tidyTools(b); const spjut = med(40);
    // två dygn (två år i spelet) i istiden med is på sjön: man pimplar
    let pimplade = 0, fiskade = 0;
    for (const seed of [5, 6, 7, 8, 9, 10]) {
      const v = createState(seed, START); v.kal = nyKalender(v.now, 0); klockan(v, 8); tandEld(v); setFood(v, 10);
      v.is = { vatten: 0, cm: 15 };
      for (const q of living(v)) q.tek = { ...(q.tek ?? {}), fiskespjut: 1 };
      setAmount(v, 'fiskespjut', 2); tidyTools(v);
      kor(v, 48);
      pimplade += (v.stat?.pimplade as number ?? 0); fiskade += (v.stat?.fiskade as number ?? 0) + (v.stat?.fisk as number ?? 0);
    }
    // det tinar och hålet någon högg står öppet: den som kommer dit fiskar genom det, och vänder inte för att inget finns att hugga
    const vidHal = (cm: number, hal: boolean) => {
      const o = createState(6, START); o.kal = nyKalender(o.now, 0); klockan(o, 10); o.is = { vatten: 0, cm };
      for (const k of ['yxa', 'fiskespjut', 'flintspjut', 'benspade', 'isborr']) setAmount(o, k, 0); tidyTools(o);
      const f = living(o).find(q => ageOf(q, o.now) >= SIM.ALDER.vuxen)!, pl = SIM.spotFor(o, 'fiske', f);
      if (hal) o.is.vakar = [{ x: pl.x, y: pl.y, cm: 0 }]; Object.assign(f, { rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: 1, x: pl.x, y: pl.y });
      const tur = f.task = { act: 'fiske', phase: 'do', tx: pl.x, ty: pl.y, until: o.now + HOUR, carry: 0, why: '', dark: !isLight(o.now) } as SIM.Task;
      for (let i = 0; i < 120 && f.task === tur; i++) { for (const v of o.is!.vakar ?? []) v.cm = 0; step(o, 1); } // hålet hålls öppet, som när det tinar
      return f.task === tur && tur.until > o.now && tur.hal === 0;
    };
    const oppen = vidHal(14, true), tjockt = vidHal(60, true), inget = vidHal(60, false);
    // steg 16.3.649: någon med isborr hugger upp ett hål i 60 cm is för att dricka, och borren försvinner. Kvar finns metspön, som inte tar
    // sig genom isen, och förrådet är tomt på mat: vad väljer de vuxna, var, varför och vad står i loggen när den första pimplar?
    const tomBy = (hal: boolean, borrKvar = false) => {
      const o = createState(6, START); o.kal = nyKalender(o.now, 0); klockan(o, 10); o.is = { vatten: 0, cm: 60 }; setFood(o, 0);
      for (const k of ['yxa', 'fiskespjut', 'flintspjut', 'benspade', 'isborr']) setAmount(o, k, 0); setAmount(o, 'metspo', 4); tidyTools(o);
      const vuxna = living(o).filter(q => ageOf(q, o.now) >= SIM.ALDER.vuxen), d = vuxna[0], matt = (q: Person) => Object.assign(q, { rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: 1 });
      vuxna.forEach(matt);
      if (hal || borrKvar) SIM.addTool(o, 'isborr', d);
      if (hal) {
        d.torst = 0.2; const v = drickVal(o, d)!; d.x = v.spot.x; d.y = v.spot.y;
        d.task = { act: v.act, phase: 'go', tx: v.spot.x, ty: v.spot.y, until: o.now + HOUR, carry: 0, why: v.why, dark: !isLight(o.now) } as SIM.Task;
        for (let i = 0; i < 1200 && d.torst < 0.9; i++) step(o, 1);
        o.ting = SIM.tingOf(o).filter(x => x.k !== 'isborr'); tidyTools(o); SIM.touch(o); vuxna.forEach(matt);
      }
      const oppna = () => { for (const v of o.is!.vakar ?? []) v.cm = 0; }, vakar = o.is.vakar?.length ?? 0;
      let n = 0, vid = 0, forst: Person | undefined;
      const skal = new Set<string>();
      for (let i = 0; i < 25; i++) for (const q of vuxna) {
        oppna(); valjIProvet(o, q);
        if (q.task!.act !== 'fiske') continue;
        n++; forst = q; skal.add(/Hugger upp ett hål/.test(q.task!.why!) ? 'hugger' : /öppet hål/.test(q.task!.why!) ? 'öppet' : 'inget');
        if (SIM.isCmVid(o, q.task!.tx, q.task!.ty) <= 0) vid++;
      }
      let rad = '';
      if (forst) {
        for (let i = 0; i < 50 && forst.task?.act !== 'fiske'; i++) valjIProvet(o, forst);
        for (let i = 0; i < 1800 && !rad; i++) { oppna(); step(o, 1); rad = o.log.find(l => /byns första fiske genom isen/.test(l.text))?.text ?? ''; }
      }
      return { vakar, n, vid, skal: [...skal].join(', '), rad };
    };
    const oppetHal = tomBy(true), utanHal = tomBy(false), medBorr = tomBy(false, true);
    return [
      [`isen lägger sig i slutet av hösten (tidsålder ${forstIs}) och är ${cmIstid.toFixed(0)} cm när istiden börjar`, forstIs === 3 && cmIstid > 5 && cmIstid < 25],
      [`isen blir som tjockast ${maxCm.toFixed(0)} cm`, maxCm > 25 && maxCm < 60],
      [`isen har gått upp ett dygn in i våren (${cmVar.toFixed(0)} cm kvar), och sjön blir ${varmSommar.toFixed(0)} grader på sommaren`, cmVar === 0 && varmSommar > 8],
      [`tunn is huggs upp med ${tunn}, 10 cm går inte utan något (${mellan}), men med en sten (${sten})`, tunn === 'hand' && mellan === 'inget' && sten === 'sten'],
      [`tjock is går inte med händerna (${tjock}), och då får den som är törstig inget vatten utan eld`, tjock === 'inget' && ingetVatten],
      [`yxan tar sig genom 25 cm (${yxa}, ${minYxa.toFixed(1)} minuter) och den törstige dricker genom hålet`, yxa === 'yxa' && minYxa > 0 && yxDryck],
      [`spjutet tar sig inte genom 40 cm, bara isborren gör det (${spjut}; steg 12.2.11)`, spjut === 'inget'],
      [`på två dygn i istiden i sex byar högg man upp hål i isen och pimplade (${pimplade} gånger; sex byar, eftersom tre bara gav ett par gånger och slumpen avgjorde)`, pimplade >= 4],
      [`den som kommer till ett öppet hål fiskar genom det, hur tjock isen än är runt omkring (14 cm: ${oppen}, 60 cm: ${tjockt}), men inte genom 60 cm utan hål och redskap (${inget})`, oppen && tjockt && !inget],
      [`med bara metspön i 60 cm is väljs fisket när någon huggit upp ett hål för att dricka (${oppetHal.n} val, ${oppetHal.vid} av dem vid hålet, ${oppetHal.vakar} vak), och aldrig utan hål (${utanHal.n})`, oppetHal.vakar === 1 && oppetHal.n > 0 && oppetHal.vid === oppetHal.n && utanHal.n === 0],
      [`skälet säger att man hugger bara när man hugger (vid hålet: ${oppetHal.skal}; med isborr utan hål: ${medBorr.skal}, ${medBorr.n} val)`, oppetHal.skal === 'öppet' && medBorr.skal === 'hugger'],
      [`byns första fiske genom isen står i loggen också när hålet höggs för att dricka (${oppetHal.rad})`, /pimplade genom ett öppet hål/.test(oppetHal.rad)],
    ];
  },
};

SCENARIER.kropp = {
  lang: true,
  text: 'Steg 2.5.1: kroppen har tio delar. Olyckor i farliga arbeten (jakt, trädfällning, huggning, slakt, rensning, flintslagning) ger skador i en del. Ett sår blöder tills det levrat sig, och ett mycket svårt sår kan förblöda; blodet kommer tillbaka. Skadade ben går långsammare och skadade händer arbetar långsammare. Skadorna läker, och hälsan som visas är en sammanfattning av kroppen',
  kor: () => {
    const s = createState(5, START);
    klockan(s, 10);
    const p = living(s)[0], MIN60 = 60;
    const fyll = () => Object.assign(p, { rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: 1, blod: 1, skador: undefined, task: undefined });
    const timmar = (h: number) => { for (let i = 0; i < h * 60; i++) { const d = halsaSteg(s, p, MIN60); if (d) return d; } return undefined; };
    // en olycka under jakten ger en skada
    fyll(); p.task = { act: 'jakt', phase: 'do', tx: p.x, ty: p.y, until: s.now + 1000 * HOUR, carry: 0, why: '' };
    for (let i = 0; i < 2000 && !(s.stat?.skador); i++) halsaSteg(s, p, MIN60 * 30);
    const olycka = (s.stat?.skador ?? 0) >= 1;
    // ett lätt skärsår blöder en stund och levrar sig; ett mycket svårt kan förblöda
    fyll(); p.task = undefined; skada(s, p, 'handH', 'skarsar', 0.25, 'olycka', ''); p.skador![0]!.ren = s.now + HALSA.renTim * HOUR; // sköljt, så att det inte blir infekterat (det prövas i infektion); ett lätt, medelstort sår (ett litet sår är under HALSA.vardFel, 0,15) levrar sig långsamt av sig själv (steg 9.5.14)
    const blodNy = blodning(p), dogLatt = timmar(4), blodLatt = p.blod, levrat = blodning(p) === 0;
    const hFore = halsa(p);
    const laktTid = (() => { for (let h = 1; h <= 24; h++) { timmar(1); if (!p.skador) return h; } return 99; })();
    const blodTillbaka = p.blod;
    fyll(); skada(s, p, 'benV', 'skarsar', 1, 'olycka', '');
    const dogSvart = timmar(4);
    // skadade ben går långsammare, skadade händer arbetar långsammare
    fyll(); const fart0 = rorlighet(p), arb0 = workRate(s, p, 'samla');
    p.task = { act: 'slakta', phase: 'do', tx: p.x, ty: p.y, until: s.now + HOUR, carry: 0, why: '' };
    skada(s, p, 'benV', 'benbrott', 1, 'olycka', ''); skada(s, p, 'handH', 'skarsar', 0.8, 'olycka', '');
    const fart1 = rorlighet(p), arb1 = workRate(s, p, 'samla'), avbrot = p.task === undefined, halsa1 = halsa(p);
    // varje farligt arbete ger sina skador i sina delar
    const fel: string[] = [];
    for (const [act, o] of Object.entries(OLYCKOR)) {
      if (o!.bistick || o!.riskAv) continue; // bisticken prövas i scenariot bistick, och det som beror på något runt omkring (sparken) i olyckor
      fyll(); s.stat = {}; p.task = { act: act as Act, phase: 'do', tx: p.x, ty: p.y, until: s.now + 1000 * HOUR, carry: 0, why: '' };
      for (let i = 0; i < 2000 && !s.stat.skador; i++) halsaSteg(s, p, MIN60 * 30);
      const w = p.skador?.[0];
      if (!s.stat.skador || (w && (!o!.typer.includes(w.k) || !o!.delar.includes(w.d)))) fel.push(act);
    }
    // en by i tio dygn (tio år i spelet, knappt en och en halv vecka i verkligheten): olyckor händer
    // olyckorna är sällsynta (ett par på tio dygn), så kontrollen gäller att byn gör farligt arbete där risken räknas, och att
    // skadorna inte blir många fler än risken säger
    // två byar (steg 4.5.6.1): en enda by gör ibland för lite farligt arbete för att risken ska märkas
    // sedan förråden fylls till taket och det blir fritid när allt är fullt (steg 6.2.15) är det farliga arbetet så litet att
    // risken för två byar är under en olycka (ca 0,3); det som prövas är att risken räknas och att skadorna inte blir för många
    let vantat = 0, skador = 0, blod = 0;
    for (const seed of [1, 2]) {
      const b = createState(seed, START);
      kor(b, 240, v => { for (const q of living(v)) { const t = q.task, o = t?.phase === 'do' ? SIM.arbetsOlycka(v, q, t.act) : undefined; if (!o) continue; const pd = ACTS[t!.act], sk = pd.arbete ?? (pd.hantverk ? 'hantverk' : undefined); vantat += o.risk * (1 - (sk ? q.skill[sk] : 0) / HALSA.skicklig) * BEAT / 3600; } });
      skador += b.stat?.olyckor as number ?? 0; blod += b.stat?.['dog av blodförlust'] as number ?? 0;
    }
    return [
      ['en olycka under jakten ger en skada', olycka],
      [`ett lätt skärsår blöder (${blodNy.toFixed(2)} i timmen), levrar sig och tar ${Math.round((1 - blodLatt) * 100)} % av blodet`, blodNy > 0 && !dogLatt && levrat && blodLatt < 1 && blodLatt > 0.6],
      [`skadan sänker hälsan som visas (${hFore.toFixed(2)})`, hFore < 1],
      [`det läker på ${laktTid} timmar, och blodet kommer tillbaka (${blodTillbaka.toFixed(2)})`, laktTid <= 13 && blodTillbaka > blodLatt],
      [`ett mycket svårt skärsår kan förblöda (${dogSvart ?? 'överlevde'})`, dogSvart === 'blod'],
      [`ett brutet ben går långsammare (${fart0.toFixed(2)} → ${fart1.toFixed(2)}), och ett skärsår i handen arbetar långsammare (${(arb1 / arb0).toFixed(2)} av farten)`, fart1 < fart0 && arb1 < arb0],
      [`en svår skada avbryter arbetet, och hälsan blir ${halsa1.toFixed(2)}`, avbrot && halsa1 < KROPP.svag + 0.2],
      [`olyckorna i ${Object.keys(OLYCKOR).filter(k => !OLYCKOR[k as Act]!.bistick && !OLYCKOR[k as Act]!.riskAv).join(', ')} ger sina skador i sina delar${fel.length ? ` (fel: ${fel.join(', ')})` : ''}`, !fel.length],
      [`på tio dygn i två byar: ${skador} olyckor (risken säger ${vantat.toFixed(1)}), ${blod} förblödde`, vantat > 0 && skador <= 3 * vantat + 3],
    ];
  },
};

SCENARIER.olyckor = {
  text: 'Fler olyckor (steg 12.1.141): sparken av ett stort tamdjur, fallet från vagnen, brännskadan vid smedjan och isen som brister (och kan dränka)',
  kor: () => {
    const { OLYCKOR_LAGE, HALSA, nyttTamdjur, halsaSteg, cloneState: klona } = SIM;
    const bas = createState(5, START), MIN60 = 60;
    const prov = (forbered: (s: SIM.State, p: Person) => void, timmar = 2000) => {
      const s = klona(bas), p = living(s).find(q => ageOf(q, s.now) >= 18)!;
      p.skador = undefined; s.stat = {}; forbered(s, p);
      let n = 0;
      for (; n < timmar && !s.stat.olyckor && p.died === undefined; n++) halsaSteg(s, p, MIN60 * 60);
      return { s, p, n, w: (p.skador as SIM.Skada[] | undefined)?.[0] };
    };
    const task = (act: Act, ref?: number): Task => ({ act, phase: 'do', tx: 0, ty: 0, until: Infinity, carry: 0, why: '', ...(ref !== undefined ? { ref } : {}) });
    // sparken: kon sparkar, hunden inte; den skicklige blir sparkad mer sällan
    const ko = prov((s, p) => { const d = nyttTamdjur(s, 'ko', p.x, p.y); p.task = task('mjolka', d.id); });
    const hund = prov((s, p) => { const d = nyttTamdjur(s, 'hund', p.x, p.y); p.task = task('mata', d.id); }, 300);
    const risk = (sk: number) => { const s = klona(bas), p = living(s).find(q => ageOf(q, s.now) >= 18)!; const d = nyttTamdjur(s, 'ko', p.x, p.y); p.task = task('valla', d.id); p.skill.skotsel = sk; return OLYCKOR.valla!.riskAv!(s, p) * OLYCKOR.valla!.risk * (1 - sk / HALSA.skicklig); };
    // smedjan
    const smed = prov((s, p) => { const at = SIM.vidStation(medBank(s, 'smedja')); p.x = at.x; p.y = at.y; p.task = task('smida'); }); // vid städet: olyckan står på stationen (steg 16.3.164)
    // vagnen: läget räknar bara den som är på väg med en vagn
    const vagnLage = (med: boolean, fas: 'go' | 'do' = 'go') => { const s = klona(bas), p = living(s)[0]!; p.task = { ...task('bara'), phase: fas }; if (med) p.task.ting = [SIM.addTool(s, 'vagn', p).id]; return OLYCKOR_LAGE.vagn!.lage!(s, p); };
    // isen: tunn is på en vattenruta, tjock is och öppet vatten ger ingen risk
    const pVatten = (s: SIM.State, p: Person) => { const i = SIM.vattenNu(s).findIndex(x => x === T.Vatten); p.x = i % W + 0.5; p.y = Math.floor(i / W) + 0.5; };
    const isLage = (cm: number) => { const s = klona(bas), p = living(s)[0]!; pVatten(s, p); s.is = { vatten: 0, cm }; return OLYCKOR_LAGE.genomIsen!.lage!(s, p); };
    const is = prov((s, p) => { pVatten(s, p); s.is = { vatten: 0, cm: 2 }; p.task = task('fiske'); });
    // samma by och samma person timme för timme: den som överlevt torkar upp och går ut på isen igen, tills någon drunknar
    let drunknade = 0, ggr = 0;
    { const s = klona(bas), p = living(s).find(q => ageOf(q, s.now) >= 18)!; pVatten(s, p); s.is = { vatten: 0, cm: 1 }; p.task = task('fiske');
      for (let h = 0; h < 20000 && !drunknade; h++) { const d = halsaSteg(s, p, 3600); if (d === 'drunkning') drunknade++; if (p.skador) { ggr++; p.skador = undefined; } } }
    return [
      [`kon sparkar den som mjölkar (efter ${ko.n} timmar: ${ko.w ? `${ko.w.k} i ${ko.w.d}` : 'ingen'})`, !!ko.w && OLYCKOR.mjolka!.typer.includes(ko.w.k)],
      [`hunden sparkar inte (${hund.w ? hund.w.k : 'ingen skada'} på ${hund.n} timmar)`, !hund.w],
      [`djurskötseln sänker risken (${risk(0).toFixed(4)} → ${risk(20).toFixed(4)} i timmen)`, risk(20) < risk(0)],
      [`smeden får en brännskada (efter ${smed.n} timmar: ${smed.w?.k ?? 'ingen'})`, smed.w?.k === 'brannskada'],
      [`den som är på väg med en vagn kan falla av (${vagnLage(true)}), men inte utan vagn (${vagnLage(false)}) eller när vagnen står still (${vagnLage(true, 'do')})`, vagnLage(true) > 0 && vagnLage(false) === 0 && vagnLage(true, 'do') === 0],
      [`tunn is bär sämre än tjock (2 cm: ${isLage(2).toFixed(2)}, 20 cm: ${isLage(20)}, öppet vatten: ${isLage(0)})`, isLage(2) > isLage(8) && isLage(20) === 0 && isLage(0) === 0],
      [`den som fiskar på tunn is går igenom den (efter ${is.n} timmar: ${is.w?.k ?? (is.p.died !== undefined ? is.p.cause : 'inget')})`, is.w?.k === 'kalltvatten' || is.p.cause === SIM.DODSORSAKER.drunkning.text],
      [`ibland drunknar den som gått genom isen (${drunknade ? `efter ${ggr} gånger genom isen` : `ingen på ${ggr} gånger`})`, drunknade > 0],
    ];
  },
};
SCENARIER.vattensack = {
  text: 'Steg 2.10.1: vattensäcken sys av skinn vid slöjdbänken med bensylen. Med den hämtar en vuxen vatten åt den som inte kan gå och ligger hemma. Inget vatten kommer ur tomma luften (steg 10.2.35): utan säck bär en vuxen vatten i händerna, och den som ligger väntar också när törsten blir farlig',
  kor: () => {
    const s = createState(5, START);
    klockan(s, 10); rikBy(s);
    const [p, q, r] = treVuxna(s, 1);
    const c = bynsMitt(s);
    const fyll = (x: Person, dx: number) => Object.assign(x, { rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: 1, blod: 1, skador: undefined, task: undefined, x: c.x + 0.5 + dx, y: c.y + 2.5 });
    fyll(p, 0); fyll(q, 1); fyll(r, 2); r.x = c.x + 40;
    skada(s, p, 'benH', 'benbrott', 0.9, 'olycka', ''); for (const w of p.skador!) { w.b = 0; if (w.k === 'benbrott') { w.satt = 1; w.spala = 1; } } // också såret i ett öppet brott, och benet är redan satt och spjälat (steg 9.5.27–9.5.28)
    const kanInte = !kanGa(p) && hemma(s, p);
    // utan säck: hen väntar, och en annan bär vatten i händerna
    p.torst = 0.3; chooseTask(s, p); const utan = p.task?.act;
    chooseTask(s, q); const qt = q.task as Task | undefined, hander = qt?.act === 'vatten' && !qt.tool && qt.ref === p.id;
    q.task = undefined;
    // med säck: hen väntar, och en annan hämtar vatten i säcken
    const sack = addTool(s, 'vattensack', q);
    const akt = (x: Person) => (x.task as Person['task'])?.act;
    p.task = undefined; chooseTask(s, p); const vantar = akt(p);
    chooseTask(s, q); const qt2 = q.task as Task | undefined, hamtar = qt2?.act, tar = qt2?.tool;
    let fick = false;
    for (let i = 0; i < 4 * STEG_TIM && !fick; i++) { step(s, BEAT); p.torst = Math.min(p.torst, 0.3); if ((s.stat?.['bar vatten'] as number ?? 0) > 0) fick = true; }
    const sliten = (tingOf(s).find(t => t.id === sack.id)?.c ?? 0) < 1;
    // farligt törstig: de andra ger vatten ändå
    p.task = undefined; p.torst = 0.1; chooseTask(s, p); const farligt = akt(p);
    const fl = STATIONER.flatarbank, tek = TEKNIK.find(t => t.id === 'vattensack');
    // att fylla kärlet vid vattnet tar fem sekunder (steg 12.1.37), när isen inte ligger
    const fs = SIM.cloneState(s), fq = SIM.living(fs)[1]!; if (fs.is) fs.is.cm = 0;
    const ft = { act: 'vatten', phase: 'do', until: fs.now, tool: 'vattensack' } as Task; SIM.startWork(fs, fq, ft);
    const fyllSek = (ft.until - fs.now) / SIM.SEC;
    return [
      [`att fylla säcken vid vattnet tar ${fyllSek} sekunder`, fyllSek === 5],
      ['den som har brutit benet kan inte gå och ligger hemma', kanInte],
      [`utan säck väntar hen (${utan ?? 'inget'}) och en annan bär vatten i händerna`, utan !== 'dricka' && hander],
      [`med en säck i byn väntar hen på den (${vantar ?? 'inget'})`, vantar !== 'dricka'],
      [`en annan vuxen tar säcken och hämtar vatten (${hamtar}, ${tar})`, hamtar === 'vatten' && tar === 'vattensack'],
      [`vattnet kommer fram inom fyra timmar och säcken slits (${fick}, ${sliten})`, fick && sliten],
      [`farligt törstig väntar hen också på den som bär vatten (${farligt ?? 'inget'})`, farligt !== 'dricka'],
      ['säcken sys bara vid slöjdbänken med bensylen, och tekniken kommer efter skinnkläderna', !!fl.bara?.includes('vattensack') && fl.kraver?.vattensack === 'bensyl' && !!tek?.krav.includes('skinnklader')],
    ];
  },
};

SCENARIER.luften = {
  text: 'Steg 10.2.35: inget vatten ur tomma luften. Spädbarnet dricker av sin mor, som då blir törstigare; det lilla barnet utan mor nära får vatten som en vuxen bär dit; gästen dricker ur sin vattensäck, som tar slut och fylls när hen går förbi vattnet',
  kor: () => {
    const s = createState(5, START);
    klockan(s, 10); rikBy(s);
    const c = bynsMitt(s), [mor, hamtare] = treVuxna(s, 1);
    for (const x of [mor, hamtare]) Object.assign(x, { torst: 1, task: undefined, x: c.x + 0.5, y: c.y + 2.5 });
    // spädbarnet med modern nära
    const spad = SIM.newPerson(s, 'k', s.now - 0.5 * SIM.DAY); s.people.push(spad);
    Object.assign(spad, { x: mor.x + 1, y: mor.y, torst: 0.3, mother: mor.id, task: undefined });
    SIM.torstSteg(s, spad, ageOf(spad, s.now), 30);
    const ammad = spad.torst === 1 && mor.torst < 0.9;
    // det lilla barnet utan mor nära: en vuxen bär vatten dit
    const barn = SIM.newPerson(s, 'm', s.now - 2 * SIM.DAY); s.people.push(barn);
    Object.assign(barn, { x: c.x + 0.5, y: c.y + 3.5, torst: 0.3, task: undefined });
    SIM.torstSteg(s, barn, ageOf(barn, s.now), 30);
    const torstigt = barn.torst < 0.3;
    const val = SIM.vattenVal(s, hamtare);
    // gästen: säcken tar slut långt från vattnet och fylls vid vattnet
    const g = SIM.nyGast(s, { id: SIM.nyttGastId(s), namn: 'Gäst', sex: 'm', fodd: s.now - 30 * SIM.DAY, rad: { sort: 'handlare' }, x: c.x + 0.5, y: c.y + 0.5, nyckel: 4242 });
    if (!s.people.includes(g)) s.people.push(g);
    const vt = SIM.vattenNu(s), langt = (i: number) => vt[i] !== T.Vatten && [-3, -2, -1, 0, 1, 2, 3].every(dy => [-3, -2, -1, 0, 1, 2, 3].every(dx => vt[i + dy * W + dx] !== T.Vatten));
    let torr = -1, strand = -1;
    for (let i = 4 * W; i < vt.length - 4 * W && (torr < 0 || strand < 0); i++) { if (torr < 0 && langt(i) && getMap(s.seed).tiles[i] !== T.Sten) torr = i; if (strand < 0 && vt[i] !== T.Vatten && vt[i + 1] === T.Vatten) strand = i; }
    const sta = (i: number) => { g.x = i % W + 0.5; g.y = Math.floor(i / W) + 0.5; };
    sta(torr); g.gast!.vatten = 1; g.torst = 0.2;
    const varme = (q: Person) => q.warm;
    SIM.gastVardag(s, 30, varme); const drack = g.torst === 1 && g.gast!.vatten === 0;
    g.torst = 0.2; SIM.gastVardag(s, 30, varme); const tom = g.torst < 0.4;
    sta(strand); SIM.gastVardag(s, 30, varme); const fylld = g.torst === 1 && (g.gast!.vatten ?? 0) >= 1;
    return [
      [`spädbarnet dricker av sin mor, som blir törstigare (modern ${mor.torst.toFixed(2)})`, ammad],
      [`det lilla barnet blir törstigt (${barn.torst.toFixed(2)}) och en vuxen hämtar vatten åt det (${val?.why ?? 'inget'})`, torstigt && val?.ref === barn.id],
      [`en torr ruta och en strandruta hittades (${torr}, ${strand})`, torr >= 0 && strand >= 0],
      ['gästen dricker ur sin säck', torr >= 0 && drack],
      ['när säcken är tom släcks inte gästens törst långt från vattnet', torr >= 0 && tom],
      ['vid vattnet fylls säcken och gästen dricker', strand >= 0 && fylld],
    ];
  },
};

SCENARIER.poangval = {
  text: 'Steg 10.2.37: det som grillas och kokas väljs med poäng: den råvara byn har mest av i värde, och mer av det som håller på att ruttna, i stället för kött och fisk i fast ordning',
  kor: () => {
    const s = createState(1, START);
    for (const k of FOOD) SIM.setAmount(s, k, 0);
    SIM.setAmount(s, 'fisk', 2); SIM.setAmount(s, 'kott', 12);
    const mestKott = SIM.grillVara(s)?.ra;
    SIM.setAmount(s, 'fisk', 12); SIM.setAmount(s, 'kott', 2);
    const mestFisk = SIM.grillVara(s)?.ra;
    // lika mycket, men fisken håller på att ruttna
    SIM.setAmount(s, 'kott', 12); SIM.pilesOf(s); for (const st of s.stackar!) if (st.k === 'fisk') st.c = 0.3;
    const ruttnar = SIM.grillVara(s)?.ra;
    SIM.setAmount(s, 'rotter', 6); medVatten(s); // grytan kokas i vatten (steg 16.3.100)
    const kok = SIM.kokRecept(s)?.huvud;
    return [
      [`mest kött: köttet grillas (${mestKott})`, mestKott === 'kott'],
      [`mest fisk: fisken grillas (${mestFisk})`, mestFisk === 'fisk'],
      [`lika mycket, men fisken ruttnar: fisken grillas först (${ruttnar})`, ruttnar === 'fisk'],
      [`i krukan blir det som ruttnar huvudingrediensen (${kok})`, kok === 'fisk'],
    ];
  },
};

SCENARIER.sangar = {
  text: 'Steg 10.2.48: sängarna kommer fort. Halmbädden väger mer i projekten, och bristen räknar alla som saknar en bädd; utan ett hus att sova i sover man vid elden (bäddar ute nära elden väntar)',
  kor: () => {
    const s = createState(3, START); klockan(s, 10);
    for (const p of living(s)) p.tek = { ...p.tek, halmbadd: 1 };
    const utanTak = SIM.utanTak(s), brist = SIM.PROJEKT.halmbadd.brist(s), plats = SIM.stationSite(s, 'halmbadd');
    return [
      [`utan hus saknar alla en bädd (brist ${brist.toFixed(2)})`, utanTak && brist >= 0.99],
      [`utan hus byggs ingen bädd ute: man sover vid elden (${plats ? 'en plats' : 'ingen plats'})`, !plats],
      [`halmbädden väger mer i projekten (${SIM.PROJEKT_TAL.halmbadd})`, SIM.PROJEKT_TAL.halmbadd >= 1.5],
    ];
  },
};

SCENARIER.vard = {
  text: 'Steg 2.5.2: ett öppet sår kan bli infekterat, och utan vård blir det kallbrand och döden. Vården är en egen handling: man trycker på ett sår som blöder, lägger ett förband av mossa (som plockas i myren, steg 12.1.6) och rengör ett infekterat sår, på sig själv eller någon annan. Den som inte kan gå kravlar hem eller bärs hem, och man läker fortare när man vilar',
  lang: true,
  kor: () => {
    const s = createState(5, START);
    klockan(s, 10); rikBy(s);
    const [p, q] = treVuxna(s, 1, x => Object.assign(x, { rest: 1, toa: 1, social: 1, warm: 1, torst: 1, blod: 1, skador: undefined }));
    const c = bynsMitt(s);
    const fyll = (x: Person) => Object.assign(x, { rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: 1, blod: 1, skador: undefined, task: undefined, x: c.x + 0.5, y: c.y + 2.5 });
    const timmar = (x: Person, h: number) => { for (let i = 0; i < h * 60; i++) { const d = halsaSteg(s, x, 60); if (d) return d; } return undefined; };
    // en infektion som inte rengörs blir kallbrand och dödar
    fyll(p); skada(s, p, 'benV', 'skarsar', 0.3, 'olycka', ''); p.skador![0].b = 0; p.skador![0].inf = 0;
    const dog = timmar(p, HALSA.infTim + 2), kall = (s.stat?.kallbrand ?? 0) >= 1;
    // en rengjord infektion går tillbaka, och såret läker sedan
    fyll(p); skada(s, p, 'benV', 'skarsar', 0.3, 'olycka', ''); p.skador![0].b = 0; p.skador![0].inf = 0.3; p.skador![0].ren = s.now + HALSA.renTim * HOUR;
    timmar(p, HALSA.renTim); const botad = p.skador?.[0]?.inf === undefined;
    // den som blöder trycker på sitt sår och lägger mossa på det
    fyll(p); fyll(q); q.x = c.x + 30; setAmount(s, 'mossa', 3);
    skada(s, p, 'handV', 'skarsar', 0.5, 'olycka', ''); p.task = undefined;
    chooseTask(s, p); const tk = () => p.task as Person['task']; const sjalvVal = tk()?.act === 'varda' && tk()?.ref === p.id;
    // (förbanden räknas i statistiken: de andra i byn hittar också mossa när de samlar)
    const forb0 = s.stat?.forband ?? 0;
    for (let i = 0; i < 40 * STEG_TIM && tk()?.act === 'varda'; i++) step(s, BEAT);
    const w = p.skador?.[0], trycktes = w?.b === 0, forband = w?.f === 1, mossa = amountOf(s, 'mossa'), lagda = (s.stat?.forband as number ?? 0) - forb0;
    // ett brutet ben: man kan inte gå, utan kravlar
    fyll(p); const fore = kroppFaktor(p, s.now); skada(s, p, 'benH', 'benbrott', 0.9, 'olycka', ''); const kryp = kroppFaktor(p, s.now) / fore, kravlar = !kanGa(p) && Math.abs(kryp - GANG.krypFart) < 1e-9;
    // långt från lägret: en annan vuxen går dit och bär hem hen
    let lx = 0, ly = 0;
    for (let r = 14; r < 30 && !lx; r++) for (let a = 0; a < 16 && !lx; a++) {
      const x = c.x + 0.5 + Math.cos(a / 16 * Math.PI * 2) * r, y = c.y + 0.5 + Math.sin(a / 16 * Math.PI * 2) * r;
      if (x > 1 && y > 1 && x < W - 1 && y < W - 1 && getMap(s.seed).tiles[tileOf(x, y)] !== T.Vatten) { lx = x; ly = y; }
    }
    fyll(q); p.x = lx; p.y = ly; p.task = undefined; q.task = undefined;
    const langtBort = !hemma(s, p);
    const buren0 = s.stat?.['buren hem'] as number ?? 0; let hem = false;
    for (let i = 0; i < 12 * STEG_TIM && !hem; i++) { step(s, BEAT); if (tk()?.act !== 'buren' && hemma(s, p)) hem = true; }
    const bars = (s.stat?.['buren hem'] as number ?? 0) > buren0;
    // ett förband som suttit för länge byts hemma i byn av en annan (steg 12.1.57)
    fyll(p); fyll(q); setAmount(s, 'mossa', 3); skada(s, p, 'handV', 'skarsar', 0.5, 'olycka', '');
    Object.assign(p.skador![0], { b: 0, f: 1, fT: s.now - (HALSA.bytaTim + 1) * HOUR }); p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 100 * HOUR, carry: 0, why: '' };
    q.x = p.x + 3; q.y = p.y; q.task = undefined; const bytt0 = s.stat?.forbandBytt ?? 0;
    chooseTask(s, q); const qt = () => q.task as Person['task'], bytaVal = qt()?.act === 'varda' && qt()?.ref === p.id;
    for (let i = 0; i < 20 * STEG_TIM && qt()?.act === 'varda'; i++) step(s, BEAT);
    const bytt = (s.stat?.forbandBytt as number ?? 0) > (bytt0 as number) && !!p.skador?.[0] && s.now - p.skador[0].fT! < HALSA.bytaTim * HOUR;
    // man läker fortare när man vilar
    fyll(p); skada(s, p, 'handV', 'krossar', 0.5, 'olycka', ''); p.skador![0].b = 0; p.skador![0].salva = 5; timmar(p, 4); const vaken = p.skador![0].g;
    fyll(p); skada(s, p, 'handV', 'krossar', 0.5, 'olycka', ''); p.skador![0].b = 0; p.skador![0].salva = 5; p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 100 * HOUR, carry: 0, why: '' }; timmar(p, 4); const sover = p.skador![0].g;
    // en by i tolv dygn (tolv år i spelet, knappt två veckor i verkligheten): såren vårdas
    // skadorna är få och slumpen avgör vilka sår som behöver vård (ett benbrott behöver inget förband), så byarna prövas tills en har vårdat
    // olyckorna är sällsynta (några på tolv dygn i en by, ofta ingen), så här är de tio gånger vanligare
    // mossan finns bara i myren (steg 12.1.6) och scenarierna börjar utan kläder att riva remsor ur, så byarna har en myr
    const myrByar = [4, 1, 2, 3, 5, 6, 7, 8, 9, 10].filter(n => SIM.harMyr(createState(n, START)));
    let b = createState(myrByar[0], START), dygn = 0;
    medTal(SIM.OLYCKOR, 'risk', r => r * 10, () => {
      const vardat = () => (b.stat?.vard ?? 0) > 0 && amountOf(b, 'mossa') + (b.stat?.forband as number ?? 0) > 0;
      dygn = korHogst(b, 288, vardat) / 24; // tills ett sår har vårdats, högst tolv dygn
      for (const n of myrByar.slice(1, 6)) { if ((b.stat?.vard ?? 0) > 0) break; b = createState(n, START); dygn = korHogst(b, 288, vardat) / 24; }
    });
    const st = (n: string) => b.stat?.[n] as number ?? 0;
    return [
      [`ett infekterat sår som inte rengörs blir kallbrand och dödar (${dog ?? 'överlevde'})`, dog === 'kallbrand' && kall],
      ['ett rengjort infekterat sår blir friskt', botad],
      ['den som blöder väljer att vårda sitt sår', sjalvVal],
      [`blödningen stannar och ett förband av mossa läggs på (${lagda} förband, mossa kvar ${mossa})`, trycktes && forband && lagda === 1],
      [`den som har brutit benet kan inte gå och kravlar (${kryp.toFixed(2)} av farten)`, kravlar],
      [`den som inte kan gå långt från lägret kravlar hem eller bärs hem av en annan (${langtBort ? 'långt bort' : 'inte långt bort'}, ${bars ? 'buren' : 'kravlade själv'}, hemma ${hem}); sedan steg 3.7.19 kravlar man en ruta på fem sekunder`, langtBort && hem],
      [`ett gammalt förband byts hemma i byn av en annan (${bytaVal ? 'valde vården' : 'valde inte vården'}, ${bytt ? 'bytt' : 'inte bytt'})`, bytaVal && bytt],
      [`man läker fortare när man sover (${(0.5 - vaken).toFixed(3)} → ${(0.5 - sover).toFixed(3)} på fyra timmar)`, 0.5 - sover > 0.5 - vaken],
      [`på ${dygn.toFixed(1)} dygn i en by (högst tolv): ${b.stat ? amountOf(b, 'mossa').toFixed(1) : 0} mossa, ${st('skador')} skador, ${st('vard')} vårdtillfällen (${st('vard av andra')} av andra), ${st('forband')} förband, ${st('infektioner')} infektioner, ${st('kallbrand')} kallbrand, ${st('buren hem')} burna hem`, st('vard') > 0 && amountOf(b, 'mossa') + st('forband') > 0],
    ];
  },
};

SCENARIER.halsoflik = {
  text: 'Steg 2.5.3: fliken Hälsa läser kroppen: varje skada som en rad med symbol, var den sitter, hur svår den är, om den blöder, vad som är gjort (förband, rengjort) och om den blir bättre eller sämre. Varje del i figuren får sin färg av hur skadad den är, och förmågorna (rörlighet, händighet, blod och smärta) visar sina värden och vad som sänker dem',
  kor: () => {
    const s = createState(5, START);
    const p = living(s)[0];
    Object.assign(p, { hunger: 1, torst: 1, health: 1, blod: 1, rest: 1, skador: undefined });
    setByn(s); p.sjuk = undefined; const friskKort = halsaKort(p), friskLage = halsaLage(p, s.now); p.health = 0.8; const lakerKort = halsaKort(p); p.health = 1; // läker bara när något läker (steg 16.1.26)
    const hel = skadeLista(p, s.now).length === 0 && Object.values(FORMAGOR).every(f => f.delar(p).length === 0) && delSkada(p, 'huvud') === 0;
    skada(s, p, 'handH', 'skarsar', 0.4, 'olycka', ''); skada(s, p, 'benV', 'benbrott', 0.8, 'olycka', '');
    const [sar, brott] = skadeLista(p, s.now);
    const sarRad = sar.namn === 'Skärsår i högra handen' && sar.bloder && sar.grad === 'svårt' && sar.battre && sar.tecken === '{sym_skarsar}';
    const brottRad = brott.namn === 'Benbrott i vänstra benet' && !brott.bloder && brott.grad === 'mycket svårt' && brott.tecken === '🦴';
    const farg = delSkada(p, 'benV') > delSkada(p, 'handH') && delSkada(p, 'handH') > 0 && delSkada(p, 'handV') === 0;
    // förmågorna: värdet är det simuleringen räknar med, och delarna visar var det kommer ifrån
    const rf = FORMAGOR.rorlighet, hf = FORMAGOR.handighet;
    const formagor = rf.varde(p) === rorlighet(p) && hf.varde(p) === handighet(p) && FORMAGOR.smarta.varde(p) === smarta(p)
      && Math.abs(1 + rf.delar(p).reduce((a, x) => a + x.v, 0) - rorlighet(p)) < 1e-9 && rf.delar(p).length === (smarta(p) > 0 ? 2 : 1) && Math.abs(1 + hf.delar(p).reduce((a, x) => a + x.v, 0) - handighet(p)) < 1e-9 // händigheten har också medvetandet (steg 12.1.57)
      && FORMAGOR.blod.delar(p).length === 1 && FORMAGOR.smarta.delar(p).length === 2;
    // delarna ger värdet också för bigiftet, bistickens antal och den kroniska smärtan (steg 12.1.57)
    const b2 = createState(5, START).people[1];
    Object.assign(b2, { hunger: 1, torst: 1, health: 1, blod: 1, rest: 1, skador: [{ d: 'handV', k: 'bistick', g: 0.5, b: 0, n: 3 }], men: [{ d: 'benH', fel: 0.2, ont: 0.1 }], gift: (BIN.giftYr + BIN.giftDod) / 2 });
    const summa = (f: { delar: (p: Person) => { v: number }[] }) => f.delar(b2).reduce((a, x) => a + x.v, 0);
    const delarGer = Math.abs(1 + summa(FORMAGOR.medvetande) - medvetande(b2)) < 1e-9 && Math.abs(-summa(FORMAGOR.smarta) - smarta(b2)) < 1e-9 && Math.abs(1 + summa(FORMAGOR.handighet) - handighet(b2)) < 1e-9;
    // vården syns: förband och rengjort, och ett infekterat sår som inte rengörs blir sämre
    const w = p.skador![0]; w.f = 1; w.inf = 0.3;
    const smutsig = skadeLista(p, s.now)[0];
    w.ren = s.now + HOUR; const ren = skadeLista(p, s.now)[0];
    const vard = smutsig.tecken === '🦠' && !smutsig.battre && smutsig.gjort.includes('förband av mossa') && ren.battre && ren.gjort.includes('rengjort')
      && delSkada(p, 'handH') >= 0.3; // infektionen syns i figuren
    w.ren = s.now - 1; const gammal = skadeLista(p, s.now)[0]; // rengjordes för länge sedan: räknas inte längre
    w.inf = HALSA.kallbrand; const kall = skadeLista(p, s.now)[0];
    const text = skadeText(p, s.now);
    return [
      ['den som är hel har inget i listan och inget som sänker förmågorna', hel],
      [`en frisk med full hälsa visas som Frisk (${friskKort}), med 80 % hälsa som ${lakerKort}; simuleringen säger fortfarande ${friskLage}`, friskKort === 'Frisk' && lakerKort === 'läker' && friskLage === 'laker'],
      [`ett skärsår blir en rad: ${sar.tecken} ${sar.namn}, ${sar.grad}, blöder, ${sar.gar}`, sarRad],
      [`ett benbrott blir en rad: ${brott.tecken} ${brott.namn}, ${brott.grad}, ${brott.gar}`, brottRad],
      [`delarna i figuren får färg av hur skadade de är (benet ${delSkada(p, 'benV').toFixed(2)}, handen ${delSkada(p, 'handH').toFixed(2)})`, farg],
      [`förmågorna visar simuleringens värden (rörlighet ${rf.varde(p).toFixed(2)}, händighet ${hf.varde(p).toFixed(2)}) och vad som sänker dem`, formagor],
      [`delarna ger värdet med bigift, tre bistick och det som läkt fel (medvetande ${medvetande(b2).toFixed(2)}, smärta ${smarta(b2).toFixed(2)}, händighet ${handighet(b2).toFixed(2)})`, delarGer],
      [`ett infekterat sår med förband visas som ${smutsig.gar}, och rengjort som ${ren.gar}`, vard],
      ['ett sår som rengjordes för länge sedan räknas inte som rengjort', !gammal.gjort.includes('rengjort') && !gammal.battre],
      [`kallbranden visas med ${kall.tecken} och blir sämre`, kall.tecken === '☠️' && !kall.battre],
      [`personrutans text läser samma rader (${text.length} rader)`, text.length === 2 && text[0].startsWith('Skärsår i högra handen')],
    ];
  },
};

SCENARIER.naring = {
  lang: true,
  text: 'Steg 2.6.1: fem näringsvärden (energi, protein, fett, vitaminer, mineraler) fylls av maten efter vad den innehåller och sjunker olika fort. Mättnaden är en sammanfattning av dem: den sjunker som förut när inget värde är slut, och en portion höjer den lika mycket som förut när inget värde blir fyllt',
  kor: () => {
    const s = createState(5, START);
    const p = living(s)[0];
    // den som inte har några värden (en äldre sparning) har alla lika med mättnaden, och gränssnittet ändrar inget
    Object.assign(p, { hunger: 0.6, naring: undefined });
    const las = naringNu(p), orort = p.naring === undefined && NARINGAR.every(k => las[k] === 0.6);
    const n = naringOf(p), start = NARINGAR.every(k => n[k] === 0.6) && Math.abs(mattnad(n) - 0.6) < 1e-12;
    // på fyra timmar sjunker mättnaden som förut (fyra sextondelar), energin fortast och fettet långsammast
    naringSjunker(p, 4, KROPP.hungerTim);
    const sjonk = Math.abs(0.6 - p.hunger - 4 / KROPP.hungerTim) < 1e-9;
    const fortast = NARINGAR.every(k => n.energi <= n[k]) && NARINGAR.every(k => n.fett >= n[k]) && sjunker('energi', 16) > sjunker('fett', 16);
    // ett värde som är slut sjunker inte mer, och mättnaden sjunker då långsammare
    p.naring = { energi: 0, protein: 0.5, fett: 0.5, vitamin: 0.5, mineral: 0.5 }; p.hunger = mattnad(p.naring);
    const fore = p.hunger; naringSjunker(p, 1, KROPP.hungerTim);
    const slut = p.naring.energi === 0 && fore - p.hunger < 1 / KROPP.hungerTim;
    // äta: bär fyller vitaminerna mest, kött proteinet, och en portion höjer mättnaden med 0,55 när inget blir fyllt
    const at = (m: Record<string, number>, v: number) => {
      const q = living(s)[1]; Object.assign(q, { hunger: v, naring: undefined }); naringOf(q);
      rikBy(s); setMat(s, m); const fore = q.hunger; MAT.anvand(s, q);
      return { n: { ...q.naring! }, okt: q.hunger - fore };
    };
    const bar = at({ bar: 10 }, 0), kott = at({ kott: 10 }, 0), lag = at({ rotter: 10 }, 0.02);
    const barV = bar.n.vitamin > bar.n.protein && bar.n.vitamin > bar.n.energi;
    const kottP = kott.n.protein > kott.n.vitamin && kott.n.fett > bar.n.fett;
    const portion = Math.abs(lag.okt - 0.55) < 1e-9; // rötterna fyller inget värde helt när de börjar på 0,02
    const spill = bar.okt < 0.55 && bar.okt > 0.2; // bären fyller vitaminerna över taket, och det som går över försvinner
    // i byn: efter två dygn (två år i spelet) har alla värden, de ligger mellan 0 och 1 och mättnaden är deras sammanfattning
    const by = createState(3, START); kor(by, 48);
    const iByn = living(by).every(x => x.naring && NARINGAR.every(k => x.naring![k] >= 0 && x.naring![k] <= 1) && Math.abs(mattnad(x.naring) - x.hunger) < 1e-9);
    const olika = living(by).some(x => NARINGAR.some(k => Math.abs(x.naring![k] - x.hunger) > 0.05));
    return [
      ['den som inte har några värden läses som mättnaden, utan att något ändras', orort],
      ['värdena börjar lika med mättnaden', start],
      [`på fyra timmar sjunker mättnaden som förut (${(0.6 - p.hunger).toFixed(3)})`, sjonk],
      [`energin sjunker fortast och fettet långsammast (${NARINGAR.map(k => NARING[k].tecken + n[k].toFixed(2)).join(' ')})`, fortast],
      ['ett värde som är slut sjunker inte mer, och mättnaden sjunker långsammare', slut],
      [`bär ger mest vitaminer (${NARINGAR.map(k => NARING[k].tecken + bar.n[k].toFixed(2)).join(' ')})`, barV],
      [`kött ger mest protein och mer fett än bär (${NARINGAR.map(k => NARING[k].tecken + kott.n[k].toFixed(2)).join(' ')})`, kottP],
      [`en portion rötter höjer mättnaden med 0,55 (${lag.okt.toFixed(3)})`, portion],
      [`det som fyller ett värde över taket försvinner (bären höjde mättnaden med ${bar.okt.toFixed(2)})`, spill],
      ['i byn har alla fem värden mellan 0 och 1, och mättnaden är deras sammanfattning', iByn],
      ['i byn skiljer sig värdena från mättnaden efter vad man ätit', olika],
    ];
  },
};

SCENARIER.brist = {
  lang: true,
  text: 'Steg 2.6.2: under en gräns ger ett näringsvärde brist. Bristen gör en sämre (trötthet, svaghet, fryser lätt, skörbjugg, yrsel och kramp), man äter helst det som fyller bristen, man längtar efter det och berättar om det, och den som vet att någon längtar efter något hämtar hellre den maten',
  kor: () => {
    const s = createState(5, START);
    const [p, q] = living(s);
    const satt = (x: Person, k?: Naring, v = 0) => { x.naring = { energi: 0.8, protein: 0.8, fett: 0.8, vitamin: 0.8, mineral: 0.8 }; if (k) x.naring[k] = v; x.hunger = mattnad(x.naring); };
    // hur stor bristen är
    satt(p, 'vitamin', NARINGBAL.brist); const ingen = bristGrad(p, 'vitamin') === 0;
    satt(p, 'vitamin', NARINGBAL.brist / 2); const halv = Math.abs(bristGrad(p, 'vitamin') - 0.5) < 1e-9;
    // det bristen gör: jämför med en som inte har någon brist
    satt(p); p.task = undefined; const arb0 = workRate(s, p, 'samla'), fart0 = rorlighet(p), vila0 = vilaTim(p), kyla0 = varmeDelar(s, p, 0.1, new Map(), -10).kyla;
    satt(p, 'protein'); const svag = workRate(s, p, 'samla') < arb0;
    satt(p, 'mineral'); const yr = rorlighet(p) < fart0 && workRate(s, p, 'samla') < arb0;
    const rf = FORMAGOR.rorlighet, delar = Math.abs(1 + rf.delar(p).reduce((a, x) => a + x.v, 0) - rorlighet(p)) < 1e-9 && rf.delar(p).length === 1;
    satt(p, 'energi'); const trott = vilaTim(p) < vila0;
    satt(p, 'fett'); const fryser = varmeDelar(s, p, 0.1, new Map(), -10).kyla > kyla0;
    satt(p, 'vitamin'); const skor = skorbjugg(p) > 0 && !!DODSORSAKER.skorbjugg;
    satt(p); const inget = skorbjugg(p) === 0;
    // man längtar efter det man saknar
    satt(p, 'vitamin'); p.thoughts = []; bristSteg(p, s.now);
    const langtar = p.thoughts.some(t => t.text === 'Längtar efter bär');
    // man äter helst det som fyller bristen
    const ord = matOrdning(p), forst = ord[0] === 'bar';
    satt(p, 'protein'); const kottForst = ['kott', 'fisk', 'abborre', 'vilt', 'grillkott', 'grillfisk', 'torrkott', 'torrfisk', 'gadda', 'gaddkott', 'grillgadda', 'torrgadda', 'mort', 'mortkott', 'grillmort', 'torrmort'].includes(matOrdning(p)[0]);
    satt(p); const vanlig = matOrdning(p) === FOOD;
    rikBy(s); setMat(s, { rotter: 10, bar: 10, kott: 10 }); satt(p, 'vitamin');
    const tar = takeFood(s, 0.3, p).per, tarBar = (tar.bar ?? 0) >= 0.3 - 1e-9;
    // man berättar om det, och den som vet hämtar hellre det
    satt(p, 'vitamin'); satt(q); q.langtan = undefined;
    const fore = onskan(q, matFangst(s, 'samla'), s.now) === 1;
    berattaBrist(p, q, s.now);
    const minns = ((q as Person).langtan?.vitamin?.t ?? 0) > s.now, samla = onskan(q, matFangst(s, 'samla'), s.now), jakt = onskan(q, matFangst(s, 'jakt'), s.now);
    const hellre = samla > jakt && samla > 1 && onskan(q, matFangst(s, 'ved'), s.now) === 1;
    q.langtan = undefined; let hort = false;
    for (let i = 0; i < 20 && !hort; i++) { converse(s, p, [q]); hort = ((q as Person).langtan?.vitamin?.t ?? 0) > s.now; }
    const glomt = (() => { satt(q); bristSteg(q, s.now + (NARINGBAL.minns + 1) * HOUR); return (q as Person).langtan === undefined; })();
    // i byn: efter tre dygn (tre år i spelet) längtar någon efter något, och inget omöjligt har hänt
    const by = createState(3, START); kor(by, 72);
    /* Hur snabbt någon hamnar under gränsen beror på vad byn hinner skaffa (mineralerna sjunker men är ofta strax över gränsen efter tre dygn),
       så byn körs ett dygn i taget, högst sju dygn till, tills någon längtar. Det prövar att längtan kommer ur bristen, inte exakt när. */
    const langtar0 = () => living(by).some(x => x.langtan || x.thoughts.some(t => t.text.startsWith('Längtar efter')));
    for (let d = 0; d < 7 && !langtar0(); d++) kor(by, 24);
    const iByn = langtar0();
    return [
      ['inget under gränsen ger ingen brist', ingen],
      ['halva gränsen ger halv brist', halv],
      ['brist på protein: arbetet går långsammare', svag],
      ['brist på mineraler: gången och arbetet går långsammare', yr],
      ['fliken Hälsa visar yrseln som en del av rörligheten', delar],
      ['brist på energi: vilan sjunker fortare', trott],
      ['brist på fett: kylan biter mer', fryser],
      ['brist på vitaminer: skörbjugg, hälsan sjunker', skor],
      ['utan brist ingen skörbjugg', inget],
      ['den som har brist på vitaminer längtar efter bär', langtar],
      [`den som har brist på vitaminer äter helst bär (${ord.join(', ')})`, forst],
      ['den som har brist på protein äter helst kött eller fisk', kottForst],
      ['utan brist äts maten i den vanliga ordningen', vanlig],
      [`ur förrådet tar den som saknar vitaminer bären (${JSON.stringify(tar)})`, tarBar],
      ['den som inte vet något hämtar inte någon särskild mat hellre', fore],
      ['den som får höra det minns det', minns],
      [`och samlar hellre (${samla.toFixed(2)}) än jagar (${jakt.toFixed(2)}); veden ändras inte`, hellre],
      ['i ett samtal berättar man vad man längtar efter', hort],
      ['det glöms efter en tid', glomt],
      ['i byn längtar någon efter något, eller har hört att någon gör det', iByn],
      ['i byn har ingen fått något omöjligt', living(by).every(x => x.health >= 0 && x.health <= 1)],
    ];
  },
};

SCENARIER.matdygn = {
  text: 'Mat som håller (steg 3.10.9): förrådets dygn räknar bara den mat som hinner ätas innan den ruttnar. När förrådet räcker länge upphör matarbetet nästan, och skälet "Byn behöver mat" står bara när det stämmer',
  kor: () => {
    const { foodDays, foodOf, chooseTask, ALDER, SAKER, ruttTemp } = SIM;
    // gott om trä, så att det bara är maten som fattas (sedan steg 3.10.23.7 väljer de annars trä när förrådet räcker 0,7 dygn)
    // byn delar all mat, så att ingen familj fyller sin egen del av bufferten (bufferten per jag, steg 6.2.20)
    const by = () => { const s = createState(6, START); klockan(s, 11); tandEld(s); setAmount(s, 'ved', 100); tandOchFlinta(s); s.delning = { andel: 1 }; return s; }; // ved för ungefär nio dygn: under FORRAD.vedMatt (forradsmal.ts), så att vedarbetet finns kvar att välja (steg 6.1.5)
    // lika mycket fisk (håller ett dygn) och torkat kött (håller länge): fisken räcker kortare, eftersom det mesta hinner ruttna
    const f = by(); setMat(f, { fisk: 120 });
    const t = by(); setMat(t, { torrkott: 120 });
    const fdFisk = foodDays(f), fdTorr = foodDays(t), perDygn = foodOf(t) / fdTorr;
    const fiskHaller = SAKER.fisk!.haller! / ruttTemp(temperature(f)); // dygn i lagret vid temperaturen nu
    // de vuxnas val med de egna behoven fyllda: hur ofta de väljer matarbete, och vad de säger om varför (samla räknas inte när
    // man letar flinta eller tändmaterial, bara när skälet är maten)
    const val = (s: SIM.State) => {
      const vuxna = living(s).filter(p => ageOf(p, s.now) >= ALDER.vuxen), skal: string[] = [];
      let alla = 0;
      for (let i = 0; i < 30; i++) {
        for (const p of vuxna) { Object.assign(p, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1 }); p.task = undefined; }
        tidyTools(s);
        for (const p of vuxna) { chooseTask(s, p); alla++; if (['samla', 'jakt', 'fiske'].includes(p.task!.act)) skal.push(p.task!.why ?? ''); }
      }
      // den egna maten räknas också (bufferten per jag, steg 6.2.20: familjen fyller sin del av bufferten)
      const behover = skal.filter(w => w.includes('Byn behöver mat')).length, mer = skal.filter(w => w.includes('Mer mat till förrådet')).length, egen = skal.filter(w => w.includes('egen mat')).length;
      return { andel: (behover + mer + egen) / (alla || 1), behover, mer };
    };
    const rik = by(); setMat(rik, { torrkott: 600 });
    const tom = by(); setMat(tom, { bar: 3 });
    const fdRik = foodDays(rik), fdTom = foodDays(tom), vr = val(rik), vt = val(tom);
    const pc = (x: number) => `${Math.round(x * 100)} %`;
    return [
      [`120 fisk räcker kortare än 120 torkat kött (${fdFisk.toFixed(1)} mot ${fdTorr.toFixed(1)} dygn)`, fdFisk < fdTorr / 2],
      [`fisken räknas bara för det byn hinner äta innan den ruttnar: inte längre än den håller (${fdFisk.toFixed(2)} av ${fiskHaller.toFixed(2)} dygn)`, fdFisk <= fiskHaller * 1.001 && fdFisk > 0 && fdFisk * perDygn < 120],
      [`det torkade köttet hinner ätas, allt räknas (${fdTorr.toFixed(1)} dygn, ${perDygn.toFixed(1)} portioner om dygnet)`, Math.abs(fdTorr * perDygn - 120) < 1e-6],
      [`med ett förråd som räcker länge (${fdRik.toFixed(1)} dygn) väljer de vuxna sällan matarbete (${pc(vr.andel)}), mot ${pc(vt.andel)} när det nästan är tomt (${fdTom.toFixed(2)} dygn)`, vr.andel < 0.1 && vt.andel > 0.5],
      [`med det stora förrådet säger ingen att byn behöver mat (${vr.behover} gånger; ${vr.mer} gånger mer mat till förrådet)`, vr.behover === 0],
      [`med det tomma förrådet säger de som hämtar mat att byn behöver det (${vt.behover} gånger)`, vt.behover > 0 && vt.mer === 0],
    ];
  },
};

SCENARIER.gorjustnu = {
  lang: true,
  text: 'Gör just nu stämmer med bilden (steg 4.5.6.5): byn räknas ett slag före klockan som visas, och det som visar vad någon gör frågar vad hen gör vid tiden som visas (sparUppgift i steg.ts). Det man bär syns som det är vid samma tid (steg 6.1.1): bördan i bilden, texten och Utrustning växer med varje hel sak som plockas. Den som visas dricka, äta vid bordet, fiska, samla eller bygga står vid platsen i bilden, den som äter vid bordet sitter vid ett bord, och den som står still visas inte som på väg.',
  kor: () => {
    const AKT = new Set<Act>(['dricka', 'maltid', 'fiske', 'samla', 'ved', 'bygga']);
    let langtBort = 0, stillaGar = 0, gar = 0, utanBord = 0, maltider = 0, vidPlats = 0, barProv = 0, barFel = 0, barVaxer = 0;
    const ex: string[] = [];
    const hela = (tk?: Task) => tk ? Math.floor(tk.carry + 1e-9) + Object.values(tk.items ?? {}).reduce((a, n) => a + Math.floor(n + 1e-9), 0) : 0;
    spar.pa = true;
    for (const [nr, seed] of [3, 11, 42].entries()) {
      const s = createState(seed, START);
      // byn räknas tills proven räcker: lika många av varje slag från varje by, mer än kraven nedan, högst sex dygn (steg 16.3.667)
      const racker = () => vidPlats >= 2000 * (nr + 1) && gar >= 1000 * (nr + 1) && barProv >= 500 * (nr + 1) && barVaxer >= 15 * (nr + 1);
      // hur mycket byn själv bär beror på vad den råkar göra; därför går en vuxen ut och samlar på dagen vid den rikaste
      // platsen nära byn, så att provet om bördan alltid har bärande att mäta
      const samlare = living(s).find(q => ageOf(q, s.now) >= SIM.ALDER.vuxen)!, c = bynsMitt(s);
      let mal = { x: c.x, y: c.y }, rik = 0;
      for (let y = Math.floor(c.y) - 15; y <= c.y + 15; y++) for (let x = Math.floor(c.x) - 15; x <= c.x + 15; x++) {
        if (x < 1 || y < 1 || x >= W - 1 || y >= SIM.H - 1 || SIM.blocked(s, x, y)) continue;
        const r = SIM.richness(s, ACTS.samla.resurs!, x + 0.5, y + 0.5); if (r > rik) { rik = r; mal = { x: x + 0.5, y: y + 0.5 }; }
      }
      for (let i = 0; i < 6 * 24 * 3600 / BEAT && !racker(); i++) {
        if (samlare.died === undefined && samlare.task?.act !== 'samla' && isLight(s.now)) {
          SIM.avbryt(s, samlare); Object.assign(samlare, { hunger: 1, rest: 1, social: 1, toa: 1, torst: 1, warm: 1 });
          samlare.task = { act: 'samla', phase: 'go', tx: mal.x, ty: mal.y, until: s.now + 3 * HOUR, carry: 0, dark: false, why: 'Samlar' } as SIM.Task;
        }
        step(s, BEAT);
        // och ett enda slag till, som mäts: bilden visar det senaste slaget, och spåret finns bara för det (step tar många slag, och tiden
        // som blev över i skuld hade gett fler än ett här)
        delete s.skuld; const t0 = s.now; step(s, SIM.nastaSteg(s));
        for (const p of living(s)) { // bördan i slutet av slaget är den som visas just då (steg 6.1.1)
          const nu = hela(p.task);
          if (!nu) continue;
          barProv++;
          if (Math.abs(hela(SIM.sparUppgift(p, s.now - 1e-3, s.now)) - nu) > 1) barFel++; // den sista biten slutar med slaget (ett fångat djur, en klyvd ved kan ge två på en gång)
          if (hela(SIM.sparUppgift(p, t0 + 1e-3, s.now)) < nu) barVaxer++;
        }
        for (const p of living(s)) for (let k = 0; k < 10; k++) {
          const t = t0 + (s.now - t0) * (k + 0.5) / 10, tk = SIM.sparUppgift(p, t, s.now), sp = SIM.sparPlats(p, t);
          const x = sp?.x ?? p.x, y = sp?.y ?? p.y;
          if (tk?.phase === 'go' && tk.path?.length !== 0) { gar++; if (sp?.still) stillaGar++; }
          if (!tk || tk.phase !== 'do' || !AKT.has(tk.act) || tk.hopp) continue; // på rundan på väg till nästa mål (steg 9.2.54): hen letar på vägen dit
          const d = ACTS[tk.act], r = (d.runda?.r ?? d.vandra?.r ?? 0) + 1.5, bb = tk.act === 'bygga' ? SIM.bitById(s, tk.ref) : undefined; // den som bygger står intill väggen, inte på platsen bredvid den (steg 9.2.90)
          const avst = bb ? Math.hypot(x - bb.x - 0.5, y - bb.y - 0.5) : Math.hypot(x - tk.tx, y - tk.ty);
          vidPlats++;
          if (avst > r) { langtBort++; if (ex.length < 4) ex.push(`${p.name} ${tk.act} ${avst.toFixed(1)} rutor från platsen`); }
          if (tk.act === 'maltid' && tk.mal) { maltider++; if (!SIM.bordVid(s, { x: Math.floor(x), y: Math.floor(y) })) utanBord++; }
        }
      }
    }
    spar.pa = false; spar.v = new WeakMap(); spar.u = new WeakMap();
    return [
      [`den som visas göra något på en plats står vid platsen (${langtBort} av ${vidPlats} prov långt bort${ex.length ? ': ' + ex.join('; ') : ''})`, vidPlats > 1000 && langtBort <= vidPlats * 0.005],
      // (på sex dygn har byarna ofta inget bord än; att man äter vid bordet prövar scenarierna bord och arbete)
      [`den som äter vid bordet sitter vid ett bord (${utanBord} av ${maltider})`, utanBord === 0],
      [`den som står still visas inte som på väg (${stillaGar} av ${gar} prov på väg)`, gar > 1000 && stillaGar <= gar * 0.02],
      [`det man bär visas vid tiden som visas och växer under turen (steg 6.1.1): ${barFel} av ${barProv} slag visar en annan börda i slutet, ${barVaxer} slag där bördan växte`, barProv > 500 && barFel <= barProv * 0.02 && barVaxer > 30],
    ];
  },
};

SCENARIER.arbetare = {
  text: 'Arbetarna (steg 6.1.13, "Arbetsordningen" i designdokumentet): varje rad har ett antal arbetare, minst en, räknat en gång i timmen: maten efter det som fattas, tändmaterialet och letandet per invånare, bygget och kolet efter platserna. Taket är mjukt: när raden har sina arbetare väger den en tredjedel, och färre väljer den',
  kor: () => {
    const { arbetsTimme, ALDER } = SIM;
    // byn delar all mat, så att familjernas egen mat (en egen rad, bufferten per jag, steg 6.2.20) inte blandas in
    const by = (mat: number) => { const s = createState(6, START); klockan(s, 11); tandEld(s); setAmount(s, 'ved', 100); tandOchFlinta(s); setMat(s, { torrkott: mat }); s.delning = { andel: 1 }; arbetsTimme(s); return s; };
    const tom = by(3), rik = by(600);
    const arbTom = tom.arbBehov!.arb, arbRik = rik.arbBehov!.arb;
    const minstEn = Object.values(arbTom).every(n => n >= 1) && Object.values(arbRik).every(n => n >= 1);
    // hur många av de vuxna som väljer mat, när så många som maten har redan samlar och när ingen gör det
    const valjerMat = (s: SIM.State, fullt: boolean) => {
      const vuxna = living(s).filter(p => ageOf(p, s.now) >= ALDER.vuxen), [p0, ...andra] = vuxna;
      const upptagna = fullt ? Array.from({ length: s.arbBehov!.arb.mat }, (_, i) => andra[i % andra.length]) : [];
      let n = 0, alla = 0;
      for (let i = 0; i < 400; i++) {
        for (const q of andra) q.task = upptagna.includes(q) ? { act: 'samla', phase: 'do', tx: q.x, ty: q.y, until: s.now + HOUR, carry: 0, why: 'Samlar.', dark: false } : { act: 'vila', phase: 'do', tx: q.x, ty: q.y, until: s.now + HOUR, carry: 0, why: 'Vilar.', dark: false };
        Object.assign(p0, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1 });
        valjIProvet(s, p0); alla++; if (['samla', 'jakt', 'fiske'].includes(p0.task!.act) && !p0.task!.sok && !p0.task!.tandmat) n++;
        p0.task = undefined;
      }
      return n / (alla || 1);
    };
    const t = by(20); t.arbBehov!.arb.mat = 1; // en arbetare för maten, så att den andra som samlar fyller raden
    const ledig = valjerMat(t, false), full = valjerMat(t, true);
    return [
      [`varje rad har minst en arbetare (${JSON.stringify(arbRik)})`, minstEn],
      [`maten får fler arbetare när förrådet är tomt (${arbTom.mat}) än när det räcker länge (${arbRik.mat})`, arbTom.mat > arbRik.mat && arbRik.mat === 1],
      [`när maten har sina arbetare väljer färre den (${Math.round(full * 100)} % mot ${Math.round(ledig * 100)} %), men inte ingen (taket är mjukt)`, ledig > 0 && full < ledig],
    ];
  },
};

// de här scenarierna prövar en skada på just den del de säger, utan de finare delarna och utan att delen går förlorad (steg 8.2.1 och 8.2.3)
for (const n of ['kropp', 'halsoflik']) {
  const kor0 = SCENARIER[n]?.kor;
  if (kor0) SCENARIER[n].kor = () => { SIM.HALSA_PROV.grov = true; try { return kor0(); } finally { SIM.HALSA_PROV.grov = false; } };
}

SCENARIER.tiggare = {
  text: 'Steg 10.5.11: den som varken har egen mat eller rätt till mat ur byns förråd ber dem hen möter, och nu ger också en främling: viljan har ett golv (DELA.geFrammande) gånger empatin, seden och överflödet, och är noll för ovänner. Den som fått mat så blir en tiggare i byns ögon. Med budgetens stöd till fattiga äter den fattiga ur förrådet. Golvet gäller den som ber av nöd, inte material',
  kor: () => {
    const ny = () => {
      const s = createState(6, START);
      rikBy(s); setMat(s, {});
      const [a, b, c] = treVuxna(s, 0.3);
      s.people = [a, b, c]; c.x = 90;
      a.bast = b.bast = undefined; getRel(s, a, b).op = 0; // a och b är främlingar
      b.pot.empati = 20; gain(s, b, 'bar', 20); vidForradet(s, a, b);
      return { s, a, b, c };
    };
    // en empatisk främling med överflöd ger
    let { s, a, b, c } = ny();
    let fick = false;
    for (let i = 0; i < 40 && !fick; i++) { a.hunger = 0.3; needLadder(s, a, 1e6); fick = a.hunger > 0.3 && ownFor(s, b, MAT) < 20; }
    const tigger = fick && a.tiggde !== undefined && (s.stat?.tiggare ?? 0) === 1;
    // en ovän ger inget
    ({ s, a, b } = ny()); getRel(s, b, a).op = -10;
    let ovan = false;
    for (let i = 0; i < 40 && !ovan; i++) { a.hunger = 0.3; needLadder(s, a, 1e6); ovan = ownFor(s, b, MAT) < 20; }
    // mer sällan i en by med Självförsörjning
    ({ s, a, b, c } = ny());
    s.seder.v.gemenskap = 1; const samman = SIM.willing(s, b, a, 3, true);
    s.seder.v.gemenskap = -1; const sjalv = SIM.willing(s, b, a, 3, true);
    s.seder.v.gemenskap = 0;
    // inget material: utan nöd ger en främling inget
    const material = SIM.willing(s, b, a, 3);
    // med stöd till fattiga äter den fattiga ur byns förråd, men inte en som inte är fattig
    medLagar(s, [{ id: 'skatt', t: s.now, straff: 4, av: b.id, om: '' }]);
    s.people.forEach(q => { q.forv = { w: q === a ? 1 : 200 } as never; });
    s.budget = { delar: [{ id: 'fattiga', vikt: 1 }] };
    SIM.put(s, 'bar', 50); SIM.budgetDygn(s);
    const fattigAt = SIM.takeFood(s, 0.5, a).n > 0, rikAt = SIM.takeFood(s, 0.5, c).n > 0;
    return [
      ['en empatisk främling med överflöd ger den hungriga mat, och hen blir en tiggare', tigger],
      ['en ovän ger inget', !ovan],
      [`viljan är lägre i en by med Självförsörjning (${samman.toFixed(2)} → ${sjalv.toFixed(2)})`, sjalv < samman && sjalv > 0],
      [`en främling ger inget utan nöd, som material (${material})`, material === 0],
      ['med stöd till fattiga äter den fattiga ur byns förråd', fattigAt && !rikAt],
    ];
  },
};

// blodet blir smuts när det ruttnar (steg 16.3.181)
SCENARIER.blodsmuts = {
  text: 'Blodet blir smuts när det ruttnar (steg 16.3.181, Smutsen i vården): en sårad som vårdas där hen blödde får inget sår smutsat av platsen, för färskt blod är ingen smuts, oavsett vems det är. Samma plats en dag senare i spelet, när blodet legat så länge att det börjat ruttna (BLODET.haller), är smutsig, och ett sår som vårdas där blir smutsigt av platsen och oftare infekterat',
  kor: () => {
    const { skada, vardGor, smutsigPlats, blodas, blodOf, blodNu, blodRuttet, BLODET, DAY } = SIM;
    const s = createState(5, START);
    klockan(s, 10);
    const [g, q] = treVuxna(s, 1);
    g.kunskap = {}; g.smutsH = undefined;
    s.blod = undefined; s.flackar = undefined;
    const c = bynsMitt(s), x0 = c.x + 6.5, y0 = c.y + 6.5;
    const fyll = (x: Person) => Object.assign(x, { rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: 1, blod: 1, task: undefined });
    fyll(g); fyll(q); q.skador = undefined;
    q.x = x0; q.y = y0; g.x = x0 + 0.6; g.y = y0;
    const renForst = !smutsigPlats(s, x0, y0);
    // q får ett bett och blöder på platsen; g vårdar hen där med rena händer
    skada(s, q, 'armV', 'bett', 0.7, 'jakt', '');
    const w = q.skador![q.skador!.length - 1]!;
    const blodHar = blodOf(s).filter(b => Math.abs(b.x - x0) <= 1.5 && Math.abs(b.y - y0) <= 1.5 && blodNu(b, s.now) > 0).length;
    setAmount(s, 'mossa', 4);
    vardGor(s, g, q, w, 'forband');
    const forstRen = w.pl === undefined && w.sh === undefined, platsNu = smutsigPlats(s, x0, y0);
    // någon annans färska blod bredvid (en slakt) är inte heller smuts
    const t0 = s.now;
    blodas(s, x0 + 1, y0, 'slakt', 1);
    const annatFarskt = smutsigPlats(s, x0, y0);
    s.blod = blodOf(s).filter(b => b.t !== t0 || Math.abs(b.x - (x0 + 1)) > 0.5); // slaktblodet tas bort igen, bettets blod blir kvar
    // en dag senare i spelet: blodet ligger kvar men har börjat ruttna
    s.now += DAY;
    const kvar = blodOf(s).filter(b => Math.abs(b.x - x0) <= 1.5 && Math.abs(b.y - y0) <= 1.5 && blodNu(b, s.now) > 0);
    const ruttet = kvar.some(b => blodRuttet(b, s.now)), senare = smutsigPlats(s, x0, y0);
    fyll(q); q.skador = undefined; q.x = x0; q.y = y0;
    skada(s, q, 'armH', 'bett', 0.7, 'jakt', '');
    const w2 = q.skador![q.skador!.length - 1]!;
    vardGor(s, g, q, w2, 'forband');
    const sedanSmutsig = w2.pl === 1;
    // verkan: andelen infekterade sår som vårdas på platsen med färskt eget blod mot på samma plats med ruttet blod
    const lak = (x: SIM.Skada) => { for (let m = 0; m < 6 * 60 && x.inf === undefined; m++) { q.blod = 1; SIM.halsaSteg(s, q, 60); } return x.inf !== undefined ? 1 : 0; };
    const prov = (n: number, alder: number) => {
      let inf = 0;
      for (let i = 0; i < n; i++) {
        s.blod = undefined; s.flackar = undefined; fyll(q); q.skador = undefined; q.x = x0; q.y = y0;
        const nu = s.now; s.now -= alder; skada(s, q, 'armV', 'skarsar', 0.05, 'jakt', ''); q.skador = undefined; s.now = nu; // blodet som ligger där sedan förut
        skada(s, q, 'armV', 'bett', 0.7, 'jakt', '');
        const x = q.skador![q.skador!.length - 1]!;
        setAmount(s, 'mossa', 2);
        vardGor(s, g, q, x, 'forband');
        inf += lak(x);
        s.now += 3 * HOUR;
      }
      return inf / n;
    };
    const N = 300, farskt = prov(N, 0), gammalt = prov(N, BLODET.haller * DAY + HOUR);
    return [
      [`platsen är ren innan någon blöder där (${renForst}), och bettet lägger blod där (${blodHar} fläckar)`, renForst && blodHar > 0],
      [`den sårade vårdas där hen blödde utan att platsen räknas som smutsig (platsen ${platsNu}, såret rent ${forstRen})`, !platsNu && forstRen],
      [`någon annans färska blod bredvid räknas inte heller som smuts (${annatFarskt})`, !annatFarskt],
      [`en dag senare i spelet ligger blodet kvar (${kvar.length} fläckar) och har börjat ruttna (${ruttet}), och platsen räknas som smutsig (${senare})`, kvar.length > 0 && ruttet && senare],
      [`ett sår som vårdas där då blir smutsigt av platsen (${sedanSmutsig})`, sedanSmutsig],
      [`sår som vårdas på ruttet blod blir oftare infekterade (${(gammalt * 100).toFixed(0)} %) än sår som vårdas i färskt blod (${(farskt * 100).toFixed(0)} %)`, gammalt > farskt * 1.4],
    ];
  },
};

// små sår levrar sig, och knytnävens krossår blöder lite (steg 16.3.182)
SCENARIER.smasar = {
  text: 'Små sår levrar sig (steg 16.3.182, Tre storlekar): ett litet skärsår (grad under HALSA.vardFel) slutar blöda av sig självt utan vård, medan ett medelstort blöder längre. Knytnäven spräcker huden lite (VAPEN.hud): slagsmålen i vredesmod (misshandeln, humor.ts) ger krossår med knytnävens hud, och de levrar sig utan vård utan att någon ropar på hjälp eller tappar mycket blod. Slagsmål med knytnävar i striden ger ingen stor blödning, och ett lika svårt krossår av en sten är ett stort sår som blöder tills någon vårdar det',
  kor: () => {
    const { skada, halsaSteg, blodning, sarStorlek, nyStrid, stridTillSlut, vapenHud, utbrottBorjar } = SIM;
    const s = createState(5, START);
    klockan(s, 10);
    const [q, p] = treVuxna(s, 1);
    const fyll = () => Object.assign(q, { rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: 1, blod: 1, task: undefined, skador: undefined, ropT: undefined });
    // timmarna utan vård tills blödningen slutat (Infinity om den inte slutat inom tim timmar)
    const utanVard = (tim: number) => { for (let m = 0; m < tim * 60; m++) { if (blodning(q) === 0) return m / 60; halsaSteg(s, q, 60); } return blodning(q) === 0 ? tim : Infinity; };
    // ett litet och ett medelstort skärsår utan vård
    fyll(); skada(s, q, 'armV', 'skarsar', 0.1, 'olycka', '');
    const litet = sarStorlek(q.skador![0]!), litetTim = utanVard(3), litetBlod = q.blod!;
    fyll(); skada(s, q, 'armV', 'skarsar', 0.4, 'olycka', '');
    const medelTim = utanVard(3);
    // misshandeln i vredesmod: p slår q med knytnävarna, och såren får ligga utan vård
    let kross = 0, allaHud = true, levrar = 0, ropar = 0, blodKvar = 1, prov = 0, blodProv = 0;
    for (let i = 0; i < 40; i++) {
      fyll(); p.angr = undefined;
      utbrottBorjar(s, p, 'misshandel', q);
      const kr = (q.skador ?? []).filter(w => w.k === 'krossar');
      if (!kr.length) continue;
      prov++; kross += kr.length;
      if (!kr.every(w => w.hud === vapenHud('hand'))) allaHud = false;
      if (q.ropT !== undefined) ropar++;
      for (let m = 0; m < 180 && kr.some(w => w.b > 0); m++) halsaSteg(s, q, 60);
      if (kr.every(w => w.b <= 0)) levrar++;
      // ett benbrott som går upp är ett eget stort sår (halsa.ts, oppetBrott): blodet mäts där bara krossåren blöder
      if ((q.skador ?? []).every(w => w.k === 'krossar' || SIM.SKADOR[w.k].blod === 0)) { blodProv++; blodKvar = Math.min(blodKvar, q.blod!); }
    }
    // slagsmål med knytnävar i striden: ingen tappar mycket blod
    const m = (id: number, sida: 0 | 1, styrka: number) => ({ id, namn: `K${id}`, sida, st: { styrka, uthallighet: 12, mod: 14, smidighet: 12, skicklighet: 12 }, vapen: 'hand' as SIM.Vapen, klader: [], fart: 1, x: sida ? 12 : 8, y: 7 });
    let minBlod = 1, traffar = 0;
    for (let f = 1; f <= 200; f++) {
      const st = stridTillSlut(nyStrid({ avsikt: 'slagsmal', w: 20, h: 14, kampar: [m(1, 0, 10 + (f % 9)), m(2, 1, 10 + ((f * 7) % 9))] }, f));
      for (const k of st.kampar) { minBlod = Math.min(minBlod, k.blod); traffar += k.skador.length; }
    }
    // misshandelns svåra krossår (graden 0,3–0,7): av knytnäven ett litet sår, av en sten ett stort
    fyll(); skada(s, q, 'bal', 'krossar', 0.65, 'drap', '', false, undefined, undefined, vapenHud('hand'));
    const naveStorlek = sarStorlek(q.skador![0]!), naveTim = utanVard(3), naveBlod = q.blod!;
    fyll(); skada(s, q, 'bal', 'krossar', 0.65, 'drap', '');
    const stenStorlek = sarStorlek(q.skador![0]!), stenTim = utanVard(3), stenBlod = q.blod!;
    return [
      [`ett litet skärsår (${litet}) slutar blöda utan vård (efter ${litetTim.toFixed(1)} timmar, blodet ${litetBlod.toFixed(3)})`, litet === 'litet' && litetTim <= 1.5 && litetBlod > 0.97],
      [`ett medelstort skärsår blöder längre (${medelTim === Infinity ? 'mer än 3' : medelTim.toFixed(1)} timmar)`, medelTim > litetTim * 2],
      [`misshandeln med knytnävar ger krossår (${kross} st i ${prov} av 40 misshandlar), alla med knytnävens hud ${vapenHud('hand')} (${allaHud})`, prov >= 10 && allaHud],
      [`knytnävens krossår levrar sig utan vård inom tre timmar (${levrar} av ${prov}), ingen ropar på hjälp (${ropar}) och blodet är som minst ${blodKvar.toFixed(3)} (i ${blodProv} där bara krossåren blöder)`, prov > 0 && levrar === prov && ropar === 0 && blodProv >= 10 && blodKvar > 0.97],
      [`ingen tappar mycket blod i 200 slagsmål med knytnävar i striden (${traffar} sår, som minst ${minBlod.toFixed(3)} blod kvar)`, traffar > 0 && minBlod > 0.95],
      [`ett krossår av grad 0,65 av knytnäven är ${naveStorlek} och levrar sig (${naveTim.toFixed(1)} timmar, blodet ${naveBlod.toFixed(3)})`, naveStorlek === 'litet' && naveTim <= 1.5 && naveBlod > 0.95],
      [`samma krossår av en sten är ${stenStorlek} och blöder utan vård (${stenTim === Infinity ? 'mer än 3' : stenTim.toFixed(1)} timmar, blodet ${stenBlod.toFixed(3)})`, stenStorlek === 'stort' && stenTim === Infinity && stenBlod < naveBlod],
    ];
  },
};

// varför ingen vårdade (steg 16.3.183): ropet når den närmaste, och det stora såret under förbandet trycks på
SCENARIER.blodvard = {
  text: 'Varför ingen vårdade (steg 16.3.183, Själv eller andra och Tiden kvar): den som skadas ropar, och den närmaste vakna vuxna avbryter det hen gör och går dit. Ett stort sår blöder också under förbandet, så trycket behövs så länge det blöder: den som vårdar trycker vidare, och den skadade själv likaså, i stället för att gå därifrån. En blödande i byn med en frisk vuxen intill får vård',
  kor: () => {
    const { skada, blodning, HALSA, vardNasta } = SIM;
    const prov = (seed: number, del: SIM.Kroppsdel, slag: SIM.SkadaTyp, g: number) => {
      const s = createState(seed, START);
      klockan(s, 10);
      for (let i = 0; i < 12; i++) step(s, BEAT); // byn är i gång en timme
      // den friska vuxna mitt i ett längre arbete, och den skadade bredvid
      const vuxna = living(s).filter(r => ageOf(r, s.now) >= SIM.ALDER.vuxen && kanGa(r) && SIM.vaken(r));
      const h = vuxna.find(r => r.task && r.task.act !== 'varda' && SIM.larmAvbryter(r.task, 'rop') && r.task.until > s.now + 10 * 60e3) ?? vuxna[1];
      const q = vuxna.find(r => r !== h)!;
      const forut = h.task?.act ?? 'inget', till = h.task?.until ?? s.now;
      Object.assign(q, { task: undefined, x: h.x + 1, y: h.y, rest: 1, toa: 1, hunger: 1, torst: 1, warm: 1, health: 1, blod: 1 });
      skada(s, q, del, slag, g, 'olycka', '');
      const { d: sd, k: sk } = q.skador![q.skador!.length - 1]!, t0 = s.now; // delen kan bli en finare del (finDel i halsa.ts)
      const sar = () => q.skador?.find(x => x.d === sd && x.k === sk);
      let kom = -1, trycktAvAndra = 0, prov2 = 0, slutadeMin = -1;
      for (let m = 1; m <= 60; m++) {
        step(s, 60);
        if (kom < 0 && living(s).some(r => r !== q && r.task?.act === 'varda' && r.task.ref === q.id)) kom = m;
        const w = sar();
        if (w && w.b === 0 && slutadeMin < 0) slutadeMin = m;
        if (m >= 20 && w && w.b > 0) { prov2++; if (w.tr !== undefined) trycktAvAndra++; }
      }
      const w = sar()!;
      const full = blodning({ ...q, skador: [{ ...w, tr: undefined, f: undefined }] } as SIM.Person);
      return { s, q, h, forut, kom, avbrot: kom >= 0 && till > t0 + kom * 60e3, trycktAvAndra, prov2, slutadeMin, flode: blodning(q), full, w };
    };
    // ett stort sticksår i bålen: det går inte att snöra av, och byn har ingen nål att sy med
    const stora = [5, 1, 2].map(seed => prov(seed, 'bal', 'sticksar', 0.7));
    // ett medelstort skärsår i armen: förbandet stoppar det
    const medel = [5, 1].map(seed => prov(seed, 'armV', 'skarsar', 0.4));
    // ett stort sår under ett förband som håller blöder, och trycket står i vården för den som vårdar och den skadade själv
    const st = stora[0], forband = { ...st.w, f: 2 as const, fT: st.s.now, tr: st.h.id, fg: undefined };
    const listan = (g: SIM.Person) => vardNasta(st.s, { ...st.q, skador: [forband] } as SIM.Person, g).map(x => x.k);
    const bada = listan(st.h).includes('trycka') && listan(st.q).includes('trycka');
    const vem = (r: ReturnType<typeof prov>) => `${r.h.name} från ${r.forut}`;
    return [
      [`den närmaste vuxna avbryter det hen gör och går till den som skadats: ${stora.concat(medel).map(r => `${vem(r)} efter ${r.kom} min${r.avbrot ? '' : ' (inget avbrott)'}`).join(', ')}`, stora.concat(medel).every(r => r.kom >= 1 && r.kom <= 5 && r.avbrot)],
      [`det medelstora såret får förband och slutar blöda inom tio minuter (${medel.map(r => `${r.slutadeMin} min`).join(', ')})`, medel.every(r => r.slutadeMin >= 1 && r.slutadeMin <= 10)],
      [`det stora såret i bålen trycks på nästan hela tiden från tjugo minuter, av vårdaren eller den skadade själv (${stora.map(r => `${r.trycktAvAndra} av ${r.prov2} min`).join(', ')})`, stora.every(r => r.prov2 > 0 && r.trycktAvAndra >= r.prov2 * 0.9)],
      [`under trycket blöder det stora såret som HALSA.tryck gånger förbandets del av flödet (${stora.map(r => `${(r.flode / r.full).toFixed(3)} mot ${(HALSA.tryck * HALSA.forbandStor[r.w.f ?? 0]!).toFixed(3)}`).join(', ')})`, stora.every(r => r.w.tr !== undefined && Math.abs(r.flode / r.full - HALSA.tryck * HALSA.forbandStor[r.w.f ?? 0]!) < 0.01)],
      [`ett stort sår under ett förband som håller kan tryckas på, av den som vårdar och av den skadade själv (${bada ? 'ja' : 'nej'})`, bada],
      [`på en timme förlorar den med det stora såret högst 60 % av det hen hade förlorat utan tryck (${stora.map(r => `${(1 - (r.q.blod ?? 1)).toFixed(2)} mot ${r.full.toFixed(2)}`).join(', ')})`, stora.every(r => 1 - (r.q.blod ?? 1) <= 0.6 * r.full)],
    ];
  },
};

// smutsen i vården (steg 16.3.104): platsen och händerna
SCENARIER.smutshander = {
  text: 'Smutsen i vården (steg 16.3.104, 9.5.24): den som slaktat, rensat fisk, tömt latrinen, gått på toa eller tagit i en död kropp (smutsar i ACTS) har smutsiga händer tills hen badat eller sköljt dem, och ett sår som vårdas med dem blir oftare infekterat än ett som vårdas med rena händer. Den som kan Rena händer går om vattnet på vägen och sköljer dem när det hinns, och hens sår blir mer sällan infekterade; när den skadade förblöder går hen direkt. Ett sår som fås eller vårdas på eller bredvid blod som börjat ruttna, en toa-hög eller slaktbänken blir oftare infekterat än ett på en ren plats',
  kor: () => {
    const { halsaSteg, skada, vardGor, handerEfter, blodas, skoljForst, drickPlats } = SIM;
    const s = createState(5, START);
    klockan(s, 10);
    const [g, q] = treVuxna(s, 1);
    g.kunskap = {};
    const c = bynsMitt(s), x0 = c.x + 0.5, y0 = c.y + 2.5;
    const fyll = (x: Person) => Object.assign(x, { rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: 1, blod: 1, task: undefined });
    // handlingarna som smutsar: toa genom taskStep (klar i steget), slakten, rensningen, latrinen och den döda kroppen genom raden i ACTS
    fyll(g); g.smutsH = undefined; g.x = x0; g.y = y0;
    g.task = { act: 'toa', phase: 'do', tx: g.x, ty: g.y, until: s.now + 1000, carry: 0, why: '' } as Person['task'];
    step(s, BEAT);
    const toaSmutsar = g.smutsH !== undefined;
    const smutsar = (['slakta', 'rensa', 'tomma_latrin', 'begrava', 'avliva'] as SIM.Act[]).every(a => { g.smutsH = undefined; handerEfter(g, a, s.now); return g.smutsH !== undefined; });
    handerEfter(g, 'bada', s.now); const badRen = g.smutsH === undefined;
    handerEfter(g, 'slakta', s.now); handerEfter(g, 'hugga' as SIM.Act, s.now); const huggaSmutsig = g.smutsH !== undefined;
    // många likadana stora bett fås på platsen A och vårdas med ett förband av mossa på platsen B (sex rutor bort, där det egna
    // blodet från A inte ligger), med smutsiga eller rena händer, och får läka i sex timmar (blodet fylls på så att ingen förblöder);
    // andelen som blir infekterade jämförs. fas = platsen A görs smutsig, vas = platsen B görs smutsig
    const A = { x: x0 + 6, y: y0 }, B = { x: x0 + 6, y: y0 + 6 };
    const lak = (w: SIM.Skada) => { for (let m = 0; m < 6 * 60 && w.inf === undefined; m++) { q.blod = 1; halsaSteg(s, q, 60); } return w.inf !== undefined ? 1 : 0; };
    const prov = (n: number, hander: () => void, fas?: () => void, vas?: () => void) => {
      let inf = 0;
      for (let i = 0; i < n; i++) {
        g.kunskap = {}; s.blod = undefined; s.flackar = undefined;
        fyll(q); q.skador = undefined; q.x = A.x; q.y = A.y;
        fas?.();
        skada(s, q, 'armV', 'bett', 0.7, 'jakt', '');
        const w = q.skador![q.skador!.length - 1]!;
        s.blod = undefined; s.flackar = undefined; q.x = B.x; q.y = B.y;
        vas?.();
        hander();
        setAmount(s, 'mossa', 2);
        vardGor(s, g, q, w, 'forband');
        inf += lak(w);
        s.now += 3 * HOUR;
      }
      return inf / n;
    };
    const N = 300, rent = () => { g.smutsH = undefined; };
    setAmount(s, 'tval', 0);
    const slaktat = prov(N, () => handerEfter(g, 'slakta', s.now));
    const rena = prov(N, rent);
    // platsen: blodet, toa-högen och slaktbänken bredvid rutan där såret fås, och blodet bredvid rutan där det vårdas
    // blodet bredvid har legat så länge att det börjat ruttna (steg 16.3.181: färskt blod är ingen smuts)
    const gammaltBlod = (x: number, y: number, sort: SIM.BlodSort) => { const nu = s.now; s.now -= SIM.BLODET.haller * SIM.DAY + HOUR; blodas(s, x, y, sort, 1); s.now = nu; };
    const blodFas = prov(N, rent, () => gammaltBlod(A.x + 1, A.y, 'skada'));
    const toaFas = prov(N, rent, () => { s.flackar = [{ k: 'toa', i: tileOf(A.x + 1, A.y), n: 1, t: s.now }]; });
    const blodVas = prov(N, rent, undefined, () => gammaltBlod(B.x + 1, B.y, 'slakt'));
    const bank: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'slaktbank', x: Math.floor(A.x) + 1, y: Math.floor(A.y), kvar: 0 };
    (s.stationer ??= []).push(bank); SIM.touch(s);
    const bankFas = prov(N, rent);
    s.stationer = s.stationer.filter(t => t !== bank); SIM.touch(s);
    // sköljningen på riktigt: g kan Rena händer och har just slaktat, q har ett bett och ligger medvetslös. g får uppgiften att vårda
    // q som valet ger den (skoljForst), och simuleringen går tills vården är klar. Händerna ska vara rena först vid vattnet
    const t0 = createState(5, START);
    klockan(t0, 10);
    const [tg, tq] = treVuxna(t0, 1);
    t0.people = [tg, tq];
    const tc = bynsMitt(t0);
    const varda = (forblod: boolean, skolj = true) => {
      const u = cloneState(t0), vg = SIM.byId(u, tg.id)!, vq = SIM.byId(u, tq.id)!;
      fyll(vg); fyll(vq); vg.kunskap = {}; SIM.learnK(vg, 'renahander', 1, u.now); vg.forbandMed = 5;
      Object.assign(vg, SIM.freeNear(u, tc.x, tc.y + 2)); Object.assign(vq, SIM.freeNear(u, tc.x + 4, tc.y + 2));
      skada(u, vq, forblod ? 'benV' : 'armV', forblod ? 'skarsar' : 'bett', forblod ? 1 : 0.7, 'jakt', '');
      // den som förblöder har en kvarts timme kvar (blodet hålls där), den andra fylls på
      const blod = () => { vq.blod = forblod ? SIM.HALSA.blodDod + 0.25 * SIM.blodning(vq) : 1; };
      blod();
      const w = vq.skador![vq.skador!.length - 1]!;
      handerEfter(vg, 'slakta', u.now);
      const ligger = { x: vq.x, y: vq.y }, svimma = () => { Object.assign(vq, ligger); vq.svimmat = true; vq.task = { act: 'medvetslos', phase: 'do', tx: vq.x, ty: vq.y, until: u.now + HOUR, carry: 0, why: '' }; }; // q ligger medvetslös där hen skadades
      svimma();
      const d = SIM.vardVal(u, vg, false)!; // vården som valet ger
      vg.task = { act: 'varda', phase: 'go', tx: d.spot.x, ty: d.spot.y, until: u.now + SIM.GA_TID, carry: 0, ref: d.ref, why: d.why, stanna: d.stanna };
      if (skolj) skoljForst(u, vg, vg.task); // (utan: det som händer när sköljningen inte görs, att jämföra med)
      const vatten = drickPlats(u, vg), omvag = vg.task.skolj === 1;
      let vidVatten = Infinity, renVid = Infinity;
      for (let i = 0; i < 2000 && vg.task?.act === 'varda' && vg.task.phase !== 'back' && SIM.alive(vq); i++) { // till vården är gjord (sedan bärs hen hem)
        svimma(); blod();
        step(u, 2);
        if (vatten) vidVatten = Math.min(vidVatten, Math.hypot(vg.x - vatten.x, vg.y - vatten.y));
        if (vg.smutsH === undefined && renVid === Infinity) renVid = vatten ? Math.hypot(vg.x - vatten.x, vg.y - vatten.y) : Infinity;
      }
      return { u, vq, w, omvag, vidVatten, renVid };
    };
    // infektionerna: sår som vårdats av den som gått om vattnet, mot samma vård utan sköljningen (händerna smutsiga). Varje vård
    // görs på riktigt, och såret den lämnar får läka M gånger
    const K = 6, M = 60, lakSar = (r: ReturnType<typeof varda>) => {
      let n = 0;
      for (let m = 0; m < M; m++) { const w = { ...r.w, inf: undefined }; r.vq.skador = [w]; for (let i = 0; i < 3 * 60 && w.inf === undefined; i++) { r.vq.blod = 1; halsaSteg(r.u, r.vq, 60); } n += w.inf !== undefined ? 1 : 0; r.u.now += HOUR; }
      return n / M;
    };
    let skolj = 0, utan = 0, alltidOmvag = true, alltidRen = true, utanSmutsig = true;
    for (let k = 0; k < K; k++) {
      t0.now += 10 * SIM.MIN; // samma dag, lite senare
      const r = varda(false), r0 = varda(false, false);
      alltidOmvag &&= r.omvag && r.vidVatten < 1.5 && r.renVid < 1.5; alltidRen &&= !r.w.sh && !!r.w.f; utanSmutsig &&= !!r0.w.sh && !!r0.w.f;
      skolj += lakSar(r) / K; utan += lakSar(r0) / K;
    }
    const fb = varda(true);
    return [
      [`den som går på toa har smutsiga händer när det är gjort (${toaSmutsar}), och slakten, fisken, latrinen och den döda kroppen smutsar dem (${smutsar}); badet gör dem rena (${badRen}), att hugga ved inte (${huggaSmutsig})`, toaSmutsar && smutsar && badRen && huggaSmutsig],
      [`ett bett som vårdas av en som just slaktat blir oftare infekterat (${(slaktat * 100).toFixed(0)} %) än med rena händer (${(rena * 100).toFixed(0)} %)`, slaktat > rena * 1.4],
      [`den som kan Rena händer och har slaktat går om vattnet på vägen till den skadade, och händerna blir rena först där (${alltidOmvag}); såren vårdas med rena händer (${alltidRen})`, alltidOmvag && alltidRen],
      [`hens sår blir mer sällan infekterade (${(skolj * 100).toFixed(0)} %) än samma vård utan sköljningen, med händerna smutsiga (${(utan * 100).toFixed(0)} %, smutsiga ${utanSmutsig})`, utanSmutsig && skolj * 1.4 < utan],
      [`när den skadade förblöder går hen direkt utan att skölja (omväg ${fb.omvag}), och såret vårdas med smutsiga händer (${!!fb.w.sh})`, !fb.omvag && !!fb.w.sh],
      [`ett bett som fås bredvid en blodfläck (${(blodFas * 100).toFixed(0)} %), en toa-hög (${(toaFas * 100).toFixed(0)} %) eller slaktbänken (${(bankFas * 100).toFixed(0)} %) blir oftare infekterat än på en ren plats (${(rena * 100).toFixed(0)} %)`, blodFas > rena * 1.4 && toaFas > rena * 1.4 && bankFas > rena * 1.4],
      [`ett bett som vårdas bredvid en blodfläck blir oftare infekterat (${(blodVas * 100).toFixed(0)} %) än på en ren plats (${(rena * 100).toFixed(0)} %)`, blodVas > rena * 1.4],
    ];
  },
};

// steg 16.3.543
SCENARIER.stoldregel = {
  lang: true,
  env: { BALANS: 'bjorn.chans=0' }, // ingen björn dödar familjen innan fältet är lagt, som i utsadesbruk
  text: 'All stöld följer en regel: man stjäl när behovet av saken är större än empatin delad med 17. Vanliga människor tar aldrig andras frön, flinta eller ved till ett arbete, de med låg empati gör det ibland och hellre av en ovän, den svältande stjäl mat som förut, och den som miste sina frön blir argare än den som miste en näve hö',
  kor: () => {
    const VAD = ['artfron', 'flinta', 'ved'], N = 16, koll: [string, boolean][] = [];
    // tre vuxna som kan allt i en by utan redskap och material: b är osams med a, c är en vän. Projekten räknas innan b och c får sitt
    const ny = (emp: number, nr = 0) => {
      const s = createState(6, START); rikBy(s); tomtForrad(s); klockan(s, 9);
      s.ting = [];
      const [a, b, c] = treVuxna(s, 1, q => { q.warm = 1; q.tek = Object.fromEntries(TEKNIK.map(t => [t.id, 1])); q.pot.empati = 10; });
      s.people = [a, b, c]; a.pot.empati = emp;
      getRel(s, a, b).op = -40; getRel(s, a, c).op = 40; b.x = c.x = 90;
      for (const k of VAD) SIM.put(s, k, N, { [b.id]: N }); // något att arbeta med, så att projekten och fältet har ett värde
      SIM.arbetsTimme(s); SIM.projektSaknarRakna(s);
      s.rngs = { dela: nr * 7919 + 1 }; a.rngs = { dela: nr * 7919 + 1 };
      return { s, a, b, c };
    };
    const emp = (s: SIM.State, p: Person) => stat(p, 'empati', s.now);
    // många vanliga: ingen väljer det (getable) och ingen tar det
    for (const k of VAD) {
      let stal = 0, kan = 0, n = 0;
      for (const e of [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]) { const { s, a, b } = ny(e, e); n++; if (getable(s, a, k) > 0) kan++; takeMaterial(s, a, k, 1); if (b.stulet?.length || ownsAmount(s, b, k) !== N) stal++; }
      koll.push([`${n} vanliga människor saknar ${SIM.sakNamn(k).toLowerCase()} till ett arbete som är värt ${SIM.sakensVarde(ny(10).s, k).toFixed(2)}: ${kan} räknar med andras och ${stal} stjäl`, kan === 0 && stal === 0]);
      const lag = [1, 1.5, 2, 2.5, 3, 3.3].map(e => { const { s, a, b } = ny(e); const g = getable(s, a, k) > 0; takeMaterial(s, a, k, 1); return { e: emp(s, a), g, stal: ownsAmount(s, b, k) === N - 1 && !!b.stulet?.some(x => x.k === k && x.av === a.id && x.n === 1) }; });
      const tjuvar = lag.filter(x => x.stal);
      koll.push([`med låg empati gör några det, och de med lägst först (${lag.map(x => `${x.e.toFixed(1)}: ${x.stal ? 'stjäl' : 'nej'}`).join(', ')})`, tjuvar.length > 0 && lag.every(x => x.g === x.stal) && lag.every(x => x.stal || tjuvar.every(y => y.e < x.e))]);
    }
    // hellre av en ovän, av en ägare i taget
    let ovan = 0, van = 0;
    for (let i = 0; i < 40; i++) { const { s, a, b, c } = ny(1, i); SIM.put(s, 'flinta', N, { [c.id]: N }); takeMaterial(s, a, 'flinta', 1); if (ownsAmount(s, b, 'flinta') === N - 1) ovan++; else if (ownsAmount(s, c, 'flinta') === N - 1) van++; }
    koll.push([`tjuven tar hellre av en ovän (${ovan} av 40) än av en vän (${van})`, ovan + van === 40 && ovan >= 28 && van > 0]);
    // familjen: partnerns och barnets frön är ingen stöld, också för den med hög empati
    { const { s, a, b } = ny(19); a.partner = b.id; b.partner = a.id; const f = getable(s, a, 'artfron'); takeMaterial(s, a, 'artfron', 2);
      koll.push([`partnerns frön får den med hög empati ta (${f} av ${N}), och det är ingen stöld`, f === N && ownsAmount(s, b, 'artfron') === N - 2 && !b.stulet?.length && !s.stat?.stold_artfron]); }
    // svälten: som förut, efter hur nära döden hen är
    const svalt = (e: number, halsa0: number) => { const { s, a, b } = ny(e); setMat(s, {}); gain(s, b, 'bar', 5); a.hunger = 0; a.health = halsa0; vidForradet(s, a); needLadder(s, a, 1); return ownFor(s, b, MAT) < 5 && !!b.stulet?.some(x => x.k === 'mat'); };
    const nara = svalt(10, 0.2), langt = svalt(10, 0.8), hog = svalt(20, 0.02);
    koll.push([`en vanlig människa som svälter stjäl mat när hen håller på att dö (${nara}), inte innan (${langt}), och den med mycket hög empati aldrig (${hog})`, nara && !langt && !hog]);
    // graven: samma regel
    const graven = (e: number) => { const { s, a, c } = ny(e); setAmount(s, 'flinta', 0); s.gravar = [{ x: 40, y: 40, t: s.now, vem: 999, namn: 'Ur', saker: [{ k: 'flinta', n: 2, c: 1, t: s.now }] } as any]; void c; return SIM.sumOf(takeMaterial(s, a, 'flinta', 1)); };
    const gl = graven(1), gv = graven(10);
    koll.push([`flintan ur en grav tar den med låg empati (${gl}), inte en vanlig människa (${gv})`, gl === 1 && gv === 0]);
    // vad saken betydde: hur mycket sämre relationen blir när den bestulne märker det
    const ilska = (k: string, har: number, n: number, gammal = false) => {
      const { s, a, b } = ny(10), slag = k === 'mat' ? 'bar' : k; setMat(s, {}); setAmount(s, slag, 0); if (har) SIM.put(s, slag, har, { [b.id]: har });
      if (gammal) b.stulet = [{ av: a.id, k, n, l: true }]; else SIM.stole(s, a, b, k, n);
      const fore = getRel(s, a, b).op; SIM.noticeTheft(s, b, k); return { v: fore - getRel(s, a, b).op, tanke: b.thoughts.some(t => t.text.includes('tog av det jag sparat')), rykte: SIM.intryckOm(b, a.id, 'tjuv')?.v ?? 0, borta: !b.stulet };
    };
    const fro = ilska('artfron', 0, N), ho = ilska('torrgras', 4, 1), mat = ilska('mat', 0, 1), matRik = ilska('mat', 30, 1), gammal = ilska('flinta', 0, 1, true);
    koll.push([`den som miste sina frön blir argare (relationen ${fro.v.toFixed(1)} sämre) än den som miste en näve hö (${ho.v.toFixed(1)}), högst ${DELA.stoldOp}`, fro.v > 10 && fro.v <= DELA.stoldOp && ho.v < 1.5]);
    koll.push([`maten i en svält betyder mer (${mat.v.toFixed(1)}) än en portion för den som har gott om mat (${matRik.v.toFixed(1)})`, mat.v > 2 * matRik.v && matRik.v > 0]);
    koll.push([`tanken och ryktet följer med: fröna ger båda (rykte ${fro.rykte.toFixed(2)}), höet inget`, fro.tanke && fro.rykte > 0 && !ho.tanke && ho.rykte === 0]);
    koll.push([`en gammal sparad by med en lindrig stöld i minnet går vidare: den bestulne märker den (${gammal.v.toFixed(1)})`, gammal.borta && gammal.v > 0]);
    // i en hel by: en familj äger alla frön och flintan, och de andra kan odla men har inga
    const by = (e: number) => {
      const s = createState(6, START); s.kal = nyKalender(s.now, 1); klockan(s, 7); tandEld(s);
      for (const k of SIM.FALTFRO) setAmount(s, k, 0);
      const p = living(s).find(q => ageOf(q, s.now) >= SIM.ALDER.vuxen)!, fam = SIM.familjOf(s, p.id);
      for (const q of living(s)) { q.tek = { ...q.tek, odling: 1 }; q.pot.empati = e; for (const f of fam) if (!fam.includes(q)) getRel(s, q, f).op = -40; }
      setAmount(s, 'flinta', 0); SIM.put(s, 'artfron', 16, { [p.id]: 16 }); SIM.put(s, 'flinta', 6, { [p.id]: 6 });
      kor(s, 48);
      return { fro: s.stat?.stold_artfron ?? 0, alla: Object.entries(s.stat ?? {}).filter(([k]) => k.startsWith('stold_') && k !== 'stold_mat').reduce((n, [, v]) => n + v, 0), falt: SIM.faltOf(s).some(f => fam.some(q => q.id === f.agare)) };
    };
    const v = by(10), l = by(1);
    koll.push([`en by med vanliga människor i två dygn (två år i spelet): ${v.alla} saker stulna till arbeten, och familjen med fröna lägger sitt fält (${v.falt})`, v.alla === 0 && v.falt]);
    koll.push([`samma by där alla har låg empati: ${l.alla} saker stulna, varav ${l.fro} frön`, l.alla > 0]);
    return koll;
  },
};
