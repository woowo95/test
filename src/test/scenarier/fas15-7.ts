// Scenarier för fas 15, grupp 7 av system 15.1 (striden: hjälparna, slagen, knuffen, stenarna och rövarnas skyttar).
import * as SIM from '../../sim';
import { SCENARIER, klockan, kor, korTills, rovarGang, setFood } from './hjalp';
import { START } from '../kor';

const vuxna = (s: SIM.State) => SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen);
type K = SIM.Uppstallning['kampar'][number];
// en kämpe i arenan
const kampe = (id: number, sida: 0 | 1, vapen: SIM.Vapen, x: number, y: number, o: Partial<K> = {}, st: Partial<K['st']> = {}): K => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10, ...st }, vapen, klader: [], fart: 1, x, y, ...o });
// stegar striden till slutet och anropar varje efter varje steg
const stega = (st: SIM.Strid, varje?: (st: SIM.Strid) => void) => { while (!st.slut) { SIM.stridSteg(st); varje?.(st); } return st; };

SCENARIER.hjalpavstand = {
  text: 'Steg 15.1.59: hjälparna står utanför striden. Hjälparen går inte fram i striden utan står STRID.hjalpAvst från fienderna och står kvar där utan att pendla',
  kor: () => {
    const A = SIM.STRID.hjalpAvst;
    let tick = 0, nara = 0, langst = 0, varv = 0, pend = 0, tillf = 0, langa = 0; const ex: string[] = [];
    for (let i = 0; i < 200; i++) {
      // två kämpar och en hjälpare mot tre rövare; hjälparen står strax bakom vännerna när striden börjar
      const st = SIM.nyStrid({ avsikt: 'skada', w: 40, h: 30, kampar: [
        kampe(1, 0, 'yxa', 18, 14, {}, { mod: 16 }), kampe(2, 0, 'yxa', 18, 16.5, {}, { mod: 16 }), kampe(3, 0, 'hand', 16.5, 15.3, { hjalp: true }),
        kampe(4, 1, 'kniv', 20.6, 14.8, {}, { mod: 16 }), kampe(5, 1, 'kniv', 21, 16.5, {}, { mod: 16 }), kampe(6, 1, 'kniv', 22, 13.5, {}, { mod: 16 }),
      ] }, i * 7919 + 3);
      const h = st.kampar.find(k => k.hjalp)!; let i0 = 0, sv: { x: number; y: number }[] = [];
      // ett tillfälle för nära slutar: räkna det, och om det varade mer än 3 sekunder (kortet sp28)
      const slut = () => { if (i0 > 0) { tillf++; if (i0 * SIM.STRID.tick > 3) langa++; } i0 = 0; };
      stega(st, s => {
        const fi = s.kampar.filter(o => o.sida === 1 && o.lage === 'strid');
        if (h.lage !== 'strid' || !fi.length || h.raddar !== undefined || h.bar !== undefined || s.t < 4) { slut(); sv = []; return; }
        tick++; const d = Math.min(...fi.map(o => Math.hypot(o.x - h.x, o.y - h.y)));
        if (d < A - 0.75) { nara++; i0++; langst = Math.max(langst, i0 * SIM.STRID.tick); if (ex.length < 3) ex.push(`${d.toFixed(1)} vid ${s.t}`); } else slut();
        if (Math.round(s.t * 4) % 4 === 0) { sv.push({ x: h.x, y: h.y }); if (sv.length > 9) sv.shift(); // en gång i sekunden, de senaste åtta sekunderna
          if (sv.length === 9) { varv++; let vag = 0; for (let j = 1; j < 9; j++) vag += Math.hypot(sv[j].x - sv[j - 1].x, sv[j].y - sv[j - 1].y); const netto = Math.hypot(sv[8].x - sv[0].x, sv[8].y - sv[0].y); if (vag - netto > 5) pend++; } }
      });
      slut();
    }
    return [
      [`hjälparen står minst ${A} rutor från fienderna (närmare än ${(A - 0.75).toFixed(2)} i ${nara} av ${tick} steg${ex.length ? ': ' + ex.join(', ') : ''})`, tick > 100 && nara <= tick * 0.05],
      [`hjälparen hinner undan: ${langa} av ${tillf} tillfällen nära varar mer än 3 s (längst ${langst} s), högst 15 %`, langa <= tillf * 0.15],
      [`ingen pendlar: fram och tillbaka mer än fem rutor på åtta sekunder ${pend} gånger av ${varv}`, varv > 20 && pend <= varv * 0.02],
    ];
  },
};

