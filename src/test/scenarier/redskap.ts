// Scenarier. Redskap: stenring, spjut, redskap, slitage och teknik.
import { createState, addTool, twineRope, makeTool, wearUsed, isSpear, step, living, cloneState, pilesOf, zoneOf, amountOf, wearStore, dropLoad, isLight, T, condOf, FOOD, isStored, ageOf, spears, SPJUT_FORSOK, getMap, DAY, HOUR, W, State, takenOf, bynsMitt, knows, thinkWhileWorking, die, isWall, H, richness, setAmount, tingOf, wantsTool, makeTask, wantsFlint, ALDER, KROPP, inMap, canLight, dangers, toolGain, chooseTask } from '../../sim';
import * as SIM from '../../sim';
import { materialBuffert } from '../../sim/forradsmal';
import { BEAT, START } from '../kor';
import { tekInfo } from '../../ui/flikar/teknik';
import { setByn } from '../../ui/lage';
import { setItems, setMat, setFood, samlarTur, kor, korHogst, klockan, tandEld, bastaJaktruta, SCENARIER, medBank, medHus, testBy, utanWebblasare, vidStack, egenVedDel, valjIProvet } from './hjalp';

SCENARIER.stenring = {
  lang: true,
  text: 'Den första elden läggs i en ring av stenar som samlas in, och tänds med flinta. Ringen ligger kvar när elden slocknat',
  kor: () => {
    const s = createState(1, START);
    let h = 0;
    // stenarna i förrådet när ringen lades (den läggs före det första försöket), mot det byn vill ha kvar när ringen är lagd:
    // stenarna går också till annat (kokgropen, nätets sänken, steg 10.11.4), och förrådsmålet räknar det
    // den som samlar tar en full börda medan hen ändå är där, så en vändas börda får ligga över
    let kvar = Infinity, mal = 0, borda = 0;
    while (!s.fire.lightings && h < 24 * 4 * 12) { kor(s, 1 / 12); h++; if (s.fire.ring && kvar === Infinity) { kvar = amountOf(s, 'sten'); mal = materialBuffert(s, 'sten'); borda = Math.max(...living(s).map(p => SIM.bordaAv(s, p, 'sten'))); } }
    h /= 12;
    const tand = s.fire.lightings > 0, ring = !!s.fire.ring;
    Object.assign(s.fire, { lit: false, fuel: 0, emberUntil: undefined }); // elden slocknar
    kor(s, 2);
    // flinta till en yxa är en förbättring: när maten inte räcker letar ingen efter den. Flinta till elden letas när byn inte svälter (steg 2.12.3)
    // Sedan steg 6.1.17 letas flinta till en yxa när yxan är ett projekt som saknar flinta: de vuxna kan göra en yxa, och veden
    // räcker, så att Försörjningen inte går före
    const f = createState(4, START);
    f.now = new Date(f.now).setHours(10, 0, 0, 0); Object.assign(f.fire, { lit: true, fuel: 3, ring: true });
    for (const q of f.people) q.tek = { ...q.tek, yxa: 1 };
    f.delning = { andel: 1 }; // byn delar all mat, så att den egna maten (bufferten per jag, steg 6.2.20) inte blandas in
    // en by med gott om mat har torkat kött: bufferten är drygt sju dygn och lyxtaket sexton (9.9.4), och bär ruttnar långt innan dess
    const matNu = (s: State, mat: number) => { if (mat < 100) setFood(s, mat); else { setFood(s, 0); setAmount(s, 'torrkott', 300); } };
    const letar = (flinta: number, mat: number) => {
      setItems(f, { flinta, torrgras: 20, grenar: 20 }); setAmount(f, 'ved', 300); matNu(f, mat); f.arbBehov = undefined; let n = 0, samla = 0; // behoven räknas om (en gång i timmen i spelet, steg 6.2.21)
      for (let i = 0; i < 300; i++) {
        const p = living(f).filter(q => ageOf(q, f.now) >= ALDER.vuxen)[i % 4];
        Object.assign(p, { toa: 1, torst: 1, warm: 1, rest: 1, health: 1, hunger: 1, social: 1 });
        valjIProvet(f, p); if (p.task?.sok) n++; if (p.task?.act === 'samla') samla++;
      }
      return `${n} av ${samla}`;
    };
    const yxaSvalt = letar(1, 2), eldSvalt = letar(0, 2), yxaMat = letar(1, 200), eldMat = letar(0, 200);
    // den som skulle leta flinta men i stället flätar en korg gör det vid slöjdbänken (inne i huset, steg 2.2.5), inte vid stenarna
    let korgar = 0, korgFel = 0;
    for (const q of f.people) q.tek = { ...q.tek, korg: 1 };
    setItems(f, { flinta: 0, torrgras: 20, grenar: 20 }); setFood(f, 2);
    const fm = SIM.vidStation(medBank(f, 'flatarbank'));
    for (let i = 0; i < 300; i++) {
      const p = living(f).filter(q => ageOf(q, f.now) >= ALDER.vuxen)[i % 4];
      Object.assign(p, { toa: 1, torst: 1, warm: 1, rest: 1, health: 1, hunger: 1, social: 1 });
      valjIProvet(f, p);
      if (p.task?.act === 'korg') { korgar++; if (p.task.sok || p.task.tandmat || Math.hypot(p.task.tx - fm.x, p.task.ty - fm.y) > 1.5) korgFel++; }
      p.task = undefined;
    }
    for (const q of f.people) if (q.tek) delete q.tek.korg;
    setItems(f, { flinta: 1, torrgras: 20, grenar: 20 }); setAmount(f, 'ved', 300); matNu(f, 200); f.arbBehov = undefined; // som efter letar(1, 200)
    // arbetarna (steg 6.1.13): letar redan så många som raden leta har (flaggan sok, vad skälet än säger), letar de andra
    // flinta till en yxa med en tredjedel av chansen
    const [l0, ...andra] = living(f).filter(q => ageOf(q, f.now) >= ALDER.vuxen);
    const letare = (redan: boolean) => {
      let n = 0;
      for (let i = 0; i < 300; i++) {
        const p = andra[i % andra.length];
        l0.task = redan ? { act: 'samla', phase: 'do', tx: l0.x, ty: l0.y, until: f.now + HOUR, carry: 0, why: 'Samlar.', dark: false, sok: true } : undefined;
        Object.assign(p, { toa: 1, torst: 1, warm: 1, rest: 1, health: 1, hunger: 1, social: 1 });
        valjIProvet(f, p); if (p.task?.sok) n++; p.task = undefined;
      }
      return n;
    };
    const ensam = letare(false), fler = letare(true);
    // den som hämtar tändmaterial åt en släckt eld fortsätter på en plats utan bär, och slutar när tändmaterialet räcker.
    // Buskarna runt platsen töms, för annars går man vidare till nästa (rundan, steg 4.5.6.1)
    const r = createState(4, START), rm = getMap(r.seed);
    r.now = new Date(r.now).setHours(10, 0, 0, 0); Object.assign(r.fire, { lit: false, fuel: 0, emberUntil: undefined, ring: true });
    setItems(r, { flinta: 1, torrgras: 0, grenar: 0, naver: 0 }); setFood(r, 100); // inget tändmaterial i förrådet
    const th = living(r).find(q => ageOf(q, r.now) >= ALDER.vuxen)!;
    Object.assign(th, { toa: 1, torst: 1, warm: KROPP.kallt - 0.05, rest: 1, health: 1, hunger: 1, social: 1, task: undefined });
    chooseTask(r, th);
    const utanforBynXY = (x: number, y: number) => SIM.utanforByn(r, Math.floor(x), Math.floor(y)); // avståndet räknas från byns område (steg 16.3.277)
    const tom = (() => { const c = bynsMitt(r); for (let d = 4; d < 30; d++) for (let k = 0; k < 16; k++) { const x = Math.floor(c.x + Math.cos(k / 16 * 6.283) * d), y = Math.floor(c.y + Math.sin(k / 16 * 6.283) * d); if (inMap(x, y) && rm.tiles[y * W + x] !== T.Vatten && !isWall(r, x + 0.5, y + 0.5) && richness(r, 'samla', x + 0.5, y + 0.5) < 0.01 && SIM.hoPaRutan(r, x, y) > 0) return { x: x + 0.5, y: y + 0.5 }; } })()!;
    for (const k of SIM.lagren('samla')) for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) if (inMap(tom.x + dx, tom.y + dy)) takenOf(r)[k]![SIM.tileOf(tom.x + dx, tom.y + dy)] = 1;
    const valt = th.task?.act === 'samla' && !!th.task.tandmat;
    Object.assign(th.task!, { tx: tom.x, ty: tom.y, phase: 'do', until: r.now + 3 * HOUR }); th.x = tom.x; th.y = tom.y;
    for (const q of living(r)) if (q !== th) q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: r.now + HOUR, carry: 0, why: '' }; // de andra sover: med många som hämtar (tandArbetare) räcker tändmaterialet annars på tio sekunder
    kor(r, 1 / 360); // tio sekunder: tändmaterialet hittas lika fort som bären (steg 2.12.4), och det räcker snart (en tändning, steg 10.2.7)
    // rundan (steg 4.5.6.1): hen går omkring från ruta till ruta med hö och kvistar och drar hemåt (steg 12.1.38), inte längre bort än hen var
    const nara = () => th.task?.act === 'samla' && !!th.task.tandmat && th.task.phase === 'do' && utanforBynXY(th.task.tx, th.task.ty) <= utanforBynXY(tom.x, tom.y) + 2;
    const fortsatt = (nara() || th.task?.act === 'samla' && !!th.task.tandmat && th.task.phase === 'back') && (th.task!.items?.torrgras ?? 0) + (th.task!.items?.grenar ?? 0) > 0 // hö eller kvistar: tändmaterialet ligger på rutorna (steg 9.3.4)
      || ((th.task?.act === 'tanda' || th.task?.act === 'ved') && SIM.amountOf(r, 'torrgras') + SIM.amountOf(r, 'grenar') + SIM.getable(r, th, 'torrgras') + SIM.getable(r, th, 'grenar') > 0); // ... eller redan hämtat (höet ligger några få per ruta, steg 10.10.9) och tänder, eller hämtar ved först när elden saknar bränsle, så mycket en tändning tar (steg 10.2.7) och tänder
    setItems(r, { flinta: 1, torrgras: 50, grenar: 50 }); kor(r, 0.25);
    const slutat = !nara();
    // elden tänds bara om det finns bränsle kvar sedan grenarna till tändningen tagits (flintan tar 3 grenar)
    const bransle = (grenar: number) => { const b = createState(2, START); setItems(b, { flinta: 1, torrgras: 6, grenar }); setAmount(b, 'ved', 0); b.fire.ring = true; return canLight(b); };
    const tand5 = bransle(5), tand6 = bransle(6);
    // redskap räknas i styck, som yxorna i skog.ts: en flinta och en sliten yxa räcker, och ingen letar mer
    const sl = createState(2, START); setItems(sl, { flinta: 1 }); addTool(sl, 'yxa', living(sl)[0]); for (const x of tingOf(sl)) if (x.k === 'yxa') x.c = 0.5;
    const slitenYxa = wantsFlint(sl);
    for (const x of tingOf(sl)) if (x.k === 'yxa') x.c = 1;
    const helYxa = wantsFlint(sl); // (byn kan vilja ha fler yxor: flintans förrådsmål räknar redskapen byn saknar, steg 10.2.12)
    return [
      [`en sliten yxa räknas som en yxa när byn vill ha flinta (${slitenYxa ? 'vill ha mer' : 'räcker'}, med en hel yxa ${helYxa ? 'vill ha mer' : 'räcker'})`, slitenYxa === helYxa],
      [`elden tänds bara med bränsle kvar efter tändgrenarna (5 grenar: ${tand5 ? 'ja' : 'nej'}, 6 grenar: ${tand6 ? 'ja' : 'nej'})`, !tand5 && tand6],
      [`en korg flätas vid slöjdbänken, inte där flintan skulle letas (${korgFel} av ${korgar} korgar fel)`, korgar > 0 && korgFel === 0],
      [`när raden leta har sina arbetare letar färre flinta till en yxa (${fler} av 300 när någon redan letar, ${ensam} annars)`, ensam > 0 && fler < ensam * 0.6],
      [`den som hämtar tändmaterial (${valt ? 'vald' : 'inte vald'}) fortsätter på en plats utan bär (${fortsatt ? 'ja' : 'nej'}) och slutar när det räcker (${slutat ? 'ja' : 'nej'})`, valt && fortsatt && slutat],
      [`flinta till en yxa letas inte när maten är knapp (${yxaSvalt} som samlar letar), men när den räcker (${yxaMat}); flinta till elden inte heller när byn svälter (${eldSvalt}), men när maten räcker (${eldMat}) (steg 2.12.3)`, yxaSvalt.startsWith('0 ') && !yxaMat.startsWith('0 ') && eldSvalt.startsWith('0 ') && !eldMat.startsWith('0 ')],
      [`stenar samlas och elden tänds (efter ${h} timmar)`, tand],
      [`stenarna blir en ring runt elden (${kvar.toFixed(1)} stenar kvar i förrådet, byn vill ha ${mal} till annat, en vändas börda är ${borda.toFixed(0)})`, ring && kvar <= mal + borda + 1e-9],
      ['elden tänds med flinta, gniststen finns inte', s.fire.log.some(e => e.k === 'tänd') && !(s.stackar ?? []).some(a => a.k === 'gniststen')],
      ['ringen ligger kvar när elden slocknat', !!s.fire.ring],
    ];
  },
};

