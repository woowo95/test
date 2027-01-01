// Scenarier för fas 15, grupp 14 (steg 15.1.129–15.1.140).
import * as SIM from '../../sim';
import { START } from '../kor';
import { annanSlump, SCENARIER, jaktFran, smygPlats, jaktKlart, smygTill, klockan, kor, tandEld, testBy } from './hjalp';

// en jägare fångar haren d: den är borta ur gruppen och bärs (jaktRad och taUpp i jakt.ts)
function fanga(s: SIM.State, p: SIM.Person, d: { id: number; x: number; y: number }) {
  const tk: SIM.Task = { act: 'jakt', phase: 'do', tx: d.x, ty: d.y, until: s.now + SIM.HOUR, carry: 0, why: 'test' };
  p.task = tk; SIM.dodaDjur(s, d.id); tk.carry += SIM.DJUR.kanin.mat;
}

SCENARIER.harutjakt = {
  lang: true,
  text: 'Steg 15.1.129 och 15.1.200: hararna jagas ut. Hararna ligger i ett bestånd som flockarterna: en fälld hare är borta ur gruppen och räknas en gång, en by som fäller tio harar i ett område har färre synliga harar där ett dygn senare än en by som inte jagar, och beståndet växer tillbaka',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s, 10);
    const g0 = SIM.grupperOf(s).sort((a, b) => b.n - a.n)[0]!, orord = SIM.cloneState(s), p = SIM.living(s)[0]!;
    const syns = (b: SIM.State) => SIM.djurOf(b, b.now, []).filter(d => d.grupp === g0.id).length;
    const fore = syns(s), R = 40;
    const iOmradet = (b: SIM.State) => SIM.djurOf(b, b.now, []).filter(d => Math.hypot(d.x - g0.x, d.y - g0.y) < R).length;
    // tio harar fälls i området kring den största gruppen, de närmaste först (en ny grupp kan komma dit medan de jagas)
    let fangade = 0, iGruppen = 0;
    for (let i = 0; i < 400 && fangade < 10; i++) {
      const d = SIM.djurOf(s, s.now, []).filter(q => Math.hypot(q.x - g0.x, q.y - g0.y) < R).sort((a, b) => Math.hypot(a.x - g0.x, a.y - g0.y) - Math.hypot(b.x - g0.x, b.y - g0.y))[0];
      if (!d) { s.now += SIM.HOUR; SIM.viltSteg(s, 3600); continue; }
      fanga(s, p, d); fangade++;
      if (d.grupp === g0.id) iGruppen++;
    }
    const synsNu = iGruppen && SIM.grupperOf(s).some(g => g.id === g0.id) ? syns(s) : -1, gNu = SIM.grupperOf(s).find(g => g.id === g0.id);
    const b0 = SIM.viltBestand(s, 'kanin'), ater = SIM.cloneState(s), fullt = SIM.kaningrupper(s) * (SIM.KANINER.storlek[0] + SIM.KANINER.storlek[1]) / 2;
    for (let h = 0; h < 48; h++) { ater.now += SIM.HOUR; SIM.viltSteg(ater, 3600); } // återväxten utan jägare, två dygn
    // under dygnet efter, i båda byarna: hararna i området varje timme (grupperna rör sig och byter plats, och en grupp från
    // en annan trakt kan stå vid kanten av området en viss timme; beståndet är det som skiljer byarna åt)
    let jagad = 0, orordN = 0;
    for (let h = 0; h < 24; h++) { kor(s, 1); kor(orord, 1); jagad += iOmradet(s); orordN += iOmradet(orord); }
    const b1 = SIM.viltBestand(ater, 'kanin');
    return [
      [`gruppen hade ${g0.n} harar (${fore} syns); ${fangade} fälldes i området, ${iGruppen} ur gruppen`, fangade === 10 && fore === g0.n],
      [`en fälld hare räknas en gång: ${synsNu < 0 ? 'gruppen har flyttat' : `${synsNu} syns av gruppens ${gNu?.n}`}`, synsNu < 0 || synsNu === Math.max(0, (gNu?.n ?? 0) - iGruppen)],
      [`dygnet efter syns i snitt ${(jagad / 24).toFixed(1)} harar i området i den jagade byn och ${(orordN / 24).toFixed(1)} i den orörda`, jagad < orordN],
      // tio harar av kartans alla när beståndet är fullt (grupperna efter harmarken, steg 16.2.4); minst sex av dem syns i beståndet
      // också när hararna hunnit växa till lite medan de jagades (steg 16.2.5)
      [`beståndet sjönk (${b0.toFixed(2)}, tio av ${fullt} harar) och växer tillbaka (${b1.toFixed(2)} två dygn senare utan jägare)`, b0 < 1 - 6 / fullt && b1 > b0],
    ];
  },
};