SCENARIER.rustning = {
  text: 'Steg 15.1.66: slagen tar rent oftare, och skyddet avgör. Samma slag mot bålen på en utan skydd och en i ringbrynja: den utan får ett sår på minst 0,2 tydligt oftare. Steg 16.3.500: vid larm hämtar var och en den bästa rustningen hen får bära, sin egen, familjens eller byns; två tar inte samma, en ovän till ägaren får inte ta ägarens, ingen annan tar den ägaren själv ska ha och kan hämta, partnern tar den när ägaren är avsvimmad eller inte kan gå, och barnen låter dem ligga. Steg 16.3.507: den färdiga läderrustningen tar hälften av ett hugg eller stick och en tredjedel av ett slag och väger 8, läderhjälmen tar en tredjedel av ett slag, och båda hämtas som rustning vid larm',
  kor: () => {
    // byns rustning vid larm: en by där ingen har någon rustning och klädseln just gått igenom, så att det är larmet som tar fram den
    const larmBy = () => {
      const s = SIM.createState(6, START); klockan(s, 10); SIM.setAmount(s, 'ved', 100); setFood(s, 200); kor(s, 1.25); // en kvart förbi timslaget, då klädseln går igenom
      const larma = (ps: SIM.Person[]) => { for (const q of ps) { q.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 2, led: 0, varnat: 1 } }; q.task = undefined; } };
      const lagg = (vid: SIM.Person, agare: number, dx: number, k = 'rustning_lader') => { const t = SIM.newTing(s, k, 1, agare), q = SIM.freeNear(s, vid.x + dx, vid.y); t.x = Math.floor(q.x); t.y = Math.floor(q.y); SIM.touch(s); return t; };
      return { s, larma, lagg };
    };
    // en rustning, och hela byn hör larmet: en vuxen får den på sig, och aldrig är två på väg till samma
    const larmad = (n: number) => {
      const { s, larma, lagg } = larmBy(), p = vuxna(s)[0]!, rust = Array.from({ length: n }, (_, i) => lagg(p, SIM.BYN, 3 + 3 * i));
      larma(SIM.living(s));
      let flest = 0, hamtade = 0;
      korTills(s, () => rust.every(t => t.bar !== undefined), 900, () => {
        const mal = SIM.living(s).filter(q => q.task?.act === 'rusta').map(q => q.task!.ref);
        hamtade = Math.max(hamtade, mal.length); for (const t of rust) flest = Math.max(flest, mal.filter(m => m === t.id).length);
      });
      const bar = rust.map(t => SIM.living(s).find(q => q.id === t.bar)), alder = bar.map(q => q ? SIM.ageOf(q, s.now) : -1);
      return { bar, flest, hamtade, alder, rustade: s.stat?.rustad ?? 0 };
    };
    const en = larmad(1), tva = larmad(2);
    // vem som får ta: ägarens ovän inte, men vännen, partnern och ägaren själv
    const { s, larma, lagg } = larmBy(), [p, agare] = vuxna(s), t = lagg(p, agare.id, 4); larma([p, agare]);
    p.partner = agare.partner = undefined; for (const q of [p, agare]) q.mother = q.father = undefined;
    // ägaren behöver den själv vid larmet så länge hen inte har något som skyddar lika bra på sig: då lånar hen inte ut den
    SIM.getRel(s, agare, p).op = 20; const sjalvBehover = SIM.rustaVal(s, p)?.ref !== t.id && SIM.rustaVal(s, agare)?.ref === t.id;
    // partnern får ta den när ägaren inte kan hämta den själv: avsvimmad, utan båda benen eller i fängelset. Ägaren har ingen rustning på sig
    p.partner = agare.id; agare.partner = p.id;
    const partnern = () => SIM.rustaVal(s, p)?.ref === t.id, kanSjalv = partnern();
    agare.svimmat = true; const avsvimmad = partnern(); agare.svimmat = undefined;
    agare.saknas = ['benV', 'benH']; const utanBen = partnern() && !SIM.rustaVal(s, agare); agare.saknas = undefined;
    agare.fange = { hus: -1, t: s.now, varfor: 'prov' }; const fangen = partnern(); agare.fange = undefined;
    const igenSjalv = !partnern();
    p.partner = agare.partner = undefined;
    const brynja = SIM.newTing(s, 'ringbrynja_jarn', 1, agare.id); for (const q of SIM.paSig(s, agare)) if (SIM.SAKER[q.k]?.klad?.plats === 'yttre') q.bar = undefined;
    brynja.bar = agare.id; brynja.x = brynja.y = undefined; SIM.touch(s);
    const far = (o: number) => { SIM.getRel(s, agare, p).op = o; return SIM.rustaVal(s, p)?.ref === t.id; };
    const ovan = far(SIM.REL.osams - 20), van = far(20); SIM.getRel(s, agare, p).op = SIM.REL.osams - 20;
    p.partner = agare.id; agare.partner = p.id; const familj = SIM.rustaVal(s, p)?.ref === t.id;
    p.partner = agare.partner = undefined;
    const barnet = SIM.living(s).find(q => SIM.ageOf(q, s.now) < SIM.ALDER.barnklad); t.agare = SIM.BYN; if (barnet) larma([barnet]);
    const barnLater = !!barnet && !SIM.rustaVal(s, barnet), annars = SIM.rustaVal(s, p)?.ref === t.id;
    // hela vägen: ägaren kan inte gå, och partnern hämtar rustningen och har den på sig
    const hel = larmBy(), [gift, sangliggande] = vuxna(hel.s), deras = hel.lagg(gift, sangliggande.id, 4);
    gift.partner = sangliggande.id; sangliggande.partner = gift.id; sangliggande.saknas = ['benV', 'benH']; hel.larma([gift, sangliggande]);
    korTills(hel.s, () => deras.bar !== undefined, 900);
    const partnernBar = deras.bar === gift.id;
    // det färdiga plagget av läder (steg 16.3.507): andelen av skadan det tar, från det en bybo har på sig (personKampe) till såret av ett och samma slag
    const m = larmBy().s, [bar, slar] = vuxna(m), utanSig = SIM.tingOf(m).filter(q => q.bar !== bar.id);
    const kla = (k?: string) => { m.ting = [...utanSig]; if (k) { const q = SIM.newTing(m, k, 1, bar.id); q.bar = bar.id; q.x = q.y = q.vid = q.hos = undefined; } SIM.touch(m); };
    const skada = (k: string | undefined, d: SIM.Kroppsdel, sl: SIM.Slag) => {
      kla(k);
      const st = SIM.nyStrid({ avsikt: 'doda', w: 20, h: 14, kampar: [SIM.personKampe(m, slar, 1, 0, 8, 7), SIM.personKampe(m, bar, 2, 1, 10, 7)] }, 1), [a, b] = st.kampar;
      try { SIM.TRAFFDEL_PROV.del = d; SIM.traffa(st, a, b, 0.3, sl); } finally { SIM.TRAFFDEL_PROV.del = undefined; }
      return b.skador.reduce((n, w) => n + w.g, 0);
    };
    const tar = (k: string, d: SIM.Kroppsdel, sl: SIM.Slag) => 1 - skada(k, d, sl) / skada(undefined, d, sl), nara = (x: number, y: number) => Math.abs(x - y) < 0.005, proc = (x: number) => `${(100 * x).toFixed(1)} %`;
    const BAL = ['bal', 'armV', 'armH'] as const, vasst = BAL.flatMap(d => [tar('rustning_lader', d, 'hugg'), tar('rustning_lader', d, 'stick')]), trubbigt = BAL.map(d => tar('rustning_lader', d, 'slag'));
    const hjalmSlag = tar('hjalm_lader', 'huvud', 'slag'), hjalmHugg = tar('hjalm_lader', 'huvud', 'hugg'), hjalmStick = tar('hjalm_lader', 'huvud', 'stick');
    kla(); const v0 = SIM.paSigVikt(m, bar); kla('rustning_lader'); const vikt = SIM.paSigVikt(m, bar) - v0;
    // och larmet: byns läderrustning och läderhjälm ligger nära, och samma bybo tar på sig båda
    const l = larmBy(), q0 = vuxna(l.s)[0]!, delar = [l.lagg(q0, SIM.BYN, 3), l.lagg(q0, SIM.BYN, 5, 'hjalm_lader')]; l.larma([q0]);
    korTills(l.s, () => delar.every(q => q.bar !== undefined), 900);
    const badaPa = delar.every(q => q.bar === q0.id);
    const rena = (klader: string[]) => {
      let tunga = 0, alla = 0;
      SIM.TRAFFDEL_PROV.del = 'bal';
      try {
        for (let i = 0; i < 80; i++) {
          const st = SIM.stridTillSlut(SIM.nyStrid({ avsikt: 'skada', w: 16, h: 8, kampar: [kampe(1, 0, 'yxa', 7, 4, {}, { mod: 18 }), kampe(2, 1, 'yxa', 9, 4, { klader }, { mod: 18 })] }, i * 7919 + 11));
          for (const r of st.logg) if (r.b === 2 && r.sl && !r.kast && (r.h === 'traff' || r.h === 'tog')) { alla++; if (r.h === 'traff' && (r.g ?? 0) >= 0.2) tunga++; }
        }
      } finally { SIM.TRAFFDEL_PROV.del = undefined; }
      return { tunga, alla, andel: tunga / Math.max(1, alla) };
    };
    const utan = rena([]), ring = rena(['ringbrynja_jarn']), pc = (x: { tunga: number; alla: number; andel: number }) => `${(100 * x.andel).toFixed(1)} % (${x.tunga} av ${x.alla})`;
    return [
      [`vid larm hämtar en bybo utan egen rustning byns läderrustning och har den på sig (${en.bar[0]?.name ?? 'ingen'}, ${en.alder[0]?.toFixed(0)} år, ${en.rustade} hämtade)`, !!en.bar[0] && en.rustade === 1],
      [`två går inte till samma rustning (högst ${en.flest} på väg till den enda, ${tva.flest} till var och en av två)`, en.flest === 1 && tva.flest === 1],
      [`två rustningar hämtas av var sin (${tva.bar.map(q => q?.name ?? 'ingen').join(' och ')}, ${tva.hamtade} på väg samtidigt)`, tva.rustade === 2 && !!tva.bar[0] && !!tva.bar[1] && tva.bar[0] !== tva.bar[1]],
      [`ägarens ovän får inte ta ägarens rustning (${ovan}), men vännen (${van}), partnern (${familj}), när ägaren har en bättre på sig`, !ovan && van && familj],
      [`den ägaren själv ska ha vid larmet tar ägaren och inte vännen (${sjalvBehover})`, sjalvBehover],
      [`partnern låter den ligga så länge ägaren själv kan hämta den (${!kanSjalv}, ${igenSjalv})`, !kanSjalv && igenSjalv],
      [`partnern får ta den när ägaren utan rustning på sig är avsvimmad (${avsvimmad}), inte kan gå (${utanBen}) eller sitter i fängelset (${fangen})`, avsvimmad && utanBen && fangen],
      [`partnern till den som inte kan gå hämtar rustningen och har den på sig (${partnernBar})`, partnernBar],
      [`barnet i barnkläder låter de vuxnas rustning ligga (${barnLater}), den vuxna tar den (${annars})`, barnLater && annars],
      [`läderrustningen tar 50 % av ett hugg och ett stick på bålen och armarna (${vasst.map(proc).join(', ')})`, vasst.every(x => nara(x, 0.5))],
      [`och 33 % av ett slag (${trubbigt.map(proc).join(', ')})`, trubbigt.every(x => nara(x, 0.33))],
      [`läderrustningen väger 8 på den som bär den (${vikt.toFixed(2)})`, Math.abs(vikt - 8) < 0.01],
      [`läderhjälmen tar 33 % av ett slag mot huvudet (${proc(hjalmSlag)}), och 28 % av hugg och stick som förut (${proc(hjalmHugg)}, ${proc(hjalmStick)})`, nara(hjalmSlag, 0.33) && nara(hjalmHugg, 0.28) && nara(hjalmStick, 0.28)],
      [`vid larm hämtar en bybo både läderrustningen och läderhjälmen och har dem på sig (${badaPa})`, badaPa],
      ['ringbrynjan skyddar bålen i striden', !!SIM.SKYDD.ringbrynja_jarn?.delar.includes('bal')],
      [`utan skydd tar slaget rent ibland: ${pc(utan)} av träffarna blir ett sår på minst 0,2`, utan.alla > 100 && utan.andel >= 0.05],
      [`i ringbrynja sällan: ${pc(ring)}`, ring.alla > 100 && ring.andel <= utan.andel / 3],
    ];
  },
};