SCENARIER.fiskespjut = {
  lang: true,
  text: 'Ett fiskespjut täljs av en pinne med flinta eller yxa, ger mer fisk än händerna och slits fort',
  kor: () => {
    const s = createState(4, START);
    setItems(s, { grenar: 10, flinta: 1 });
    tandEld(s); // elden brinner, så att ingen behöver leta stenar och flinta
    for (const q of s.people) q.tek = { fiskespjut: 1 }; // alla kan tälja spjut från början
    const p = living(s)[0]!;
    makeTool(s, p, 'spjut');
    const gjort = spears(s) === 1 && amountOf(s, 'flinta') === 1; // flintan finns kvar
    // en sliten yxa är en yxa (natur-25): med en yxa i halvt skick och ingen flinta kan man tälja ett spjut, och byn vill
    // inte leta flinta till yxor när den har en flinta och en yxa
    const y = createState(4, START);
    const yp = living(y).find(q => ageOf(q, y.now) >= 16)!;
    setItems(y, { grenar: 10, flinta: 0 }); y.ting = []; addTool(y, 'yxa', yp); tingOf(y)[0].c = 0.5;
    for (const q of y.people) q.tek = { fiskespjut: 1 };
    y.stat = { ...(y.stat ?? {}), fiskeForsok: 1 };
    const sliten = wantsTool(y, yp, 'spjut') && makeTask(y, yp, 'spjut').text.includes('yxan');
    // om en by fiskar de första dygnen beror på mycket (vilt nära byn, vad folket längtar efter att äta, steg 15.1.212): byarna
    // 3, 4, 5 och 7 fiskar var sina fyra dygn, och försöken räknas ihop (by 3 kom till med steg 16.3.403: den som saknar protein
    // går också på jakt, och i 4, 5 och 7 tar jakten en stor del av turerna). De slutar när spjuten använts, gått sönder och täljts om
    const st: Record<string, number> = {};
    for (const by of [3, 4, 5, 7]) {
      const b = by === 4 ? s : createState(by, START);
      if (b !== s) { setItems(b, { grenar: 10, flinta: 1 }); tandEld(b); for (const q of b.people) q.tek = { fiskespjut: 1 }; makeTool(b, living(b)[0]!, 'spjut'); }
      b.stat = { ...(b.stat ?? {}), fiskeForsok: 1 };
      setFood(b, 3); // byn behöver mat
      const hittills = (v: State, k: string) => (st[k] ?? 0) + ((v.stat as Record<string, number>)[k] ?? 0);
      korHogst(b, 4 * 24, v => hittills(v, 'spjutForsok') > 20 && hittills(v, 'spjutTrasiga') >= 1 && hittills(v, 'spjutGjorda') >= 2);
      for (const k of ['fiskeForsok', 'spjutForsok', 'spjutFisk', 'fisk', 'spjutTrasiga', 'spjutGjorda']) st[k] = (st[k] ?? 0) + ((b.stat as Record<string, number>)[k] ?? 0) - (k === 'fiskeForsok' ? 1 : 0); // utan det försök byn fick från början
    }
    const hand = st.fiskeForsok - st.spjutForsok;
    // slitaget för sig, utan att det beror på vad byn väljer: ett nytt spjut håller precis SPJUT_FORSOK försök
    const sy = createState(4, START), sp = living(sy).find(q => ageOf(q, sy.now) >= 18)!;
    addTool(sy, 'fiskespjut', sp); sp.task = { act: 'fiske', phase: 'do', tx: sp.x, ty: sp.y, until: sy.now + HOUR, carry: 0, tool: 'fiskespjut' } as SIM.Task;
    let holl = 0; while (spears(sy) > 0 && holl < 1000) { wearUsed(sy, sp, 1); holl++; }
    // hur ofta byn fiskar med händerna beror på byn (den som har ett spjut tar det); därför prövas spjutet mot händerna vid den
    // rikaste stranden i en ny by, med samma fiskare, 2000 försök var på var sin kopia (som metspöet i scenariot redskap)
    const ny = createState(4, START), fiskare = living(ny).find(q => ageOf(q, ny.now) >= 18)!;
    const strand = (() => { const m = getMap(ny.seed); let bast = 0, b = { x: 0, y: 0 };
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const v = richness(ny, 'fiske', x + 0.5, y + 0.5); if (v > bast && m.tiles[y * W + x] !== T.Vatten) { bast = v; b = { x: x + 0.5, y: y + 0.5 }; } }
      return b; })();
    const prova = (rd?: Parameters<typeof SIM.handFish>[5]) => {
      const c = cloneState(ny), f = living(c).find(q => q.id === fiskare.id)!;
      // en fångad fisk tar fisken på platsen (takeFrom); den läggs tillbaka, så att varje försök har samma chans
      let n = 0; for (let i = 0; i < 2000; i++) { const k = SIM.handFish(c, f, strand.x, strand.y, 1, rd); n += k; if (k) takenOf(c).fiske?.fill(0); }
      return n / 2000;
    };
    const spjutLika = prova(SIM.ACTS.fiske.redskap!.fiskespjut!), handLika = prova();
    return [
      ['spjutet täljs och det vassa verktyget finns kvar', gjort],
      ['en yxa i halvt skick räcker för att tälja ett spjut', sliten],
      [`spjutet används (${st.spjutForsok ?? 0} försök med spjut, ${hand} med händerna)`, (st.spjutForsok ?? 0) > 20],
      [`spjut ger mer fisk per försök på samma plats (${(spjutLika * 100).toFixed(1)} % mot händernas ${(handLika * 100).toFixed(1)} %, 2000 försök var)`, spjutLika > handLika],
      [`ett nytt spjut går sönder vid försök ${holl} (${sy.stat?.spjutTrasiga ?? 0} trasigt)`, Math.abs(holl - SPJUT_FORSOK) <= 1 && sy.stat?.spjutTrasiga === 1],
      [`spjuten går sönder efter ${SPJUT_FORSOK} försök (${st.spjutTrasiga ?? 0} trasiga, ${st.spjutGjorda ?? 0} täljda)`, (st.spjutTrasiga ?? 0) >= 1 && (st.spjutGjorda ?? 0) >= 2],
    ];
  },
};