SCENARIER.jaktval = {
  text: 'Steg 15.1.131: ett fällt djur är värt det slakten ger. En jägare med spjut, ett rådjur på 10 rutor och en hare på 4 väljer rådjuret',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s, 10);
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!, tiles = SIM.getMap(s.seed).tiles;
    // en plats med en hare på 4 rutor och ett rådjur på 10 (där cirklarna kring dem möts), och ingen annan hare eller fågel närmare:
    // värdet minskar med avståndet. Djuren där jägaren ser dem: byns folk skrämmer dem, jägaren själv gör det inte
    const folk = () => SIM.skrammande(s).filter(q => q !== p);
    let plats: { x: number; y: number; h: number; r: number } | undefined;
    for (let t = 0; t < 400 && !plats; t++) {
      s.now += SIM.HOUR / 2;
      const hararna = SIM.djurOf(s, s.now, folk()), rad = SIM.flockOf(s, SIM.FLOCKARTER.radjur, s.now, folk()), sma = [...hararna, ...SIM.faglarOf(s, s.now, folk())];
      for (const h of hararna) for (const r of rad) {
        const d = Math.hypot(r.x - h.x, r.y - h.y);
        if (d < 7 || d > 13) continue;
        const a = (16 - 100 + d * d) / (2 * d), b = Math.sqrt(16 - a * a), ux = (r.x - h.x) / d, uy = (r.y - h.y) / d;
        for (const sg of [1, -1]) {
          const x = h.x + ux * a - uy * b * sg, y = h.y + uy * a + ux * b * sg;
          if (!plats && SIM.inMap(Math.floor(x), Math.floor(y)) && tiles[Math.floor(y) * SIM.W + Math.floor(x)] !== SIM.T.Vatten && !SIM.blocked(s, x, y) && sma.every(q => q === h || Math.hypot(q.x - x, q.y - y) >= 4)) plats = { x, y, h: h.id, r: r.id };
        }
      }
    }
    if (!plats) return [['en plats med en hare på 4 rutor och ett rådjur på 10', false]];
    p.x = plats.x; p.y = plats.y;
    const tk = jaktFran(s, p, 'flintspjut', plats);
    SIM.jaktForsok(s, p, tk);
    const val = tk.smyg?.id, valt = SIM.flockArtAv(val ?? -1)?.art ?? (val === undefined ? 'inget' : 'hare eller fågel'), alla = [...SIM.djurOf(s, s.now, folk()), ...SIM.flockOf(s, SIM.FLOCKARTER.radjur, s.now, folk())];
    const avs = (id: number) => { const d = alla.find(q => q.id === id); return d ? Math.hypot(d.x - p.x, d.y - p.y).toFixed(1) : '?'; };
    return [
      [`haren på ${avs(plats.h)} rutor och rådjuret på ${avs(plats.r)}`, true],
      [`jägaren väljer ett rådjur (valde ${valt}${val !== undefined ? ' på ' + avs(val) + ' rutor' : ''})`, valt === 'radjur'],
      [`det fällda djuret är värt det slakten ger: vilt ${SIM.grundvarde('vilt').toFixed(1)}, rådjur ${SIM.grundvarde('radjur').toFixed(1)}, vildsvin ${SIM.grundvarde('vildsvin').toFixed(1)}, fågel ${SIM.grundvarde('fagel').toFixed(1)}`,
        SIM.grundvarde('radjur') > SIM.grundvarde('vilt') * 3 && SIM.grundvarde('vildsvin') > SIM.grundvarde('radjur')],
    ];
  },
};