SCENARIER.blodtorst = {
  text: 'Steg 15.1.67: den blodtörstiga hugger den som ligger. En rövare med blodtörst minst STRID.ruser slår en bybo som fallit också när avsikten bara är att skada; en som inte är blodtörstig låter hen ligga',
  kor: () => {
    const prov = (torst: number) => {
      let slag = 0, dog = 0;
      for (let i = 0; i < 20; i++) {
        const st = SIM.nyStrid({ avsikt: 'skada', w: 16, h: 8, kampar: [kampe(1, 0, 'yxa', 7, 4), kampe(2, 1, 'kniv', 9.5, 4, {}, { torst, mod: 16 })] }, i * 7919 + 5);
        const b = st.kampar[0]; b.lage = 'nere'; b.fallT = 0; // bybon har redan fallit
        stega(st);
        slag += st.logg.filter(r => r.a === 2 && r.b === 1 && r.sl && (r.h === 'traff' || r.h === 'tog' || r.h === 'miss')).length;
        if ((b.lage as string) === 'dod') dog++;
      }
      return { slag, dog };
    };
    const arg = prov(Math.max(1, SIM.STRID.ruser + 0.3)), snall = prov(0);
    return [
      [`den blodtörstiga rövaren slår den som ligger (${arg.slag} slag i 20 strider, ${arg.dog} dog)`, arg.slag >= 20],
      [`den som inte är blodtörstig låter hen ligga (${snall.slag} slag)`, snall.slag === 0],
    ];
  },
};