SCENARIER.redskap = {
  lang: true,
  text: 'Rep tvinnas av hö vid elden. Flintspjut (gren, flinta, rep) håller längre än träspjut och används till fiske och jakt. Metspö (gren, rep, ben) med mask ger mest fisk',
  kor: () => {
    const s = createState(4, START);
    setItems(s, { grenar: 20, flinta: 3, torrgras: 40, ben: 2 });
    tandEld(s);
    for (const q of s.people) q.tek = { fiskespjut: 1, rep: 1, flintspjut: 1, metspo: 1 };
    const p = living(s).find(q => ageOf(q, s.now) >= 18)!;
    vidStack(s, p, 'torrgras'); twineRope(s, p, 2 / 15, 2); // två rep som ett projekt vill ha (steg 13.8.4); femton rep i timmen sedan steg 2.3.8: två på åtta minuter
    const rep = amountOf(s, 'rep') === 2 && amountOf(s, 'torrgras') === 36;
    makeTool(s, p, 'spjut');
    for (const x of tingOf(s)) if (x.k === 'flintspjut') x.q = undefined; // ett normalt spjut (kvaliteten slumpas, steg 2.2.2)
    const flint = amountOf(s, 'flintspjut') === 1 && amountOf(s, 'flinta') === 2 && amountOf(s, 'rep') === 1 && !amountOf(s, 'fiskespjut');
    p.task = { act: 'fiske', phase: 'do', tx: p.x, ty: p.y, until: s.now + HOUR, carry: 0, tool: 'flintspjut' };
    for (let i = 0; i < 60; i++) wearUsed(s, p, 1);
    const haller = spears(s) === 1 && Math.abs(amountOf(s, 'flintspjut') - 0.75) < 1e-9; // 60 försök tar en fjärdedel
    makeTool(s, p, 'metspo');
    const spo = amountOf(s, 'metspo') === 1 && amountOf(s, 'ben') === 1 && amountOf(s, 'rep') === 0;
    // jakt med flintspjutet: fångar kaniner, och spjutet slits
    const { x: bx, y: by } = bastaJaktruta(s, 30) ?? bynsMitt(s);
    const vilt0 = amountOf(s, 'vilt'), sp0 = amountOf(s, 'flintspjut');
    let medSpjut = 0;
    // samma uppgift tills en kanin är hemma (jakten är försök som tar en stund, steg 3.7.3), högst sex timmar
    p.task = { act: 'jakt', phase: 'do', tx: bx, ty: by, until: s.now + 6 * HOUR, carry: 0, tool: 'flintspjut', why: 'prov', dark: !isLight(s.now) };
    p.x = bx; p.y = by;
    for (let i = 0; i < 6 * 3600 / BEAT && amountOf(s, 'vilt') <= vilt0; i++) {
      for (const q of living(s)) q.hunger = 1; // ingen äter kaninen innan den syns i förrådet
      // ett slag i taget: jakten kan vara klar innan de fem minuterna gått
      for (let k = 0; k < BEAT / SIM.BEAT; k++) { step(s, SIM.BEAT); if (p.task?.act === 'jakt' && isSpear(p.task.tool)) medSpjut++; }
    }
    const jakt = (amountOf(s, 'vilt')) > vilt0 && amountOf(s, 'flintspjut') < sp0;
    // byn fiskar och jagar själv: summan över fyra byar i två dygn var, alltid samma fyra (hur ofta spjutet används beror mycket på
    // byn och slumpen). Läget är uppställt: sommar, elden brinner, maten räcker inte, de vuxna kan redskapen och var och en har sitt
    // spjut, och byn har två metspön och det som behövs till fler
    const anv = { metForsok: 0, metFisk: 0, spjutForsok: 0, spjutFisk: 0, jaktForsok: 0 };
    for (const seed of [4, 5, 6, 7]) {
      const b = createState(seed, START); b.kal = SIM.nyKalender(b.now, 2); klockan(b, 8); tandEld(b);
      setItems(b, { grenar: 20, flinta: 3, torrgras: 40, ben: 2 });
      const vuxna = living(b).filter(q => ageOf(q, b.now) >= ALDER.vuxen);
      for (const q of b.people) q.tek = { fiskespjut: 1, rep: 1, flintspjut: 1, metspo: 1 };
      for (const q of vuxna) SIM.addTool(b, 'flintspjut', q);
      for (const q of vuxna.slice(0, 2)) SIM.addTool(b, 'metspo', q);
      setFood(b, 3);
      kor(b, 2 * 24, q => { if (amountOf(q, 'ben') < 1) setAmount(q, 'ben', 1); if (amountOf(q, 'flinta') < 3) setAmount(q, 'flinta', 3); });
      for (const k of Object.keys(anv) as (keyof typeof anv)[]) anv[k] += b.stat?.[k] ?? 0;
    }
    const st = anv, takt = (f: number, n: number) => n ? f / n : 0;
    const met = takt(st.metFisk, st.metForsok), spjut = takt(st.spjutFisk, st.spjutForsok);
    // i byn fiskar man med spjutet på andra platser och tider än med metspöet, och 100 försök är för få för att skilja
    // dem åt. Därför prövas båda vid den rikaste stranden i en ny by, med samma fiskare, 2000 försök var på var sin kopia
    const ny = createState(s.seed, START), fiskare = living(ny).find(q => ageOf(q, ny.now) >= 18)!;
    const strand = (() => { const m = getMap(ny.seed); let bast = 0, b = { x: 0, y: 0 };
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const v = richness(ny, 'fiske', x + 0.5, y + 0.5); if (v > bast && m.tiles[y * W + x] !== T.Vatten) { bast = v; b = { x: x + 0.5, y: y + 0.5 }; } }
      return b; })();
    const prova = (don: 'metspo' | 'flintspjut') => {
      const c = cloneState(ny), f = living(c).find(q => q.id === fiskare.id)!, rd = SIM.ACTS.fiske.redskap![don]!;
      // en fångad fisk tar fisken på platsen (takeFrom); den läggs tillbaka, så att varje försök har samma chans
      let n = 0; for (let i = 0; i < 2000; i++) { const k = SIM.handFish(c, f, strand.x, strand.y, 1, rd); n += k; if (k) takenOf(c).fiske?.fill(0); }
      return n / 2000;
    };
    const metLika = prova('metspo'), spjutLika = prova('flintspjut');
    // en korg som kan göras räknas lika i kylan som annars: kylan dämpar inget, att sluta frysa går före genom prioriteringen (steg B.74)
    const k = createState(4, START);
    setItems(k, { torrgras: 40 }); medBank(k, 'flatarbank'); Object.assign(k.fire, { lit: false, fuel: 0, emberUntil: undefined });
    for (const q of k.people) { q.tek = { korg: 1 }; q.warm = KROPP.kallt - 0.1; }
    const kp = living(k).find(q => ageOf(q, k.now) >= 18)!, kf = dangers(k);
    const korgVarm = toolGain(k, kp, 'samla', { kyla: false, svalt: false, gras: 0 }), korgKall = toolGain(k, kp, 'samla', kf);
    return [
      [`en korg som kan göras räknas lika mycket när kylan är en fara (${korgKall.toFixed(2)} i kylan, ${korgVarm.toFixed(2)} annars; steg B.74)`, kf.kyla && korgVarm > 1 && Math.abs(korgKall - korgVarm) < 1e-9],
      [`rep tvinnas av hö (2 rep av 4 hö på åtta minuter)`, rep],
      ['ett flintspjut görs av gren, flinta och rep, och en flinta sparas till elden', flint],
      ['flintspjutet håller fyra gånger så länge som ett träspjut', haller],
      ['ett metspö görs av gren, rep och ben', spo],
      [`jakt med spjut fångar kaniner, och spjutet slits (${medSpjut} steg med spjut)`, jakt && medSpjut > 0],
      // spjutet går också till jakten, som sedan B.25 vinner oftare mot djuren: det räknas som använt när det fiskar eller jagar
      [`metspöet och spjutet används (${st.metForsok} försök med metspö, ${(met * 100).toFixed(0)} % fångst; ${st.spjutForsok} med spjut, ${(spjut * 100).toFixed(0)} %; ${st.jaktForsok} jaktförsök i fyra byar)`, st.metForsok > 20 && (st.spjutForsok > 20 || st.jaktForsok > 20)],
      [`metspöet ger mest fisk per försök på samma plats (${(metLika * 100).toFixed(0)} % mot spjutets ${(spjutLika * 100).toFixed(0)} %, 2000 försök var)`, metLika > spjutLika && spjutLika > 0],
    ];
  },
};