SCENARIER.fiskbyte = {
  lang: true,
  text: 'Steg 15.1.132: fiskaren lämnar en utfiskad plats. En fiskare vid en tömd plats går till en annan inom en timme i spelet. I en by fiskar de där rikedomen är över 0,5, med 5–15 % napp per försök, och byter plats. I 4634, där stranden ligger nära byn, fiskar de vid en rik strand (steg 15.1.199)',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s, 9); tandEld(s);
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    Object.assign(p, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1 });
    const sp = SIM.spotFor(s, 'fiske', p);
    for (let i = 0; i < 200 && SIM.richness(s, 'fiske', sp.x, sp.y) > 0.04; i++) SIM.takeFrom(s, 'fiske', sp.x, sp.y, 1);
    SIM.lookAround(s, p, sp.x, sp.y);
    p.x = sp.x; p.y = sp.y;
    const tk: SIM.Task = { act: 'fiske', phase: 'do', tx: sp.x, ty: sp.y, until: s.now + 3 * SIM.HOUR, carry: 0, why: 'test', dark: !SIM.isLight(s.now) };
    p.task = tk;
    const t0 = s.now, rik0 = SIM.richness(s, 'fiske', sp.x, sp.y);
    let bytte = -1, rikNy = 0;
    for (let i = 0; i < SIM.HOUR / SIM.SEC && bytte < 0 && p.task === tk; i++) {
      SIM.step(s, 1);
      if (Math.hypot(tk.tx - sp.x, tk.ty - sp.y) > 1.5) { bytte = s.now - t0; rikNy = SIM.richness(s, 'fiske', tk.tx, tk.ty); }
    }
    // i en by: rikedomen där de fiskar, napp per försök och platsbytena
    // fisket ger lite mot samlandet i timmen (steg 15.1.212), så en by fiskar när samlandet inte lönar sig: byarna här har sett att
    // samlandet ger 3 portioner i timmen (buskarna nära byn är plockade), och valet väljer fisket och redskapet som i spelet
    const plockat = (v: SIM.State) => { (v.matTimmar ??= {}).samla = { n: 300, h: 100 }; return v; };
    // En by gör bara några få turer på tre dygn, och vissa slumpföljder ingen alls, så andelen napp mäts på tillräckligt många försök
    // (steg 16.3.659): varje tur som en by själv börjar (vem, var och med vilket redskap) görs också om i kopior av byn med andra
    // slumptal, och byarna körs en i taget tills det är minst FORSOK försök på minst TURER turer. Räcker inte byarna är provet rött
    const FORSOK = 2000, TURER = 5, KOPIOR = 6, rik: number[] = [];
    let forsok = 0, nappar = 0, turer = 0, byar = 0, byByten = 0;
    for (const fro of [6, 7, 3, 4, 5, 2, 8, 9, 10, 11, 12, 13]) {
      if (forsok >= FORSOK && turer >= TURER) break;
      const b = plockat(SIM.createState(fro, START)), b0 = b.stat?.fiskeByter ?? 0, sedda = new WeakSet<SIM.Task>();
      let bMin = -1; // en gång i minuten i spelet, som i 4634 nedan: klockan kan stå på en udda sekund, och slagen är två sekunder
      byar++;
      kor(b, 72, v => {
        const fiskar = SIM.living(v).filter(q => q.task?.act === 'fiske' && q.task.phase === 'do');
        for (const q of fiskar) if (!sedda.has(q.task!)) {
          sedda.add(q.task!); turer++;
          for (let n = 1; n <= KOPIOR; n++) {
            const k = annanSlump(SIM.cloneState(v), n), f = SIM.byId(k, q.id)!, tur = f.task, f0 = f.fiske?.f ?? 0, n0 = f.fiske?.n ?? 0;
            for (let i = 0; i < SIM.HOUR / SIM.SEC && f.task === tur; i++) SIM.step(k, 1);
            forsok += (f.fiske?.f ?? 0) - f0; nappar += (f.fiske?.n ?? 0) - n0;
          }
        }
        const m = Math.floor(v.now / SIM.MIN); if (m === bMin) return; bMin = m;
        for (const q of fiskar) rik.push(SIM.richness(v, 'fiske', q.task!.tx, q.task!.ty));
      });
      byByten += (b.stat?.fiskeByter ?? 0) - b0;
    }
    const napp = nappar / Math.max(1, forsok), med = rik.length ? [...rik].sort((x, y) => x - y)[Math.floor(rik.length / 2)] : 0;
    // i testbyn 4634, där alla strandrutor låg nära byn (steg 15.1.199): rikedomen där de fiskar, och platsbytena på tre dygn.
    // 4634 efter 10 dygn fiskar vid en rik strand; testbyarna byts med varje facit (efter 35 dygn är stranden nära byn utfiskad, och
    // efter 25 dygn i facit från c2a6b99f lever bara tre kvar). När byn fiskat tio minuter (10 prov, en gång i minuten) töms platserna
    // där de fiskar, som för fiskaren ovan, och de ska då byta plats. När på de tre dygnen byn börjar fiska beror på vad den behöver
    const t = plockat(testBy(10, v => v.seed === 4634)), ts0 = { ...(t.stat ?? {}) }, trik: number[] = [];
    let tByt1 = 0, tMin = -1, tomd = false;
    kor(t, 72, v => {
      if (trik.length >= 10) {
        if (!tomd) for (const q of SIM.living(v)) if (q.task?.act === 'fiske' && q.task.phase === 'do') {
          tomd = true; tByt1 = (v.stat?.fiskeByter ?? 0) - (ts0.fiskeByter ?? 0); for (let i = 0; i < 200 && SIM.richness(v, 'fiske', q.task.tx, q.task.ty) > 0.04; i++) SIM.takeFrom(v, 'fiske', q.task.tx, q.task.ty, 1);
        }
        return;
      }
      // en gång i minuten i spelet (testbyns klocka kan stå på en udda sekund, och slagen är två sekunder)
      const m = Math.floor(v.now / SIM.MIN); if (m === tMin) return; tMin = m;
      for (const q of SIM.living(v)) if (q.task?.act === 'fiske' && q.task.phase === 'do') trik.push(SIM.richness(v, 'fiske', q.task.tx, q.task.ty));
    });
    const tByt = (t.stat?.fiskeByter ?? 0) - (ts0.fiskeByter ?? 0), tmed = trik.length ? [...trik].sort((x, y) => x - y)[Math.floor(trik.length / 2)] : 0;
    return [
      [`i ${t.seed} fiskar de där rikedomen är ${tmed.toFixed(2)} (${trik.length} prov)`, trik.length > 0 && tmed > 0.5],
      [`i ${t.seed} byter fiskaren plats när platsen tömts (${tByt1} gånger innan den tömdes, ${tByt} på tre dygn${tomd ? '' : '; ingen plats tömdes'})`, tByt >= 1],
      [`fiskaren lämnar den tömda platsen (${rik0.toFixed(2)}) inom en timme (${bytte < 0 ? (p.task === tk ? 'stannade' : 'slutade fiska') : Math.round(bytte / SIM.MIN) + ' min'}) för en rikare (${rikNy.toFixed(2)})`, bytte >= 0 && bytte <= SIM.HOUR && rikNy > rik0],
      [`i ${byar} byar fiskar de där rikedomen är ${med.toFixed(2)} (medianen av ${rik.length} prov)`, rik.length > 0 && med > 0.5],
      [`napp per försök: ${(napp * 100).toFixed(1)} % (${nappar} av ${forsok} försök, ${turer} turer i ${byar} byar; minst ${FORSOK} och ${TURER})`, forsok >= FORSOK && turer >= TURER && napp >= 0.05 && napp <= 0.15],
      [`fiskaren bytte plats vid vattnet (fiskeByter ${s.stat?.fiskeByter ?? 0}; i byarna ${byByten} gånger på tre dygn)`, (s.stat?.fiskeByter ?? 0) > 0],
    ];
  },
};