SCENARIER.knuffbak = {
  text: 'Steg 15.1.68: knuffen och det tunga slaget trycker tillbaka. En knuff som inte fäller flyttar den knuffade bakåt, ett slag med tyngden minst STRID.vackla får den som står att backa, och en vägg stoppar flyttningen',
  kor: () => {
    const T = SIM.STRID;
    // knuffarna i slagsmål med händerna: den knuffade står längre bort från den som knuffade efter steget
    let knuffar = 0, bak = 0, summa = 0;
    for (let i = 0; i < 40; i++) {
      const st = SIM.nyStrid({ avsikt: 'slagsmal', w: 30, h: 12, kampar: [kampe(1, 0, 'hand', 14, 6, {}, { mod: 18 }), kampe(2, 1, 'hand', 15.5, 6, {}, { mod: 18 })] }, i * 7919 + 9);
      while (!st.slut) {
        const fore = st.kampar.map(k => ({ x: k.x, y: k.y })), n = st.logg.length;
        SIM.stridSteg(st);
        for (const r of st.logg.slice(n)) if (r.h === 'knuff') {
          const a = st.kampar.find(k => k.id === r.a)!, b = st.kampar.find(k => k.id === r.b)!, ia = st.kampar.indexOf(a), ib = st.kampar.indexOf(b);
          const d0 = Math.hypot(fore[ib].x - fore[ia].x, fore[ib].y - fore[ia].y), d1 = Math.hypot(b.x - fore[ia].x, b.y - fore[ia].y);
          knuffar++; summa += d1 - d0; if (d1 - d0 >= 0.6 * T.knuffBak) bak++;
        }
      }
    }
    // det tunga slaget: samma träff med tyngden 1 och 0,3 mot en som står, på fri mark och framför en vägg
    const slag = (ty: number, vagg: boolean) => {
      const st = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 10, hinder: vagg ? [{ x: 10.9, y: 0, b: 1, h: 10 }] : [], kampar: [kampe(1, 0, 'yxa', 9, 5), kampe(2, 1, 'yxa', 10, 5, {}, { mod: 20 })] }, 3);
      const b = st.kampar[1], x0 = b.x; SIM.traffa(st, st.kampar[0], b, 0.05, 'slag', undefined, ty);
      return { flytt: b.x - x0, x: b.x, star: b.lage === 'strid' };
    };
    const tungt = slag(1, false), latt = slag(0.3, false), vid = slag(1, true);
    return [
      [`en knuff som inte fäller trycker den knuffade bakåt (${bak} av ${knuffar} knuffar minst ${(0.6 * T.knuffBak).toFixed(1)} rutor, i snitt ${(summa / Math.max(1, knuffar)).toFixed(2)})`, knuffar > 20 && bak >= knuffar * 0.6],
      [`det tunga slaget får den som står att backa ${tungt.flytt.toFixed(2)} rutor (vacklaBak × tyngden = ${T.vacklaBak})`, tungt.star && Math.abs(tungt.flytt - T.vacklaBak) < 0.05],
      [`ett lätt slag flyttar ingen (${latt.flytt.toFixed(2)})`, latt.flytt === 0],
      [`väggen stoppar flyttningen (${vid.flytt.toFixed(2)} rutor, står vid ${vid.x.toFixed(2)} framför väggen vid 10,9)`, vid.flytt < tungt.flytt - 0.1 && vid.x <= 10.9 - 0.3 + 1e-6],
    ];
  },
};