SCENARIER.slitage = {
  lang: true,
  text: 'Varje stack har ett skick: fisk ruttnar fortast, utanför lagret slits allt fortare, redskap slits i lagret och när de används (yxan per träd, steg 2.3.12), skämd mat gör folk sjuka och högar på marken bärs in (på natten bara nära lägret)',
  kor: () => {
    const setup = (b: State) => { setMat(b, { fisk: 20, bar: 20 }); setAmount(b, 'ved', 25); setItems(b, { grenar: 50, yxa: 1 }); };
    const a = createState(4, START); setup(a);
    const b = createState(4, START); setup(b);
    // för litet: det mesta ligger bredvid. Lagret blir rutan med fisken, så att grenarna ligger utanför var ordningen i lagret
    // (zoneSpot, steg 16.1.169) än lagt dem
    const fr = pilesOf(b).find(q => q.k === 'fisk')!;
    b.lagren = [{ ...zoneOf(b), x: Math.floor(fr.x), y: Math.floor(fr.y), w: 1, h: 1 }];
    wearStore(a, 24 * 3600); wearStore(b, 24 * 3600);
    const skick = (s: State, k: string) => { const p = pilesOf(s).filter(q => q.k === k); return p.reduce((x, q) => x + condOf(q) * q.n, 0) / Math.max(1e-9, p.reduce((x, q) => x + q.n, 0)); };
    const fisk = skick(a, 'fisk'), bar = skick(a, 'bar'), grenIn = 1 - skick(a, 'grenar'), grenUt = 1 - skick(b, 'grenar');
    const yxa = amountOf(a, 'yxa');
    // ved som slits ut blir grenar
    const v = pilesOf(a).find(q => q.k === 'ved')!; a.stackar!.find(q => q.x === v.x && q.y === v.y)!.c = 0.0001;
    wearStore(a, 3600);
    // skämd mat: allt i förrådet är nästan förstört. Upp till tio dygn (den som inte är hungrig nog låter den skämda maten ligga, steg 9.6.24): man äter mer sällan sedan hungern växer långsammare (steg 2.12.1)
    // chansen är liten per skämd måltid (SJUK.skamd, ca 5 %) och den mätte låter maten ligga, så det blir bara ett par skämda
    // måltider om dygnet: provet går tills någon blivit sjuk, högst tio dygn (tio år i spelet) i en by och sedan i nästa
    let tagg = false, sjuka = 0, timmar = 0; // (någon kan sedan bli magsjuk av annat, så det ses medan det händer)
    for (const seed of [6, 7, 8]) {
      if (tagg) break;
      const m = createState(seed, START);
      setFood(m, 200); pilesOf(m); for (const st of m.stackar!) st.c = 0.08;
      for (let t = 0; t < 240 && !tagg; t++, timmar++) kor(m, 1, s => { for (const st of s.stackar!) if (FOOD.includes(st.k)) st.c = Math.min(st.c, 0.08); tagg ||= living(s).some(p => p.sickWhy === 'Magsjuk av skämd mat'); });
      sjuka += m.stat?.skamdMat ?? 0;
    }
    // högar på marken: en nära elden och en långt bort, mitt i natten
    const n = createState(5, START);
    const mp = getMap(5), f = mp.fire, land = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && mp.tiles[y * W + x] !== T.Vatten && mp.tiles[y * W + x] !== T.Sten;
    klockan(n, 23);
    let nara: { x: number; y: number } | undefined, langt: { x: number; y: number } | undefined;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = Math.hypot(x - f.x, y - f.y);
      if (!nara && d >= 2.5 && d < 3.5 && land(x, y) && !isStored(n, x, y)) nara = { x, y };
      if (!langt && d >= 13 && d < 16 && land(x, y)) langt = { x, y };
    }
    const t0 = { act: 'samla' as const, phase: 'do' as const, tx: 0, ty: 0, until: 0, carry: 8, why: '', dark: true };
    dropLoad(n, { ...t0 }, nara!.x + 0.5, nara!.y + 0.5); dropLoad(n, { ...t0, act: 'ved' as const }, langt!.x + 0.5, langt!.y + 0.5);
    const ute = () => pilesOf(n).filter(p => !p.stored);
    const lagd = ute().length;
    for (let i = 0; i < 3 * 3600 / 2 && !isLight(n.now); i++) step(n, 2);
    const kvarNara = ute().some(g => g.x === nara!.x && g.y === nara!.y), kvarLangt = ute().some(g => g.x === langt!.x && g.y === langt!.y);
    klockan(n, 9);
    // på dagen bärs det in som förrådet har plats för; det som är över sitt tak ligger kvar ute (steg 15.1.45)
    const kvarUte = () => ute().filter(g => !SIM.overTaket(n, g.k));
    for (let i = 0; i < 6 * 3600 / 2 && (kvarUte().length || ute().some(g => g.x === langt!.x && g.y === langt!.y)); i++) step(n, 2);
    const langtDag = ute().some(g => g.x === langt!.x && g.y === langt!.y), langtOver = SIM.overTaket(n, 'grenar');
    // det som ryms och ändå ligger kvar (byn hade annat för sig) står på listan att bära in, och det över taket gör det aldrig
    const nastaBara = SIM.haulJob(n), listanOk = !kvarUte().length || (!!nastaBara && !SIM.overTaket(n, nastaBara.k));
    // yxan slits för varje träd som faller (steg 2.3.12), inte per timme: att hugga trä ur stammen sliter den inte mer
    const y = createState(4, START), yp = living(y).find(q => ageOf(q, y.now) >= 18)!;
    const yx = addTool(y, 'yxa', yp), PER = 1 / SIM.ACTS.falla.redskap!.yxa.haller!;
    const g = SIM.groundOf(y), c = bynsMitt(y);
    const trad = () => { for (let d = 1; d < 30; d++) for (let yy = c.y - d; yy <= c.y + d; yy++) for (let x = c.x - d; x <= c.x + d; x++) if (g.trees[yy * W + x] >= 0.95) return yy * W + x; return -1; };
    const falla = (ti: number) => {
      const ft: SIM.Task = { act: 'falla', phase: 'do', tx: (ti % W) + 0.5, ty: Math.floor(ti / W) + 0.5, until: 0, carry: 0, tool: 'yxa' };
      yp.x = ft.tx; yp.y = ft.ty; yx.hos = yp.id; yp.task = ft; SIM.startWork(y, yp, ft);
      for (let i = 0; i < 1800 && yp.task === ft; i++) step(y, 2);
      return ft;
    };
    const ti = trad(), c0 = yx.c;
    falla(ti);
    const ettTrad = g.trees[ti] === 0 && Math.abs(c0 - yx.c - PER) < PER * 0.05; // (och lite av att den bärs)
    const hugg: SIM.Task = { act: 'hugga', phase: 'do', tx: yp.x, ty: yp.y, until: y.now + HOUR, carry: 0, tool: 'yxa', ref: SIM.stocks(y)[0]?.id };
    yx.hos = yp.id; yp.task = hugg;
    const c1 = yx.c;
    for (let i = 0; i < 1800 && yp.task === hugg; i++) step(y, 2);
    const huggSlits = c1 - yx.c;
    // när yxan går sönder faller trädet ändå, och sedan slutar man
    yx.c = PER / 2;
    const t2 = trad(), ft2 = falla(t2);
    const slutar = g.trees[t2] === 0 && amountOf(y, 'yxa') === 0 && !ft2.tool && y.stat?.yxorTrasiga === 1;
    return [
      [`yxan slits för ett träd som fälls (${(PER * 100).toFixed(2)} % per träd)`, ettTrad],
      [`att hugga trä ur stammen sliter inte yxan mer än att bära den (${(huggSlits * 100).toFixed(3)} %)`, huggSlits < PER / 10],
      ['när yxan går sönder faller trädet ändå, och sedan slutar man', slutar],
      [`fisk ruttnar fortare än bär (skick efter ett dygn: fisk ${(fisk * 100).toFixed(0)} %, bär ${(bar * 100).toFixed(0)} %)`, fisk < bar && fisk < 1],
      [`grenar utanför lagret slits fortare (slitage på ett dygn: i lagret ${(grenIn * 100).toFixed(1)} %, bredvid ${(grenUt * 100).toFixed(1)} %)`, grenUt > 1.25 * grenIn && grenIn > 0],
      [`en yxa i lagret slits också (${yxa.toFixed(3)} kvar)`, yxa < 1 && yxa > 0.8],
      ['ved som slits ut blir grenar', pilesOf(a).some(q => q.k === 'grenar' && q.x === v.x && q.y === v.y)],
      [`skämd mat gör den som blivit hungrig nog magsjuk (${sjuka} gånger på ${(timmar / 24).toFixed(1)} dygn; den mätte låter den ligga, steg 9.6.24)`, sjuka > 0 && tagg],
      [`den som kallas bort lägger bördan på marken (${lagd} högar)`, lagd === 2],
      ['på natten bärs högen nära lägret in men inte den långt bort', !kvarNara && kvarLangt],
      [`på dagen bärs även det som ligger långt bort in när förrådet har plats, och det som är över taket ligger kvar (${ute().length} högar ute; den långt bort ${langtDag ? 'kvar' : 'inburen'}, grenarna ${langtOver ? 'över' : 'under'} taket; under taket ute och på listan att bära in: ${kvarUte().map(g => g.k + ':' + g.n).join(' ') || 'inget'}, nästa ${nastaBara?.k ?? '-'})`, (!langtDag || langtOver) && listanOk],
    ];
  },
};

SCENARIER.hallbarhet = {
  text: 'Steg 2.2.9: maten ruttnar efter temperaturen (fortare när det är varmt, nästan inte i frost), kött håller ett par dygn och fisk ett i rumstemperatur, och det som ligger i lagret håller aldrig längre än 20 dygn, inte ens under tak',
  kor: () => {
    const { ruttTemp, temperature, LAGER } = SIM;
    // ett dygn i lagret utan tak: hur mycket av skicket som gått, delat med det ett dygn i rumstemperatur skulle ta
    const dygn = (t: number) => {
      const s = createState(4, START); s.now = t; s.lagren = [{ ...zoneOf(s), w: 3, h: 3 }];
      setMat(s, { kott: 20, fisk: 20, rotter: 20 }); setAmount(s, 'ved', 20); setItems(s, { yxa: 1 });
      wearStore(s, 24 * 3600);
      const gatt = (k: string) => { const p = pilesOf(s).filter(q => q.k === k && q.zone >= 0); return 1 - p.reduce((x, q) => x + condOf(q) * q.n, 0) / Math.max(1e-9, p.reduce((x, q) => x + q.n, 0)); };
      return { f: ruttTemp(temperature(s)), temp: temperature(s), kott: gatt('kott'), fisk: gatt('fisk'), rotter: gatt('rotter'), ved: gatt('ved'), yxa: 1 - amountOf(s, 'yxa') };
    };
    // en timme i en varm sommar och en i frost
    let varm = START, kall = START;
    const s4 = createState(4, START); // vädret och temperaturen beror bara på fröet och kalendern
    for (let t = START, b = -99, c = 99; t < START + 7 * DAY; t += HOUR) {
      const v = temperature(s4, t);
      if (SIM.vaderNu(s4, t).nb > 0) continue; // uppehåll: regnet sliter mer (steg 2.11.2)
      if (v > b) { b = v; varm = t; }
      if (v < c) { c = v; kall = t; }
    }
    const sommar = dygn(varm), vinter = dygn(kall);
    // den kallaste timmen under fyra tidsåldrar (fyra veckor i verkligheten), i istiden
    for (let t = START; t < START + 28 * DAY; t += 6 * HOUR) if (temperature(s4, t) < temperature(s4, kall) && !SIM.vaderNu(s4, t).nb) kall = t;
    const frost = dygn(kall);
    const ved = 24 / (LAGER.maxDygn * 24 * LAGER.inne); // ett dygn av det som får hållas längst utan tak
    const nara = (a: number, b: number) => Math.abs(a - b) < 1e-6;
    return [
      ['rumstemperaturen ruttnar som saker.ts säger, tio grader kallare hälften så fort, frost nästan inte', nara(ruttTemp(LAGER.rumstemp), 1) && nara(ruttTemp(LAGER.rumstemp - 10), 0.5) && ruttTemp(-3) === LAGER.frost],
      [`kött håller två dygn i rumstemperatur (på ett dygn vid ${sommar.temp.toFixed(0)} grader gick ${(sommar.kott * 100).toFixed(0)} %)`, nara(sommar.kott, 0.5 * sommar.f)],
      [`fisk ruttnar dubbelt så fort som kött (${(sommar.fisk * 100).toFixed(0)} %)`, nara(sommar.fisk, 2 * sommar.kott)],
      [`rötterna håller längre än köttet (${(sommar.rotter * 100).toFixed(0)} %)`, sommar.rotter < sommar.kott && sommar.rotter > 0],
      [`kallare håller maten längre (${vinter.temp.toFixed(0)} grader: köttet ${(vinter.kott * 100).toFixed(1)} %)`, vinter.temp < sommar.temp && vinter.kott < sommar.kott],
      [`i frost ruttnar maten nästan inte (${frost.temp.toFixed(0)} grader: köttet ${(frost.kott * 100).toFixed(1)} % på ett dygn)`, frost.temp <= 0 && frost.kott < 0.03],
      [`trä i lagret håller som längst ${LAGER.maxDygn * LAGER.inne} dygn utan tak (${(sommar.ved * 100).toFixed(1)} % på ett dygn), och under tak ${LAGER.maxDygn}`, nara(sommar.ved, ved)],
      [`en yxa i lagret slits lika fort (${(sommar.yxa * 100).toFixed(1)} %), men temperaturen gör inget`, nara(sommar.yxa, ved) && nara(frost.yxa, ved)],
    ];
  },
};