SCENARIER.jaktbage = {
  text: 'Steg 15.1.133: pilbågen och slungan jagar. En jägare med båge fäller fler harar per timme än en med träspjut; jägaren tar med sig pilarna, pilen tas ur det hen bär och landar där den tog, och bågen tas bara när det finns pilar och skjuter bara med dem hen har med sig (steg 15.1.69)',
  kor: () => {
    const s0 = SIM.createState(6, START); klockan(s0, 10);
    const p0 = SIM.living(s0).find(q => SIM.ageOf(q, s0.now) >= SIM.ALDER.vuxen)!, alla = SIM.djurOf(s0).map(d => d.id);
    const prova = (verktyg: string) => {
      const s = SIM.cloneState(s0), p = SIM.byId(s, p0.id)!;
      if (verktyg === 'bage') SIM.put(s, 'pilar', 2000);
      const t0 = s.now; let fangst = 0, tid = 0, skjutna = 0; const stopp: number[] = [];
      for (let i = 0; i < 300; i++) {
        const tk = jaktFran(s, p, verktyg, () => SIM.djurOf(s).find(d => d.id === alla[i % alla.length]) ?? SIM.djurOf(s)[0]);
        s.now = t0; Object.assign(p, smygPlats(s, { x: tk.tx, y: tk.ty }, 7, i));
        if (verktyg === 'bage') { const ag = SIM.use(s, p, 'pilar', 12, true); tk.items = { pilar: 12 }; tk.ag = { pilar: ag }; } // det hen tog med sig (HAMTAS.jakt)
        const atervand = () => { if (tk.items?.pilar) { skjutna -= tk.items.pilar; SIM.put(s, 'pilar', tk.items.pilar); } if (verktyg === 'bage') skjutna += 12; };
        const f = smygTill(s, p, tk); if (!f) { atervand(); continue; }
        if (f.kast && !f.sett) stopp.push(f.d); // där hen stannade och kastade osedd
        const fore = tk.carry; jaktKlart(s, p, tk); if (tk.carry > fore) fangst++;
        tid += (s.now - t0) / 1000;
        atervand();
        p.skador?.splice(0); p.health = 1; s.ting = (s.ting ?? []).filter(t => t.k !== verktyg);
      }
      p.task = undefined;
      const med = stopp.length ? [...stopp].sort((x, y) => x - y)[Math.floor(stopp.length / 2)] : 0;
      return { perTim: fangst / Math.max(1, tid / 3600), fangst, sedd: s.stat?.jaktSedd ?? 0, pilar: skjutna, ligger: s.stat?.pilLigger ?? 0, stopp: med };
    };
    const bage = prova('bage'), spjut = prova('fiskespjut');
    // avståndet jägaren väljer (steg 15.2.11) där hen tror att kaninen ser hen på 2, 3 och 4 rutor, med träffen som faller som i striden
    const kastMed = (rack: number) => (d: number, osedd: boolean) => d > rack ? 0 : (1 - SIM.STRID.langt * d / rack) * (osedd ? SIM.JAKT.smyg : SIM.JAKT.flyr) * 0.6;
    const val = [2, 3, 4].map(tror => ({ tror, bage: SIM.valjAvstand(tror, 0, SIM.VAPEN.bage.rack, SIM.VAPEN.bage.kast.rack, kastMed(SIM.VAPEN.bage.kast.rack), 0.6 * SIM.JAKT.smyg), spjut: SIM.valjAvstand(tror, 0, SIM.VAPEN.fiskespjut.rack, SIM.VAPEN.fiskespjut.kast.rack, kastMed(SIM.VAPEN.fiskespjut.kast.rack), 0.6 * SIM.JAKT.smyg) }));
    // utan pilar tas inte bågen: valet ger träspjutet (eller inget) i stället
    const s = SIM.cloneState(s0), p = SIM.byId(s, p0.id)!, b = SIM.addTool(s, 'bage', p); b.agare = p.id;
    SIM.setAmount(s, 'pilar', 0);
    const utan = SIM.ammoFinns(s, p, 'bage'); SIM.put(s, 'pilar', 5); const med = SIM.ammoFinns(s, p, 'bage'), harInga = SIM.ammoHar(p, 'bage'), vill = SIM.ammoTill(s, p, 'bage');
    return [
      [`med båge ${bage.perTim.toFixed(1)} harar i timmen (${bage.fangst} av 300 försök, sedd först ${bage.sedd}), med träspjut ${spjut.perTim.toFixed(1)} (${spjut.fangst}, sedd ${spjut.sedd})`, bage.perTim > spjut.perTim],
      [`bågskytten stannar längre bort än spjutjägaren med samma gissning (steg 15.2.11: ${val.map(x => `${x.tror}: ${x.bage.toFixed(1)} mot ${x.spjut.toFixed(1)}`).join(', ')} rutor), och blir mer sällan sedd först (${bage.sedd} mot ${spjut.sedd})`, val.every(x => x.bage > x.spjut) && bage.sedd <= spjut.sedd],
      [`pilarna tas ur det jägaren bär (${bage.pilar} skjutna) och en del ligger kvar där de landade (${bage.ligger})`, bage.pilar > 0 && bage.ligger > 0],
      [`bågen tas bara när det finns pilar (utan: ${utan}, med: ${med}), och den som inte har pilarna med sig skjuter inte (${harInga}) utan hämtar dem (${JSON.stringify(vill)})`, !utan && med && !harInga && (vill?.pilar ?? 0) >= 1],
      ['bågen och slungan står i jaktens redskap', !!SIM.ACTS.jakt.redskap?.bage && !!SIM.ACTS.jakt.redskap?.slunga],
    ];
  },
};