// en by vars vuxna inget vapen har (ting som är vapen tas bort) och som har stenar i förrådet, och ett gäng som går till anfall
export function stenBy(seed = 6, n = 3) {
  const s = SIM.createState(seed, START); klockan(s, 11); for (const c of SIM.klanerOf(s)) c.inst = -60;
  const vapen = new Set<string>(SIM.MANNISKOVAPEN.filter(v => v !== 'hand'));
  s.ting = SIM.tingOf(s).filter(t => !vapen.has(t.k));
  SIM.setAmount(s, 'sten', 40);
  const z = SIM.zoneOf(s)!, f = rovarGang(s, n, { x: Math.min(SIM.W - 3, z.x + z.w + 40), y: z.y + z.h / 2 }, { anfaller: true }); // långt bort: byn hinner göra sig redo f.sedd = s.now; f.anfallT = s.now;
  for (const p of SIM.living(s)) { p.pot.mod = 16; p.larm = { rovare: { t: s.now, vad: 'rovare', storlek: n, led: 0, varnat: 1 } }; p.task = undefined; }
  return { s, f };
}

SCENARIER.stenkast = {
  text: 'Steg 15.1.69: stenen är ett vapen man hämtar. Bybor utan vapen tar stenar ur förrådet när larmet går och kastar dem mot gänget, och de kastade stenarna ligger på marken efter striden',
  kor: () => {
    const { s } = stenBy();
    const z = SIM.zoneOf(s)!, iForradet = (x: number, y: number) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h;
    let bar = 0, stenKampe = 0, kast = 0; const sedda = new Set<number>();
    const ligger0 = s.stat?.kastLigger ?? 0;
    let vidStart: { namn: string; n: number }[] | undefined; // de som gjort sig redo, och hur många stenar de har när striden börjar (steg 15.1.189)
    korTills(s, () => !s.rovare && !SIM.kartStrider(s).length, 900, () => {
      if (!vidStart && SIM.kartStrider(s).length) vidStart = SIM.living(s).filter(p => !p.gast && (p.task?.act === 'forsvar' || p.task?.act === 'larmhjalp' || p.task?.act === 'strid')).map(p => ({ namn: p.name, n: p.ammo?.sten?.n ?? 0 }));
      for (const p of SIM.living(s)) if (!p.gast && (p.ammo?.sten?.n ?? 0) >= 1) bar = Math.max(bar, p.ammo!.sten!.n);
      for (const g of SIM.kartStrider(s)) for (const k of g.st.kampar) if (k.sida === 0 && !k.gast && !sedda.has(k.id * 1000 + g.id)) { sedda.add(k.id * 1000 + g.id); if (k.vapen === 'sten') stenKampe++; }
      for (const g of SIM.kartStrider(s)) kast = Math.max(kast, g.st.logg.filter(r => r.kast && r.v === 'sten').length);
    });
    const ute = (s.stackar ?? []).filter(q => q.k === 'sten' && !iForradet(q.x, q.y)).reduce((a, q) => a + q.n, 0), ligger = (s.stat?.kastLigger ?? 0) - ligger0;
    return [
      [`en bybo utan vapen bär stenar ur förrådet (som mest ${bar}, kast.skott ${SIM.VAPEN.sten.kast.skott})`, bar >= 1 && bar <= SIM.VAPEN.sten.kast.skott],
      [`... och går in i striden med stenen som vapen (${stenKampe} kämpar)`, stenKampe > 0],
      [`stenarna kastas (som mest ${kast} kast i en strid)`, kast > 0],
      [`alla som gjort sig redo har stenar när striden börjar (steg 15.1.189: ${(vidStart ?? []).map(x => `${x.namn} ${x.n}`).join(', ') || 'ingen'})`, !!vidStart && vidStart.length >= 4 && vidStart.every(x => x.n >= 1)],
      [`de kastade stenarna ligger på marken efter striden (${ligger} landade, ${ute} stenar utanför förrådet)`, ligger > 0 && ute > 0],
    ];
  },
};