SCENARIER.teknik = {
  text: 'Nyfikna och intelligenta kommer på en teknik fortare, utan material kommer man inte på något, och kunskapen dör med den sista som kan den. Att ingen kan något från början, att repet och yxan kommer på och att kunskapen sprids iakttas i testbyarna i npm test (iakttagaren teknikbyar, steg 10.2.106)',
  kor: () => {
    // nyfikna och intelligenta kommer på det fortare
    const q = createState(4, START), [a, b] = living(q).filter(p => ageOf(p, q.now) >= 20);
    a.pot.nyfikenhet = a.pot.intelligens = 16; b.pot.nyfikenhet = b.pot.intelligens = 6; a.tek = {}; b.tek = {};
    setAmount(q, 'torrgras', 10);
    thinkWhileWorking(q, a, 'samla', 3600); thinkWhileWorking(q, b, 'samla', 3600);
    const snabb = (a.tek.rep ?? 0) > (b.tek.rep ?? 0) * 3;
    // utan material kommer man inte på något
    const c = living(q).filter(p => ageOf(p, q.now) >= 20)[2]; c.tek = {}; setAmount(q, 'flinta', 0); setAmount(q, 'yxa', 0);
    thinkWhileWorking(q, c, 'ved', 10 * 3600);
    const utanMaterial = !(c.tek.yxa);
    // den sista som kan yxa dör, i en by från npm test
    const s = testBy(20), ens = living(s).filter(p => knows(p, 'yxa'));
    ens.slice(1).forEach(p => { p.tek!.yxa = 0; });
    if (ens[0]) die(s, ens[0], 'olycka');
    const dott = ens.length > 0 && living(s).filter(p => knows(p, 'yxa')).length === 0;
    // teknikens ruta (steg 11.1.32): nivån och hur tekniken lärs, procenten vid den som funderar, och halvminnet förklaras
    const v = createState(4, START), [c2, d2] = living(v).filter(p => ageOf(p, v.now) >= 20);
    c2.tek = { yxa: 0.37 }; d2.tek = { yxa: 0.2 }; d2.halvminne = ['yxa'];
    utanWebblasare(); setByn(v); const ruta = tekInfo(living(v), 'yxa', true);
    const rutaOk = new RegExp(`<b>Nivå ${SIM.TEK.yxa.niva}: lärs (i samtal med den som kan|genom att arbeta bredvid någon|som lärling hos en mästare)</b>`).test(ruta) && ruta.includes('<small>37 %</small>') && /title="Halvminne: [^"]+">halvminne/.test(ruta) && ruta.startsWith('<div class="tinfo" data-rulla>');
    return [
      ['teknikens ruta säger nivån och hur den lärs, procenten för den som funderar och vad halvminnet är, och panelen rullar dit (steg 11.1.32)', rutaOk],
      ['en nyfiken och intelligent person kommer på det mycket fortare', snabb],
      ['utan flinta kommer ingen på yxan', utanMaterial],
      [`när den sista som kan yxa dör finns kunskapen inte kvar (${ens.length} kunde)`, dott],
    ];
  },
};

SCENARIER.sak = {
  text: 'Inforutan för en sak (steg 2.3.5): den som gjorde ett redskap och när sparas, och det som sliter på saken just nu är samma tal som slitaget räknar med (i handen, i lagret, ute i vädret, på kroppen, maten som ruttnar)',
  kor: () => {
    const y = createState(4, START), yp = living(y).find(q => ageOf(q, y.now) >= 18)!;
    SIM.toolDone(y, yp, 'yxa');
    const t = tingOf(y).find(q => q.k === 'yxa')!;
    const gjord = t.av === yp.id && t.gjord === y.now;
    // i handen när man fäller: samma som wearUsed tar för ett träd (steg 2.3.12)
    t.hos = yp.id;
    yp.task = { act: 'falla', phase: 'do', tx: yp.x, ty: yp.y, until: y.now + HOUR, carry: 0, tool: 'yxa' };
    const iHand = SIM.slitageNu(y, t, t), c0 = t.c;
    wearUsed(y, yp, 1);
    const used = c0 - t.c;
    // i lagret: samma som wearStore tar på en timme
    t.hos = undefined; yp.task = undefined;
    const z = zoneOf(y); t.x = z.x; t.y = z.y;
    const iLager = SIM.slitageNu(y, t, t), c1 = t.c;
    wearStore(y, 3600);
    const store = c1 - t.c;
    // långt från lagret: ute i vädret
    const mp = getMap(4);
    let ute: { x: number; y: number } | undefined;
    for (let yy = 0; yy < H && !ute; yy++) for (let x = 0; x < W; x++) if (mp.tiles[yy * W + x] !== T.Vatten && zoneOf(y) && SIM.zoneAt(y, x, yy) < 0 && !SIM.roofed(y, x, yy)) { ute = { x, y: yy }; break; }
    const vadret = SIM.slitageNu(y, { k: 'yxa', x: ute!.x, y: ute!.y }).orsak;
    // ett plagg på kroppen, maten som ruttnar, sten som inte slits
    const rock = addTool(y, 'rock_kaninskinn', yp); rock.bar = yp.id;
    const pa = SIM.slitageNu(y, rock, rock);
    setMat(y, { fisk: 5 });
    const fisk = pilesOf(y).find(q => q.k === 'fisk')!, rutt = SIM.slitageNu(y, fisk).orsak;
    const sten = SIM.slitageNu(y, { k: 'sten', x: z.x, y: z.y }).orsak;
    const nara = (a: number, b: number) => Math.abs(a - b) < 1e-9 + 1e-6 * b;
    return [
      ['den som gjorde redskapet och när sparas', gjord],
      [`i handen när man fäller slits yxan som slitaget räknar (${((iHand.gang ?? 0) * 100).toFixed(2)} % per ${iHand.enhet ?? '?'}, slitaget tog ${(used * 100).toFixed(2)} % för ett träd)`, iHand.orsak === 'anvands' && iHand.enhet === 'träd' && used > 0 && nara(iHand.gang ?? 0, used)],
      [`i lagret slits den som slitaget räknar (${(iLager.per * 100).toFixed(4)} % per timme)`, iLager.orsak === 'lagret' && nara(iLager.per, store)],
      ['utanför lagret slits den av vädret', vadret === 'vadret'],
      ['ett plagg på kroppen slits av att bäras', pa.orsak === 'pasig' && nara(pa.per, 1 / (SIM.SAKER.rock_kaninskinn!.klad!.dygn * 24))],
      ['maten ruttnar', rutt === 'ruttnar'],
      ['sten slits inte', sten === 'inget'],
    ];
  },
};