SCENARIER.vargbett = {
  text: 'Steg 15.1.135: vargbettet följer reglerna för alla sår. Efter en vargstrid är andelen infekterade bett densamma som för andra bett, och infektionerna räknas per sårslag',
  kor: () => {
    const s = SIM.createState(5, START); klockan(s, 10);
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    const prova = (varg: boolean, n: number) => {
      let inf = 0;
      for (let i = 0; i < n; i++) {
        Object.assign(p, { rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: 1, blod: 1, skador: undefined, task: undefined });
        SIM.skada(s, p, 'benV', 'bett', 0.25, varg ? 'varg' : 'olycka', '', varg);
        if (varg) SIM.STRIDSLAG.varg.sar!(s, p, { k: 'bett', g: 0.25 });
        for (let m = 0; m < 6 * 60; m++) SIM.halsaSteg(s, p, 60);
        if (p.skador?.some(w => w.k === 'bett' && w.inf !== undefined)) inf++;
      }
      return inf / n;
    };
    const N = 300, varg = prova(true, N), andra = prova(false, N);
    return [
      [`infekterade vargbett ${(varg * 100).toFixed(0)} %, andra bett ${(andra * 100).toFixed(0)} % (${N} av varje, sex timmar)`, Math.abs(varg - andra) < 0.08],
      [`infektionerna räknas per sårslag (infektioner_bett ${s.stat?.infektioner_bett ?? 0} av ${s.stat?.infektioner ?? 0})`, (s.stat?.infektioner_bett ?? 0) > 0 && s.stat?.infektioner_bett === s.stat?.infektioner],
      ['balanstalet VARG.bettInf är borta', !('bettInf' in SIM.VARG)],
    ];
  },
};