SCENARIER.hjalpkast = {
  text: 'Steg 15.1.70: hjälparna kastar bakom raden. En hjälpare med stenar kastar från platsen bakom vännerna mot gänget och går aldrig fram i närstrid',
  kor: () => {
    const A = SIM.STRID.hjalpAvst;
    let kast = 0, slag = 0, nara = 0, vada = 0, strider = 0;
    for (let i = 0; i < 20; i++) {
      const st = SIM.nyStrid({ avsikt: 'skada', w: 40, h: 30, kampar: [
        kampe(1, 0, 'yxa', 18, 14, {}, { mod: 16 }), kampe(2, 0, 'yxa', 18, 16.5, {}, { mod: 16 }), kampe(3, 0, 'sten', 15.5, 15.3, { hjalp: true }, { mod: 14 }),
        kampe(4, 1, 'kniv', 22, 14.8, {}, { mod: 16 }), kampe(5, 1, 'kniv', 22.5, 16.5, {}, { mod: 16 }),
      ] }, i * 7919 + 13);
      const h = st.kampar[2];
      stega(st, s => {
        for (const r of s.logg) if (r.t === s.t && r.a === h.id && r.sl) {
          if (r.kast) { kast++; const fi = s.kampar.filter(o => o.sida === 1 && o.lage === 'strid'); if (fi.length && Math.min(...fi.map(o => Math.hypot(o.x - h.x, o.y - h.y))) < A - 0.75) nara++; } else slag++;
          if (r.h === 'vada') vada++;
        }
      });
      strider++;
    }
    return [
      [`hjälparen kastar sina stenar (${kast} kast i ${strider} strider, ${vada} vådaträffar)`, kast >= strider],
      [`... från bakom raden: ${nara} kast närmare än ${(A - 0.75).toFixed(2)} rutor från en fiende`, nara <= kast * 0.1],
      [`hjälparen går aldrig fram i närstrid (${slag} slag)`, slag === 0],
    ];
  },
};