// ett sovhus och ett förrådshus för material (det första förrådshuset byggs när maten ruttnar och är för mat; här görs
// det till ett för material, som när förrådet blivit fullt; sort ger en annan av lagrens sorter, LAGERSORT). Ger lagerplatsen under dess tak
function materialForrad(v: State, sort: SIM.Zone['slag'] = 'material') {
  medHus(v);
  // förrådet fyller fler rutor än förrådshusen rymmer, så att nästa hus blir ett förrådshus (steg 10.2.67); sedan töms det igen
  const fyll = ['ved', 'grenar', 'sten', 'torrgras', 'bar', 'rotter', 'kantarell', 'abborre', 'flinta', 'kanin'], forut = fyll.map(k => SIM.amountOf(v, k));
  for (const k of fyll) SIM.put(v, k, 60);
  let h = medHus(v);
  for (let i = 0; i < 4 && h?.fn !== 'forrad'; i++) h = medHus(v); // ett familjehus kan komma före
  const z = SIM.zonesOf(v).find(q => q.hus === h?.id);
  if (z) z.slag = sort;
  fyll.forEach((k, i) => SIM.setAmount(v, k, forut[i]));
  SIM.touch(v);
  return z;
}
SCENARIER.forvaring = {
  lang: true,
  text: 'Förvaring (steg 2.3.6): hyllan, kistan och redskapsstället står i lagret, så att flera högar och redskap ryms på en ruta. De går inte att gå igenom, och lösa saker på golvet går man långsamt över. Hyllan och stället byggs bara inomhus, i förrådshuset, och kistan inte alls i byns lager (steg 2.10.18)',
  kor: () => {
    const { STATION, PROJEKT, LAGER, stationerOf, isKlar, rymd, groundOf, findPath, speedAt, wearMult, slitageNu, zonesOf, inZone, placeTools, stationAt, newTing } = SIM;
    // en by där alla kan bygga förvaring, med lagret fullt av grenar och gott om trä och rep
    const s = createState(6, START); klockan(s); tandEld(s);
    for (const r of s.people) r.tek = { ...r.tek, hylla: 1 };
    setMat(s, { bar: 300 }); setAmount(s, 'ved', 40); setAmount(s, 'plankor', 6); setAmount(s, 'rep', 6); setAmount(s, 'grenar', SIM.rutaOf('grenar') * 8); // hyllan av plankor (steg 10.2.90)
    // utan förrådshus: ingen hylla i lagret ute (steg 2.10.18)
    const ute = PROJEKT.hylla!.brist(s) === 0 && !SIM.stationSite(s, 'hylla') && !SIM.stationSite(s, 'stall');
    // ett förrådshus för material, och grenarna läggs om så att de hamnar där först
    const fz = materialForrad(s);
    if (fz) { fz.slag = SIM.lagerSortAv('grenar'); SIM.touch(s); } // förrådshuset tar grenarnas sort, bränslet (lagrens sorter, steg 16.1.168)
    setAmount(s, 'grenar', 0); setAmount(s, 'grenar', SIM.rutaOf('grenar') * 8);
    const brist0 = PROJEKT.hylla!.brist(s);
    let h = 0;
    const hyllan = () => stationerOf(s).find(t => t.k === 'hylla' && isKlar(t));
    // kistan fyller samma behov och är billigare, så under tiden byggs ingen kista (den prövas nedan)
    const kistTek = SIM.STATIONER.kista.tek; (SIM.STATIONER.kista as SIM.StationDef).tek = [];
    try { while (!hyllan() && h < 500) /* ca 230 timmar sedan steg 6.1.8 (130 sedan 4.5.6.7), längre när snön saktar gången (steg 7.7.3) */ { kor(s, 1); h++; } } finally { (SIM.STATIONER.kista as SIM.StationDef).tek = kistTek; }
    const hy = hyllan(), z = hy && zonesOf(s).find(q => inZone(q, hy.x, hy.y) && q.hus !== undefined);
    const ryms = hy ? rymd(s, hy.x, hy.y, 'grenar') : 0;
    // mer grenar: hyllans ruta fylls mer än en vanlig ruta
    setAmount(s, 'grenar', SIM.amountOf(s, 'grenar') + SIM.rutaOf('grenar') * 40); // (nog för att fylla kistorna också)
    // ligger något annat på hyllan (bär eller trä) fylls också det på, så att hyllans ruta blir full av sitt slag
    const pa0 = hy ? pilesOf(s).find(a => a.x === hy.x && a.y === hy.y) : undefined;
    if (pa0 && pa0.k !== 'grenar') setAmount(s, pa0.k, SIM.amountOf(s, pa0.k) + SIM.rutaOf(pa0.k) * STATION.hyllaRymmer);
    const pa = hy ? pilesOf(s).find(a => a.x === hy.x && a.y === hy.y) : undefined;
    // hyllan går inte att gå igenom: vägen förbi den går runt, och alla rutor i lagret nås fortfarande från elden
    const g = groundOf(s), f = getMap(s.seed).fire, i = hy ? hy.y * W + hy.x : -1;
    const forbi = hy ? findPath(g, hy.x - 0.5, hy.y + 0.5, hy.x + 1.5, hy.y + 0.5) : null;
    let nas = 0, alla = 0;
    if (z) for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) { alla++; if (findPath(g, f.x + 0.5, f.y + 0.5, x + 0.5, y + 0.5)) nas++; }
    // lösa saker på golvet: halva farten
    const los = pilesOf(s).find(a => !stationAt(s, a.x, a.y) && a.n > 0), j = los ? los.y * W + los.x : -1;
    SIM.sakerPaGolvet(s);
    const med = j >= 0 ? speedAt(g, j) : 0, lost = g.lost!; g.lost = undefined; const utan = j >= 0 ? speedAt(g, j) : 0; g.lost = lost;
    // kistan är för privata saker och byggs inte i byns lager (steg 2.10.18). En kista som redan står på en full hög: det som
    // ligger i den slits som under tak
    // (bristen är 1 när någon som sover inne vill ha en egen kista: den byggs i sovrummet, inte i lagret)
    const kBrist = PROJEKT.kista!.brist(s), kPlats = SIM.stationSite(s, 'kista'), kLager = stationerOf(s).filter(t => t.k === 'kista' && zonesOf(s).some(q => inZone(q, t.x, t.y)));
    const ingenKista = !kLager.length && (!kPlats || !zonesOf(s).some(q => inZone(q, kPlats.x, kPlats.y)));
    const hog = pilesOf(s).find(a => a.k === 'grenar' && !stationAt(s, a.x, a.y))!;
    const ki: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'kista', x: hog.x, y: hog.y, kvar: 0 };
    (s.stationer ??= []).push(ki); SIM.touch(s);
    const kOrsak = slitageNu(s, { k: 'grenar', x: ki.x, y: ki.y }).orsak, kMult = wearMult(s, ki.x, ki.y);
    // ett ställ på ett redskap: flera redskap står där (i en ny by med ett förrådshus, så att lagret har plats för redskapen)
    const s2 = createState(6, START); klockan(s2); const z2 = materialForrad(s2);
    if (z2) { z2.slag = 'redskap'; SIM.touch(s2); } // förrådshuset tar redskap (lagrens sorter, steg 16.1.168): där ställs stället
    for (let n = 0; n < 3; n++) { newTing(s2, 'yxa', 1, SIM.BYN); }
    placeTools(s2);
    const st = medBank(s2, 'stall');
    for (let n = 0; n < 3; n++) { newTing(s2, 'fiskespjut', 1, SIM.BYN); }
    placeTools(s2);
    const iStall = tingOf(s2).filter(t => t.x === st.x && t.y === st.y && t.hos === undefined && t.lass === undefined).length;
    // golvet i förrådshuset fylls av små högar av många slag: byn vill ha en hylla fast ingen hög är full (steg 4.5.4.6)
    const s3 = createState(6, START); klockan(s3); const z3 = materialForrad(s3);
    for (const r of s3.people) r.tek = { ...r.tek, hylla: 1 };
    const slag = SIM.SAK_LIST.filter(k => !SIM.isFood(k) && !SIM.isTool(k) && SIM.rutaOf(k) > 1);
    for (const k of slag) { if (SIM.golvAndel(s3) > STATION.forvarAndelFull) break; setAmount(s3, k, 1); }
    const andel = SIM.golvAndel(s3), ingenFull = !pilesOf(s3).some(a => z3 && inZone(z3, a.x, a.y) && a.n >= a.max - 1e-9);
    const brist3 = SIM.forvarBrist(s3, 'hylla');
    // hyllan ställs mot en vägg
    const motVagg = !!hy && SIM.GRANNAR4.some(([dx, dy]) => SIM.bitAt(s, hy.x + dx, hy.y + dy)?.k === 'vagg');
    return [
      ['utan förrådshus byggs ingen hylla eller ställ i lagret ute', ute],
      [`byn vill ha en hylla när golvet i förrådshuset är fullt av högar (brist ${brist0.toFixed(2)}${fz ? '' : ', inget förrådshus'})`, brist0 > 0.5 && !!fz],
      [`hyllan byggs på ${h} timmar, i förrådshuset`, !!hy && !!z && !!hy.inne],
      ['hyllan står mot en vägg', motVagg],
      [`golvet i förrådshuset är till ${Math.round(andel * 100)} % täckt av små högar, ingen full: byn vill ha en hylla (brist ${brist3.toFixed(2)})`, andel > STATION.forvarAndelFull && ingenFull && brist3 === 1],
      [`ingen kista byggs i byns lager (brist ${kBrist.toFixed(2)}${kPlats ? `, plats ${kPlats.x},${kPlats.y}` : ''}, ${kLager.length} i lagret)`, ingenKista],
      [`på hyllans ruta ryms ${STATION.hyllaRymmer} högar (${ryms} grenar), och där ligger nu ${pa ? Math.round(pa.n) : 0} ${pa ? SIM.sakNamn(pa.k).toLowerCase() : ''} (en vanlig ruta rymmer ${pa ? SIM.rutaOf(pa.k) : 0})`, ryms === SIM.rutaOf('grenar') * STATION.hyllaRymmer && !!pa && pa.n > SIM.rutaOf(pa.k) + 1e-6], // (ibland är det trä som hamnar på hyllan)
      [`hyllan går inte att gå igenom (vägen förbi: ${forbi ? forbi.length + ' rutor' : 'ingen'})`, g.hinder?.[i] === 1 && !!forbi && !forbi.includes(i)],
      [`alla rutor i lagret nås fortfarande (${nas} av ${alla})`, alla > 0 && nas === alla],
      [`över lösa saker på golvet går man med ${SIM.GANG.fartSaker} av farten (${med.toFixed(2)} mot ${utan.toFixed(2)})`, j >= 0 && Math.abs(med - utan * SIM.GANG.fartSaker) < 1e-9],
      [`i kistan slits det som under tak (${kOrsak}, ${kMult} gånger)`, kOrsak === 'kista' && kMult === LAGER.inne],
      [`i stället står flera redskap på samma ruta (${iStall} av ${STATION.stallRymmer})`, iStall >= 2 && iStall <= STATION.stallRymmer],
    ];
  },
};

SCENARIER.bokhylla = {
  text: 'Steg 10.6.16: bokhyllan. Blad och böcker som ligger utan plats i lagret gör att byn vill ha en bokhylla, den byggs inne av 3 plankor, och där ställs blad och böcker före andra lager, men inget annat',
  env: { BALANS: 'projekt.bokhylla=30' }, // hyllan går före röjningen och hagen: annars avgör slumpen om den byggs innan ställen tagit böckerna
  kor: () => {
    const s = createState(6, START); klockan(s); tandEld(s); materialForrad(s, 'redskap'); // böcker och blad hör till redskapen (lagerSortAv)
    for (const r of s.people) r.tek = { ...r.tek, hylla: 1 };
    setMat(s, { bar: 300 }); setAmount(s, 'ved', 40); setAmount(s, 'rep', 0);
    const fore = SIM.forvarBrist(s, 'bokhylla');
    for (let n = 0; n < 3; n++) SIM.newTing(s, 'bok', 1, SIM.BYN);
    for (let n = 0; n < 2; n++) SIM.newTing(s, 'blad', 1, SIM.BYN);
    SIM.placeTools(s);
    const brist = SIM.forvarBrist(s, 'bokhylla');
    // böckerna och bladen ligger lösa i förrådshuset, så byn vill också ha redskapsställ (forvarBrist), och den tvinnar repet till dem:
    // plankorna räcker till bokhyllan och ställen
    setAmount(s, 'plankor', 10);
    const hyllan = () => SIM.stationerOf(s).find(t => t.k === 'bokhylla' && SIM.isKlar(t));
    let h = 0;
    while (!hyllan() && h < 300) { kor(s, 1); h++; }
    const hy = hyllan();
    const plankor = SIM.RECEPT.bokhylla.av.plankor;
    // en ny bok och en ny yxa: boken ställs i hyllan, yxan inte
    const bok = SIM.newTing(s, 'bok', 1, SIM.BYN), yxa = SIM.newTing(s, 'yxa', 1, SIM.BYN);
    SIM.placeTools(s);
    const iHyllan = (t: SIM.Ting) => !!hy && t.x === hy.x && t.y === hy.y;
    const dar = hy ? tingOf(s).filter(iHyllan).map(t => t.k) : [];
    return [
      [`blad och böcker utan plats gör att byn vill ha en bokhylla (${fore.toFixed(2)} före, ${brist.toFixed(2)} efter)`, fore === 0 && brist > 0],
      [`bokhyllan byggs inne av ${plankor} plankor (${h} timmar)`, !!hy && !!hy.inne && plankor === 3],
      [`en ny bok ställs i hyllan före andra lager, men inte en yxa (${dar.join(', ')})`, iHyllan(bok) && !iHyllan(yxa)],
    ];
  },
};