SCENARIER.bjornmote2 = {
  text: 'Steg 15.1.136: björnen slår en tärning per möte. En grupp om tre anfalls ungefär hälften så ofta som en ensam (BJORNMOTE.grupp), och alla i mötet räknas på en gång',
  kor: () => {
    const s = SIM.createState(6, START), STEG = 20 * SIM.MIN;
    let utan: number | undefined;
    for (let t = s.now; t < s.now + 60 * SIM.DAY && utan === undefined; t += STEG) { const b = SIM.bjornarOf(s, t); if (b.some(d => d.art === 'bjorn') && !b.some(d => d.art === 'bjornunge')) utan = t; }
    if (utan === undefined) return [['ett ögonblick med björnen ute utan ungar', false]];
    const prova = (n: number, N: number) => {
      let anfall = 0, moten = 0, folk = 0;
      for (let i = 0; i < N; i++) {
        const k = SIM.cloneState(s); k.now = utan!;
        for (let r = 0; r < i; r++) SIM.rnd(k, 'bjorn'); // en annan slump i varje försök
        const mor = SIM.bjornarOf(k, k.now).find(d => d.art === 'bjorn')!, alla = SIM.living(k).filter(q => SIM.ageOf(q, k.now) >= SIM.ALDER.vuxen);
        for (const q of SIM.living(k)) { q.x = 2; q.y = 2; q.task = undefined; }
        alla.slice(0, n).forEach((q, j) => { q.x = mor.x + 1; q.y = mor.y + (j - 1) * 0.5; });
        SIM.bjornSteg(k);
        anfall += k.stat?.bjornmoteAnfall ?? 0; moten += k.stat?.bjornmoten ?? 0; folk += k.stat?.bjornmoteFolk ?? 0;
      }
      return { andel: anfall / Math.max(1, moten), moten, folk };
    };
    const N = 400, en = prova(1, N), tre = prova(3, N);
    return [
      [`en ensam anfalls i ${(en.andel * 100).toFixed(0)} % av ${en.moten} möten, en grupp om tre i ${(tre.andel * 100).toFixed(0)} % av ${tre.moten}`, en.andel > 0 && tre.andel > en.andel * 0.3 && tre.andel < en.andel * 0.75],
      [`ett möte per grupp, med alla tre i det (${tre.folk} personer i ${tre.moten} möten)`, tre.moten === N && tre.folk === 3 * N],
    ];
  },
};