SCENARIER.rovarskytt = {
  text: 'Steg 15.1.71: rövarna har ibland bågar och slungor. Ungefär en rövare av sex har ett vapen för avstånd och en kniv i reserven; skytten håller avståndet och skjuter, och byter till kniven när någon kommer nära',
  kor: () => {
    // rövarna som kommer: hur många har båge eller slunga, och har de kniven med sig. Registret (GASTUTRUSTNING) gäller gänget
    // utan en by i världen bakom sig; ett gäng från en by eller ett läger rustas efter den (steg 15.1.153, B.70)
    const s = SIM.createState(6, START); s.varld = undefined; let alla = 0, skyttar = 0, kniv = 0;
    for (let i = 0; i < 30; i++) {
      const f = rovarGang(s, 6);
      for (const p of SIM.rovarna(s, f)) { alla++; const v = SIM.gastVapen(s, p); if (v === 'bage' || v === 'slunga') { skyttar++; if (SIM.gastTingOf(s, p).some(t => t.k === 'kniv') && SIM.personKampe(s, p, 1, 1, p.x, p.y).reserv === 'kniv') kniv++; } }
      s.rovare = undefined; s.rovareFler = undefined; s.people = s.people.filter(p => !p.gast);
    }
    // skytten i arenan: en rövare med båge och kniv mot en snabbare bybo med yxa som börjar en bit bort
    let kast = 0, byter = 0, avstand = 0, narstrid = 0;
    for (let i = 0; i < 20; i++) {
      const st = SIM.nyStrid({ avsikt: 'skada', w: 30, h: 12, kampar: [kampe(1, 0, 'yxa', 6, 6, {}, { mod: 18, smidighet: 16 }), kampe(2, 1, 'bage', 15, 6, { reserv: 'kniv' }, { mod: 18 })] }, i * 7919 + 17);
      stega(st);
      kast += st.logg.filter(r => r.a === 2 && r.kast && r.sl).length;
      if (st.logg.some(r => r.h === 'byter' && r.a === 2 && r.v === 'kniv')) byter++;
      if (st.logg.some(r => r.h === 'avstand' && r.a === 2)) avstand++;
      if (st.logg.some(r => r.a === 2 && r.sl && !r.kast && r.v === 'kniv')) narstrid++;
    }
    return [
      [`ungefär en rövare av sex har båge eller slunga (${skyttar} av ${alla})`, skyttar >= alla / 10 && skyttar <= alla / 4],
      [`... och alla de har en kniv i reserven i striden (${kniv} av ${skyttar})`, skyttar > 0 && kniv === skyttar],
      [`skytten skjuter på avstånd (${kast} skott i 20 strider, höll avståndet i ${avstand})`, kast >= 20],
      [`... byter till kniven när bybon kommer nära (${byter} av 20) och slåss med den (${narstrid})`, byter >= 15 && narstrid >= 10],
    ];
  },
};