SCENARIER.kista = {
  text: 'Kistan i sovrummet (steg 2.10.18): den som sover inne och har egna redskap och kläder som ingen använder bygger en kista i rummet där hen sover. Det egna läggs i den och tillbaka dit efter användning, annat tas ur den, och när ägaren dör tar någon i samma rum över kistan',
  kor: () => {
    const { STATION, PROJEKT, LAGER, isKlar, villKista, kistaOf, bedTile, stationRum, stepStationer, placeTools, take, tidyTools, slitageNu, wearMult, groundOf, newTing, BYN } = SIM;
    // en by med ett hus, där alla kan bygga förvaring och har gott om trä. p äger två yxor och två knivar
    const s = createState(6, START); klockan(s); tandEld(s); medHus(s);
    for (const r of s.people) r.tek = { ...r.tek, hylla: 1 };
    setMat(s, { bar: 300 }); setAmount(s, 'ved', 40); setAmount(s, 'virke', 10); setAmount(s, 'plankor', 10);
    const p = living(s)[0], q0 = living(s)[1];
    // en yxa och en kniv till, så att två av p:s egna ligger oanvända också när p hugger eller slaktar med den ena
    const egna = [newTing(s, 'yxa', 1, p.id), newTing(s, 'kniv', 1, p.id), newTing(s, 'yxa', 1, p.id), newTing(s, 'kniv', 1, p.id)], byns = newTing(s, 'spjut', 1, BYN);
    placeTools(s);
    const vill = villKista(s, p), andra = living(s).filter(r => r !== p && villKista(s, r)).length, brist = PROJEKT.kista!.brist(s);
    egenVedDel(s); // sedan har var och en sin ved (bufferten per jag, steg 16.3.91), så att det är kistan som prövas och inte den egna veden
    // kistan väger lite mot arbetet om maten; här väger den mer, så att p bygger den snart
    let h = 0; const vikt = PROJEKT.kista!.vikt; PROJEKT.kista!.vikt = 20;
    try { while (!(kistaOf(s, p) && isKlar(kistaOf(s, p)!)) && h < 72) { kor(s, 1); h++; } } finally { PROJEKT.kista!.vikt = vikt; }
    const k = kistaOf(s, p), b = bedTile(s, p);
    // det egna bärs dit när någon har tid: några timmar
    const fria = () => egna.filter(t => t.hos === undefined && t.bar === undefined && t.lass === undefined);
    for (let i = 0; i < 8 && (i === 0 || !fria().length || fria().some(t => !(k && t.vid === k.id && t.x === k.x && t.y === k.y))); i++) kor(s, 1);
    const byggd = !!k && isKlar(k) && k.ag === p.id && !!k.inne && b !== undefined && !!stationRum(s, k)?.tiles.includes(b);
    // det egna som ingen har i handen ligger i kistan, inte byns spjut, och det syns inte i lagret
    const iKistan = (t: SIM.Ting) => !!k && t.vid === k.id && t.x === k.x && t.y === k.y;
    const lediga = egna.filter(t => t.agare === p.id && t.hos === undefined && t.bar === undefined && t.lass === undefined); // det p bytt bort eller gett bort är inte p:s längre
    const iLagret = pilesOf(s).some(a => k && a.x === k.x && a.y === k.y && SIM.isTool(a.k)); // redskapen syns inte som högar (en hög ägaren äger får ligga i kistan, steg 16.1.174)
    const iKistanNu = lediga.filter(iKistan).length, egetOk = lediga.length > 0 && lediga.every(iKistan) && !iKistan(byns) && !iLagret;
    // q lånar yxan: när q är klar ligger den i kistan igen. Den som lånar har ingen egen yxa (p kan ha bytt bort en till någon,
    // och den tar man hellre)
    const q = living(s).find(r => r !== p && !SIM.tingOf(s).some(t => SIM.iSlag(t.k, 'yxa') && t.agare === r.id)) ?? q0;
    const yxa = egna[0]; yxa.vid = k?.id; yxa.x = k?.x; yxa.y = k?.y; yxa.hos = undefined;
    const iKistan0 = new Set(SIM.tingOf(s).filter(t => t.agare === p.id && iKistan(t)).map(t => t.id)); // p kan ha två yxor i kistan: q tar någon av dem
    s.ting = SIM.tingOf(s).filter(t => !SIM.iSlag(t.k, 'yxa') || t.agare === p.id); // bara p:s yxor går att låna: p kan ha bytt bort en, och den nya ägarens tas annars
    const tagen = take(s, q, 'yxa'), tog = !!tagen && iKistan0.has(tagen.id);
    q.task = undefined; tidyTools(s); placeTools(s);
    const tillbaka = !!tagen && iKistan(tagen);
    // något som inte är p:s tas ur kistan
    if (k) { byns.vid = k.id; byns.x = k.x; byns.y = k.y; }
    stepStationer(s); placeTools(s);
    const ut = byns.vid === undefined && byns.x !== undefined && !(k && byns.x === k.x && byns.y === k.y);
    // det som ligger i den slits som under tak, och kistan går att gå förbi
    const orsak = k ? slitageNu(s, { k: 'yxa', x: k.x, y: k.y }, yxa).orsak : '', mult = k ? wearMult(s, k.x, k.y) : 0;
    const hinder = k ? groundOf(s).hinder?.[k.y * W + k.x] ?? 0 : 1;
    // p dör: sakerna går till arvingen eller byn, och någon som sover i samma rum och saknar en kista tar över kistan. Det som
    // ligger kvar i den är den nya ägarens
    SIM.die(s, p, 'svalt'); tidyTools(s); stepStationer(s); placeTools(s);
    const ny = k?.ag !== undefined ? s.people.find(r => r.id === k.ag) : undefined;
    const kvar = k ? SIM.tingOf(s).filter(t => t.vid === k.id) : [], tomd = egna.every(t => t.agare !== p.id) && kvar.every(t => t.agare === k?.ag);
    return [
      [`p vill ha en kista, de andra inte (${andra}), och byn vill bygga en (brist ${brist})`, vill && andra === 0 && brist === 1],
      [`p bygger sin kista på ${h} timmar, inne i rummet där p sover`, byggd],
      [`det egna som ingen använder ligger i kistan (${iKistanNu} av ${lediga.length}), inte byns spjut, och inget av det syns i lagret`, egetOk],
      ['den som lånar yxan lägger tillbaka den i kistan', tog && tillbaka],
      ['det som inte är ägarens tas ur kistan och läggs i lagret', ut],
      [`i kistan slits det som under tak (${orsak}, ${mult} gånger), och den går att gå förbi`, orsak === 'kista' && mult === LAGER.inne && hinder === 0],
      [`när ägaren dör går sakerna till arvingen eller byn, ${ny ? ny.name : 'ingen'} tar över kistan, och det som ligger i den (${kvar.length}) är hens`, tomd && !!ny && SIM.alive(ny) && ny !== p],
      [`kistan rymmer ${STATION.kistaTing} saker`, STATION.kistaTing > STATION.kistaVill],
    ];
  },
};

SCENARIER.kvalitet = {
  text: 'Kvalitet (steg 2.2.2): det som görs blir usel, slarvig, normal, fin, mästerverk eller perfekt (★) efter görarens hantverk, lite slump och stationen (en bättre station ger bättre saker, steg 9.4.9). Bättre saker håller längre, är mer värda och fungerar lite bättre; möblerna har kvalitet men inte stationerna, och saker från äldre sparfiler är normala',
  kor: () => {
    const s = createState(7, START), p = living(s).find(q => ageOf(q, s.now) >= 18)!;
    p.pot.smidighet = 10; // smidigheten (steg 3.7.6) i mitten, så att bara hantverket räknas
    // många försök: medelnivån för en nybörjare, en mästare och en mästare vid slöjdbänken
    const forsok = (skill: number, station: number) => { p.skill.hantverk = skill; return Array.from({ length: 400 }, () => SIM.rullaKvalitet(s, p, station)); };
    const snitt = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length, andel = (a: number[], q: number) => a.filter(x => x === q).length / a.length;
    const kvSlojd = SIM.stationDef('flatarbank')?.kv ?? 0, kvSnick = SIM.stationDef('snickarbank')?.kv ?? 0;
    const ny = forsok(0, 0), van = forsok(8, 0), mast = forsok(20, 0), mastBank = forsok(20, kvSlojd), mastSnick = forsok(20, kvSnick);
    const ordning = snitt(ny) < snitt(van) && snitt(van) < snitt(mast) && snitt(mast) < snitt(mastBank);
    const battreStation = kvSnick > kvSlojd && kvSlojd > 0 && snitt(mastBank) < snitt(mastSnick); // steg 9.4.9: en bättre station ger bättre saker
    const nyUsel = andel(ny, 0), stjarna = andel(mast, SIM.PERFEKT), stjarnaBank = andel(mastBank, SIM.PERFEKT);
    // en yxa som blir klar får kvalitet, den som gjorde den en tanke om den, och ett mästerverk står i loggen
    p.skill.hantverk = 20;
    let yxa: SIM.Ting | undefined, tries = 0;
    while ((!yxa || yxa.q! < SIM.MASTERVERK) && tries++ < 60) { SIM.toolDone(s, p, 'yxa'); yxa = tingOf(s).filter(q => q.k === 'yxa').pop(); }
    const harQ = yxa?.q !== undefined, loggat = s.log.some(l => l.text.includes('mästerverk')), tanke = p.thoughts.some(t => t.text.includes('mästerverk'));
    // slitaget: samma slitage tar mer av en usel yxa än av ett mästerverk
    const a = addTool(s, 'yxa', p), b = addTool(s, 'yxa', p);
    a.q = 0; b.q = SIM.MASTERVERK; a.hos = p.id;
    SIM.wearTool(s, p, 'yxa', 0.1); const slitA = 1 - a.c;
    a.hos = undefined; b.hos = p.id;
    SIM.wearTool(s, p, 'yxa', 0.1); const slitB = 1 - b.c;
    // i lagret: wearStore delar slitaget lika
    const c0 = { u: a.c, m: b.c }; b.hos = undefined;
    SIM.wearStore(s, 24 * 3600);
    const lagerUsel = c0.u - a.c, lagerMast = c0.m - b.c;
    // värdet och värmen
    const v = (q?: number) => SIM.tingVarde({ id: 0, k: 'yxa', c: 1, agare: 0, q });
    const varde = v(0) < v(1) && v(1) < v(undefined) && v(undefined) < v(3) && v(3) < v(4) && v(4) < v(5);
    const rock = addTool(s, 'rock_kaninskinn', p); rock.bar = p.id;
    rock.q = 0; const kallUsel = SIM.kladVarme(s, p);
    rock.q = SIM.PERFEKT; const kallPerfekt = SIM.kladVarme(s, p);
    // en möbel som blir klar får kvalitet, en station inte
    const bord = medBank(s, 'bord'), bank = medBank(s, 'slaktbank');
    const tk = (ref: number) => ({ act: 'bygga', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, ref }) as unknown as SIM.Task;
    SIM.finishStation(s, p, tk(bord.id)); SIM.finishStation(s, p, tk(bank.id));
    // en äldre sparfil: tinget har ingen kvalitet och räknas som normalt
    const gammal: SIM.Ting = { id: 0, k: 'yxa', c: 1, agare: 0 };
    return [
      [`medelnivån stiger med färdigheten och vid slöjdbänken (${[ny, van, mast, mastBank].map(x => snitt(x).toFixed(2)).join(', ')}; 2 = normal)`, ordning],
      [`samma person gör bättre saker vid en bättre station: för hand, vid slöjdbänken och vid snickarbänken (${[mast, mastBank, mastSnick].map(x => snitt(x).toFixed(2)).join(', ')})`, battreStation],
      [`den som inte kan hantverk gör ofta usla saker (${(nyUsel * 100).toFixed(0)} %)`, nyUsel > 0.3],
      [`det perfekta mästerverket är sällsynt även för en mästare (${(stjarna * 100).toFixed(1)} %, vid slöjdbänken ${(stjarnaBank * 100).toFixed(1)} %)`, stjarna < 0.1 && stjarnaBank > stjarna && stjarnaBank < 0.4],
      ['ett nytt redskap får kvalitet, ett mästerverk står i loggen och den som gjorde det är stolt', harQ && loggat && tanke],
      [`en usel yxa slits mer i handen än ett mästerverk (${(slitA * 100).toFixed(1)} % mot ${(slitB * 100).toFixed(1)} %)`, slitA > slitB * 3],
      [`... och i förrådet (${(lagerUsel * 100).toFixed(1)} % mot ${(lagerMast * 100).toFixed(1)} % på ett dygn)`, lagerUsel > lagerMast],
      [`värdet följer kvaliteten (usel ${v(0).toFixed(2)}, normal ${v(undefined).toFixed(2)}, ★ ${v(5).toFixed(2)})`, varde && v(0) < v(undefined) * 0.3],
      [`ett perfekt plagg värmer mer än ett uselt (skyddar ${(kallPerfekt * 100).toFixed(0)} % mot ${(kallUsel * 100).toFixed(0)} %)`, kallPerfekt > kallUsel],
      ['bordet har kvalitet, slaktbänken inte', bord.q !== undefined && bank.q === undefined],
      ['ett ting från en äldre sparfil är normalt', SIM.kvOf(gammal) === SIM.NORMAL && SIM.kvHaller(gammal) === 1 && SIM.kvVarde(gammal) === 1],
    ];
  },
};