SCENARIER.hundbjorn = {
  text: 'Steg 15.1.137: vakthunden hör björnen. En björn nära byn får den lojala hunden att skälla, ägaren vaknar och byn larmas',
  kor: () => {
    const s = SIM.createState(6, START);
    let t0: number | undefined;
    for (let t = s.now; t < s.now + 120 * SIM.DAY && t0 === undefined; t += 20 * SIM.MIN) { const b = SIM.bjornarOf(s, t).find(d => d.art === 'bjorn'); if (b && SIM.utanforByn(s, b.x, b.y) <= SIM.BJORNMOTE.larmNara && SIM.utanforByn(s, b.x, b.y) > 0) t0 = t; }
    if (t0 === undefined) return [['en björn nära byn', false]];
    const prova = (lojal: number) => {
      const k = SIM.cloneState(s); k.now = t0!;
      const b = SIM.bjornarOf(k, k.now).find(d => d.art === 'bjorn')!, folk = SIM.living(k), p = folk.filter(r => SIM.ageOf(r, k.now) >= SIM.ALDER.vuxen)[0]!;
      for (const q of folk) q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: k.now + 8 * SIM.HOUR, carry: 0 };
      const d = Math.min(SIM.VAKTHUND.hor - 1, 10), vt = SIM.vattenNu(k);
      let x = b.x + d, y = b.y;
      for (let v = 0; v < 16 && vt[SIM.tileOf(x, y)] === SIM.T.Vatten; v++) { x = b.x + Math.cos(v / 16 * 6.283) * d; y = b.y + Math.sin(v / 16 * 6.283) * d; }
      p.x = x; p.y = y; p.task = { act: 'sova', phase: 'do', tx: x, ty: y, until: k.now + 8 * SIM.HOUR, carry: 0 };
      const h = SIM.nyttTamdjur(k, 'hund', x, y, p.id); h.lojal = lojal;
      SIM.bjornSteg(k);
      return { k, p };
    };
    const ja = prova(0.9), nej = prova(0.3);
    return [
      [`hunden skäller (${ja.k.stat?.hundSkallde ?? 0}) och byn larmas (${ja.k.stat?.bjornHundLarm ?? 0})`, (ja.k.stat?.hundSkallde ?? 0) >= 1 && (ja.k.stat?.bjornHundLarm ?? 0) === 1],
      [`ägaren vaknar (${ja.p.task?.act ?? 'vaken'}) och har hört larmet`, ja.p.task?.act !== 'sova' && !!ja.p.larm],
      ['en hund som inte är lojal skäller inte, och ägaren sover', !(nej.k.stat?.hundSkallde) && nej.p.task?.act === 'sova'],
    ];
  },
};

SCENARIER.vargstold = {
  text: 'Steg 15.1.138: vargarna stjäl efter vikt. En flock på fyra tar inte en slaktad ko (40 kg), men tar köttbitar upp till 20 kg, och hungern sjunker efter vikten',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s, 2);
    const stj = SIM.STJALS();
    for (const k of stj) if (SIM.SAKER[k]) SIM.setAmount(s, k, 0);
    SIM.setAmount(s, 'slaktko', 1); SIM.setAmount(s, 'kokott', 60); SIM.setAmount(s, 'grillkott', 30);
    const fore: Record<string, number> = {}; for (const k of stj) if (SIM.SAKER[k]) fore[k] = SIM.amountOf(s, k);
    const f: SIM.Vargflock = { id: s.vargNr = 1, vargar: [10_000_008, 10_000_009, 10_000_010, 10_000_011], x: 2, y: 2, mx: 2, my: 2, gar: s.now + 48 * SIM.HOUR, hunger: 0.9, gor: 'stryker' };
    SIM.stjal(s, f);
    let kg = 0; for (const k in fore) kg += (fore[k] - SIM.amountOf(s, k)) * SIM.viktOf(k);
    return [
      [`kon är kvar (${SIM.amountOf(s, 'slaktko')})`, SIM.amountOf(s, 'slaktko') === 1],
      [`flocken tog ${kg} kg kött (${60 - SIM.amountOf(s, 'kokott')} kokött, ${30 - SIM.amountOf(s, 'grillkott')} grillat), högst ${4 * SIM.VARG.stjalKg} kg`, kg > 4 * SIM.VARG.stjalKg - Math.max(SIM.viktOf('kokott'), SIM.viktOf('grillkott')) - 1e-9 && kg <= 4 * SIM.VARG.stjalKg + 1e-9],
      [`hungern sjönk med ${(0.9 - f.hunger).toFixed(2)} (${SIM.VARG.stjalMatKg} per kg)`, Math.abs(0.9 - f.hunger - SIM.VARG.stjalMatKg * kg) < 1e-9],
    ];
  },
};

SCENARIER.vargradjur = {
  text: 'Steg 15.1.139 (scenariot vargbyte i steget; namnet fanns redan): vargflocken jagar rådjur, och en mätt flock söker sig mer sällan till byn. En flock med rådjur nära smyger mer sällan till förrådet än en utan, och flocken tar ett rådjur ur en flock nära',
  kor: () => {
    const s0 = SIM.createState(6, START);
    const z = SIM.zoneOf(s0)!, zx = z.x + z.w / 2, zy = z.y + z.h / 2, R = SIM.VARG.vandra * 2;
    // där flocken står: en bit utanför förrådet. Nätter med en rådjursflock nära och nätter utan rådjur och harar nära
    const nara = (s: SIM.State, x: number, y: number) => SIM.flockGrupper(s, SIM.FLOCKARTER.radjur).filter(q => q.n > 0 && Math.hypot(q.x - x, q.y - y) < R).length;
    const harar = (s: SIM.State, x: number, y: number) => SIM.grupperOf(s).filter(q => q.n > 0 && Math.hypot(q.x - x, q.y - y) < R).length;
    const px = zx + 12, py = zy;
    const med: number[] = [], utan: number[] = [];
    for (let d = 0; d < 60 && (med.length < 6 || utan.length < 6); d++) {
      const k = SIM.cloneState(s0); k.now += d * SIM.DAY; klockan(k, 23);
      const r = nara(k, px, py), h = harar(k, px, py);
      if (r >= 1 && med.length < 6) med.push(k.now); else if (r === 0 && h === 0 && utan.length < 6) utan.push(k.now);
    }
    const prova = (t: number) => {
      const k = SIM.cloneState(s0); k.now = t; k.fire.lit = false;
      for (const q of SIM.living(k)) q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: k.now + 8 * SIM.HOUR, carry: 0 };
      let n = 0;
      for (let i = 0; i < 30; i++) {
        const f: SIM.Vargflock = { id: k.vargNr = (k.vargNr ?? 0) + 1, vargar: [10_000_008, 10_000_009], x: px, y: py, mx: px, my: py, gar: k.now + 48 * SIM.HOUR, hunger: 0.45, gor: 'stryker' };
        k.vargar = [f];
        for (let j = 0; j < 6 && f.gor !== 'smyger'; j++) { k.now += 10 * SIM.SEC; SIM.vargSteg(k, 10); }
        if (f.gor === 'smyger') n++;
      }
      return n;
    };
    const sMed = med.reduce((a, t) => a + prova(t), 0), sUtan = utan.reduce((a, t) => a + prova(t), 0);
    // flocken tar ett rådjur ur en flock nära
    const k = SIM.cloneState(s0); k.now = med[0] ?? k.now;
    const g = SIM.flockGrupper(k, SIM.FLOCKARTER.radjur).find(q => q.n > 0)!;
    let tog = 0;
    for (let i = 0; i < 20 && !tog; i++) {
      const f: SIM.Vargflock = { id: k.vargNr = (k.vargNr ?? 0) + 1, vargar: [10_000_008, 10_000_009], x: g.x + 1, y: g.y, mx: g.x + 1, my: g.y, gar: k.now + 48 * SIM.HOUR, hunger: 0.9, gor: 'stryker' };
      k.vargar = [f];
      k.now = Math.ceil(k.now / SIM.HOUR) * SIM.HOUR + SIM.SEC; SIM.vargTimme(k, 3600);
      tog = k.stat?.vargRadjur ?? 0;
    }
    return [
      [`nätter med rådjur nära (${med.length}) och utan byten nära (${utan.length})`, med.length >= 3 && utan.length >= 3],
      [`med rådjur nära smyger flocken till förrådet ${sMed} gånger av ${med.length * 30}, utan ${sUtan} av ${utan.length * 30}`, sMed / Math.max(1, med.length) < sUtan / Math.max(1, utan.length)],
      [`flocken tar ett rådjur ur en flock nära (${tog})`, tog > 0],
    ];
  },
};