SCENARIER.underhall = {
  text: 'Underhållet på nivån Förbättra (steg 6.2.12): när byn har så många yxor den vill men en av dem är sliten, gör den som kan ett nytt medan det gamla håller. Inget lagas; när de hela räcker, eller någon annan redan gör ett, görs inget',
  kor: () => {
    const s = createState(4, START), q = living(s).find(x => ageOf(x, s.now) >= ALDER.vuxen)!;
    q.tek = { ...q.tek, yxa: 1 }; setItems(s, { flinta: 6, grenar: 30, rep: 4, torrgras: 30 });
    const vill = SIM.villAv(s, 'yxa');
    const yxor = Array.from({ length: vill }, () => addTool(s, 'yxa', q));
    const hela = SIM.underhallGrupp(s, q);
    yxor[0].c = SIM.REDSKAP.slitet / 2;
    const slitet = SIM.underhallGrupp(s, q);
    const m = makeTask(s, q, 'yxa');
    // ett nytt är gjort: de hela räcker igen, och det slitna finns kvar tills det går sönder
    addTool(s, 'yxa', q);
    const efter = SIM.underhallGrupp(s, q), kvar = tingOf(s).filter(t => t.k === 'yxa').length;
    // någon annan gör redan en yxa
    s.ting = tingOf(s).filter(t => t !== tingOf(s).filter(x => x.k === 'yxa' && x.c >= SIM.REDSKAP.slitet).pop());
    const r = living(s).find(x => x !== q && ageOf(x, s.now) >= ALDER.vuxen)!;
    r.task = { act: 'yxa', phase: 'do', tx: 0, ty: 0, until: s.now + HOUR, carry: 0, why: '' };
    const annan = SIM.underhallGrupp(s, q);
    return [
      [`när alla ${vill} yxor är hela görs ingen ny (${hela ?? 'inget'})`, hela === undefined],
      [`när en yxa är sliten görs en ny i tid (${slitet}, ${m.text})`, slitet === 'yxa'],
      [`när en ny är gjord görs ingen till, och den slitna används tills den går sönder (${efter ?? 'inget'}, ${kvar} yxor)`, efter === undefined && kvar === vill + 1],
      [`när någon annan redan gör en yxa görs ingen till (${annan ?? 'inget'})`, annan === undefined],
    ];
  },
};

SCENARIER.forradsmal = {
  text: 'Materialen i FORRADSMAL (steg 6.2.14): det som tas ur förrådet räknas som förbrukat (också grenarna som bränsle, steg 15.1.45), förbrukningen glöms långsamt, bufferten följer förbrukningen och det bygget och projekten väntar på, under bufferten plockas materialet i förbifarten, och den som gått ut för att hämta det plockar också över taket (steg 13.8.4: turerna dit blir allt mer sällsynta i valet). Virket har ingen buffert av förbrukningen, bara det projekten väntar på',
  kor: () => {
    const s = createState(4, START); klockan(s, 10); // samlarturerna går på dagen
    const q = living(s).find(x => ageOf(x, s.now) >= ALDER.vuxen)!;
    setItems(s, { grenar: 200, torrgras: 5, sten: 0, flinta: 0, virke: 0 });
    s.forbruk = {};
    SIM.use(s, q, 'grenar', 20);
    const tagna = s.forbruk.grenar ?? 0;
    SIM.takeFuel(s, 10 * SIM.GREN, q);
    const brand = s.forbruk.grenar ?? 0;
    SIM.forbrukTimme(s);
    const glomt = s.forbruk.grenar ?? 0;
    // mycket förbrukning: bufferten blir större än tändmaterialet byn alltid vill ha
    s.forbruk = { grenar: 60, torrgras: 0 };
    SIM.arbetsTimme(s);
    const bGren = SIM.materialBuffert(s, 'grenar'), bHo = SIM.materialBuffert(s, 'torrgras'), tak = SIM.materialTak(s, 'grenar');
    // den som samlar: höet och grenarna är under bufferten och plockas
    setItems(s, { grenar: 10, torrgras: 200 }); s.forbruk = { grenar: 60 }; SIM.arbetsTimme(s);
    const g1 = samlarTur(s, q.id).med; // en samlartur där det ligger bär, hö och kvistar (steg 16.3.261)
    setItems(s, { grenar: 200, torrgras: 5 }); s.forbruk = { grenar: 60 }; SIM.arbetsTimme(s);
    const h1 = samlarTur(s, q.id).med; // och höet när det fattas
    // över taket plockar ingen i förbifarten, men den som gått ut för att hämta grenar gör det (steg 13.8.4)
    setItems(s, { grenar: Math.ceil(tak) + 1 }); s.forbruk = { grenar: 60 }; SIM.arbetsTimme(s);
    const g0 = samlarTur(s, q.id).med;
    const g2 = samlarTur(s, q.id, { hamtar: 'grenar' }).med;
    // spaden slits för rötterna och bären, inte för grenarna den som har den i handen plockar (slits i ACTS, steg 2.3.12)
    const medSpade = SIM.cloneState(s); SIM.addTool(medSpade, 'benspade', q).hos = q.id;
    const sg = samlarTur(medSpade, q.id, { hamtar: 'grenar', tool: 'benspade' }), sr = samlarTur(medSpade, q.id, { tool: 'benspade' });
    const rotter = Object.values(sr.med).reduce((a, n) => a + n, 0) - (sr.med.grenar ?? 0) - (sr.med.torrgras ?? 0);
    // sten och flinta plockas bara av den som letar dem (steg 12.1.55)
    const sten = (g1.sten ?? 0) + (g2.sten ?? 0) + (g1.flinta ?? 0) + (g2.flinta ?? 0);
    // virket: ingen buffert av förbrukningen (steg 13.8.4), bara det projekten väntar på
    s.forbruk = { virke: 6 }; SIM.arbetsTimme(s);
    const bVirke0 = SIM.materialBuffert(s, 'virke');
    s.projektSaknar = { virke: { beh: 3, n: 3, b: 1 } };
    const bVirke = SIM.materialBuffert(s, 'virke'), brist = SIM.PROJEKT.virke.brist(s);
    return [
      [`20 grenar ur förrådet räknas som förbrukade (${tagna})`, tagna === 20],
      [`grenarna som bränsle räknas också (${brand})`, brand === 30],
      [`förbrukningen glöms långsamt (${glomt})`, glomt < brand && glomt > brand - 1],
      [`bufferten för grenar följer förbrukningen (${bGren}), för hö är den det tändmaterial byn vill ha, mer i kylan (${bHo}, steg 13.8.6)`, bGren === 40 && bHo === SIM.MATERIALMAL.torrgras.min(s) && bHo >= (s.fire.lit ? SIM.TROSKEL.tandVill : SIM.TROSKEL.tandVillSlocknad)],
      [`taket är högre än bufferten, högst så mycket lagret rymmer (${tak.toFixed(1)})`, tak > bGren && tak <= SIM.FORRAD.materialMatt * bGren],
      [`under bufferten plockas grenar (${JSON.stringify(g1)}) och hö (${JSON.stringify(h1)}) i förbifarten, det som fattas och inte det andra`, (g1.grenar ?? 0) > 0 && !g1.torrgras && (h1.torrgras ?? 0) > 0 && !h1.grenar],
      [`över taket plockas inga grenar i förbifarten (${g0.grenar ?? 0}), men av den som hämtar dem (${g2.grenar ?? 0})`, !g0.grenar && (g2.grenar ?? 0) > 0],
      [`spaden slits inte av ${sg.med.grenar ?? 0} grenar (skicket ${sg.skick.toFixed(2)}), men av ${rotter} bär och rötter (${sr.skick.toFixed(2)})`, (sg.med.grenar ?? 0) > 0 && sg.skick > 0.99 && rotter > 0 && sr.skick < 0.99],
      [`ingen sten eller flinta i det som hittas på rutan (${sten})`, sten === 0],
      [`virket har ingen buffert av förbrukningen (${bVirke0}), bara det projekten väntar på (${bVirke}), och då fattas det (${brist.toFixed(2)})`, bVirke0 < 4 / SIM.FORRAD.forbrukDygn * SIM.FORRAD.materialDygn && bVirke === 3 && brist === 1],
    ];
  },
};
