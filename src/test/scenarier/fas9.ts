// Scenarier. Fas 9: kartan växer (9.1) och fördjupningarna.
import { tamMattnadRad } from '../../ui/djurskala';
import { readFileSync } from 'node:fs';
import { createState } from '../../sim';
import * as SIM from '../../sim';
import { START } from '../kor';
import { froPlock, rovarGang, medVatska, SCENARIER, kor, klockan, korTills, medBank, medHus, setMat, vardPa, setFood, tandEld, utanWebblasare, vidStack, bearbetaVid, harHamtat, medVatten, medTal, nyInvanare, vittjaHem } from './hjalp';
import { falt as faltFlik } from '../../ui/flikar/falt';
import { setByn, ui } from '../../ui/lage';

// odlingen: ett fält (nummer 1) med hörnet dx, dy rutor från personen p, som äger det, w brett med n rutor i steget steg, och
// rutorna r; och uppgiften att odla (tool) på fältet ref i en timme där p står
const nyttFalt = (s: SIM.State, p: SIM.Person, dx: number, dy: number, w: number, n: number, steg: SIM.Falt['steg'], r?: SIM.Falt['r']): SIM.Falt =>
  ({ id: 1, x: Math.floor(p.x) + dx, y: Math.floor(p.y) + dy, w, dir: 1, n, agare: p.id, steg, klara: 0, kvar: 0, rord: s.now, ...(r ? { r } : {}) });
const odlaUppg = (s: SIM.State, p: SIM.Person, tool: string, ref: number) => ({ act: 'odla', tool, ref, fr: 0, until: s.now + SIM.HOUR, tx: p.x, ty: p.y }) as unknown as SIM.Task;
SCENARIER.andrade = {
  lang: true,
  text: 'Steg 9.1.1: platserna växer bara tillbaka där något tagits. Varje ruta där ett lager har tagits ur står i lagrets lista, så att ingen ruta glöms när resten av kartan inte räknas',
  kor: () => {
    const s = createState(3, START);
    kor(s, 72);
    const d = SIM.takenOf(s) as Record<string, Float32Array | undefined>;
    let tagna = 0, utan = 0;
    for (const k of SIM.UTTAG_IDS) {
      const a = d[k], med = new Set(SIM.aktivaRutor(s, k));
      if (a) for (let i = 0; i < a.length; i++) if (a[i] > 0) { tagna++; if (!med.has(i)) utan++; }
    }
    return [
      [`byn har tagit ur kartan (${tagna} rutor)`, tagna > 0],
      [`varje sådan ruta står i listan (${utan} saknas)`, utan === 0],
    ];
  },
};

SCENARIER.bynsavstand = {
  lang: true,
  text: 'Steg 9.1.5: avståndet till byn räknas för en ruta i taget när någon frågar, med samma svar som när hela kartan räknades, och den snabba undre gränsen är aldrig större än avståndet',
  kor: () => {
    const s = createState(1, START);
    kor(s, 48);
    const a = SIM.bynsAvstand(s), o = SIM.omrade(s), f = new Float32Array(1);
    let fel = 0, over = 0;
    for (let i = 0; i < SIM.W * SIM.H; i++) {
      const x = i % SIM.W, y = (i - x) / SIM.W;
      f[0] = o.inne[i] ? 0 : Math.max(0, SIM.tillHoljet(s, x, y) - SIM.OMRADE.kant);
      if (a.at(i) !== f[0]) fel++;
      if (a.minst(i) > a.at(i) + 1e-4) over++; // Float32 i fältet
    }
    return [
      [`samma avstånd som över hela kartan (${fel} rutor skiljer)`, fel === 0],
      [`den undre gränsen håller (${over} rutor över)`, over === 0],
    ];
  },
};

SCENARIER.sparmark = {
  lang: true,
  text: 'Steg 9.1.4: gräset och skogen sparas som det som skiljer sig från startkartan. En sparad och inläst by får exakt samma mark som med det gamla formatet (en byte per ruta), och sparningen blir mindre',
  kor: () => {
    const s = createState(3, START);
    kor(s, 48);
    const g = SIM.groundOf(s), kopia = SIM.groundOf(SIM.cloneState(s));
    const gammalC = SIM.decodeCover(SIM.encodeCover(g.cover)), gammalT = SIM.decodeCover(SIM.encodeCover(g.trees), 0);
    let fel = 0;
    for (let i = 0; i < g.cover.length; i++) if (kopia.cover[i] !== gammalC[i] || kopia.trees[i] !== gammalT[i]) fel++;
    SIM.packGround(s);
    const ny = (s.mark?.length ?? 0) + (s.skog?.length ?? 0), gammal = SIM.encodeCover(g.cover).length + SIM.encodeCover(g.trees).length;
    return [
      [`samma mark efter inläsning som med det gamla formatet (${fel} rutor skiljer)`, fel === 0],
      [`sparningen är mindre (${Math.round(ny / 1024)} KB mot ${Math.round(gammal / 1024)} KB)`, ny < gammal],
    ];
  },
};

SCENARIER.djurantal = {
  text: 'Steg 9.1.2: djuren blir inte fler för att kartan blir större. Antalet kaningrupper, rådjursgrupper, fågelflockar och björnar är högst det registret säger, på en karta med 120 och med 240 rutor i sidan',
  kor: () => {
    const rakna = (sida: number) => {
      const s = createState(5, START, { W: sida, H: sida });
      const m = { kaniner: 0, radjur: 0, faglar: 0, bjorn: 0 };
      for (let h = 0; h < 48; h += 6) {
        s.now += 6 * SIM.HOUR;
        m.kaniner = Math.max(m.kaniner, SIM.grupperOf(s).length);
        m.radjur = Math.max(m.radjur, SIM.radjurGrupper(s).length);
        m.faglar = Math.max(m.faglar, new Set(SIM.faglarOf(s).map(d => Math.floor(d.id / 100))).size);
        m.bjorn = Math.max(m.bjorn, SIM.bjornarOf(s).filter(d => d.art === 'bjorn').length);
      }
      return m;
    };
    const a = rakna(120), b = rakna(240), t = (m: typeof a) => `${m.kaniner} kaningrupper, ${m.radjur} rådjursgrupper, ${m.bjorn} björnar`;
    return [
      [`120 rutor: ${t(a)}; 240 rutor: ${t(b)}`, b.kaniner <= SIM.KANINER.grupperMax && b.radjur <= SIM.RADJUR.grupper && b.bjorn <= 1],
      ['lika många grupper på den större kartan', b.kaniner === a.kaniner && b.radjur === a.radjur],
    ];
  },
};

SCENARIER.kartflytt = {
  lang: true,
  text: 'Steg 9.1.8: en by med en mindre karta (halva sidan, som 120 × 120 när kartan är 240 × 240) får den större kartan när den laddas. Den gamla kartan hamnar i mitten med allt som står där, folket, marken, skogen, trädens ålder och sort och buskarna på samma ställe som förut, och byn går vidare',
  kor: () => {
    const v = SIM.KARTA.bredd / 2, hv = SIM.KARTA.hojd / 2, s = createState(4, START, { W: v, H: hv });
    kor(s, 6 * 24);
    const g0 = SIM.groundOf(s), m0 = SIM.getMap(s.seed).tiles.slice(), cover0 = g0.cover.slice(), trees0 = g0.trees.slice(), art0 = g0.art!.slice(), alder0 = g0.alder!.slice();
    const folk0 = SIM.living(s).map(p => ({ id: p.id, x: p.x, y: p.y })), hus0 = (s.hus ?? []).map(h => ({ id: h.id, x: h.x, y: h.y })), st0 = (s.stationer ?? []).map(t => ({ id: t.id, x: t.x, y: t.y }));
    const n = SIM.cloneState(s);
    const ox = n.kart!.x - (s.kart?.x ?? 0), oy = n.kart!.y - (s.kart?.y ?? 0), g = SIM.groundOf(n), m = SIM.getMap(n.seed).tiles;
    let fel = 0, mfel = 0;
    for (let y = 0; y < hv; y++) for (let x = 0; x < v; x++) {
      const i = y * v + x, j = (y + oy) * SIM.W + x + ox;
      if (m[j] !== m0[i]) mfel++;
      if (Math.abs(g.cover[j] - cover0[i]) > 0.01 || Math.abs(g.trees[j] - trees0[i]) > 0.01 || g.art![j] !== art0[i] || Math.abs(g.alder![j] - alder0[i]) > 1) fel++;
    }
    const plats = (a: { id: number; x: number; y: number }[], b: { id: number; x: number; y: number }[]) => a.every(q => { const r = b.find(o => o.id === q.id); return !!r && Math.abs(r.x - q.x - ox) < 0.01 && Math.abs(r.y - q.y - oy) < 0.01; });
    const folkOk = plats(folk0, n.people.filter(p => SIM.alive(p))), husOk = plats(hus0, n.hus ?? []), stOk = plats(st0, n.stationer ?? []);
    kor(n, 48);
    const iVatten = SIM.living(n).filter(p => m[Math.floor(p.y) * SIM.W + Math.floor(p.x)] === SIM.T.Vatten && !SIM.groundOf(n).built?.[Math.floor(p.y) * SIM.W + Math.floor(p.x)]).length;
    return [
      [`den nya kartan är ${n.W} × ${n.H}, den gamla i mitten (${ox}, ${oy})`, n.W === SIM.KARTA.bredd && ox > 0 && oy > 0],
      [`marken under den gamla kartan är densamma (${mfel} rutor skiljer)`, mfel === 0],
      [`gräset, skogen, trädens sort och ålder följer med (${fel} rutor skiljer)`, fel === 0],
      ['folket, husen och stationerna står på samma ställe', folkOk && husOk && stOk],
      [`byn går två dygn till (${SIM.living(n).length} invånare, ${iVatten} i vattnet)`, SIM.living(n).length > 0 && iVatten === 0],
    ];
  },
};

// lerkrukan (steg 9.4.11): tre storlekar av 1, 2 och 4 lera, som torkar och bränns i elden och kan spricka efter kvaliteten,
// och pyntet lerkruka i en sparad by blir en stor lerkruka
function lerkrukan(): [string, boolean][] {
  const { KRUKOR, KRUKA, RECEPT: R, toolDone, stepKrukor, tingOf, migrate } = SIM;
  const storlekar = [R.lerkruka_liten.av.lera, R.lerkruka_mellan.av.lera, R.lerkruka_stor.av.lera].join('/');
  const s = createState(2, START), p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
  s.fire.lit = true; s.fire.fuel = 50;
  toolDone(s, p, 'lerkruka_mellan');
  const k = tingOf(s).filter(t => t.k === 'lerkruka_mellan').pop()!, ra = k.ler === 0;
  const e = SIM.eldXY(s, s.fire); k.x = e.x + 1; k.y = e.y; // den står vid elden, dit den bärs när den är torr (steg 16.3.294, scenariot krukbranning)
  let timmar = 0;
  while (k.ler !== undefined && tingOf(s).includes(k) && timmar < 24 * 6) { s.fire.lit = (k.ler ?? 0) >= 1; stepKrukor(s); s.now += SIM.HOUR; timmar++; }
  const klar = !tingOf(s).includes(k) || k.ler === undefined;
  const sprickOrdning = KRUKA.spricka.every((v, i, a) => i === 0 || v <= a[i - 1]);
  // en sparad by med pyntet lerkruka (en möbel) får en stor lerkruka på samma plats, med samma ägare och kvalitet
  const g = createState(3, START), o = SIM.living(g)[0];
  (g.stationer ??= []).push({ id: 99, k: 'kruka', x: 10, y: 12, kvar: 0, ag: o.id, q: 4 });
  g.v = 29; migrate(g);
  const ny = tingOf(g).find(t => t.k === 'lerkruka_stor' && t.x === 10 && t.y === 12);
  return [
    [`lerkrukan finns i tre storlekar av ${storlekar} lera (${Object.values(KRUKOR).map(q => q.namn).join(', ')})`, storlekar === '1/2/4'],
    [`den nya krukan är rå, torkar och bränns i elden, och är färdig eller sprucken efter ${timmar} timmar`, ra && klar],
    [`en sämre kruka spricker oftare (${KRUKA.spricka.join(', ')})`, sprickOrdning && KRUKA.spricka[0] > KRUKA.spricka[5]],
    [`pyntet lerkruka i en sparad by blir en stor lerkruka på samma plats med samma ägare och kvalitet (${ny ? `ägare ${ny.agare === o.id ? 'samma' : 'annan'}, kvalitet ${ny.q}` : 'ingen'})`, !!ny && ny.agare === o.id && ny.q === 4 && !(g.stationer ?? []).some(t => t.k === 'kruka')],
  ];
}

SCENARIER.lera = {
  text: 'Steg 9.4.10–9.4.11: leran är en resurs som de andra. Den är rikast i stranden närmast vattnet, mindre i sanden och jorden, inte i skogen; den fylls på när det regnar; förrådsmålen räknar hur mycket byn vill ha ur förbrukningen, och den grävs som ett projekt, fortare med benspaden. Lerkrukan finns i tre storlekar, torkar och bränns i elden och spricker oftare ju sämre den är',
  kor: () => {
    const s = createState(1, START), g = SIM.groundOf(s), m = SIM.getMap(s.seed), d = SIM.djupOf(s.seed).land;
    const rik = (i: number) => SIM.richness(s, 'lera', i % SIM.W + 0.5, Math.floor(i / SIM.W) + 0.5);
    const medel = (f: (i: number) => boolean) => { let n = 0, v = 0; for (let i = 0; i < m.tiles.length; i++) if (f(i)) { n++; v += rik(i); } return n ? v / n : 0; };
    const strand = medel(i => m.tiles[i] === SIM.T.Sand && d[i] <= 1 && g.trees[i] < SIM.FOREST), sand = medel(i => m.tiles[i] === SIM.T.Sand && d[i] > 1 && g.trees[i] < SIM.FOREST);
    const jord = medel(i => m.tiles[i] === SIM.T.Gras && g.trees[i] < SIM.FOREST), skog = medel(i => g.trees[i] >= SIM.FOREST);
    // regnet fyller på: en tömd plats växer inte tillbaka utan regn, men gör det när det regnar
    const at = SIM.leraPlats(s);
    if (!at) return [['en plats med lera nära byn', false]];
    const fore = SIM.richness(s, 'lera', at.x, at.y);
    SIM.takeFrom(s, 'lera', at.x, at.y, 2);
    const tagen = SIM.richness(s, 'lera', at.x, at.y);
    SIM.growFynd(s, 12, 2, 1, 0); const torrt = SIM.richness(s, 'lera', at.x, at.y);
    SIM.growFynd(s, 12, 2, 1, 1); const regn = SIM.richness(s, 'lera', at.x, at.y);
    // förrådsmålen: ett projekt (krukan) saknar lera, så byn vill ha den, och en vuxen gräver den (leran har ingen egen buffert, steg 13.8.12)
    SIM.arbetsTimme(s); s.projektSaknar = { lera: { beh: 2, n: 2, b: 1 } };
    const buf = SIM.materialBuffert(s, "lera"), p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    const u = SIM.projektNu(s, p, 'lera', { kyla: false, gras: 0 });
    const gravt = (spade: boolean) => { const q = SIM.cloneState(s), qp = SIM.living(q).find(r => r.id === p.id)!; const t: SIM.Task = { act: 'lera', phase: 'do', tx: at.x, ty: at.y, until: q.now, carry: 0, why: '', arbTid: 10 * 60000, tool: spade ? 'benspade' : undefined }; qp.x = at.x; qp.y = at.y; SIM.leraGravd(q, qp, t); return SIM.stacksOf(q).filter(a => a.k === 'lera').reduce((n, a) => n + a.n, 0); };
    const hand = gravt(false), spade = gravt(true);
    return [
      [`leran är rikast i stranden närmast vattnet (${strand.toFixed(2)}), mindre i sanden (${sand.toFixed(2)}) och jorden (${jord.toFixed(2)}), inte i skogen (${skog.toFixed(2)})`, strand > sand && sand > jord && skog === 0],
      [`en tömd plats fylls på bara när det regnar (${fore.toFixed(2)} → ${tagen.toFixed(2)}, utan regn ${torrt.toFixed(2)}, med regn ${regn.toFixed(2)})`, tagen < fore && Math.abs(torrt - tagen) < 1e-6 && regn > torrt],
      [`förrådsmålen vill ha lera när ett projekt saknar den (${buf.toFixed(1)}), och en vuxen gräver den (${u?.act ?? 'inget'})`, buf > 0 && u?.act === 'lera'],
      [`med benspaden blir det mer (${hand} med händerna, ${spade} med spaden), och leran läggs i en hög där den grävdes`, hand > 0 && spade > hand],
      ...lerkrukan(),
    ];
  },
};

// vätskorna och behållarna (steg 9.4.13–9.4.14)
function naveraskan(): [string, boolean][] {
  const { RECEPT: R, TEKNIK, STATIONER, fartVid, kvVid } = SIM;
  const r = R.naverask, tek = TEKNIK.find(t => t.id === 'naverask');
  const s = createState(1, START), b = SIM.vidStation(medBank(s, 'flatarbank'));
  return [
    [`näveraskan är en sak av ${JSON.stringify(r.av)} på ${r.min} minuter, med en egen teknik (${tek?.namn ?? 'ingen'})`, r.av.naver === 1 && r.av.rep === 1 && r.min >= 2 && r.min <= 4 && !!tek],
    [`den görs fortare och bättre vid slöjdbänken (${fartVid(s, b, 'naverask').toFixed(2)} gånger, kvalitet +${kvVid(s, b, 'naverask')})`, STATIONER.flatarbank.gor.includes('naverask') && fartVid(s, b, 'naverask') > 1 && kvVid(s, b, 'naverask') > 0],
  ];
}

// steg 9.4.14: tjäran kokas bara när det finns en ledig behållare, och läggs i den; när den används blir behållaren kvar tom; i en
// sparad by läggs tjäran i stora lerkrukor och salvan i näveraskar, och en fylld vattensäck har vatten i sig
function vatskorna(): [string, boolean][] {
  const { VATSKOR, KLAR_FOR, vatskaAv, taVatska, addTool, tingOf, setAmount, amountOf, migrate } = SIM;
  const s = createState(1, START), p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
  const koka = () => { setAmount(s, 'ved', 20); KLAR_FOR.koka_tjara!(s, p, { act: 'koka_tjara', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '' }, 0); };
  koka();
  const utan = vatskaAv(s, 'tjara') === 0 && amountOf(s, 'tjara') === 0 && amountOf(s, 'ved') === 20;
  const k = addTool(s, 'lerkruka_stor', p);
  koka();
  const med = k.inne?.v === 'tjara' && vatskaAv(s, 'tjara') === 1 && amountOf(s, 'tjara') === 0;
  const tog = taVatska(s, 'tjara', 1), tom = tog === 1 && !k.inne && tingOf(s).includes(k);
  const g = createState(2, START);
  setAmount(g, 'tjara', 3); setAmount(g, 'salva', 2);
  const sack = addTool(g, 'vattensack', SIM.living(g)[0]); sack.fylld = 1;
  g.v = 30; migrate(g);
  const tj = tingOf(g).filter(t => t.k === 'lerkruka_stor' && t.inne?.v === 'tjara'), sv = tingOf(g).filter(t => t.k === 'naverask' && t.inne?.v === 'salva');
  return [
    [`vätskorna är rader med färg och behållare (${Object.keys(VATSKOR).join(', ')})`, Object.values(VATSKOR).every(v => v.farg > 0 && v.i.length > 0)],
    [`utan en ledig behållare kokas ingen tjära (${utan ? 'ingen' : 'kokades'}), med en stor lerkruka hamnar tjäran i den (${med ? 'ja' : 'nej'})`, utan && med],
    [`när tjäran används blir den tomma krukan kvar (${tom ? 'ja' : 'nej'})`, tom],
    [`i en sparad by blir tjäran stora lerkrukor (${tj.length}, ${tj.reduce((n, t) => n + t.inne!.n, 0)} tjära), salvan näveraskar (${sv.length}) som är byns, och säcken har vatten i sig (${sack.inne?.v ?? 'inget'})`, tj.length === 1 && tj[0].inne!.n === 3 && sv.length === 2 && sv.every(t => t.agare === 0) && amountOf(g, 'tjara') === 0 && sack.inne?.v === 'vatten'],
  ];
}

// örtteet (steg 9.5.8): kokas av rölleka och vatten i en liten lerkruka vid en eld som brinner, har kvalitet, och den som fryser
// eller är sjuk dricker det: varmare, och motståndet växer mer ju bättre teet är
function orteet(): [string, boolean][] {
  const { KLAR_FOR, vatskaAv, addTool, setAmount, drickTe, teFaktor, SJUK, TE, KROPP } = SIM;
  const s = createState(1, START), p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
  p.tek = { ...p.tek, orte: 1 };
  setAmount(s, 'rolleka', 3);
  addTool(s, 'vattensack', p).inne = { v: 'vatten', n: 1 };
  const kruka = addTool(s, 'lerkruka_liten', p);
  const koka = () => KLAR_FOR.koka_te!(s, p, { act: 'koka_te', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '' }, 0);
  s.fire.lit = false; koka();
  const slocknad = vatskaAv(s, 'te') === 0;
  s.fire.lit = true; s.fire.fuel = 10; koka();
  const kokt = kruka.inne?.v === 'te' && kruka.inne.q !== undefined;
  const q = SIM.living(s).find(r => r !== p)!; q.warm = KROPP.fryser - 0.1; q.x = p.x; q.y = p.y;
  const w0 = q.warm; drickTe(s, q);
  const varmare = q.warm > w0 && !kruka.inne, f = teFaktor(s, q, SJUK.lakeort);
  const battre = TE.verkan.every((v, i, a) => i === 0 || v >= a[i - 1]) && TE.verkan[5] < 1;
  return [
    [`utan en eld som brinner kokas inget te (${slocknad ? 'inget' : 'kokades'}); med elden står teet i den lilla krukan med kvalitet (${kokt ? `kvalitet ${kruka.inne?.q}` : 'inget'})`, slocknad && kokt],
    [`den som fryser dricker teet och blir varmare (${w0.toFixed(2)} → ${q.warm.toFixed(2)}), och krukan blir tom`, varmare],
    [`teet hjälper motståndet (${f.toFixed(2)} gånger), mer ju bättre det är och mindre än läkeörten (${SJUK.lakeort})`, f > 1 && f < SJUK.lakeort && battre],
  ];
}

SCENARIER.vatskor = {
  text: 'Steg 9.4.13–9.4.14: näveraskan är en liten ask av näver och rep med en egen teknik, som görs för hand eller fortare och bättre vid slöjdbänken. Vätskorna (vattnet, tjäran, salvan och benlimmet) finns bara i behållare: ett recept behöver en ledig behållare som passar, och när vätskan används blir den tomma behållaren kvar. Örtteet (steg 9.5.8) kokas i en liten lerkruka och värmer och stärker',
  kor: () => [...naveraskan(), ...vatskorna(), ...orteet()],
};

SCENARIER.salva = {
  text: 'Steg 9.5.10: salvan blir läkesalva. Tekniken Läkesalva kräver Örtte och örtköket, salvan görs bara i örtköket och har kvalitet, och läggs på såret: den sänker risken för infektion, dämpar en infektion som börjat och hjälper brännskador att läka, mer ju bättre den är',
  kor: () => {
    const { TEKNIK, TILLVERKA, STATIONER, SALVA, salvaVerkan, halsaSteg, addTool } = SIM;
    const tek = TEKNIK.find(t => t.id === 'lakesalva');
    const s = createState(1, START), [g, q] = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen);
    addTool(s, 'naverask', g).inne = { v: 'salva', n: 1, q: 2 };
    q.skador = [{ d: 'armV', k: 'skarsar', g: 0.5, b: 0 }];
    vardPa(s, g, q);
    const lagd = q.skador![0].salva === 2 && SIM.vatskaAv(s, 'salva') === 0;
    const w = q.skador![0], risk = (k?: number) => 1 - SALVA.skydd * salvaVerkan({ ...w, salva: k });
    // en infektion som börjat går tillbaka med salva och växer utan
    const inf = (salva?: number) => { const c = SIM.cloneState(s), r = c.people.find(x => x.id === q.id)!; r.skador = [{ d: 'armV', k: 'skarsar', g: 0.5, b: 0, inf: 0.3, ...(salva !== undefined ? { salva } : {}) }]; halsaSteg(c, r, 4 * 3600); return r.skador?.[0]?.inf ?? 0; };
    const med = inf(2), utan = inf();
    // brännskadan läker fortare med salva
    const bran = (salva?: number) => { const c = SIM.cloneState(s), r = c.people.find(x => x.id === q.id)!; r.skador = [{ d: 'armV', k: 'brannskada', g: 0.6, b: 0, ...(salva !== undefined ? { salva } : {}) }]; halsaSteg(c, r, 6 * 3600); return r.skador?.[0]?.g ?? 0; };
    return [
      [`tekniken Läkesalva kräver Örtte och örtköket (${tek?.krav.join(', ')}) och salvan görs bara i örtköket`, !!tek && tek.krav.includes('orte') && tek.krav.includes('ortkok') && TILLVERKA.koka_salva.tek === 'lakesalva' && STATIONER.ortkok.bara!.includes('koka_salva')],
      [`salvan läggs på såret och tas ur näveraskan (${lagd ? 'ja' : 'nej'})`, lagd],
      [`risken för infektion blir lägre, mer ju bättre salvan är (usel ${risk(0).toFixed(2)}, normal ${risk(2).toFixed(2)}, mästerverk ${risk(4).toFixed(2)}, utan 1)`, risk(4) < risk(2) && risk(2) < risk(0) && risk(0) < 1],
      [`en infektion som börjat går tillbaka med salva (${med.toFixed(2)}) och växer utan (${utan.toFixed(2)})`, med < 0.3 && utan > 0.3],
      [`brännskadan läker fortare med salva (${bran(2).toFixed(2)} mot ${bran().toFixed(2)})`, bran(2) < bran()],
    ];
  },
};

SCENARIER.protes = {
  text: 'Steg 9.5.11: proteserna. Kryckan, träbenet och kroken görs bara vid snickarbänken och ögonlappen för hand eller vid slöjdbänken. Den som förlorat ett ben får ett träben och går igen ungefär hälften så bra, den som förlorat en hand får en krok och en del av greppet, och ögonlappen är bara utseende. En vårdare sätter protesen på, och den som behöver den mest får den först (steg 10.11.19). Steg 16.3.501: den som mist ett helt ben kravlar utan protes, går en sträcka i byn med ungefär hälften av sin vanliga gångfart med träbenet på, och kravlar igen när träbenet slitits ut',
  kor: () => {
    const { RECEPT: R, addTool, rorlighet, handighet, syn, forlora, protesVill, STATIONER, vardVal } = SIM;
    const s = createState(1, START), [p, q, g] = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen);
    // vårdaren g sätter protesen på (steg 10.11.19): behandlingen protes i VARD
    const satt = (o: SIM.Person) => vardPa(s, g, o);
    const bank = ['krycka', 'traben', 'krok'].every(k => (R as Record<string, SIM.ReceptRad>)[k].bank === 'snickarbank' && (R as Record<string, SIM.ReceptRad>)[k].bara) && STATIONER.flatarbank.gor.includes('ogonlapp') && !(R.ogonlapp as SIM.ReceptRad).bara;
    const hel = rorlighet(p);
    forlora(s, p, 'benV', 'höggs av'); p.skador = undefined;
    const utan = rorlighet(p), vill = protesVill(s, 'traben');
    addTool(s, 'traben', q).agare = 0;
    const sjalv = !p.protes;
    const val = vardVal(s, g, false);
    satt(p);
    const med = rorlighet(p);
    const h0 = handighet(q); forlora(s, q, 'handH', 'höggs av'); q.skador = undefined; const hUtan = handighet(q);
    addTool(s, 'krok', q).agare = 0; satt(q); const hMed = handighet(q);
    const s0 = syn(p); forlora(s, p, 'ogaV', 'gick förlorat'); p.skador = undefined; const sUtan = syn(p);
    addTool(s, 'ogonlapp', p).agare = 0; satt(p);
    // den som behöver den mest får den först: två har förlorat en fot, den ena båda, och byn har ett träben
    const c = createState(1, START), [a, b, v] = SIM.living(c).filter(r => SIM.ageOf(r, c.now) >= SIM.ALDER.vuxen);
    forlora(c, a, 'fotV', 'höggs av'); forlora(c, b, 'fotV', 'höggs av'); forlora(c, b, 'fotH', 'höggs av'); a.skador = undefined; b.skador = undefined;
    addTool(c, 'traben', v).agare = 0;
    // gången mätt i byn (steg 16.3.501): samma person går samma sträcka hel, utan ena benet, med träbenet och när träbenet slitits ut
    const gang = createState(3, START), id = SIM.living(gang).find(r => SIM.ageOf(r, gang.now) >= SIM.ALDER.vuxen && SIM.kanGa(r))!.id;
    const jag = (x: SIM.State) => SIM.byId(x, id)!, bort = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => ({ x: jag(gang).x + 14 * x, y: jag(gang).y + 14 * y })).find(m => SIM.inMap(m.x, m.y) && !SIM.blocked(gang, m.x, m.y))!;
    const rutor = (x0: SIM.State) => { // rutor hen kommer på ungefär 8 sekunder mot samma mål, utan att hinna fram
      const x = SIM.cloneState(x0), r = jag(x); let n = 0, px = r.x, py = r.y;
      r.task = { act: 'bara', phase: 'go', tx: bort.x, ty: bort.y, until: x.now + SIM.HOUR, carry: 0, why: 'prov', dark: false };
      for (const slut = x.now + 8 * SIM.SEC; x.now < slut;) { SIM.step(x, SIM.BEAT); n += Math.hypot(r.x - px, r.y - py); px = r.x; py = r.y; }
      return n;
    };
    const helG = rutor(gang), j = jag(gang), lakare = SIM.living(gang).find(r => r !== j && SIM.kanVarda(gang, r))!;
    forlora(gang, j, 'benV', 'höggs av'); j.skador = undefined;
    const kanUtan = SIM.kanGa(j), utanG = rutor(gang);
    addTool(gang, 'traben', lakare).agare = 0; vardPa(gang, lakare, j, false);
    const kanMed = SIM.kanGa(j), medG = rutor(gang), sliten = SIM.cloneState(gang), sj = jag(sliten);
    SIM.tingOf(sliten).find(t => t.pa === id)!.c = 1e-7; // träbenet är nästan utslitet, och det vanliga slitaget tar resten
    for (const slut = sliten.now + 2 * SIM.HOUR; sliten.now < slut && sj.protes;) SIM.step(sliten, SIM.BEAT);
    const borta = !SIM.tingOf(sliten).some(t => t.pa === id), kanSliten = SIM.kanGa(sj), slitenF = SIM.kroppFaktor(sj, sliten.now), medF = SIM.kroppFaktor(j, gang.now);
    // den som mist foten och har träben, och sedan mister hela benet: träbenet lossnar, är kvar som hens och sätts på det som är kvar
    const e = createState(1, START), [f, fv] = SIM.living(e).filter(r => SIM.ageOf(r, e.now) >= SIM.ALDER.vuxen);
    forlora(e, f, 'fotV', 'höggs av'); f.skador = undefined; addTool(e, 'traben', fv).agare = 0; vardPa(e, fv, f); const paFoten = f.protes?.fotV === 'traben';
    forlora(e, f, 'benV', 'höggs av'); f.skador = undefined; const loss = !f.protes && !SIM.kanGa(f); vardPa(e, fv, f); const paBenet = f.protes?.benV === 'traben' && SIM.kanGa(f);
    const forA = SIM.vardBehov(c, a, v)?.protes, forB = SIM.vardBehov(c, b, v)?.protes;
    return [
      [`protesen sätter sig inte själv, en vårdare väljer att sätta den på (${val?.why ?? 'inget'})`, sjalv && val?.ref === p.id && /protes/.test(val.why)],
      [`den som behöver den mest får den först (${forB ? 'den utan båda fötterna' : '-'}${forA ? ', och den andra också' : ''})`, !!forB && !forA],
      [`kryckan, träbenet och kroken görs bara vid snickarbänken, ögonlappen för hand och fortare vid slöjdbänken`, bank],
      [`byn vill ha ett träben åt den som förlorat ett ben (${vill})`, vill === 1],
      [`med träbenet går hen igen ungefär hälften så bra (hel ${hel.toFixed(2)}, utan ${utan.toFixed(2)}, med ${med.toFixed(2)})`, med > utan && med < hel && p.protes?.benV === 'traben'],
      [`den som mist ett helt ben kravlar utan protes (${utanG.toFixed(1)} rutor mot ${helG.toFixed(1)} som hel)`, !kanUtan && utanG > 0 && utanG < 0.4 * helG],
      [`med träbenet går hen med ungefär hälften av sin vanliga gångfart (${medG.toFixed(1)} rutor, ${(medG / helG).toFixed(2)})`, kanMed && medG >= 0.4 * helG && medG <= 0.6 * helG],
      [`när träbenet slitits ut kravlar hen igen (${medF.toFixed(2)} → ${slitenF.toFixed(2)} av en frisk vuxens fart)`, borta && !kanSliten && slitenF < medF],
      [`mister hen hela benet lossnar träbenet från foten och sätts på det som är kvar (${paFoten ? 'på foten' : '-'}, ${loss ? 'loss' : 'kvar'}, ${paBenet ? 'på benet' : '-'})`, paFoten && loss && paBenet],
      [`kroken ger tillbaka en del av greppet (${h0.toFixed(2)} → ${hUtan.toFixed(2)} → ${hMed.toFixed(2)})`, hMed > hUtan && hMed < h0 && q.protes?.handH === 'krok'],
      [`ögonlappen är bara utseende (synen ${s0.toFixed(2)} → ${sUtan.toFixed(2)}, med lappen ${syn(p).toFixed(2)})`, p.protes?.ogaV === 'ogonlapp' && syn(p) === sUtan],
    ];
  },
};

// förbanden (steg 9.5.15): remsan, en remsa ur ett plagg i nöd, avsnörningen och sömnaden
function forbanden(): [string, boolean][] {
  const { HALSA, RECEPT: R, halsaSteg, addTool, setAmount } = SIM;
  const s = createState(1, START), [g, q] = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen);
  const vard = vardPa;
  const recept = R.remsa.eller.n === 1 && R.remsa.eller.av.includes('skinn') && R.remsa.eller.av.includes('lintyg') && R.remsa.ger === 2; // ett skinn eller ett lintyg ger två remsor (steg 16.3.163)
  // remsan ensam skyddar bättre än mossan ensam (mossa under en remsa är bäst, steg 12.1.6, scenariot myrmossa)
  setAmount(s, 'remsa', 1); setAmount(s, 'mossa', 0);
  q.skador = [{ d: 'bal', k: 'skarsar', g: 0.4, b: 1 }]; vard(s, g, q);
  const remsa = q.skador![0].f === 2 && HALSA.remsa < HALSA.forband;
  // i nöd: en remsa ur plagget
  setAmount(s, 'remsa', 0); setAmount(s, 'mossa', 0);
  const rock = addTool(s, 'rock_kaninskinn', q); rock.bar = q.id; const c0 = rock.c;
  q.skador = [{ d: 'bal', k: 'skarsar', g: 0.4, b: 1 }]; vard(s, g, q);
  const plagg = q.skador![0].f === 2 && rock.c < c0;
  // avsnörningen: ett stort sår i benet slutar blöda, men sitter den för länge skadas benet
  setAmount(s, 'rep', 2);
  for (const t of s.ting ?? []) if ((t.bar === q.id || t.bar === g.id) && SIM.SAKER[t.k]?.klad) t.bar = undefined; // inget att riva en remsa ur: avsnörningen lossas när ett förband ligger (steg 15.1.102)
  q.skador = [{ d: 'benV', k: 'skarsar', g: 0.8, b: 1 }]; q.men = undefined; vard(s, g, q);
  const snord = q.skador![0].av !== undefined && q.skador![0].b === 0;
  s.now += (HALSA.avsnoraTim + 0.5) * SIM.HOUR; halsaSteg(s, q, 300);
  const skadad = ((q.men ?? []) as SIM.Men[]).some(m => m.d === 'benV');
  // sömnaden: med bennålen syr den som har HALSA.syLak i Läkekonst ett stort sår (steg 16.3.105), och det blir medelstort
  const t = SIM.cloneState(s), tg = t.people.find(r => r.id === g.id)!, tq = t.people.find(r => r.id === q.id)!;
  setAmount(t, 'rep', 2); tq.skador = [{ d: 'bal', k: 'sticksar', g: 0.8, b: 1 }];
  tg.skill.lakekonst = HALSA.syLak; addTool(t, 'nal', tg);
  const kanSy = SIM.VARD.sy.fardighet === HALSA.syLak && SIM.VARD.sy.krav(t, tq, tq.skador![0]!, tg) && SIM.vardKan(t, tg, SIM.VARD.sy, tq);
  tg.skill.lakekonst = 20; vard(t, tg, tq); // skickligheten sänker bara risken att sömnaden misslyckas
  const sydd = !!tq.skador![0].sydd && tq.skador![0].g < HALSA.storSar;
  return [
    [`remsorna skärs två av ett skinn eller lintyg (${recept ? 'ja' : 'nej'})`, recept],
    [`remsan skyddar bättre mot infektion än mossan (${HALSA.remsa} mot ${HALSA.forband})`, remsa],
    [`utan remsa och mossa rivs en remsa ur ett plagg, som slits (${c0.toFixed(2)} → ${rock.c.toFixed(2)})`, plagg],
    [`ett stort sår i benet snörs av och slutar blöda (${snord ? 'ja' : 'nej'}), och sitter avsnörningen för länge skadas benet (${skadad ? 'ja' : 'nej'})`, snord && skadad],
    [`ett stort sår kan sys av den som har HALSA.syLak i Läkekonst (${kanSy ? 'ja' : 'nej'}), och det sydda blir medelstort (${sydd ? 'ja' : 'nej'})`, kanSy && sydd],
  ];
}

SCENARIER.blodning = {
  text: 'Steg 9.5.14: blödningens tre storlekar och tiden kvar. Ett litet sår levrar sig själv, ett medelstort långsamt och ett stort inte alls; tiden till förblödning räknas varje slag, och när den är kort blir det en notis. Förbanden (steg 9.5.15): remsor av skinn eller lin, en remsa ur ett plagg i nöd, avsnörningen och sömnaden med bennål',
  kor: () => {
    const { halsaSteg, tidKvar, sarStorlek, HALSA } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    const prov = (g: number, tim: number) => { const c = SIM.cloneState(s), q = c.people.find(r => r.id === p.id)!; q.skador = [{ d: 'benV', k: 'skarsar', g, b: 1 }]; q.blod = 1; halsaSteg(c, q, tim * 3600); return { b: q.skador?.[0]?.b ?? 0, q, c }; };
    const litet = prov(0.1, 2), medel = prov(0.45, 2), stort = prov(0.8, 0.5); // ett litet sår är under HALSA.vardFel, 0,15 (steg 15.1.103 och 16.3.182)
    const storlekar = [sarStorlek({ d: 'benV', k: 'skarsar', g: 0.1, b: 1 }), sarStorlek({ d: 'benV', k: 'skarsar', g: 0.45, b: 1 }), sarStorlek({ d: 'benV', k: 'skarsar', g: 0.8, b: 1 })].join(', ');
    // ett stort sår: tiden kvar sjunker, och när den är kort kommer notisen
    const c = SIM.cloneState(s), q = c.people.find(r => r.id === p.id)!;
    q.skador = [{ d: 'bal', k: 'sticksar', g: 0.9, b: 1 }]; q.blod = 1;
    const t0 = tidKvar(q);
    let notis = false, steg = 0;
    while (q.blod > HALSA.blodDod + 0.02 && steg++ < 200) { halsaSteg(c, q, 300); if ((c.notiser?.lista ?? []).some(n => n.id === 'blodning')) notis = true; }
    return [
      [`såren är små, medelstora och stora (${storlekar})`, storlekar === 'litet, medelstort, stort'],
      [`efter två timmar har det lilla såret levrat sig (${litet.b.toFixed(2)}), det medelstora blöder mindre (${medel.b.toFixed(2)}) och det stora blöder som förut (${stort.b.toFixed(2)})`, litet.b === 0 && medel.b > 0 && medel.b < 1 && stort.b === 1],
      [`tiden kvar räknas (${(t0 * 60).toFixed(0)} minuter i början) och sjunker`, t0 < Infinity && t0 > 0],
      [`när tiden kvar är kort kommer en notis (${notis ? 'ja' : 'nej'})`, notis],
      ...forbanden(),
    ];
  },
};

SCENARIER.vardval = {
  text: 'Steg 9.5.16: själv eller andra. Den skadade trycker själv och ropar, och den som ropat hörs längre bort; vårdaren tar förband på vägen om tiden räcker och går annars direkt och trycker; den som ska på jakt eller i strid tar en remsa i bältet',
  kor: () => {
    const { vardVal, skada, HALSA, setAmount } = SIM;
    const s = createState(1, START), [g, q] = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen);
    for (const r of SIM.living(s)) if (r !== g && r !== q) { r.x = 5; r.y = 5; }
    setAmount(s, 'remsa', 3);
    // den skadade ropar, och hörs längre bort än vanligt
    q.x = g.x + HALSA.vardR + 5; q.y = g.y;
    skada(s, q, 'bal', 'sticksar', 0.5, 'blod', 'i en strid');
    const ropat = q.ropT === s.now, hord = vardVal(s, g, false)?.ref === q.id;
    const sjalv = vardVal(s, q, true)?.why ?? '';
    // hämta eller stanna: med kort tid kvar går vårdaren direkt
    const lag = SIM.fetchSpot(s, 'remsa')!; g.x = lag.x + 12; g.y = lag.y; q.x = g.x + 8; q.y = g.y; q.skador = [{ d: 'bal', k: 'sticksar', g: 0.9, b: 1 }]; q.blod = HALSA.blodDod + 0.001;
    const kort = vardVal(s, g, false);
    q.blod = 1; q.skador = [{ d: 'bal', k: 'skarsar', g: 0.3, b: 1 }];
    const lang = vardVal(s, g, false);
    // remsan i bältet
    const t = SIM.cloneState(s), tp = t.people.find(r => r.id === g.id)!;
    vidStack(t, tp, 'remsa'); SIM.balteForband(t, tp, 'jakt'); // hen tar remsan när hen går förbi förrådet (steg 11.1.74)
    return [
      [`den skadade ropar (${ropat ? 'ja' : 'nej'}) och hörs längre bort än vanligt (${hord ? 'en kom' : 'ingen kom'})`, ropat && hord],
      [`den skadade trycker själv på såret (${sjalv})`, sjalv.includes('Trycker')],
      [`med kort tid kvar går vårdaren direkt och trycker (${kort?.why})`, !!kort?.stanna],
      [`med tid nog tar vårdaren förband på vägen (${lang?.why})`, !!lang && !lang.stanna],
      [`den som går på jakt tar en remsa i bältet (${tp.forbandMed ?? 0})`, (tp.forbandMed ?? 0) === 1],
    ];
  },
};

SCENARIER.blodsteg = {
  text: 'Steg 9.5.17: blodförlusten i steg. Över 85 % inget, 70–85 % blek och yr med sämre arbete och träff, 55–70 % kan man inte slåss, 45–55 % kan man bara krypa, och under 45 % svimmar man och kan inte trycka på sitt sår',
  kor: () => {
    const { blodSteg, handighet, kanGa, vardVal, halsaSteg, HALSA } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    const steg = [0.9, 0.8, 0.6, 0.5, 0.42].map(b => { p.blod = b; return blodSteg(p); }).join(',');
    p.blod = 1; const h1 = handighet(p); p.blod = 0.8; const h2 = handighet(p);
    p.blod = 0.6; const gar = kanGa(p); p.blod = 0.5; const kryper = !kanGa(p);
    p.skador = [{ d: 'bal', k: 'skarsar', g: 0.3, b: 1 }]; p.blod = HALSA.svim - 0.01; halsaSteg(s, p, 1);
    const svimmat = !!p.svimmat && !vardVal(s, p, true);
    return [
      [`stegen följer blodet (${steg})`, steg === '0,1,2,3,4'],
      [`den som är blek och yr arbetar sämre (${h1.toFixed(2)} → ${h2.toFixed(2)})`, h2 < h1],
      [`med 60 % går hen, med 50 % kan hen bara krypa`, gar && kryper],
      [`under 45 % svimmar hen och kan inte trycka på sitt sår (${svimmat ? 'ja' : 'nej'})`, svimmat],
    ];
  },
};

SCENARIER.stridvard = {
  text: 'Steg 9.5.18: blödningen under striden. Den fallne trycker liggande på såret, en empatisk kämpe går till en vän som ligger och blöder när ingen fiende står nära, drar undan hen och trycker, och efter striden vårdas den med kortast tid kvar först',
  kor: () => {
    const m = (id: number, sida: 0 | 1, x: number) => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 14, smidighet: 10, skicklighet: 10 }, vapen: 'kniv' as SIM.Vapen, klader: [], fart: 1, x, y: 7 });
    const st = SIM.nyStrid({ avsikt: 'skada', w: 30, h: 14, kampar: [m(1, 0, 6), m(2, 0, 8), m(3, 1, 26)] }, 3);
    const [a, b] = st.kampar;
    // vännen förblöder innan striden är slut (steg B.7: blödningen följer slagens takt, så hen har lite blod kvar)
    a.emp = 16; b.lage = 'nere'; b.skador = [{ d: 'bal', k: 'sticksar', g: 0.8, ny: 1 }]; b.blod = SIM.HALSA.blodDod + 0.02;
    let raddad = false;
    for (let i = 0; i < 60 && !raddad; i++) { SIM.stridSteg(st); raddad = st.logg.some(r => r.h === 'raddar' && r.a === a.id && r.b === b.id); }
    const tryckt = b.skador.every(w => !w.ny);
    // den fallne trycker själv: blöder mindre än den som står
    const st2 = SIM.nyStrid({ avsikt: 'skada', w: 30, h: 14, kampar: [m(1, 0, 6), m(3, 1, 26)] }, 3), st3 = SIM.nyStrid({ avsikt: 'skada', w: 30, h: 14, kampar: [m(1, 0, 6), m(3, 1, 26)] }, 3);
    for (const [t, nere] of [[st2, true], [st3, false]] as const) { const k = t.kampar[0]; k.skador = [{ d: 'bal', k: 'skarsar', g: 0.5, ny: 1 }]; k.blod = 0.9; if (nere) k.lage = 'nere'; SIM.stridSteg(t); }
    const liggande = st2.kampar[0].blod > st3.kampar[0].blod;
    // efter striden: den med kortast tid kvar vårdas först
    const s = createState(1, START), [g, q1, q2] = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen);
    q1.x = g.x + 4; q1.y = g.y; q1.skador = [{ d: 'armV', k: 'skarsar', g: 0.3, b: 1 }];
    q2.x = g.x + 8; q2.y = g.y; q2.skador = [{ d: 'bal', k: 'sticksar', g: 0.9, b: 1 }]; q2.blod = SIM.HALSA.blodDod + 0.05;
    const forst = SIM.vardVal(s, g, false)?.ref;
    return [
      [`den empatiska kämpen drar undan sin blödande vän och trycker på såret (${raddad ? 'ja' : 'nej'})`, raddad && tryckt],
      [`den fallne trycker liggande och blöder mindre (${st2.kampar[0].blod.toFixed(3)} mot ${st3.kampar[0].blod.toFixed(3)})`, liggande],
      [`efter striden vårdas den med kortast tid kvar först, fast hen står längre bort (${forst === q2.id ? 'ja' : 'nej'})`, forst === q2.id],
    ];
  },
};

SCENARIER.roller = {
  text: 'Steg 9.5.19: tre roller vid larm. Kämpar, hjälpare och gömda väljs ur ett värde av ålder, mod och hälsa när larmet går, och väljs om när något händer (någon skadas eller dör). Vargarnas och rövarnas regler är rader i samma register, och rollen syns i kortet',
  kor: () => {
    const { rollVid, LARMHOT, larmRollNu, skada } = SIM;
    const s = createState(1, START), vuxna = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen);
    const [modig, rädd] = vuxna; modig.pot.mod = 20; rädd.pot.mod = 1;
    const r1 = rollVid(s, modig, 'rovare'), r2 = rollVid(s, rädd, 'rovare');
    const samma = rollVid(s, modig, 'rovare') === r1 && modig.larmRoll?.t === s.now;
    // något händer: den modiga skadas svårt och väljer om
    modig.health = 0.1; skada(s, modig, 'bal', 'sticksar', 0.5, 'blod', 'i en strid');
    const om = rollVid(s, modig, 'rovare');
    const barn = SIM.living(s).find(r => SIM.ageOf(r, s.now) < SIM.ALDER.vaktFran);
    return [
      [`hoten är rader i samma register (${Object.keys(LARMHOT).join(', ')})`, !!LARMHOT.rovare && !!LARMHOT.varg],
      [`den modiga strider och den rädda gömmer sig (${r1}, ${r2})`, r1 === 'kampe' && r2 !== 'kampe'],
      [`rollen står kvar tills något händer, och syns i kortet (${larmRollNu(s, rädd)?.roll ?? 'ingen'})`, samma && !!larmRollNu(s, rädd)],
      [`när den modiga skadas svårt väljs rollen om (${r1} → ${om})`, om !== 'kampe'],
      [`barnen gömmer sig (${barn ? rollVid(s, barn, 'varg') : 'inget barn'})`, !!barn && rollVid(s, barn, 'varg') === 'gomd'],
    ];
  },
};

SCENARIER.undsattning = {
  text: 'Steg 9.5.20 och 12.1.87: undsättningen. De vuxna som inte slåss följer med som hjälpare, håller sig på avstånd från fienderna, lyfter upp den som fallit när ingen fiende står nära, bär hen till väntplatsen och trycker på såret; hjälparna slåss inte, och striden avgörs av kämparna. På kartan går byns hjälpare vid ett larm in i striden mot rövarna, och den som bärs följer bäraren',
  kor: () => {
    const m = (id: number, sida: 0 | 1, x: number, hjalp = false) => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 14, smidighet: 10, skicklighet: 10 }, vapen: 'kniv' as SIM.Vapen, klader: [], fart: 1, x, y: 7, ...(hjalp ? { hjalp: true as const } : {}) });
    const st = SIM.nyStrid({ avsikt: 'skada', w: 32, h: 14, kampar: [m(1, 0, 24), m(2, 0, 18), m(3, 0, 6, true), m(4, 1, 26)] }, 5);
    const [, fallen, h, fiende] = st.kampar;
    fallen.lage = 'nere'; fallen.skador = [{ d: 'bal', k: 'sticksar', g: 0.8, ny: 1 }]; fallen.blod = 0.7;
    let narmast = Infinity, raddad = false;
    for (let i = 0; i < SIM.STRID.maxTid / SIM.STRID.tick && !st.slut; i++) { SIM.stridSteg(st); if (fiende.lage === 'strid') narmast = Math.min(narmast, Math.hypot(h.x - fiende.x, h.y - fiende.y)); if (st.logg.some(r => r.h === 'raddar' && r.a === h.id)) raddad = true; }
    const slogs = st.logg.some(r => (r.h === 'traff' || r.h === 'miss') && r.a === h.id), lyfte = st.logg.some(r => r.h === 'lyfter' && r.a === h.id);
    // på kartan (steg 12.1.87): en rövare slåss med en bybo, en annan bybo ligger och blöder, och en tredje är hjälpare vid larmet
    const s = createState(1, START), [a, b, hp] = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen && SIM.kanGa(p));
    const e = SIM.eldPlats(s), plats = (dx: number) => SIM.freeNear(s, e.x + 0.5 + dx, e.y + 3.5);
    const f = rovarGang(s, 1, plats(-4)), rov = SIM.rovarna(s, f)[0];
    Object.assign(a, plats(-2)); Object.assign(b, plats(0)); Object.assign(hp, plats(9)); // den fallne ligger längre från rövaren än STRID.vardNara men närmare än hallAvst, så att hen måste bäras undan
    const g = SIM.kartStridBorja(s, 'skada', [[a, b], [rov]], 'rövare vid byn', { typ: 'rovare', egen: true, flock: f.id });
    const kb = g.st.kampar.find(k => k.pid === b.id)!;
    kb.lage = 'nere'; kb.skador = [{ d: 'bal', k: 'sticksar', g: 0.8, ny: 1 }];
    hp.task = { act: 'larmhjalp', hot: 'rovare', phase: 'do', tx: hp.x, ty: hp.y, until: s.now + SIM.HOUR, carry: 0, why: 'Rövare är nära' };
    let gickIn = false, bars = false, foljer = true, kartLyft = false, kartRaddad = false, hpSlogs = false;
    for (let i = 0; i < 400 && !g.st.slut && !kartRaddad; i++) {
      SIM.step(s, SIM.nastaSteg(s));
      const kh = g.st.kampar.find(k => k.pid === hp.id);
      if (kh?.hjalp) gickIn = true;
      if (kh?.bar === kb.id) { bars = true; if (Math.hypot(b.x - hp.x, b.y - hp.y) > 0.01) foljer = false; }
      if (kh && g.st.logg.some(r => r.h === 'lyfter' && r.a === kh.id)) kartLyft = true;
      if (kh && g.st.logg.some(r => r.h === 'raddar' && r.a === kh.id)) kartRaddad = true;
      if (kh && g.st.logg.some(r => (r.h === 'traff' || r.h === 'miss') && r.a === kh.id)) hpSlogs = true;
    }
    return [
      [`hjälparen lyfter upp den fallne (${lyfte ? 'ja' : 'nej'}), bär hen undan och trycker på såret (${raddad ? 'ja' : 'nej'})`, lyfte && raddad],
      [`hjälparen slåss inte (${slogs ? 'slogs' : 'slogs inte'})`, !slogs],
      [`striden avgörs av kämparna, inte hjälparen (${st.slut ? 'avgjord' : 'pågår'})`, !!st.slut],
      [`på kartan går hjälparen vid larmet in i striden som hjälpare (${gickIn ? 'ja' : 'nej'})`, gickIn],
      [`hen lyfter upp den fallne (${kartLyft ? 'ja' : 'nej'}), som följer bäraren (${bars ? (foljer ? 'följer' : 'följer inte') : 'bars aldrig'}), och trycker på såret vid väntplatsen (${kartRaddad ? 'ja' : 'nej'})`, kartLyft && bars && foljer && kartRaddad],
      [`hjälparen slåss inte på kartan (${hpSlogs ? 'slogs' : 'slogs inte'})`, !hpSlogs],
    ];
  },
};

SCENARIER.pilisaret = {
  text: 'Steg 9.5.21: vapnet i såret. En pil eller ett kastspjut sitter kvar, pluggar såret så att det blöder mindre och hindrar delen, och dras ut som en behandling som får såret att blöda mer en stund',
  kor: () => {
    const { blodning, delFel, halsaSteg, HALSA, VAPEN } = SIM;
    const s = createState(1, START), [g, q] = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen);
    const pil = !!VAPEN.bage.kast.fastnar;
    q.skador = [{ d: 'armV', k: 'sticksar', g: 0.5, b: 1 }];
    const utan = blodning(q), felUtan = delFel(q, 'armV');
    q.skador[0].fast = 1;
    const med = blodning(q), felMed = delFel(q, 'armV');
    vardPa(s, g, q);
    const w = q.skador![0], drogs = !w.fast && w.drog !== undefined;
    w.b = 1; w.f = undefined; const efter = blodning(q);
    s.now += (HALSA.draTim + 0.1) * SIM.HOUR; halsaSteg(s, q, 1); const sen = blodning(q);
    // en pil som träffar sticker (kastets eget slag, steg 12.1.58): ett sticksår, och pilen kan sitta kvar
    const m = (id: number, sida: 0 | 1, vapen: SIM.Vapen, x: number) => ({ id, namn: `K${id}`, sida, st: { styrka: 12, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 16 }, vapen, klader: [], fart: 1, x, y: 7 });
    let traffar = 0, stick = 0, fastnat = 0;
    for (let f = 0; f < 300; f++) {
      const st = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: [m(1, 0, 'bage', 4), m(2, 1, 'hand', 8)] }, f), [a, b] = st.kampar;
      SIM.kasta(st, a, b);
      if (b.skador.length) { traffar++; if (b.skador.every(x => x.k === 'sticksar' || x.k === 'skarsar')) stick++; if (b.skador.some(x => x.fast)) fastnat++; } // ett grunt stick är ett skärsår (SLAGEN)
    }
    return [
      [`en pil som träffar ger ett stick, inget blåmärke, och kan sitta kvar (${traffar} träffar, ${stick} stick- eller skärsår, ${fastnat} fastnade)`, traffar > 0 && stick === traffar && fastnat > 0],
      [`pilen sitter kvar i såret som kastspjutet (${pil ? 'ja' : 'nej'})`, pil],
      [`vapnet pluggar såret (${med.toFixed(3)} mot ${utan.toFixed(3)} i timmen) och hindrar delen (${felMed.toFixed(2)} mot ${felUtan.toFixed(2)})`, med < utan && felMed > felUtan],
      [`vårdaren drar ut det (${drogs ? 'ja' : 'nej'}), och såret blöder mer en stund (${efter.toFixed(3)}) och sedan som vanligt (${sen.toFixed(3)})`, drogs && efter > utan * 0.99 && sen < efter],
    ];
  },
};

SCENARIER.olyckshugg = {
  text: 'Steg 9.5.22: olyckshugget. Vid varje hård träff finns en risk av vapnets skärpa, slagets kraft och skyddet på delen: en arm, ett ben, en hand eller en fot huggs av, och huvudet eller bålen dödar direkt. Steg 16.3.367: bättre skydd ger mindre risk, ur plaggens tal i SKYDD: samma slag mot samma del hugger av den oftast utan skydd, mer sällan med skinnrock och minst med brynja',
  kor: () => {
    const { VAPEN, nyStrid, traffa } = SIM;
    const skarpa = VAPEN.yxa.skarpa > VAPEN.kniv.skarpa && VAPEN.kniv.skarpa > VAPEN.hand.skarpa && VAPEN.hand.skarpa === 0;
    const m = (id: number, sida: 0 | 1, vapen: SIM.Vapen) => ({ id, namn: `K${id}`, sida, st: { styrka: 14, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10 }, vapen, klader: [], fart: 1, x: 8 + sida * 2, y: 7 });
    let avArm = 0, dodBal = 0, hand = 0;
    for (let f = 0; f < 400; f++) {
      const st = nyStrid({ avsikt: 'doda', w: 20, h: 14, kampar: [m(1, 0, 'yxa'), m(2, 1, 'hand')] }, f), [a, b] = st.kampar;
      SIM.TRAFFDEL_PROV.del = f % 2 ? 'armV' : 'bal';
      traffa(st, a, b, 1, 'hugg');
      if (b.skador.some(w => w.av && w.d === 'armV')) avArm++;
      if (b.lage === 'dod' && st.logg.some(r => r.h === 'hugg')) dodBal++;
      const st2 = nyStrid({ avsikt: 'doda', w: 20, h: 14, kampar: [m(1, 0, 'hand'), m(2, 1, 'hand')] }, f);
      traffa(st2, st2.kampar[0], st2.kampar[1], 1, 'slag'); if (st2.kampar[1].skador.some(w => w.av)) hand++;
    }
    // samma slag mot armen många gånger, utan skydd, med skinnrock och med brynja (steg 16.3.367). Ett så hårt slag att såret blir lika
    // djupt genom alla tre visar plaggens egen del av risken: den ska följa 1 minus skyddet mot slaget
    const N = 4000, plagg = [[], ['rock_vargskinn'], ['ringbrynja_jarn']];
    const huggna = (skada: number, sl: 'hugg' | 'stick', vapen: SIM.Vapen) => plagg.map(klader => {
      let av = 0; const grader = new Set<number>();
      for (let f = 0; f < N; f++) {
        const st = nyStrid({ avsikt: 'doda', w: 20, h: 14, kampar: [m(1, 0, vapen), { ...m(2, 1, 'hand'), klader }] }, f), [a, b] = st.kampar;
        SIM.TRAFFDEL_PROV.del = 'armV';
        traffa(st, a, b, skada, sl);
        for (const w of b.skador) { grader.add(w.g); if (w.av && w.d === 'armV') av++; }
      }
      return { av, lika: grader.size === 1 && grader.has(1) };
    });
    const vanligt = huggna(1, 'hugg', 'yxa');
    const prov = ([['hugg', 'yxa'], ['stick', 'jarnspjut']] as const).map(([sl, vapen]) => ({ sl, r: huggna(20, sl, vapen), slapper: plagg.map(kl => kl.reduce((x, k) => x * (1 - (SIM.SKYDD[k]?.tar[sl] ?? 0)), 1)) }));
    SIM.TRAFFDEL_PROV.del = undefined;
    const faller = (r: { av: number }[]) => r[0].av > r[1].av && r[1].av > r[2].av;
    const tal = (r: { av: number }[]) => `${r[0].av} utan skydd, ${r[1].av} med skinnrock och ${r[2].av} med brynja av ${N}`;
    return [
      [`samma hugg med yxan mot armen hugger av den oftast utan skydd och minst med brynja (${tal(vanligt)})`, faller(vanligt)],
      ...prov.map(({ sl, r, slapper }): [string, boolean] => [`också när såret blir lika djupt följer risken plaggets skydd mot slaget ${sl} (${tal(r)}; plaggen släpper igenom ${slapper.map(x => x.toFixed(2)).join(', ')})`,
        r.every(x => x.lika) && faller(r) && r.every((x, i) => Math.abs(x.av / r[0].av - slapper[i]) < 0.12)]),
      [`vapnen har en skärpa (yxa ${VAPEN.yxa.skarpa}, kniv ${VAPEN.kniv.skarpa}, händerna ${VAPEN.hand.skarpa})`, skarpa],
      [`en hård träff med yxan hugger ibland av armen (${avArm} av 200) och dödar ibland i bålen (${dodBal} av 200)`, avArm > 0 && dodBal > 0 && avArm < 200],
      [`händerna hugger aldrig av något (${hand} av 400)`, hand === 0],
    ];
  },
};

SCENARIER.infektion = {
  text: 'Steg 9.5.24: infektionens risk och stadier. Risken beror på sårslaget, smutsen, förbandet och rengöringen, och en infektion går genom rodnad och feber till kallbrand på ungefär tre dygn, med tecknen i kortet, bilden och notiserna',
  kor: () => {
    const { SKADOR, HALSA, infStadium, halsaSteg, skadeLista } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    const risk = (SKADOR.bett.inf ?? 1) > (SKADOR.skarsar.inf ?? 1);
    // stadierna: ett infekterat sår utan vård
    p.skador = [{ d: 'armV', k: 'skarsar', g: 0.3, b: 0, inf: 0.01 }];
    const steg: number[] = [], ord: string[] = [];
    let tim = 0;
    while ((p.skador?.[0]?.inf ?? 1) < HALSA.kallbrand && tim < 200) { s.now += SIM.HOUR; halsaSteg(s, p, 3600); tim++; const st = p.skador?.[0] ? infStadium(p.skador[0]) : 0; if (!steg.includes(st)) { steg.push(st); ord.push(skadeLista(p, s.now)[0]?.gar ?? ''); } }
    const notis = (s.notiser?.lista ?? []).some(n => n.id === 'infektion');
    return [
      [`ett bett infekteras lättare än ett skärsår (${SKADOR.bett.inf} mot ${SKADOR.skarsar.inf})`, risk],
      [`infektionen går genom rodnad och feber till kallbrand (${steg.join(' → ')}) på ${tim} timmar`, steg.join() === '1,2,3' && tim > 24 && tim < 72],
      [`kortet säger stadiet (${ord.join('; ')}) och en notis kommer (${notis ? 'ja' : 'nej'})`, ord.some(o => o.includes('feber')) && notis],
    ];
  },
};

SCENARIER.infbalans = {
  text: 'Steg 9.5.26: infektionens balans. Ett ovårdat bett eller sticksår infekteras i ungefär hälften av fallen, ett skärsår med en remsa nästan aldrig, och den som sköljer och vilar klarar sig nästan alltid (spelets hälsa på 200 likadana färska sår, tills de läkt, levrat sig eller blivit infekterade)',
  kor: () => {
    const { halsaSteg } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    // andelen av 200 likadana sår som infekteras innan de läkt, timme för timme i spelets egen hälsa
    const andel = (k: 'bett' | 'sticksar' | 'skarsar', f?: 2, skoljt = false) => {
      let inf = 0;
      for (let i = 0; i < 200; i++) {
        p.skador = [{ d: 'armV', k, g: 0.5, b: 1, ...(f ? { f, fT: s.now } : {}), ...(skoljt ? { ren: s.now + 1000 * SIM.HOUR } : {}) }];
        for (let h = 0; h < 200 && p.skador?.length && p.skador[0].inf === undefined; h++) { p.hunger = 1; p.task = undefined; halsaSteg(s, p, 3600); }
        if (p.skador?.[0]?.inf !== undefined) inf++;
      }
      p.skador = undefined;
      return inf / 200;
    };
    const bett = andel('bett'), stick = andel('sticksar'), remsa = andel('skarsar', 2), skoljt = andel('bett', 2, true);
    const pr = (x: number) => `${Math.round(x * 100)} %`;
    return [
      [`ett ovårdat bett infekteras i ${pr(bett)} och ett sticksår i ${pr(stick)} av fallen (ungefär hälften)`, bett > 0.3 && bett < 0.7 && stick > 0.3 && stick < 0.7],
      [`ett skärsår med en remsa infekteras nästan aldrig (${pr(remsa)})`, remsa < 0.05],
      [`ett sköljt bett med remsa infekteras sällan (${pr(skoljt)})`, skoljt < 0.05],
    ];
  },
};

// att sätta benet och spjälan (steg 9.5.28)
function sattaBenet(): [string, boolean][] {
  const { kanGa, handighet, addTool, setAmount, HALSA } = SIM;
  const s = createState(1, START), [g, q] = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen);
  const vard = () => vardPa(s, g, q);
  setAmount(s, 'grenar', 10); setAmount(s, 'remsa', 4);
  g.skill.lakekonst = HALSA.lakeRisk; // den skickliga: det går aldrig fel (steg 15.1.110)
  q.skador = [{ d: 'benV', k: 'benbrott', g: 0.6, b: 0, t0: s.now }]; vard();
  const satt = !!q.skador[0].satt && !!q.skador[0].spala;
  const utanKrycka = kanGa(q);
  addTool(s, 'krycka', g).agare = 0; vard();
  const medKrycka = kanGa(q);
  let fel = 0;
  for (let i = 0; i < 40; i++) { g.skill.lakekonst = 0; q.skador = [{ d: 'benH', k: 'benbrott', g: 0.4, b: 0, t0: s.now }]; vard(); if (q.skador[0].snett) fel++; }
  const h0 = handighet(q); q.skador = [{ d: 'armV', k: 'benbrott', g: 0.2, b: 0, t0: s.now, satt: 1 }]; const h1 = handighet(q); q.skador[0].spala = 1; const h2 = handighet(q);
  return [
    [`benet sätts och spjälas inom tiden av den som kan Läkekonst (${satt ? 'ja' : 'nej'})`, satt],
    [`utan Läkekonst går det ibland fel och benet läker snett (${fel} av 40)`, fel > 4 && fel < 36],
    [`med ett brutet ben kan hen inte gå (${utanKrycka ? 'går' : 'kan inte'}), men med kryckan (${medKrycka ? 'går' : 'kan inte'})`, !utanKrycka && medKrycka],
    [`den spjälade armen halverar händigheten (${h0.toFixed(2)}, ${h1.toFixed(2)} → ${h2.toFixed(2)})`, Math.abs(h2 - h1 * HALSA.spalaHand) < 1e-9],
  ];
}

SCENARIER.spjala = {
  text: 'Steg B.36: spjälan. Ett satt brott med spjäla läker på den vanliga tiden utan men och gör hälften så ont; utan spjäla glider det när delen används, läker snett på dubbla tiden och kan ge men. Den som vilar glider inte, spjälan läggs bara på ett satt brott, och kortet och figuren visar den',
  kor: () => {
    const { halsaSteg, HALSA, VARD, sarSmarta } = SIM, s = createState(1, START);
    const p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen && SIM.ageOf(r, s.now) < SIM.ALDER.gammal)!, g = SIM.living(s).find(r => r !== p)!;
    const brott = (mer: object) => ({ d: 'benV' as const, k: 'benbrott' as const, g: 0.3, g0: 0.7, b: 0, t0: s.now, ...mer });
    // läk brottet med eller utan spjäla medan hen går: glider det, hur lång tid och blir det men?
    const prova = (mer: object, gar: boolean, i: number) => { const c = SIM.cloneState(s); const q = c.people.find(r => r.id === p.id)!; for (let j = 0; j < i * 7; j++) SIM.rnd(c, 'halsa', q); q.skador = [brott(mer)]; q.men = undefined;
      let t = 0, gled = false;
      for (; (q.skador as unknown[] | undefined)?.length && t < 200; t++) { q.task = gar ? { act: 'samla', phase: 'go' } as never : { act: 'vila', phase: 'do' } as never; c.now += SIM.HOUR; halsaSteg(c, q, 3600); if ((q.skador as SIM.Skada[] | undefined)?.[0]?.gled) gled = true; }
      return { t, gled, men: !!(q.men as unknown[] | undefined)?.length }; };
    const N = 30, kor = (mer: object, gar: boolean) => Array.from({ length: N }, (_, i) => prova(mer, gar, i + 1));
    const med = kor({ satt: 1, spala: 1 }, true), utan = kor({ satt: 1 }, true), vilar = kor({ satt: 1 }, false), n = (r: { gled: boolean; men: boolean }[], k: 'gled' | 'men') => r.filter(x => x[k]).length;
    const snitt = (r: { t: number }[]) => r.reduce((a, x) => a + x.t, 0) / r.length;
    p.skador = [brott({ satt: 1 })]; const w = p.skador[0], ont = sarSmarta(w), far = VARD.spala.krav(s, p, w, g); w.spala = 1; const ont2 = sarSmarta(w);
    return [
      [`med spjäla glider det aldrig och läker utan men (${n(med, 'gled')} gled, ${n(med, 'men')} men av ${N})`, n(med, 'gled') === 0 && n(med, 'men') === 0],
      [`utan spjäla glider det för den som går (${n(utan, 'gled')} av ${N}) och kan ge men (${n(utan, 'men')})`, n(utan, 'gled') > N / 3 && n(utan, 'men') > 0],
      [`den som vilar glider inte (${n(vilar, 'gled')})`, n(vilar, 'gled') === 0],
      [`det som gled läker långsammare (${snitt(utan).toFixed(0)} mot ${snitt(med).toFixed(0)} timmar)`, snitt(utan) > snitt(med) * 1.2],
      [`spjälan halverar smärtan (${ont.toFixed(2)} → ${ont2.toFixed(2)})`, Math.abs(ont2 - ont * HALSA.spalaOnt) < 1e-9],
      ['spjälan läggs på ett satt brott och inte på ett osatt', far && !VARD.spala.krav(s, p, brott({}), g)],
      ['kortet säger att brottet är spjälat', SIM.skadeLista(p, s.now)[0].gjort.includes('spjälat')],
    ];
  },
};
SCENARIER.benbrott = {
  text: 'Steg 9.5.27: benbrottets två slag och läkningen. Ett brott är slutet eller öppet (ett stort sår dessutom), revben och skalle vilas bara, ett brott som inte sätts i tid läker snett på dubbla tiden och kan ge ett bestående men, och barn läker fortare och gamla långsammare. Att sätta benet och spjälan (steg 9.5.28): benet sätts inom tiden, det går fel utan Läkekonst, kryckan låter hen gå och den spjälade armen halverar händigheten',
  kor: () => {
    const { skada, halsaSteg, HALSA, BARA_VILA } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen && SIM.ageOf(r, s.now) < SIM.ALDER.gammal)!;
    let oppna = 0;
    for (let i = 0; i < 200; i++) { p.skador = undefined; skada(s, p, 'benV', 'benbrott', 0.6, 'olycka', ''); if (p.skador!.some(w => w.oppet) && p.skador!.some(w => w.k === 'skarsar')) oppna++; }
    const lak = (alder: number, snett: boolean) => { const c = SIM.cloneState(s), q = c.people.find(r => r.id === p.id)!; q.born = c.now - alder * SIM.DAY; q.skador = [{ d: 'benV', k: 'benbrott', g: 0.6, b: 0, t0: c.now, ...(snett ? { snett: 1 } : { satt: 1 }) }]; halsaSteg(c, q, 24 * 3600); return 0.6 - (q.skador?.[0]?.g ?? 0); };
    const vuxen = lak(30, false), snett = lak(30, true), barn = lak(8, false), gammal = lak(70, false);
    // ett brott som väntat en timme längre än tiden att sätta det, och ett som väntat en timme kortare
    const vantat = (tim: number) => { const c = SIM.cloneState(s), q = c.people.find(r => r.id === p.id)!; q.skador = [{ d: 'benV', k: 'benbrott', g: 0.6, b: 0, t0: c.now - tim * SIM.HOUR }]; halsaSteg(c, q, 60); return !!q.skador.find(w => w.k === 'benbrott')?.snett; };
    const sent = vantat(HALSA.sattTim + 1), itid = vantat(HALSA.sattTim - 1);
    return [
      [`ett benbrott är ibland öppet med ett stort sår (${oppna} av 200)`, oppna > 20 && oppna < 100],
      [`revbenen och skallen vilas bara (${[...BARA_VILA].join(', ')})`, BARA_VILA.has('bal') && BARA_VILA.has('huvud')],
      [`ett snett brott läker hälften så fort (${snett.toFixed(3)} mot ${vuxen.toFixed(3)} på ett dygn)`, Math.abs(snett - vuxen / 2) < 0.01],
      [`barn läker fortare och gamla långsammare (${barn.toFixed(3)}, ${vuxen.toFixed(3)}, ${gammal.toFixed(3)})`, barn > vuxen && vuxen > gammal],
      [`ett brott som inte sätts inom ${HALSA.sattTim} timmar läker snett (${sent ? 'snett' : 'rakt'}), inom tiden inte än (${itid ? 'snett' : 'rakt'})`, sent && !itid],
      ...sattaBenet(),
    ];
  },
};

SCENARIER.forlossning = {
  text: 'Steg 9.5.29: förlossningen. Födseln tar tid: modern lägger sig, förloppet dras ur registret FORLOPP, den som väljer att hjälpa kommer (en rad i vårdregistret, steg 12.1.82), och hjälparens vård (Läkekonst, egna barn, rena händer, värme, kokt vatten och remsor) sänker riskerna; hjälparen övar Läkekonst av det (steg 16.3.252); modern, familjen och hjälparen minns den som en lycklig, en svår eller sorgen efter barnet (steg 16.3.253); texten om förloppet står i notisen',
  kor: () => {
    const { borjaForlossning, birth, forlossRisk, vardKvalitet, FORLOPP, FORLOPP_LIST } = SIM;
    const s = createState(1, START), m = SIM.living(s).find(r => r.sex === 'k' && SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    const g = SIM.living(s).find(r => r !== m && SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    m.pregnantSince = s.now - 400 * SIM.DAY; m.pregnantBy = m.partner;
    g.x = m.x + 2; g.y = m.y;
    for (const r of SIM.living(s)) if (r !== m && r !== g) { r.x = 5; r.y = 5; } // bara g är nära nog att höra
    borjaForlossning(s, m);
    const foder = m.task?.act === 'foder' && !!m.foder, tvingad = SIM.living(s).some(r => r.task?.act === 'forlossa');
    // hjälpen är en rad i vårdregistret som valet väger (steg 12.1.82): g väljer att gå dit, och stannar när hen kommer fram
    const val = SIM.vardVal(s, g, false);
    g.x = m.x + 1; g.y = m.y; g.task = { act: 'varda', phase: 'do', tx: m.x, ty: m.y, until: s.now, carry: 0, ref: m.id, why: '' };
    SIM.vardKlar(s, g, g.task);
    const hjalper = g.task?.act === 'forlossa' && m.foder?.hjalp === g.id && g.task.until === m.foder.till;
    const summa = FORLOPP_LIST.reduce((a, k) => a + FORLOPP[k].p, 0);
    // vården sänker riskerna
    const utan = (() => { const c = SIM.cloneState(s), mm = c.people.find(r => r.id === m.id)!; mm.foder = { f: 'fel', till: c.now }; return forlossRisk(c, mm).mor; })();
    const med = (() => { const c = SIM.cloneState(s), mm = c.people.find(r => r.id === m.id)!, gg = c.people.find(r => r.id === g.id)!; gg.skill.lakekonst = 8; mm.foder = { f: 'fel', till: c.now, hjalp: gg.id }; return forlossRisk(c, mm).mor; })();
    // hjälparens Läkekonst (steg 16.3.252): samma läge i spelets egna slag tills barnet kommit, med hjälparen kvar och med en som gått därifrån
    const ovning = (kvar: boolean) => {
      const c = SIM.cloneState(s), mm = c.people.find(r => r.id === m.id)!, gg = c.people.find(r => r.id === g.id)!, lak = gg.skill.lakekonst, liv = gg.liv?.vardat ?? 0, ant = gg.gjort?.n.vardat ?? 0;
      if (!kvar) gg.task = undefined;
      mm.foder!.till = c.now + SIM.MIN / 10; if (kvar) gg.task!.until = mm.foder!.till;
      const till = mm.foder!.till, vantat = { skill: { ...gg.skill }, upp: gg.upp } as SIM.Person; SIM.ovning(vantat, 'lakekonst', SIM.HALSA.lakeOvning);
      if (!kvar) for (const r of SIM.living(c)) if (r !== mm) r.task = { act: 'sova', phase: 'do', tx: r.x, ty: r.y, until: till + SIM.HOUR, carry: 0, why: '' };
      korTills(c, () => !mm.foder, 600);
      return { fodd: !mm.foder, vaxt: gg.skill.lakekonst - lak, vantat: vantat.skill.lakekonst - lak, liv: (gg.liv?.vardat ?? 0) - liv, ant: (gg.gjort?.n.vardat ?? 0) - ant };
    };
    const ovKvar = ovning(true), ovGatt = ovning(false);
    const fore = s.people.length;
    s.now = m.foder!.till; birth(s, m);
    const fodd = s.people.length > fore || (s.stat?.dodfodda ?? 0) > 0;
    // hur länge var och ett av förloppen tar i spelets egna slag (steg 16.3.250): samma mor i samma by, tills förloppet dras
    const tider = Object.fromEntries(FORLOPP_LIST.map(k => {
      const c = createState(1, START), mm = c.people.find(r => r.id === m.id)!;
      for (let i = 0; i < 5000 && mm.foder?.f !== k; i++) { mm.pregnantSince = c.now - 400 * SIM.DAY; mm.pregnantBy = mm.partner; borjaForlossning(c, mm); }
      return [k, mm.foder?.f === k ? korTills(c, () => !mm.foder, 3600) / 60 : Infinity];
    }));
    const slag = SIM.KLOCKA.slag / 60 + 1e-9;
    // samma mor föder i samma by med full vård, med var sin dragning (steg 16.3.251): hur många barn lever, och får något av dem texten om ett dött barn
    const DRAG = 60, by0 = createState(1, START), medFullVard = (f: string) => {
      let levande = 0, felText = 0, vard = 1;
      for (let i = 0; i < DRAG; i++) {
        const c = SIM.cloneState(by0), mm = c.people.find(r => r.id === m.id)!, gg = c.people.find(r => r.id === g.id)!;
        for (let j = 0; j < i; j++) SIM.rnd(c, 'halsa', mm);
        mm.pregnantSince = c.now - 400 * SIM.DAY; mm.pregnantBy = mm.partner; gg.skill.lakekonst = 20;
        mm.foder = { f, till: c.now, hjalp: gg.id }; vard = Math.min(vard, vardKvalitet(c, gg, mm));
        const innan = new Set(c.people.map(r => r.id)); birth(c, mm);
        const barn = c.people.filter(r => !innan.has(r.id));
        if (barn.length) { levande++; if (c.log.some(l => l.ids.includes(barn[0].id) && l.text.includes(FORLOPP.dodfott.text))) felText++; }
      }
      return { levande, felText, vard };
    };
    const dod = medFullVard('dodfott'), lagFel = medFullVard('fel');
    // upplevelsen efteråt (steg 16.3.253): samma mor och hjälpare, med fadern och ett äldre syskon i familjen och en granne som inte var med, i var
    // sitt förlopp. Allt fastnar, och bara barnets egen risk står kvar (ett dödfött barn dör, de andra lever), så att det är förloppet som prövas
    const minnen = (f: string, morRisk = 0) => medTal(SIM.UPPLEVELSER, 'chans', 3, () => medTal(FORLOPP, 'mor', morRisk, () => medTal(FORLOPP, 'barn', v => v < 1 ? 0 : v, () => {
      const c = createState(1, START), mm = c.people.find(r => r.id === m.id)!, gg = c.people.find(r => r.id === g.id)!;
      const far = nyInvanare(c, 'm', 30), sys = nyInvanare(c, 'k', 8), granne = nyInvanare(c, 'k', 30); sys.mother = mm.id; sys.father = far.id;
      mm.pregnantSince = c.now - 400 * SIM.DAY; mm.pregnantBy = far.id; mm.foder = { f, till: c.now, hjalp: gg.id };
      gg.x = mm.x + 1; gg.y = mm.y; gg.task = { act: 'forlossa', phase: 'do', tx: gg.x, ty: gg.y, until: c.now, carry: 0, ref: mm.id, why: '' };
      for (const r of c.people) r.upp = [];
      birth(c, mm);
      const av = (r: SIM.Person) => (r.upp ?? []).filter(u => ['barnFott', 'svarForlossning', 'dodfott'].includes(u.k));
      return { alla: [mm, far, sys, gg, granne].map(r => av(r).map(u => u.k).join('+') || '-'), text: [mm, far, sys, gg].map(r => av(r).map(SIM.upplevelseText).join('; ')).join(' / '), smasyskon: !!sys.upp?.some(u => u.k === 'syskonFodd'), lever: SIM.alive(mm) };
    })));
    const mGott = minnen('vanlig'), mDod = minnen('dodfott'), mSvar = ['lang', 'fel', 'blodning', 'tvillingar'].map(k => minnen(k)), mMor = minnen('vanlig', 100);
    const alla = (r: { alla: string[] }, k: string) => r.alla.join() === [k, k, k, k, '-'].join(); // modern, fadern, syskonet, hjälparen och grannen
    return [
      [`efter ett dödfött barn har modern, familjen och hjälparen sorgens upplevelse, inte grannen (${mDod.alla.join(', ')}: ${mDod.text})`, alla(mDod, 'dodfott')],
      [`föräldrarna sörjde sitt barn, och de andra moderns (${mDod.text})`, mDod.text.split(' / ').map(t => t.startsWith('Sörjde sitt barn,')).join() === 'true,true,false,false'],
      [`efter en lång förlossning, ett barn som låg fel, en blödning och tvillingar har de den svåra (${mSvar.map(r => r.alla.join(', ')).join('; ')}: ${mSvar.map(r => r.text).join('; ')})`, mSvar.every(r => alla(r, 'svarForlossning'))],
      [`efter en vanlig har modern, familjen, också syskonet på 8 år, och hjälparen den lyckliga (${mGott.alla.join(', ')}: ${mGott.text}), och syskonet minns att det fick ett småsyskon`, alla(mGott, 'barnFott') && mGott.smasyskon],
      [`dör modern av en förlossning som såg vanlig ut minns de andra den som svår (${mMor.alla.slice(1).join(', ')})`, !mMor.lever && mMor.alla.slice(1).join() === 'svarForlossning,svarForlossning,svarForlossning,-'],
      [`med full vård (${dod.vard.toFixed(2)}) föds barnet i förloppet dödfött aldrig levande (${dod.levande} av ${DRAG}), och inget levande barn får texten om ett dött barn (${dod.felText + lagFel.felText})`, dod.vard === 1 && dod.levande === 0 && dod.felText + lagFel.felText === 0],
      [`samma vård räddar fortfarande de flesta barn som ligger fel (${lagFel.levande} av ${DRAG})`, lagFel.levande > DRAG * (1 - FORLOPP.fel.barn)],
      [`förloppen är rader med sannolikheter som blir 1 (${FORLOPP_LIST.join(', ')})`, Math.abs(summa - 1) < 1e-9],
      [`modern lägger sig och föder (${foder ? 'ja' : 'nej'}), och ingen tvingas dit (${tvingad ? 'nej' : 'ja'})`, foder && !tvingad],
      [`den som är nära väljer att hjälpa (${val?.why ?? 'inget val'}) och stannar tills barnet kommit (${hjalper ? 'ja' : 'nej'})`, val?.ref === m.id && hjalper],
      [`en skicklig hjälpare sänker risken för modern när barnet ligger fel (${(utan * 100).toFixed(1)} % → ${(med * 100).toFixed(1)} %, vården ${vardKvalitet(s, g, m).toFixed(2)})`, med < utan],
      [`när tiden gått föds barnet (${fodd ? 'ja' : 'nej'})`, fodd && !m.foder],
      [`hjälparens Läkekonst har vuxit när barnet kommit, lika mycket som vid annan vård (+${ovKvar.vaxt.toFixed(3)} av ${ovKvar.vantat.toFixed(3)}), och det räknas som ett vårdtillfälle (${ovKvar.ant}, i livet ${ovKvar.liv})`, ovKvar.fodd && ovKvar.vaxt > 0 && Math.abs(ovKvar.vaxt - ovKvar.vantat) < 1e-9 && ovKvar.ant === 1 && ovKvar.liv === 1],
      [`den som gått därifrån före födseln övar inget (+${ovGatt.vaxt.toFixed(3)}, ${ovGatt.ant})`, ovGatt.fodd && ovGatt.vaxt === 0 && ovGatt.ant === 0],
      [`en vanlig förlossning är klar efter 2 minuter (${tider.vanlig.toFixed(2)})`, Math.abs(tider.vanlig - 2) <= slag],
      [`ingen förlossning tar mer än 5 minuter, och en lång tar längre än en vanlig (${FORLOPP_LIST.map(k => `${k} ${tider[k].toFixed(2)}`).join(', ')})`, Math.max(...Object.values(tider)) <= 5 + slag && tider.lang > tider.vanlig],
    ];
  },
};

SCENARIER.vardlag = {
  text: 'Steg 9.5.30: lagen om rätten till vård. Straffet Ingen vård (en rad i straffen) gör att ingen vårdar den straffade så länge det varar, och en hård by ger den som inte kan arbeta mindre mat när maten är knapp',
  kor: () => {
    const { vardVal, vardRatt, skada, STRAFF_REG, STR, MAT, KROPP, VARDRATT, mindreMat } = SIM;
    const s = createState(1, START), [g, q] = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen);
    for (const r of SIM.living(s)) if (r !== g && r !== q) { r.x = 5; r.y = 5; }
    q.x = g.x + 3; q.y = g.y;
    skada(s, q, 'bal', 'sticksar', 0.5, 'blod', 'i en strid');
    const fore = vardVal(s, g, false)?.ref === q.id;
    q.utanVard = s.now + STR.vardDygn * SIM.DAY;
    const efter = vardVal(s, g, false)?.ref !== q.id && vardRatt(s, g, q) === 0;
    s.now = q.utanVard + 1;
    const igen = vardVal(s, g, false)?.ref === q.id;
    // den som inte kan arbeta i en hård by med knapp mat
    const h = SIM.createState(2, START), p = SIM.living(h).find(r => SIM.ageOf(r, h.now) >= SIM.ALDER.vuxen)!;
    h.seder.v.arbete = 1; p.saknas = ['benV', 'benH']; p.hunger = KROPP.hungrig * (VARDRATT.snal + 1) / 2;
    const knapp = mindreMat(h, p, () => 1), gott = mindreMat(h, p, () => 10);
    setMat(h, {});
    const vantar = SIM.foodDays(h) < VARDRATT.knapp && !MAT.behover(h, p);
    h.seder.v.arbete = 0; h.seder.v.gemenskap = 0;
    const mild = !mindreMat(h, p, () => 1);
    return [
      [`straffet Ingen vård finns bland straffen (${STRAFF_REG.map(r => r.namn).join(', ')})`, STRAFF_REG.some(r => r.namn === 'Ingen vård')],
      [`den skadade vårdas (${fore ? 'ja' : 'nej'}), inte medan straffet varar (${efter ? 'ja' : 'nej'}), och igen efteråt (${igen ? 'ja' : 'nej'})`, fore && efter && igen],
      [`i en hård by äter den som inte kan gå mindre när maten är knapp (${knapp ? 'ja' : 'nej'}), inte när maten räcker (${gott ? 'nej' : 'ja'})`, knapp && !gott],
      [`hen väntar med att äta tills hen är hungrigare (${vantar ? 'ja' : 'nej'}), och en mild by gör inte så (${mild ? 'ja' : 'nej'})`, vantar && mild],
    ];
  },
};

SCENARIER.halsonotiser = {
  text: 'Steg 9.5.31: notiserna om hälsan. Registret HALSOTECKEN jämför kroppen varje timme: en notis när blodet sjunker ett steg, ett sår blöder igen, någon svimmar, en infektion börjar, ett ben bryts eller läker snett och en del förloras, med vem, vad och vad som behövs; och när faran är över (blödningen stoppad, infektionen borta, benet satt)',
  kor: () => {
    const { halsoNotiser, skada, HALSA, NOTISER, HALSOTECKEN, HALSOTECKEN_LIST } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    const har = (id: string) => (s.notiser?.lista ?? []).find(n => n.id === id)?.rader.join(' ') ?? '';
    halsoNotiser(s);
    skada(s, p, 'bal', 'sticksar', 0.6, 'blod', 'i en strid');
    p.blod = (HALSA.slass + HALSA.kryp) / 2; halsoNotiser(s);
    const steg = har('blodsteg');
    const w = p.skador!.find(x => x.k === 'sticksar')!;
    w.b = 0; halsoNotiser(s); const stopp = har('blodstopp');
    w.b = 1; halsoNotiser(s); const igen = har('blodigen');
    p.svimmat = true; halsoNotiser(s); const svim = har('svimmat');
    w.inf = 0.1; halsoNotiser(s); const inf = har('infborjar');
    w.inf = undefined; halsoNotiser(s); const borta = har('infborta');
    skada(s, p, 'benV', 'benbrott', 0.6, 'blod', 'när hen föll'); halsoNotiser(s); const brott = har('benbrott');
    p.skador!.find(x => x.k === 'benbrott')!.satt = 1; halsoNotiser(s); const satt = har('bensatt');
    (p.saknas ??= []).push('handV'); halsoNotiser(s); const av = har('avhuggen');
    const rader = HALSOTECKEN_LIST.every(k => NOTISER[HALSOTECKEN[k].notis]);
    return [
      [`varje tecken har en rad i NOTISER (${HALSOTECKEN_LIST.join(', ')})`, rader],
      [`blodet sjunker ett steg, med vad som behövs ("${steg}")`, steg.includes(p.name) && steg.includes('Det som behövs')],
      [`blödningen stoppas ("${stopp}") och börjar igen ("${igen}")`, !!stopp && !!igen],
      [`hen svimmar ("${svim}")`, !!svim],
      [`en infektion börjar ("${inf}") och går över ("${borta}")`, !!inf && !!borta],
      [`ett ben bryts ("${brott}") och sätts ("${satt}")`, !!brott && !!satt],
      [`en del förloras ("${av}")`, !!av],
    ];
  },
};

SCENARIER.matgrupper = {
  text: 'Steg 9.6.1: ingrediensgrupperna. Varje råvara hör till en eller flera grupper (stärkelse, protein, grönt, sött, smak och fett): all mat som inte är en lagad rätt har en rad i INGREDIENSER, och fet fisk är både protein och fett',
  kor: () => {
    const { FOOD, INGREDIENSER, grupperAv, rattInfo, MATGRUPP_LIST } = SIM;
    const utan = FOOD.filter(k => !rattInfo(k) && !INGREDIENSER[k]);
    const fet = grupperAv('mort');
    return [
      [`all mat utom rätterna har grupper (saknas: ${utan.join(', ') || 'inga'})`, !utan.length],
      [`grupperna är sex (${MATGRUPP_LIST.join(', ')})`, MATGRUPP_LIST.length === 6],
      [`mört är både protein och fett (${fet.join(', ')})`, fet.includes('protein') && fet.includes('fett')],
      [`röllekan är smak (${grupperAv('rolleka').join(', ')})`, grupperAv('rolleka').includes('smak')],
    ];
  },
};

SCENARIER.maltidsniva = {
  text: 'Steg 9.6.2: måltidernas nivåer. Rått, enkel, lagad och fin efter hur många grupper som ingår: det grillade och torkade är enkelt, en rätt ur krukan med två grupper är lagad och med tre, varav en är smak, fin. En lagad måltid höjer humöret lite och en fin mer',
  kor: () => {
    const { maltidsNiva, nivaAvGrupper, MAT, rattId, setAmount } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    const ata = (k: string) => { setMat(s, {}); setAmount(s, k, 4); p.thoughts = []; p.hunger = 0.2; MAT.anvand(s, p); return p.thoughts.find(t => t.text.startsWith('Åt en'))?.v ?? 0; };
    const lagad = ata(rattId('fisk', 'gryta', 'lagad')), fin = ata(rattId('fisk', 'gryta', 'fin')), grill = ata('grillfisk');
    return [
      [`nivåerna: abborre ${maltidsNiva('abborre')}, grillad fisk ${maltidsNiva('grillfisk')}, fiskgryta ${maltidsNiva(rattId('fisk', 'gryta', 'lagad'))}`, maltidsNiva('abborre') === 'ratt' && maltidsNiva('grillfisk') === 'enkel'],
      [`två grupper är lagad, tre med smak fin (${nivaAvGrupper(new Set(['protein', 'starkelse']))}, ${nivaAvGrupper(new Set(['protein', 'starkelse', 'smak']))}, ${nivaAvGrupper(new Set(['protein', 'starkelse', 'fett']))})`, nivaAvGrupper(new Set(['protein', 'starkelse'])) === 'lagad' && nivaAvGrupper(new Set(['protein', 'starkelse', 'smak'])) === 'fin' && nivaAvGrupper(new Set(['protein', 'starkelse', 'fett'])) === 'lagad'],
      [`en lagad måltid höjer humöret (${lagad}), en fin mer (${fin}), det grillade inte (${grill})`, lagad > 0 && fin > lagad && grill === 0],
    ];
  },
};

SCENARIER.kokning = {
  text: 'Steg 9.6.3: tillagningen och rätternas namn. Registret TILLAGNING har grilla och koka; en rätt i lerkrukan får namnet av huvudingrediensen och kategorin med nivån efter (Fiskgryta · Fin). Kocken förbereder rätten några minuter, och sedan sjuder grytan på elden medan kocken gör annat',
  kor: () => {
    const { kokRecept, kokaKlar, stepKok, kanKoka, TILLAGNING, setAmount, addTool, chooseTask, SAKER, amountOf, rattId } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    setMat(s, {}); medVatten(s); // grytan kokas i vatten (steg 16.3.100)
    const ro = 2 + SIM.utsade(s, 'rolleka'); // (röllekan som sparas till sådden används inte i krukan)
    setAmount(s, 'fisk', 4); setAmount(s, 'rotter', 4); setAmount(s, 'rolleka', ro);
    p.tek = { ...(p.tek ?? {}), kruka: 1 }; s.fire.lit = true; p.skill.matlagning = SIM.MATLAG.brannFull; // en skicklig kock bränner inget (steg 9.6.4)
    const kr = addTool(s, 'lerkruka_mellan', p); kr.hos = undefined;
    const r = kokRecept(s, p), namn = r ? SAKER[r.id]!.namn : '';
    const kan = kanKoka(s, p);
    kokaKlar(s, p);
    const pa = !!kr.kok && amountOf(s, 'fisk') === 2 && amountOf(s, 'rotter') === 2 && amountOf(s, 'rolleka') === ro - 1;
    p.task = undefined; p.hunger = 0.9; p.rest = 1; chooseTask(s, p);
    const akt = (p.task as SIM.Person["task"])?.act, annat = akt !== "koka_mat" && !!kr.kok;
    s.fire.lit = false; stepKok(s, 3600); const vantar = !!kr.kok;
    s.fire.lit = true; stepKok(s, (SIM.KATEGORIER.gryta.passiv - 1) * 60); const inteAn = !!kr.kok; // grytan sjuder 10 minuter (steg 12.1.63)
    stepKok(s, 60);
    const klar = !kr.kok && amountOf(s, rattId('fisk', 'gryta', 'fin')) === 4;
    // förrådsmålet räknas i portioner (steg 15.1.204): rätter för ett halvt dygn räcker inte, oavsett ätordningen (mat)
    const halvt = Math.ceil(SIM.matPerDygn(s) / 2), gryta = rattId('fisk', 'gryta', 'fin');
    setAmount(s, gryta, halvt); setAmount(s, 'fisk', 4); setAmount(s, 'rotter', 4); setAmount(s, 'rolleka', ro); p.task = undefined;
    const merHalvt = kanKoka(s, p);
    setAmount(s, gryta, Math.ceil(SIM.matPerDygn(s) * SIM.KOK.dygn) + 1);
    const nogHela = !kanKoka(s, p);
    // rättens namn efter dokumentets ordning (steg 15.1.205): rötter som väger mer än köttet blir ändå en köttgryta
    setMat(s, {}); setAmount(s, 'kott', 2); setAmount(s, 'rotter', 30); setAmount(s, 'rolleka', SIM.utsade(s, 'rolleka'));
    const rk = kokRecept(s, p), rkNamn = rk ? SAKER[rk.id]!.namn : 'inget';
    return [
      [`grilla och koka är rader i TILLAGNING (${Object.keys(TILLAGNING).join(', ')})`, !!TILLAGNING.grilla && !!TILLAGNING.koka],
      [`av fisk, rötter och rölleka blir det ${namn || 'inget'}`, namn === 'Fiskgryta · Fin'],
      [`kocken kan laga maten (${kan ? 'ja' : 'nej'}), och grytan står på elden i krukan med råvarorna (${pa ? 'ja' : 'nej'})`, kan && pa],
      [`kocken gör annat medan grytan sjuder (${akt})`, annat],
      [`grytan är inte klar efter ${SIM.KATEGORIER.gryta.passiv - 1} minuter på elden (${inteAn ? 'står kvar' : 'klar'}) men efter ${SIM.KATEGORIER.gryta.passiv}`, inteAn && !kr.kok],
      [`utan eld kokar den inte (${vantar ? 'står kvar' : 'klar'}), och med eld blir den fyra portioner i förrådet (${klar ? 'ja' : 'nej'})`, vantar && klar],
      [`av rötter och kött blir det ${rkNamn} (huvud ${rk?.huvud}, ${rk?.andra} som den andra)`, rkNamn.startsWith('Köttgryta') && rk?.huvud === 'kott' && rk?.andra === 'rotter'],
      [`med rätter för ett halvt dygn (${halvt} portioner, ätordningen ${SAKER[gryta]?.mat}) lagar byn mer (${merHalvt ? 'ja' : 'nej'}), men inte med ett helt dygns (${nogHela ? 'nej' : 'ja'})`, merHalvt && nogHela],
    ];
  },
};

SCENARIER.kocken = {
  text: 'Steg 9.6.4: kocken. Det som bränns är hela bitar: varje bit bränns eller inte med en chans som sjunker med färdigheten Matlagning, och en skicklig kock ger maten en liten humörhöjning',
  kor: () => {
    const { grilla, setAmount, amountOf, MAT, MATLAG } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    s.fire.lit = true; s.stationer = [...(s.stationer ?? []), { id: 999, k: 'grill', x: 1, y: 1, kvar: 0 } as SIM.Station];
    const prov = (skill: number) => {
      setMat(s, {}); setAmount(s, 'fisk', 40); s.stat = {};
      p.skill.matlagning = skill; vidStack(s, p, 'fisk'); for (let i = 0; i < 10; i++) grilla(s, p, 0.5);
      return { grillat: amountOf(s, 'grillfisk'), brant: s.stat.brant as number ?? 0, kvar: amountOf(s, 'fisk') };
    };
    const ovan = prov(0), skicklig = prov(MATLAG.brannFull);
    p.thoughts = []; p.hunger = 0.2; MAT.anvand(s, p);
    const glad = p.thoughts.find(t => t.text === 'Maten var vällagad')?.v ?? 0;
    const hela = [ovan.grillat, ovan.brant, skicklig.grillat].every(n => Number.isInteger(n));
    return [
      [`den ovane bränner hela bitar (${ovan.grillat} grillade, ${ovan.brant} brända av ${40 - ovan.kvar})`, hela && ovan.brant > 0 && ovan.grillat + ovan.brant === 40 - ovan.kvar],
      [`den skicklige bränner inget (${skicklig.brant} brända, ${skicklig.grillat} grillade)`, skicklig.brant === 0 && skicklig.grillat > 0],
      [`maten från en skicklig kock höjer humöret (${glad})`, glad > 0],
    ];
  },
};

SCENARIER.variation = {
  text: 'Steg 9.6.5: variation. Var och en minns proteinet i de senaste måltiderna, och den som ätit samma protein för många gånger tröttnar och får tanken "Fisk igen", som drar ner humöret lite; den som äter omväxlande gör det inte',
  kor: () => {
    const { MAT, setAmount, VARIATION } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    const ata = (k: string) => { setMat(s, {}); setAmount(s, k, 4); p.hunger = 0.2; MAT.anvand(s, p); };
    p.protMinne = []; p.thoughts = [];
    for (let i = 0; i < VARIATION.trott; i++) ata('grillfisk');
    const igen = p.thoughts.find(t => t.text === 'Fisk igen')?.v ?? 0;
    p.protMinne = []; p.thoughts = [];
    for (let i = 0; i < VARIATION.trott; i++) ata(i % 2 ? 'grillfisk' : 'grillkott');
    const blandat = !p.thoughts.some(t => t.text.endsWith(' igen'));
    return [
      [`den som ätit fisk ${VARIATION.trott} gånger får tanken Fisk igen (${igen})`, igen < 0 && igen > -0.05],
      [`den som äter fisk och kött omväxlande tröttnar inte (${blandat ? 'ja' : 'nej'})`, blandat],
    ];
  },
};

SCENARIER.favorit = {
  text: 'Steg 9.6.6: favoriter och avsky. En fin måltid ger tycke för rättens huvudingrediens och en matförgiftning avsmak för det man åt; en stark smak är en favorit eller en avsky, som bleknar med tiden om den inte förnyas och sprids i samtal till den som står en nära',
  kor: () => {
    const { ratt, smakAv, favoriter, stepRykten, berattaSmak, MAT, setAmount, rattId, RYKTE } = SIM;
    const s = createState(1, START), [p, q] = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen);
    p.smak = {}; q.smak = {};
    for (let i = 0; i < 3000 && smakAv(p, 'm:fisk') > -RYKTE.smakFavorit; i++) { ratt(s, p, { fisk: 1 }, 1); p.sjuk = undefined; }
    const avsky = smakAv(p, 'm:fisk'), fav = favoriter(p).some(f => f.k === 'fisk' && f.v < 0);
    berattaSmak(p, q, 60); const spred = smakAv(q, 'm:fisk');
    for (let h = 0; h < 5 * 24; h++) stepRykten(s, () => 0.5);
    const bleknat = smakAv(p, 'm:fisk');
    setMat(s, {}); setAmount(s, rattId('fisk', 'gryta', 'fin'), 4); q.hunger = 0.2; MAT.anvand(s, q);
    const gott = smakAv(q, 'm:fisk');
    return [
      [`en matförgiftning av rå fisk ger avsky för fisk (${avsky.toFixed(2)}), och den står bland favoriterna och avskyn (${fav ? 'ja' : 'nej'})`, avsky <= -RYKTE.smakFavorit && fav],
      [`avskyn sprids i samtal till en vän (${spred.toFixed(2)})`, spred < 0],
      [`avskyn bleknar på fem dygn (${avsky.toFixed(2)} → ${bleknat.toFixed(2)})`, bleknat > avsky && bleknat < 0 && Math.abs(bleknat) < Math.abs(avsky) * 0.7],
      [`en fin fiskgryta ger vännen tycke för fisken (${spred.toFixed(2)} → ${gott.toFixed(2)})`, gott > spred],
    ];
  },
};

SCENARIER.ratthaller = {
  text: 'Steg 9.6.7: maten håller. En rätts hållbarhet är medelvärdet av ingrediensernas, så torkad råvara gör att rätten håller längre',
  kor: () => {
    const { kokRecept, setAmount, SAKER, hallerMedel } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    medVatten(s); // grytan kokas i vatten (steg 16.3.100)
    const prov = (k: string) => { setMat(s, {}); setAmount(s, k, 4); setAmount(s, 'rotter', 4); const r = kokRecept(s, p); return r ? { namn: SAKER[r.id]!.namn, haller: SAKER[r.id]!.haller!, medel: hallerMedel([[r.huvud, 2], [r.andra, 2]]) } : undefined; };
    const farsk = prov('fisk'), torr = prov('torrfisk');
    return [
      [`av färsk fisk och rötter (medel ${farsk?.medel} dygn) håller ${farsk?.namn} ${farsk?.haller} dygn`, !!farsk && farsk.haller === farsk.medel && farsk.haller < 5],
      [`av torkad fisk och rötter (medel ${torr?.medel} dygn) håller ${torr?.namn} ${torr?.haller} dygn`, !!torr && !!farsk && torr.haller === torr.medel && torr.haller > farsk.haller],
    ];
  },
};

SCENARIER.rokeri = {
  text: 'Steg 9.6.8: rökeriet. En station där kött och fisk röks på ett dygn i stället för torkningens fem, också i regn och på vintern, och rökt mat håller som torkad men smakar lite bättre',
  kor: () => {
    const { torka, kanTorka, setAmount, amountOf, SAKER, ROK, TORK, MAT, STATIONER } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    setMat(s, {});
    setAmount(s, 'fisk', 30);
    s.stationer = [...(s.stationer ?? []), { id: 998, k: 'rokeri', x: 2, y: 2, kvar: 0 } as SIM.Station];
    p.tek = { ...(p.tek ?? {}), rokeri: 1 };
    const kan = kanTorka(s, p, 'rokeri');
    vidStack(s, p, 'fisk'); torka(s, p, 1, 'rokeri'); const uppe = 30 - amountOf(s, 'fisk'); // fiskaren når fisken (steg 11.1.74)
    const rok = SIM.stationerOf(s).find(t => t.k === 'rokeri')!; setAmount(s, 'ved', 20); // elden i rökeriet brinner hela dygnet (steg 10.2.85)
    for (let h = 0; h <= ROK.dygn * 24; h++) { SIM.elda(s, p, rok, 24); s.now += SIM.HOUR; SIM.stepStationsEld(s, 3600); }
    torka(s, p, 1, 'rokeri');
    const rokt = amountOf(s, 'rokfisk');
    setMat(s, {}); setAmount(s, 'rokfisk', 4); p.thoughts = []; p.hunger = 0.2; MAT.anvand(s, p);
    const gott = p.thoughts.some(t => t.text === 'Åt rökt mat');
    return [
      [`byn kan röka (${kan ? 'ja' : 'nej'}), och fisken hängs upp i rökeriet (${uppe})`, kan && uppe > 0],
      [`efter ett dygn (${ROK.dygn} mot torkningens ${TORK.dygn}) är den rökt (${rokt} rökt fisk)`, rokt === uppe && ROK.dygn < TORK.dygn],
      [`rökt fisk håller som torkad (${SAKER.rokfisk!.haller} och ${SAKER.torrfisk!.haller} dygn) och smakar lite bättre (${gott ? 'ja' : 'nej'})`, SAKER.rokfisk!.haller === SAKER.torrfisk!.haller && gott],
      [`rökeriet är en station (${STATIONER.rokeri.namn})`, !!STATIONER.rokeri],
    ];
  },
};

SCENARIER.saft = {
  text: 'Steg 9.6.9: saften, den första drycken. 10 bär krossas i en mellanstor lerkruka till 5 saft (3 minuter); saften står kvar i krukan, den törstige dricker den och blir glad av det, och efter två dygn har den blivit sur och hälls ut, och den tomma krukan blir kvar',
  kor: () => {
    const { KLAR_FOR, TILLVERKA, setAmount, amountOf, addTool, vatskaAv, vatskorTimme, drickHemma: drickDryck, VATSKOR } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    setAmount(s, 'bar', 20);
    const kr = addTool(s, 'lerkruka_mellan', p); kr.hos = undefined;
    p.tek = { ...(p.tek ?? {}), kruka: 1 };
    KLAR_FOR[TILLVERKA.krossa_saft.act]!(s, p, p.task!, 0);
    const gjord = vatskaAv(s, 'saft'), bar = amountOf(s, 'bar');
    p.torst = 0.3; p.thoughts = []; drickDryck(s, p);
    const drack = vatskaAv(s, 'saft') === gjord - 1 && p.torst > 0.3 && p.thoughts.some(t => t.text === 'Drack saft');
    s.now += VATSKOR.saft.haller * SIM.DAY + SIM.HOUR; vatskorTimme(s);
    const sur = vatskaAv(s, 'saft') === 0 && !kr.inne && SIM.tingOf(s).includes(kr);
    return [
      [`10 bär blir 5 saft i krukan (${gjord} saft, ${20 - bar} bär åtgick, ${TILLVERKA.krossa_saft.min} minuter)`, gjord === 5 && bar === 10],
      [`den törstige dricker saft och blir glad (${drack ? 'ja' : 'nej'})`, drack],
      [`efter ${VATSKOR.saft.haller} dygn är saften sur och hälld ut, och den tomma krukan finns kvar (${sur ? 'ja' : 'nej'})`, sur],
    ];
  },
};

SCENARIER.koktvatten = {
  text: 'Steg 9.6.10: kokat vatten att dricka. Det kokade vattnet dricks av den törstige som är hemma när det finns, och det är rent: den som dricker det behöver inte gå till det smutsiga vattnet och får inte ont i magen',
  kor: () => {
    const { vatskaAv, drickHemma: drickDryck } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    medVatska(s, p, 'lerkruka_mellan', 'kokt', 3);
    p.torst = 0.3; const fore = s.stat?.['magont av vatten'] ?? 0;
    drickDryck(s, p);
    const drack = p.torst === 1 && vatskaAv(s, 'kokt') === 2, mag = (s.stat?.['magont av vatten'] ?? 0) === fore;
    return [
      [`den törstige dricker det kokade vattnet hemma (${drack ? 'ja' : 'nej'}, ${vatskaAv(s, 'kokt')} kvar)`, drack],
      [`och får inte ont i magen (${mag ? 'ja' : 'nej'})`, mag && !p.sjuk],
    ];
  },
};

SCENARIER.sad = {
  text: 'Steg 9.6.11: säden från handlarna. Korn går bara att få av handlarna, och när byn fått det första kornet kommer de som kan odla på sädesodlingen; kornet sås och är sitt eget utsäde. Vilken gröda som sås avgörs av en poäng över alla rader i GRODOR, så att också linet sås',
  kor: () => {
    const { kornUpptackt, grodorNu, setAmount, knows, HANDLARVAROR, GRODOR, ALDER } = SIM;
    const s = createState(1, START), folk = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= ALDER.vuxen);
    for (const p of folk) p.tek = { ...(p.tek ?? {}), odling: 1 };
    kornUpptackt(s); const forut = folk.some(p => knows(p, 'sadesodling'));
    setAmount(s, 'korn', 6); kornUpptackt(s); const nu = folk.every(p => knows(p, 'sadesodling'));
    let tid = 0; while (grodorNu(s).length < 2 && tid++ < 40) s.now += SIM.DAY / 2;
    for (const k of ['rovor', 'arter', 'lok', 'kal', 'bonor', 'appel', 'jordgubbar', 'notter']) setAmount(s, k, 60); setAmount(s, 'korn', 6); // de andra grödorna har byn gott om
    const med = grodorNu(s);
    folk[0].tek!.lin = 1; setAmount(s, 'ratlin', 0); const lin = grodorNu(s);
    return [
      [`kornet finns hos handlarna (${HANDLARVAROR.some(v => v.k === 'korn') ? 'ja' : 'nej'}) och är sitt eget utsäde (${GRODOR.korn.fro})`, HANDLARVAROR.some(v => v.k === 'korn') && GRODOR.korn.fro === 'korn'],
      [`ingen kommer på sädesodlingen utan korn (${forut ? 'ja' : 'nej'}), men alla som kan odla när kornet kommit (${nu ? 'ja' : 'nej'})`, !forut && nu],
      [`med gott om de andra grödorna sås kornet först (${med.join(', ')})`, med[0] === 'korn'],
      [`när byn kan odla lin och saknar det kommer linet med (${lin.join(', ')})`, lin.includes('lin') && lin.indexOf('lin') < lin.indexOf('rovor')],
    ];
  },
};

SCENARIER.vin = {
  text: 'Steg 9.6.12: bryggkaret och vinet. Tekniken Vin kommer genom matlagningen; bär krossas med vatten i bryggkaret, en station som har satsen i sig medan den jäser (3 dygn, inte i kyla utomhus), och vinet hälls upp i stora lerkrukor, där det blir bättre med tiden och håller 40 dygn',
  kor: () => {
    const { bryggVal, bryggKlar, stepBrygg, setAmount, addTool, vatskaAv, mognadKv: vinKvalitet, VATSKOR, TEK, STATIONER, BRYGD } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    p.tek = { ...(p.tek ?? {}), bryggkar: 1, kruka: 1 };
    const kar = { id: 997, k: 'bryggkar', x: 3, y: 3, kvar: 0 } as SIM.Station; s.stationer = [...(s.stationer ?? []), kar];
    setAmount(s, 'bar', 12);
    medVatska(s, p, 'vattensack', 'vatten', 1);
    // en svältande by brygger inte (steg 10.2.1): bären är mat, och med maten under bufferten läggs ingen sats och raden väljs inte
    const sv = SIM.cloneState(s), ps = SIM.living(sv).find(r => r.id === p.id)!;
    for (const k of SIM.SAK_LIST) if (SIM.isFood(k) && k !== 'bar') setAmount(sv, k, 0);
    const svalt = SIM.foodDays(sv) < SIM.buffert(sv, 'mat'), svBrygg = bryggVal(sv, ps);
    let svVal = 0; const akt = (q: SIM.Person) => q.task?.act; for (let i = 0; i < 40; i++) { ps.task = undefined; SIM.chooseTask(sv, ps); if (akt(ps) === 'brygga') svVal++; }
    setAmount(s, 'torrkott', 400); // byn har mat över bufferten
    const vald = bryggVal(s, p), mat = SIM.foodDays(s).toFixed(1);
    bryggKlar(s, p, kar.id);
    const isats = kar.sats?.v === 'vin' && SIM.amountOf(s, 'bar') === 2;
    const tid = (h: number) => { for (let i = 0; i < h; i++) { s.now += SIM.HOUR; stepBrygg(s); } };
    kar.inne = 1; tid(BRYGD.vin.dygn * 24 + 1); // inne i ett hus jäser det året om
    const jast = !!kar.sats?.klar;
    const kr = addTool(s, 'lerkruka_stor', p); kr.hos = undefined;
    const tappa = bryggVal(s, p)?.act === 'tappa';
    bryggKlar(s, p, kar.id);
    const vin = vatskaAv(s, 'vin'), tomt = !kar.sats;
    const q0 = vinKvalitet(s, kr); s.now += 16 * SIM.DAY; const q1 = vinKvalitet(s, kr);
    return [
      [`tekniken ${TEK.bryggkar.namn} kommer genom matlagningen (${TEK.bryggkar.omr.join(', ')}), och bryggkaret är en station (${STATIONER.bryggkar.namn})`, TEK.bryggkar.omr.includes('koka_mat') && !!STATIONER.bryggkar],
      [`bären och vattnet läggs i karet (${vald?.act}, ${isats ? 'satsen ligger i karet' : 'ingen sats'})`, vald?.act === 'brygga' && isats],
      [`en svältande by brygger inte: med maten under bufferten (${svalt ? 'svälter' : 'svälter inte'}) blir det ingen sats (${svBrygg?.act ?? 'ingen'}) och raden väljs ${svVal} av 40 gånger; med mat för ${mat} dygn bryggs det`, svalt && !svBrygg && svVal === 0],
      [`satsen jäser på ${BRYGD.vin.dygn} dygn inne (${jast ? 'klar' : 'inte klar'})`, jast],
      [`vinet hälls upp i en stor lerkruka (${tappa ? 'ja' : 'nej'}, ${vin} vin) och karet är tomt (${tomt ? 'ja' : 'nej'})`, tappa && vin === BRYGD.vin.ger && tomt],
      [`vinet blir bättre med tiden (${q0} → ${q1}) och håller ${VATSKOR.vin.haller} dygn`, q1 > q0],
    ];
  },
};

SCENARIER.ol = {
  text: 'Steg 9.6.13: ölet. Tekniken Öl kommer när byn har korn och har gjort vin; kornet blöts och hängs på torkställningen, där det gror och torkar till malt, och maltet jäser med vatten och rölleka i bryggkaret (den första satsen dubbelt så länge) till 8 öl i stora lerkrukor',
  kor: () => {
    const { olUpptackt, bryggVal, bryggKlar, maltaKlar, stepBrygg, torka, setAmount, amountOf, addTool, vatskaAv, knows, BRYGG, BRYGD } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    p.tek = { ...(p.tek ?? {}), bryggkar: 1, sadesodling: 1, kruka: 1 };
    olUpptackt(s); const forut = knows(p, 'ol');
    s.stat = { ...(s.stat ?? {}), brygt_vin: BRYGG.olVin }; olUpptackt(s); const nu = knows(p, 'ol');
    const kar = { id: 996, k: 'bryggkar', x: 3, y: 3, kvar: 0, inne: 1 } as SIM.Station, tork = { id: 995, k: 'tork', x: 6, y: 3, kvar: 0 } as SIM.Station;
    s.stationer = [...(s.stationer ?? []), kar, tork];
    setAmount(s, 'korn', 20); setAmount(s, 'rolleka', 2); setAmount(s, 'bar', 0);
    const malta = bryggVal(s, p); maltaKlar(s, p, tork.id);
    s.now += SIM.TORK.maltDygn * SIM.DAY + SIM.HOUR; torka(s, p, 1);
    const malt = amountOf(s, 'malt');
    medVatska(s, p, 'vattensack', 'vatten', 1);
    const brygga = bryggVal(s, p); bryggKlar(s, p, kar.id);
    const dubbelt = kar.sats?.dygn === BRYGD.ol.dygn * 2, sur = !!kar.sats?.sur;
    for (let i = 0; i < kar.sats!.dygn * 24 + 1; i++) { s.now += SIM.HOUR; stepBrygg(s); }
    for (let i = 0; i < 2; i++) { const k = addTool(s, 'lerkruka_stor', p); k.hos = undefined; }
    bryggKlar(s, p, kar.id);
    const ol = vatskaAv(s, 'ol');
    return [
      [`ingen kommer på ölet förrän byn gjort vin (${forut ? 'ja' : 'nej'}), sedan de som kan kornet och bryggkaret (${nu ? 'ja' : 'nej'})`, !forut && nu],
      [`kornet blöts och hängs på torkställningen (${malta?.act}), och blir ${malt} malt efter ${SIM.TORK.maltDygn} dygn`, malta?.act === 'malta' && malt === BRYGG.maltKorn],
      [`maltet, vatten och rölleka läggs i karet (${brygga?.v}), och den första satsen tar dubbelt så lång tid (${dubbelt ? 'ja' : 'nej'})`, brygga?.act === 'brygga' && brygga.v === 'ol' && dubbelt],
      [`satsen blir ${sur ? 'sur och hälls ut' : `${ol} öl i stora lerkrukor`}`, sur ? ol === 0 : ol === BRYGD.ol.ger],
    ];
  },
};

SCENARIER.rus = {
  text: 'Steg 9.6.14: berusningen. Ett tillstånd i hälsosystemet som sänker förmågorna mer ju mer man druckit (gången, handlaget, smidigheten och träffsäkerheten) och går över med tiden; den som dricker mycket under lång tid får sämre hälsa',
  kor: () => {
    const { drickAlkohol, rusSteg, rorlighet, handighet, personKampe, RUS } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    medVatska(s, p, 'lerkruka_stor', 'vin', 10);
    const g0 = rorlighet(p), h0 = handighet(p), k0 = personKampe(s, p, 1, 0, 0, 0).st;
    drickAlkohol(s, p, 'vin'); const g1 = rorlighet(p);
    drickAlkohol(s, p, 'vin'); drickAlkohol(s, p, 'vin');
    const g3 = rorlighet(p), h3 = handighet(p), k3 = personKampe(s, p, 1, 0, 0, 0).st;
    for (let i = 0; i < 24 * 12 && (p.rus || p.bak); i++) rusSteg(s, p, 300); // ruset och bakfyllan efter (steg 9.6.15)
    const over = !p.rus && rorlighet(p) === g0;
    p.supit = RUS.skadligt + 2; p.health = 1; for (let i = 0; i < 12; i++) rusSteg(s, p, 300);
    return [
      [`den berusade går långsammare, mer ju mer hen druckit (${g0.toFixed(2)} → ${g1.toFixed(2)} → ${g3.toFixed(2)})`, g1 < g0 && g3 < g1],
      [`och arbetar sämre (${h0.toFixed(2)} → ${h3.toFixed(2)})`, h3 < h0],
      [`och träffar sämre och är mindre smidig i striden (skicklighet ${k0.skicklighet.toFixed(1)} → ${k3.skicklighet.toFixed(1)}, smidighet ${k0.smidighet.toFixed(1)} → ${k3.smidighet.toFixed(1)})`, k3.skicklighet < k0.skicklighet && k3.smidighet < k0.smidighet],
      [`ruset och bakfyllan går över inom ett dygn (${over ? 'ja' : 'nej'})`, over],
      [`den som supit mycket länge får sämre hälsa (${p.health.toFixed(3)})`, p.health < 1],
    ];
  },
};

SCENARIER.bakfylla = {
  text: 'Steg 9.6.15: ruset i byn. Alkoholen ger glädje och fler gräl, flirtar och slagsmål, bakfylla dagen efter som drar ner humöret och förmågorna, och supandet är ett utbrott bland de andra',
  kor: () => {
    const { rusSteg, rorlighet, UTBROTT, supa, rusAv, RUS } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    medVatska(s, p, 'lerkruka_stor', 'vin', 10);
    const g0 = rorlighet(p);
    supa(s, p); const full = rusAv(p);
    let t = 0; while (p.rus && t++ < 400) rusSteg(s, p, 300);
    const bak = !!p.bak && p.thoughts.some(x => x.text === 'Bakfull' && x.v < 0), gBak = rorlighet(p);
    while (p.bak && t++ < 800) rusSteg(s, p, 300);
    const over = !p.bak && rorlighet(p) === g0;
    return [
      [`supandet är ett utbrott (${UTBROTT.supa.text}), och den som super blir full (${full.toFixed(2)})`, !!UTBROTT.supa && full >= RUS.fylla],
      [`när ruset gått över är hen bakfull: tanken och sämre förmågor (${g0.toFixed(2)} → ${gBak.toFixed(2)})`, bak && gBak < g0],
      [`bakfyllan går över (${over ? 'ja' : 'nej'})`, over],
    ];
  },
};

SCENARIER.nat = {
  text: 'Steg 9.6.16: nätet. Ett redskap för fiske som knyts vid slöjdbänken av mycket tråd och kräver tekniken Nät (efter sländan och metspöet); med nätet får fiskaren mer än med metspöet',
  kor: () => {
    const { RECEPT, ACTS, handFish, STATIONER, TEK } = SIM;
    const fanga = (rd?: SIM.RedskapDef) => {
      const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
      let bx = 0, by = 0, br = 0; for (let i = 0; i < SIM.W * SIM.H; i++) { const r = SIM.richness(s, 'fiske', i % SIM.W, Math.floor(i / SIM.W)); if (r > br) { br = r; bx = i % SIM.W; by = Math.floor(i / SIM.W); } }
      let n = 0; for (let k = 0; k < 40; k++) n += handFish(s, p, bx, by, 1, rd); return n; // få försök: fångsten tömmer platsen
    };
    const met = fanga(ACTS.fiske.redskap!.metspo), nat = fanga(ACTS.fiske.redskap!.nat);
    return [
      [`nätet görs av ${Object.entries(RECEPT.nat.av!).map(([k, n]) => `${n} ${k}`).join(', ')} på ${RECEPT.nat.min} minuter, bara vid slöjdbänken (${STATIONER.flatarbank.bara!.includes('nat') ? 'ja' : 'nej'})`, RECEPT.nat.av!.trad >= 6 && STATIONER.flatarbank.bara!.includes('nat')],
      [`tekniken kräver tråd och knutar (${TEK.nat.krav.join(', ')})`, TEK.nat.krav.includes('slanda')],
      [`med nätet får fiskaren mer än med metspöet (${nat} mot ${met} på 40 försök; napp gånger håll ${(ACTS.fiske.redskap!.nat.napp! * ACTS.fiske.redskap!.nat.hall!).toFixed(2)} mot ${(ACTS.fiske.redskap!.metspo.napp! * ACTS.fiske.redskap!.metspo.hall!).toFixed(2)})`, nat > met],
    ];
  },
};

SCENARIER.braxen = {
  text: 'Steg 9.6.17: braxen och sik, nya rader i fiskarnas och djurens register med eget kött och egen näring, som mest fångas i nätet',
  kor: () => {
    const { valjFisk, FISKAR, DJUR, SAKER } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    const rakna = (nat: boolean) => { let n = 0; for (let i = 0; i < 2000; i++) { const k = valjFisk(s, p, p.x, p.y, false, nat); if (k === 'braxen' || k === 'sik') n++; } return n; };
    const utan = rakna(false), med = rakna(true);
    return [
      [`braxen och sik är fiskar med eget kött (${DJUR.braxen.slakt.braxkott} braxenkött, ${DJUR.sik.slakt.sikkott} sikkött)`, !!FISKAR.braxen && !!FISKAR.sik && !!SAKER.braxkott && !!SAKER.sikkott],
      [`och egen näring (siken är fetare: ${SAKER.sikkott!.naring!.fett} mot braxenkött ${SAKER.braxkott!.naring!.fett})`, SAKER.sikkott!.naring!.fett! > SAKER.braxkott!.naring!.fett!],
      [`de fångas mest i nätet (${med} av 2000 med nät, ${utan} utan)`, med > utan * 4],
    ];
  },
};

SCENARIER.snoata = {
  text: 'Steg 9.6.18: snö att äta. När snön ligger äter den törstige snö när inget bättre finns nära: snön släcker törsten sämre än vatten och kyler kroppen. Då kan också den som är ensam i en by som grundats mitt i istiden, utan redskap och ved, dricka',
  kor: () => {
    const { drickVal, drick } = SIM;
    const s = createState(1, START), [p, ...andra] = SIM.living(s);
    for (const q of andra) SIM.die(s, q, 'kyla');
    s.ting = []; s.fire.lit = false;
    s.is = { ...(s.is ?? {}), cm: 60 } as typeof s.is; s.vader = { ...(s.vader ?? {}), sno: 0.8 } as typeof s.vader;
    p.torst = 0.3;
    const d = drickVal(s, p);
    const varm0 = p.warm, t0 = p.torst;
    drick(s, p, { act: 'ata_sno', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '' });
    const slackt = p.torst > t0 && p.torst < 1, kallare = p.warm < varm0;
    s.vader = { ...(s.vader ?? {}), sno: 0 } as typeof s.vader;
    const utanSno = drickVal(s, p);
    return [
      [`ensam på tjock is utan eld och redskap äter hen snö (${d?.act ?? 'inget'})`, d?.act === 'ata_sno'],
      [`snön släcker törsten sämre än vatten (${t0} → ${p.torst.toFixed(2)}, vatten ger 1) och kyler kroppen (${varm0.toFixed(2)} → ${p.warm.toFixed(2)})`, slackt && kallare],
      [`utan snö finns inget att dricka (${utanSno?.act ?? 'inget'})`, !utanSno],
    ];
  },
};

SCENARIER.salt = {
  text: 'Steg 9.6.19: saltet. En handelsvara som handlarna från byarna vid havet säljer; saltat kött och saltad fisk håller längre, och saltet hör till gruppen Smak och fyller mineralerna',
  kor: () => {
    const { KLAR_FOR, TILLVERKA, setAmount, amountOf, HANDLARVAROR, SAKER, grupperAv, kokRecept } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    setMat(s, {});
    setAmount(s, 'fisk', 4); setAmount(s, 'salt', 2);
    KLAR_FOR[TILLVERKA.salta_fisk.act]!(s, p, p.task!, 0);
    const saltad = amountOf(s, 'saltfisk'), salt = amountOf(s, 'salt');
    setAmount(s, 'fisk', 4); setAmount(s, 'rotter', 4); p.tek = { ...(p.tek ?? {}), kruka: 1 }; medVatten(s); // grytan kokas i vatten (steg 16.3.100)
    const r = kokRecept(s, p);
    return [
      [`handlarna har saltet med sig (${HANDLARVAROR.some(v => v.k === 'salt') ? 'ja' : 'nej'})`, HANDLARVAROR.some(v => v.k === 'salt')],
      [`4 fisk och 1 salt blir ${saltad} saltad fisk (${2 - salt} salt åtgick), som håller ${SAKER.saltfisk!.haller} dygn mot fiskens ${SAKER.fisk!.haller}`, saltad === 4 && salt === 1 && SAKER.saltfisk!.haller! > SAKER.fisk!.haller!],
      [`saltet är Smak (${grupperAv('salt').join(', ')}), och den saltade fisken har mer mineraler (${SAKER.saltfisk!.naring!.mineral} mot ${SAKER.fisk!.naring!.mineral})`, grupperAv('salt').includes('smak') && SAKER.saltfisk!.naring!.mineral! > SAKER.fisk!.naring!.mineral!],
      [`saltet gör grytan fin (${r ? SAKER[r.id]!.namn : 'ingen'})`, r?.niva === 'fin' && r.smak === 'salt'],
    ];
  },
};

SCENARIER.lok = {
  text: 'Steg 9.6.20: löken. Vildlök växer vid stranden och på ängarna som de andra vilda växterna, plockas när man samlar och hör till gruppen Smak, och lökar som sparas kan sättas på fältet som en ny gröda',
  kor: () => {
    const { FYND, richness, GRODOR, VILDA, grupperAv } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    let tid = 0; let plats: { x: number; y: number } | undefined;
    while (!plats && tid++ < 30) { for (let i = 0; i < SIM.W * SIM.H && !plats; i += 3) if (richness(s, 'vildlok', i % SIM.W, Math.floor(i / SIM.W)) > 0.2) plats = { x: i % SIM.W, y: Math.floor(i / SIM.W) }; if (!plats) s.now += SIM.DAY; }
    const tk = { act: 'samla', phase: 'do', tx: plats?.x ?? 0, ty: plats?.y ?? 0, until: s.now, carry: 0, why: '' } as SIM.Task;
    const fick = plats ? froPlock(s, p, tk, 60) : {};
    return [
      [`vildlöken är ett lager på kartan (${FYND.vildlok.namn}) och växer någonstans (${plats ? `${plats.x},${plats.y}` : 'ingenstans'})`, !!plats],
      [`den som samlar där får lök (${(fick.lok ?? 0).toFixed(2)})`, (fick.lok ?? 0) > 0],
      [`löken är Smak (${grupperAv('lok').join(', ')}), och lökarna sätts på fältet (${GRODOR.lok.namn}, utsäde ${GRODOR.lok.fro}, ${VILDA.vildlok.groda})`, grupperAv('lok').includes('smak') && GRODOR.lok.fro === 'lok'],
    ];
  },
};

SCENARIER.stek = {
  text: 'Steg 9.6.21 och 10.2.87: stekhällen. En flat sten på härden inne i huset där kött och fisk steks med talg till stek, som smakar bättre (en rad i TILLAGNING). Steken görs bara vid härden, när den brinner, och inte vid en stekhäll som ligger vid grillen',
  kor: () => {
    const { stekaKlar, kanSteka, setAmount, amountOf, rattId, newFire, TILLAGNING, TILLBEHOR, MAT, ACTS } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    setMat(s, {});
    setAmount(s, 'kott', 4); setAmount(s, 'talg', 2);
    s.fire.lit = true; p.skill.matlagning = SIM.MATLAG.brannFull; p.tek = { ...(p.tek ?? {}), stekhall: 1 };
    const grill = { id: 994, k: 'grill', x: 1, y: 1, kvar: 0, med: ['stekhall'] } as SIM.Station;
    s.stationer = [...(s.stationer ?? []), grill];
    const vidGrill = kanSteka(s, p);
    const hard: SIM.Fire = { ...newFire(), id: 995, at: { x: 6, y: 6 }, hearth: 'hard', folk: [], med: ['stekhall'] };
    s.eldar = [...(s.eldar ?? []), hard];
    const slackt = kanSteka(s, p);
    hard.lit = true; hard.fuel = 3;
    const med = kanSteka(s, p);
    stekaKlar(s, p);
    const stek = SIM.RATT_SAKER.filter(k => SIM.rattInfo(k)?.kat === 'stek' && SIM.rattInfo(k)?.huvud === 'kott').reduce((n, k) => n + amountOf(s, k), 0);
    setMat(s, {}); setAmount(s, rattId('kott', 'stek', 'lagad'), 2); p.thoughts = []; p.hunger = 0.2; MAT.anvand(s, p);
    const gott = p.thoughts.some(t => t.text === 'Åt en stek');
    return [
      [`steka är en rad i TILLAGNING (${TILLAGNING.steka.namn}) och stekhällen ett tillbehör till härden (${TILLBEHOR.stekhall.till}), där man steker (${ACTS.steka.plats})`, !!TILLAGNING.steka && TILLBEHOR.stekhall.till === 'hard' && ACTS.steka.plats === 'hard'],
      [`vid grillen steker ingen (${vidGrill ? 'ja' : 'nej'})`, !vidGrill],
      [`på en släckt härd steker ingen (${slackt ? 'ja' : 'nej'}), på en brinnande ja (${med ? 'ja' : 'nej'})`, !slackt && med],
      [`två kött och en talg blir ${stek} köttstek (${amountOf(s, 'talg')} talg kvar)`, stek === 2],
      [`steken smakar bättre (${gott ? 'ja' : 'nej'})`, gott],
    ];
  },
};

SCENARIER.kvarn = {
  text: 'Steg 9.6.22: kvarnstenen. En station av två huggna stenar där kornet mals till mjöl, som går att spara',
  kor: () => {
    const { KLAR_FOR, TILLVERKA, setAmount, amountOf, SAKER, STATIONER, PROJEKT } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    s.stationer = [...(s.stationer ?? []), { id: 993, k: 'kvarnsten', x: 2, y: 5, kvar: 0 } as SIM.Station];
    p.tek = { ...(p.tek ?? {}), kvarnsten: 1, sadesodling: 1 };
    const utsade = SIM.utsade(s, 'korn'); // det fälten behöver (steg 10.2.32)
    setAmount(s, 'korn', utsade);
    const sparar = !PROJEKT.mala_korn.kan(s, p, {} as never);
    setAmount(s, 'korn', utsade + 8);
    const kan = PROJEKT.mala_korn.kan(s, p, {} as never);
    KLAR_FOR[TILLVERKA.mala_korn.act]!(s, p, p.task!, 0);
    return [
      [`kvarnstenen är en station (${STATIONER.kvarnsten.namn}) där kornet mals`, STATIONER.kvarnsten.gor.includes('mala_korn')],
      [`utsädet mals inte (${sparar ? 'sparas' : 'mals'}), men det som är över (${kan ? 'ja' : 'nej'})`, sparar && kan],
      [`4 korn blir ${amountOf(s, 'mjol')} mjöl, som håller ${SAKER.mjol!.haller} dygn`, amountOf(s, 'mjol') === 4 && amountOf(s, 'korn') === utsade + 4 && SAKER.mjol!.haller! >= 20],
    ];
  },
};

SCENARIER.brod = {
  text: 'Steg 9.6.23: bakugnen och brödet. Deg av mjöl och vatten jäser och gräddas i bakugnen utan bagaren och blir bröd, som håller längre än annan lagad mat',
  kor: () => {
    const { bakaKlar, kanBaka, stepBak, setAmount, amountOf, SAKER, RATT } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    const ugn = { id: 992, k: 'bakugn', x: 2, y: 8, kvar: 0 } as SIM.Station; s.stationer = [...(s.stationer ?? []), ugn];
    p.tek = { ...(p.tek ?? {}), bakugn: 1 }; p.skill.matlagning = SIM.MATLAG.brannFull;
    setAmount(s, 'mjol', 6); setAmount(s, 'ved', 3); setAmount(s, 'brod', 0);
    medVatska(s, p, 'vattensack', 'vatten', 1);
    const kan = kanBaka(s, p);
    SIM.elda(s, p, ugn, 1); bakaKlar(s, p); // ugnens eld tänds först (steg 10.2.85)
    const iUgnen = !!ugn.deg && amountOf(s, 'mjol') === 2;
    SIM.stepStationsEld(s, 3600); stepBak(s);
    const brod = amountOf(s, 'brod');
    return [
      [`bagaren kan baka (${kan ? 'ja' : 'nej'}), och degen jäser i ugnen (${iUgnen ? 'ja' : 'nej'})`, kan && iUgnen],
      [`efter jäsningen och gräddningen ligger ${brod} bröd i förrådet`, brod === 4 && !ugn.deg],
      [`brödet håller ${SAKER.brod!.haller} dygn, längre än annan lagad mat (${RATT.haller})`, SAKER.brod!.haller! > RATT.haller],
      ['bakningen räddar inget (mjölet håller) och ligger på Förbättra (steg 10.11.21)', SIM.ARBETEN.find(a => a.id === 'baka')?.niva === 8],
    ];
  },
};

SCENARIER.svalt = {
  text: 'Steg 9.6.24: skämd mat i valet av mat. Maten man äter väljs efter skicket och hungern: den som nyss blivit hungrig tar färsk mat först och den skämda sist (steg 12.1.77: skicket är en faktor i ordningen, ingen spärr), med samma risk för magsjuka som förut',
  kor: () => {
    const { MAT, setAmount, amountOf, stacksOf, KROPP } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    const lagg = (farsk: boolean) => { setMat(s, {}); setAmount(s, 'fisk', 6); for (const a of stacksOf(s)) if (a.k === 'fisk') a.c = 0.2; if (farsk) setAmount(s, 'rotter', 6); };
    lagg(true); p.hunger = KROPP.hungrig - 0.01; MAT.anvand(s, p);
    const tog = { fisk: 6 - amountOf(s, 'fisk'), rotter: 6 - amountOf(s, 'rotter') };
    lagg(false); p.hunger = KROPP.hungrig - 0.01; const lat = MAT.anvand(s, p);
    p.hunger = 0.02; const at = MAT.anvand(s, p);
    return [
      [`den som nyss blivit hungrig tar de färska rötterna (${tog.rotter}) och låter den skämda fisken ligga (${tog.fisk})`, tog.rotter > 0 && tog.fisk === 0],
      [`finns bara skämd mat äter hen den ändå (${lat}): skicket drar ner poängen men spärrar inget (steg 15.1.207)`, lat > 0],
      [`den mycket hungrige äter den skämda fisken när inget bättre finns (${at})`, at > 0],
    ];
  },
};

SCENARIER.rutan = {
  text: 'Steg 9.7.1: rutan som enhet. Varje ruta på fältet har sin egen gröda, sitt eget steg och sin egen växt, och arbetet går till den ruta som ger mest poäng; fältets storlek räknas ur familjens matbehov via förrådsmålen, och ägandet avgör vem som arbetar, så hela familjen sköter familjens fält',
  kor: () => {
    const { faltUppgift, faltBehov, workOdla, stepOdling, setAmount, sammanfatta, familjOf } = SIM;
    const s = createState(1, START); klockan(s, 10);
    const [p, q] = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen);
    p.partner = q.id; q.partner = p.id;
    for (const r of [p, q]) r.tek = { ...(r.tek ?? {}), odling: 1 };
    const f = nyttFalt(s, p, -8, 0, 4, 8, 'sa');
    f.r = [{ st: 'sa' }, { st: 'sa' }, { st: 'sa' }, { st: 'sa' }, { st: 'vaxer', g: 'rovor', v: 0.99 }, { st: 'bereda' }, { st: 'bereda' }, { st: 'bereda' }];
    s.falt = [f]; sammanfatta(f);
    for (const k of ['rovfron', 'artfron']) setAmount(s, k, 0);
    setAmount(s, 'rovfron', 20); setAmount(s, 'artfron', 2); // ärterna har högst poäng men frön till bara två rutor
    s.kal = SIM.nyKalender(s.now, 2); // sommartid, så att det är varmt nog att växa
    for (let i = 0; i < 72 && f.r![4].st !== 'mogen'; i++) { s.now += SIM.HOUR; stepOdling(s); }
    klockan(s, 10); for (let k = 0; k < 4; k++) f.r![k] = { st: 'sa' }; sammanfatta(f);
    const mogen = f.r![4].st === 'mogen';
    const u = faltUppgift(s, q);
    const tk = odlaUppg(s, p, 'sa', f.id);
    workOdla(s, p, tk, SIM.ODLING.saMin * 60 * 4);
    const grodor = new Set(f.r!.filter(r => r.st === 'vaxer').map(r => r.g));
    const fam = familjOf(s, p.id).length, behov = faltBehov(s, p);
    return [
      [`en ruta mognar för sig medan de andra väntar (${mogen ? 'ja' : 'nej'}; ${f.r!.map(r => r.st).join(', ')})`, mogen && f.r![0].st !== 'mogen'],
      [`arbetet går till den mogna rutan först, och partnern sköter ägarens fält (${u?.tool}, ruta ${u?.ruta})`, u?.tool === 'mogen' && u.ruta === 4],
      [`rutorna får var sin gröda när fröna räcker olika långt (${[...grodor].join(', ')})`, grodor.size >= 2],
      [`fältets storlek räknas ur familjens matbehov via förrådsmålen (${behov} rutor för ${fam})`, behov >= SIM.ODLING.faltMin && behov <= SIM.ODLING.faltMax],
    ];
  },
};

SCENARIER.jord = {
  text: 'Steg 9.7.2: jordens värden. Bördigheten ligger i marken och finns kvar när fältet växer igen; den sjunker med varje skörd och kommer långsamt tillbaka när rutan inte odlas. Fukten finns per ruta och kommer från regn och närheten till vatten',
  kor: () => {
    const { workOdla, stepOdling, bordighet, fuktAv, faltRuta, djupOf, sammanfatta, JORD } = SIM;
    const s = createState(1, START); klockan(s, 10);
    const p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!; p.tek = { ...(p.tek ?? {}), odling: 1 };
    const d = djupOf(s.seed).land; let nara = -1, langt = -1;
    for (let i = 0; i < SIM.W * SIM.H; i++) { if (nara < 0 && d[i] === 1) nara = i; if (langt < 0 && d[i] === 30) langt = i; }
    const falt = (id: number, i: number): SIM.Falt => ({ id, x: i % SIM.W, y: Math.floor(i / SIM.W), w: 1, dir: 1, n: 1, agare: p.id, steg: 'mogen', klara: 0, kvar: 0, rord: s.now, r: [{ st: 'mogen', g: 'rovor', m: s.now }] });
    const a = falt(1, nara), b = falt(2, langt); s.falt = [a, b]; sammanfatta(a); sammanfatta(b);
    const i = faltRuta(a, 0), b0 = bordighet(s, i);
    workOdla(s, p, odlaUppg(s, p, 'mogen', a.id), SIM.ODLING.skordaMin * 60);
    const b1 = bordighet(s, i);
    for (let h = 0; h < 48; h++) stepOdling(s);
    const b2 = bordighet(s, i), fn = fuktAv(a, 0), fl = fuktAv(b, 0);
    return [
      [`skörden tar av bördigheten (${b0.toFixed(2)} → ${b1.toFixed(2)}), och den ligger kvar i marken`, b1 < b0 && b1 === b0 - JORD.skord],
      [`när rutan inte odlas kommer den långsamt tillbaka (${b2.toFixed(3)} efter två dygn)`, b2 > b1 && b2 < 1],
      [`jorden vid vattnet är fuktigare än långt bort (${fn.toFixed(2)} mot ${fl.toFixed(2)})`, fn > fl],
    ];
  },
};

SCENARIER.fukt = {
  text: 'Steg 9.7.3: bästa fukten. Varje gröda växer bäst vid en viss fukt; den som ser grödan trivas lär sig fukten, den som har lärdomen vattnar till rätt nivå och de andra gissar, och lärdomen sprids i samtal som de andra lärdomarna',
  kor: () => {
    const { fuktFaktor, vattnaTill, GRODOR, workOdla, sammanfatta, kn, KUNSKAPER, JORD } = SIM;
    const s = createState(1, START); klockan(s, 10);
    const p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!; p.tek = { ...(p.tek ?? {}), odling: 1 };
    const ideal = GRODOR.rovor.fukt, ratt = fuktFaktor(ideal, ideal), torrt = fuktFaktor(0.05, ideal), blott = fuktFaktor(1, ideal);
    const gissar = vattnaTill(p, 'rovor');
    const f: SIM.Falt = { id: 1, x: p.x + 3, y: p.y, w: 4, dir: 1, n: 8, agare: p.id, steg: 'mogen', klara: 0, kvar: 0, rord: s.now, r: Array.from({ length: 8 }, () => ({ st: 'mogen' as const, g: 'rovor' as const, m: s.now, fu: ideal })) };
    s.falt = [f]; sammanfatta(f);
    workOdla(s, p, odlaUppg(s, p, 'mogen', f.id), SIM.ODLING.skordaMin * 60 * 8);
    const lart = kn(p, 'fukt'), vet = vattnaTill(p, 'rovor');
    return [
      [`rovorna växer bäst i sin fukt (${ideal}): i rätt fukt ${ratt}, i torr jord ${torrt.toFixed(2)}, i blöt ${blott.toFixed(2)}`, ratt === 1 && torrt < 1 && blott < 1],
      [`den som skördar grödor som trivts lär sig fukten (${lart.toFixed(2)})`, lart >= 0.5],
      [`utan lärdomen gissar man (${gissar}), med den vattnar man till rätt fukt (${vet})`, gissar === JORD.gissa && vet === ideal],
      [`lärdomen är en kunskap som sprids i samtal (${KUNSKAPER.fukt?.namn})`, !!KUNSKAPER.fukt?.larAv],
    ];
  },
};

SCENARIER.vattning = {
  text: 'Steg 9.7.4: vattning per ruta. Den som sköter ett fält där rutor är torrare än grödan vill ha bär vatten i vattensäcken eller en mellanstor lerkruka och vattnar de torraste rutorna; ett fält nära vatten är värt mer när platsen väljs',
  kor: () => {
    const { vattenVal, vattenFram, addTool, sammanfatta, vattnaTill, JORD } = SIM;
    const s = createState(1, START); klockan(s, 10);
    const p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!; p.tek = { ...(p.tek ?? {}), odling: 1 };
    const f = nyttFalt(s, p, 3, 0, 4, 8, 'vaxer', Array.from({ length: 8 }, (_, k) => ({ st: 'vaxer' as const, g: 'rovor' as const, v: 0.2, fu: k < 6 ? 0.1 : 0.9 })));
    s.falt = [f]; sammanfatta(f);
    const kr = addTool(s, 'lerkruka_mellan', p); kr.hos = undefined;
    const v = vattenVal(s, p, 'odla');
    const tk = { act: 'vatten', phase: 'back', falt: true, ref: f.id, tool: 'lerkruka_mellan', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '' } as unknown as SIM.Task;
    p.task = tk; vattenFram(s, p, tk); SIM.vattnaSteg(s, p, tk, SIM.ODLING.vattnaMin * 60 * JORD.karlRutor); // en ruta i taget (steg 16.3.199)
    const vattnade = f.r!.filter(r => r.fu === vattnaTill(p, 'rovor')).length;
    return [
      [`den som sköter fältet hämtar vatten i krukan till de torra rutorna (${v?.why ?? 'inget'})`, !!v?.falt && v.karl === 'lerkruka_mellan'],
      [`en kruka räcker till ${JORD.karlRutor} rutor, de torraste först (${vattnade} vattnade, ${f.r!.map(r => r.fu?.toFixed(1)).join(' ')})`, vattnade === JORD.karlRutor && f.r![7].fu === 0.9],
    ];
  },
};

SCENARIER.sophog = {
  text: 'Steg 9.7.5: resterna och sophögen. All slakt ger slaktrens och all skörd ger växtrester, som ruttnar bort med tiden; i byn ger de smuts, och de bärs till sophögen i utkanten, där de ruttnar bort',
  kor: () => {
    const { DJUR, setAmount, amountOf, smutsPunkter, soporKlar, sophog, stepSophog, utanforByn, resterIByn } = SIM;
    const s = createState(1, START); klockan(s, 10);
    const p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    setAmount(s, 'vilt', 4); setAmount(s, 'kniv', 1); (p.tek ??= {}).kniv = 1; // viltet: fisken ger fiskrens sedan steg 9.8.7
    s.stationer = [...(s.stationer ?? []), { id: 991, k: 'slaktbank', x: 3, y: 3, kvar: 0 } as SIM.Station];
    bearbetaVid(s, p, DJUR.kanin, 1);
    const rens = amountOf(s, 'slaktrens');
    setAmount(s, 'vaxtrest', 6);
    const fore = smutsPunkter(s).length;
    s.now += SIM.HOUR; const smuts = smutsPunkter(s).length;
    harHamtat(s, p, 'sopor', { slaktrens: amountOf(s, 'slaktrens'), vaxtrest: amountOf(s, 'vaxtrest') });
    soporKlar(s, p);
    const h = sophog(s), kvar = resterIByn(s), pa = h.n;
    for (let i = 0; i < 24 * 4; i++) stepSophog(s);
    return [
      [`rensningen ger slaktrens (${rens})`, rens > 0],
      [`resterna i byn syns som smuts (${smuts} punkter)`, smuts >= fore && smuts > 0],
      [`de bärs till sophögen i utkanten (${pa} där, ${kvar} kvar i byn, ${utanforByn(s, h.x, h.y).toFixed(1)} rutor utanför byn)`, pa > 0 && kvar < rens + 6],
      [`på sophögen ruttnar de bort (${s.sophog!.n.toFixed(2)} kvar efter fyra dygn)`, s.sophog!.n < pa * 0.5],
      ['soporna räddar inget och bärs ut på Förbättra (steg 10.11.21)', SIM.ARBETEN.find(a => a.id === 'sopor')?.niva === 8],
    ];
  },
};

SCENARIER.kompost = {
  text: 'Steg 9.7.6: komposten och gödseln. Med tekniken Gödsel blir sophögen en kompost, där resterna och latrinens innehåll med tiden mognar till färdig kompost (många rester till lite kompost); latrinen töms i komposten i stället för att en ny grävs, och bara färdig kompost läggs på fältet och höjer bördigheten',
  kor: () => {
    const { stepKompost, knows, amountOf, setAmount, workOdla, sammanfatta, bordighet, faltRuta, REST } = SIM;
    const s = createState(1, START); klockan(s, 10);
    const p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!; p.tek = { ...(p.tek ?? {}), odling: 1, latrin: 1 };
    s.sophog = { x: 5, y: 5, n: REST.upptack + 5 };
    for (let h = 0; h < 2000 && !knows(p, 'kompost'); h++) { s.now += SIM.HOUR; stepKompost(s); }
    const kom = knows(p, 'kompost');
    const ko = { id: 990, k: 'kompost', x: 5, y: 5, kvar: 0 } as SIM.Station, lat = { id: 989, k: 'latrin', x: 8, y: 5, kvar: 0, fyllt: 1 - 0.5 / SIM.STATION.latrinRymmer } as SIM.Station;
    s.stationer = [...(s.stationer ?? []), ko, lat];
    stepKompost(s);
    const sjalv = lat.fyllt !== 0; // töms inte av sig själv
    p.x = lat.x + 0.5; p.y = lat.y + 0.5; SIM.toaBesok(s, p, lat.id);
    const star = (s.stationer ?? []).includes(lat) && (lat.fyllt ?? 0) >= 1 - 1e-9; // full, men fylls inte igen
    const att = SIM.latrinAttTomma(s) === lat;
    p.task = { act: 'tomma_latrin', ref: lat.id } as unknown as SIM.Task; SIM.latrinTomKlar(s, p);
    const tomd = sjalv && star && att && lat.fyllt === 0 && (ko.kompost?.rest ?? 0) > 0;
    setAmount(s, 'kompost', 0);
    for (let h = 0; h < 24 * 10 && amountOf(s, 'kompost') < 1; h++) { s.now += SIM.HOUR; stepKompost(s); }
    const klar = amountOf(s, 'kompost');
    const f = nyttFalt(s, p, 3, 0, 1, 1, 'bereda', [{ st: 'bereda' }]);
    s.falt = [f]; sammanfatta(f); const i = faltRuta(f, 0); s.bord = { [i]: 0.4 };
    workOdla(s, p, odlaUppg(s, p, 'bereda', f.id), (SIM.ODLING.beredaMin + SIM.ODLING.godslaMin) * 60); // komposten är ett eget arbete på rutan (steg 16.3.199)
    return [
      [`den som odlar märker att det växer bättre vid sophögen och kommer på gödseln (${kom ? 'ja' : 'nej'})`, kom],
      [`sophögen blir komposten; den fulla latrinen fylls inte igen utan väntar, och handlingen Tömmer latrinen tömmer den där (${tomd ? 'ja' : 'nej'}, ${ko.kompost?.rest} rester)`, tomd],
      [`resterna mognar till färdig kompost, ${REST.kompostRest} rester till en (${klar})`, klar >= 1],
      [`den färdiga komposten höjer bördigheten när rutan grävs (0.40 → ${bordighet(s, i).toFixed(2)})`, bordighet(s, i) > 0.4],
    ];
  },
};

SCENARIER.odlare = {
  text: 'Steg 9.7.7: färdigheten Odling, en ny rad i SKILLS som växer av arbetet på fältet, gör arbetet snabbare och skörden större',
  kor: () => {
    const { workOdla, sammanfatta, amountOf, setAmount, SKILLS, ODLING } = SIM;
    const prov = (skill: number) => {
      const s = createState(1, START); klockan(s, 10);
      const p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!; p.tek = { ...(p.tek ?? {}), odling: 1 }; p.skill.odling = skill;
      const f = nyttFalt(s, p, -8, 0, 4, 8, 'mogen', Array.from({ length: 8 }, () => ({ st: 'mogen' as const, g: 'rovor' as const, m: s.now })));
      s.falt = [f]; sammanfatta(f); setAmount(s, 'rovor', 0);
      workOdla(s, p, odlaUppg(s, p, 'mogen', f.id), ODLING.skordaMin * 60 * 4);
      return { rutor: f.r!.filter(r => r.st !== 'mogen').length, rovor: amountOf(s, 'rovor'), skill: p.skill.odling };
    };
    const ovan = prov(0), van = prov(20);
    return [
      [`Odling är en färdighet (${SKILLS.includes('odling') ? 'ja' : 'nej'}), och den växer av arbetet (0 → ${ovan.skill.toFixed(3)})`, SKILLS.includes('odling') && ovan.skill > 0],
      [`den skicklige skördar fler rutor på samma tid (${ovan.rutor} mot ${van.rutor})`, van.rutor > ovan.rutor],
      [`och får mer per ruta (${(ovan.rovor / Math.max(1, ovan.rutor)).toFixed(2)} mot ${(van.rovor / Math.max(1, van.rutor)).toFixed(2)})`, van.rovor / Math.max(1, van.rutor) > ovan.rovor / Math.max(1, ovan.rutor)],
    ];
  },
};

SCENARIER.grodor = {
  text: 'Steg 9.7.8: fler grödor. Kål och bönor är nya rader i GRODOR med olika krav på temperatur, fukt och bördighet: kålen kräver gödsel men tål kyla, bönorna vill ha värme',
  kor: () => {
    const { GRODOR, kravFaktor, HANDLARVAROR } = SIM;
    const s = createState(1, START);
    const f = { id: 1, x: 10, y: 10, w: 1, dir: 1, n: 1, agare: 0, steg: 'vaxer', klara: 0, kvar: 0, rord: 0, r: [{ st: 'vaxer', g: 'kal', v: 0 }] } as SIM.Falt;
    const i = SIM.faltRuta(f, 0);
    s.bord = { [i]: 0.3 }; const mager = kravFaktor(s, f, 0, 'kal', 10);
    s.bord = {}; const bordig = kravFaktor(s, f, 0, 'kal', 10);
    const kallBona = kravFaktor(s, f, 0, 'bonor', 6), varmBona = kravFaktor(s, f, 0, 'bonor', 20);
    return [
      [`kål och bönor är grödor (${GRODOR.kal.namn}, ${GRODOR.bonor.namn}), och fröna finns hos handlarna`, !!GRODOR.kal && !!GRODOR.bonor && HANDLARVAROR.some(v => v.k === 'kalfron') && HANDLARVAROR.some(v => v.k === 'bonor')],
      [`kålen växer inte på mager jord (${mager}) men på bördig (${bordig}), och tål kyla (frost ${GRODOR.kal.frost} grader)`, mager === 0 && bordig === 1 && GRODOR.kal.frost < GRODOR.rovor.frost],
      [`bönorna växer långsamt i kyla (${kallBona}) och bra i värme (${varmBona})`, kallBona < varmBona],
    ];
  },
};

SCENARIER.flerarig = {
  text: 'Steg 9.7.9: bär och fleråriga grödor. Jordgubbarna skördas flera gånger: efter skörden växer de igen, och under istiden dör de inte utan vilar och kommer tillbaka på vårtiden',
  kor: () => {
    const { workOdla, stepOdling, sammanfatta, amountOf, nyKalender } = SIM;
    const s = createState(1, START); klockan(s, 10);
    const p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!; p.tek = { ...(p.tek ?? {}), odling: 1 };
    const f = nyttFalt(s, p, 3, 0, 2, 2, 'mogen', [{ st: 'mogen', g: 'jordgubbar', m: s.now }, { st: 'mogen', g: 'jordgubbar', m: s.now }]);
    s.falt = [f]; sammanfatta(f);
    workOdla(s, p, odlaUppg(s, p, 'mogen', f.id), SIM.ODLING.skordaMin * 60 * 2);
    const igen = f.r!.every(r => r.st === 'vaxer' && r.g === 'jordgubbar'), bar = amountOf(s, 'jordgubbar');
    // fältets ruta (steg 11.1.54): stapeln heter Mogen och tidsraden Mognar
    utanWebblasare(); setByn(s); ui.faltId = f.id; ui.faltRuta = 0; const fr = faltFlik.html!(); ui.faltRuta = -1;
    const faltRuta = /<dt>Mogen<\/dt><dd>/.test(fr) && /<dt>Mognar<\/dt><dd>/.test(fr) && !/<dt>Växer<\/dt>/.test(fr);
    s.kal = nyKalender(s.now, 0); stepOdling(s);
    const vilar = f.r!.every(r => r.st === 'vaxer') && !(s.stat?.frostdod);
    return [
      [`jordgubbarna skördas (${bar}) och växer igen efteråt (${igen ? 'ja' : 'nej'})`, bar > 0 && igen],
      [`under istiden dör de inte utan vilar (${vilar ? 'ja' : 'nej'})`, vilar],
      ['fältets ruta har en ?-knapp som säger vad fältet gör (steg 11.1.55)', /data-hjalp="falt-om"/.test(fr)],
      ['fältets ruta: stapeln heter Mogen och tidsraden Mognar (steg 11.1.54)', faltRuta],
    ];
  },
};

SCENARIER.staket = {
  text: 'Steg 9.7.10: staketet, en byggdel som djuren inte går över, runt fältet. Den som kan tekniken och har grenar sätter en ruta i taget runt familjens fält tills det är inhägnat',
  kor: () => {
    const { staketVal, staketKlar, staketRutor, faltInhagnat, sammanfatta, setAmount, harStaket } = SIM;
    const s = createState(1, START); klockan(s, 10);
    const p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!; p.tek = { ...(p.tek ?? {}), odling: 1, staket: 1 };
    const f = nyttFalt(s, p, 4, 2, 3, 6, 'vaxer', Array.from({ length: 6 }, () => ({ st: 'vaxer' as const, g: 'rovor' as const, v: 0.2 })));
    s.falt = [f]; sammanfatta(f); setAmount(s, 'grenar', 100);
    const rutor = staketRutor(s, f).length, fore = faltInhagnat(s, f);
    let n = 0; for (let st = staketVal(s, p); st && n < 100; st = staketVal(s, p), n++) staketKlar(s, p, st.i);
    return [
      [`runt fältet ska ${rutor} rutor ha staket, och inget finns från början (${fore ? 'inhägnat' : 'öppet'})`, rutor > 0 && !fore],
      [`staketet sätts en ruta i taget av grenar (${n} rutor, ${100 - SIM.amountOf(s, 'grenar')} grenar) tills fältet är inhägnat (${faltInhagnat(s, f) ? 'ja' : 'nej'})`, faltInhagnat(s, f) && n === rutor],
      [`djuren går inte över staketet (${harStaket(s, staketRutor(s, f)[0]) ? 'staket' : 'inget'} på rutan)`, harStaket(s, staketRutor(s, f)[0])],
    ];
  },
};

SCENARIER.skadedjur = {
  text: 'Steg 9.7.11: skadedjur och fågelskrämman. Fåglar äter frön och harar äter plantor; staketet håller hararna ute och fågelskrämman fåglarna',
  kor: () => {
    const { stepOdling, sammanfatta, skrammaKlar, staketRutor, setAmount } = SIM;
    const prov = (v: number, skydd: boolean) => {
      const s = createState(1, START); klockan(s, 12);
      const p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
      const f = nyttFalt(s, p, 4, 3, 8, 40, 'vaxer', Array.from({ length: 40 }, () => ({ st: 'vaxer' as const, g: 'rovor' as const, v })));
      s.falt = [f]; sammanfatta(f);
      if (skydd) { setAmount(s, 'grenar', 4); setAmount(s, 'torrgras', 4); skrammaKlar(s, p, f.id); s.staket = staketRutor(s, f); }
      for (let h = 0; h < 72; h++) { s.now += SIM.HOUR; for (const r of f.r!) if (r.st === 'vaxer') r.v = v; stepOdling(s); }
      return { fagel: s.stat?.fagelAt ?? 0, hare: s.stat?.hareAt ?? 0 };
    };
    const fro = prov(0.05, false), planta = prov(0.6, false), skyddFro = prov(0.05, true), skyddPlanta = prov(0.6, true);
    return [
      [`fåglarna tar fröna (${fro.fagel} gånger på tre dygn), men inte plantorna (${planta.fagel})`, fro.fagel > 0 && planta.fagel === 0],
      [`hararna tar plantorna (${planta.hare} gånger)`, planta.hare > 0],
      [`fågelskrämman håller fåglarna borta (${skyddFro.fagel}) och staketet hararna (${skyddPlanta.hare})`, skyddFro.fagel === 0 && skyddPlanta.hare === 0],
    ];
  },
};

SCENARIER.vaxtsjuk = {
  text: 'Steg 9.7.12: växtsjukdom. En chans per ruta, dragen med spelets slump, som stiger med fukten, med sjuka grannrutor och med många rutor av samma gröda; en sjuk planta växer inte och dör',
  kor: () => {
    const { stepOdling, sammanfatta, VAXTSJUK } = SIM;
    const prov = (fu: number, blandat: boolean, timmar = 24 * 6) => {
      const s = createState(1, START); klockan(s, 12); s.kal = SIM.nyKalender(s.now, 2);
      const p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
      const f = nyttFalt(s, p, 4, 3, 8, 64, 'vaxer', Array.from({ length: 64 }, (_, k) => ({ st: 'vaxer' as const, g: (blandat && k % 2 ? 'arter' : 'rovor') as SIM.GrodaSlag, v: 0.3, fu })));
      s.falt = [f]; sammanfatta(f); s.staket = SIM.staketRutor(s, f); s.skramma = [f.id];
      for (let h = 0; h < timmar; h++) { s.now += SIM.HOUR; for (const r of f.r!) { if (r.st === 'vaxer') { r.fu = fu; r.v = Math.min(r.v ?? 0, 0.5); } } stepOdling(s); }
      return { sjuk: s.stat?.vaxtsjuk ?? 0, dod: s.stat?.vaxtsjukDod ?? 0 };
    };
    const torrt = prov(0.3, false), blott = prov(0.9, false), blandat = prov(0.9, true);
    return [
      [`sjukdomen kommer, och de sjuka plantorna dör (${blott.sjuk} sjuka, ${blott.dod} döda på sex dygn i blöt jord)`, blott.sjuk > 0 && blott.dod > 0],
      [`fukten höjer risken (${torrt.sjuk} sjuka i torr jord mot ${blott.sjuk} i blöt)`, blott.sjuk > torrt.sjuk],
      [`blandade grödor minskar risken (${blandat.sjuk} mot ${blott.sjuk}; samma gröda gör risken ${1 + VAXTSJUK.samma} gånger så stor)`, blandat.sjuk < blott.sjuk],
    ];
  },
};

SCENARIER.trad = {
  text: 'Steg 9.7.13–9.7.14: fruktträd och nötträd. Äppelträdet och hasseln är fleråriga och långsamma: de bär först efter många år men sedan varje år; hasseln växer också vilt, och nötterna plockas på hösten och håller länge',
  kor: () => {
    const { GRODOR, workOdla, sammanfatta, amountOf, FYND, SAKER, richness, VILDA } = SIM;
    const s = createState(1, START); klockan(s, 10);
    const p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!; p.tek = { ...(p.tek ?? {}), odling: 1 };
    const f = nyttFalt(s, p, 3, 0, 2, 2, 'mogen', [{ st: 'mogen', g: 'appeltrad', m: s.now }, { st: 'mogen', g: 'hassel', m: s.now }]);
    s.falt = [f]; sammanfatta(f);
    workOdla(s, p, odlaUppg(s, p, 'mogen', f.id), SIM.ODLING.skordaMin * 60 * 2);
    const igen = f.r!.every(r => r.st === 'vaxer' && (r.v ?? 0) > 0.5);
    let plats: { x: number; y: number } | undefined;
    s.kal = SIM.nyKalender(s.now, 3);
    for (let i = 0; i < SIM.W * SIM.H && !plats; i += 2) if (richness(s, 'hassel', i % SIM.W, Math.floor(i / SIM.W)) > 0.2) plats = { x: i % SIM.W, y: Math.floor(i / SIM.W) };
    const appel = amountOf(s, 'appel'), notter0 = amountOf(s, 'notter');
    setMat(s, {}); // nötterna är mat och plockas när maten i förrådet inte räcker (steg 13.8.6)
    const notter = plats ? froPlock(s, p, { act: 'samla', tx: plats.x, ty: plats.y } as unknown as SIM.Task, 60).notter ?? 0 : 0;
    return [
      [`träden bär först efter många år (äppelträdet ${GRODOR.appeltrad.dygn} dygn, hasseln ${GRODOR.hassel.dygn}, rovorna ${GRODOR.rovor.dygn})`, GRODOR.appeltrad.dygn >= 15 && GRODOR.hassel.dygn >= 10],
      [`efter skörden (${appel} äpplen, ${notter0} nötter) bär de snart igen (${igen ? 'ja' : 'nej'})`, appel > 0 && notter0 > 0 && igen],
      [`hasseln växer vilt (${FYND.hassel.namn}${plats ? ` vid ${plats.x},${plats.y}` : ''}) och ger nötter på hösten (${notter.toFixed(2)}), som kan sättas (${VILDA.hassel.groda})`, notter > 0],
      [`nötterna håller länge (${SAKER.notter!.haller} dygn)`, SAKER.notter!.haller! >= 20],
    ];
  },
};

SCENARIER.rollekavild = {
  lang: true,
  text: 'Steg 9.7.15: röllekan växer vild på kartan, som ett lager i FYND, i stället för att hittas av en slump när man samlar; den syns i två varianter',
  kor: () => {
    const { FYND, richness, step } = SIM;
    const s = createState(1, START); s.kal = SIM.nyKalender(s.now, 2);
    let rutor = 0; for (let i = 0; i < SIM.W * SIM.H; i++) if (richness(s, 'rolleka', i % SIM.W, Math.floor(i / SIM.W)) > 0.25) rutor++;
    s.kal = SIM.nyKalender(s.now, 0); let istid = 0; for (let i = 0; i < SIM.W * SIM.H; i++) if (richness(s, 'rolleka', i % SIM.W, Math.floor(i / SIM.W)) > 0) istid++;
    // röllekan tas i förbifarten, så antalet i en enda by är slump (0–17 på sex dygn): fyra byar räknas ihop (steg 16.3.490)
    const plockat = [3, 4, 5, 6].map(seed => { const b = createState(seed, START); b.kal = SIM.nyKalender(b.now, 2); for (let i = 0; i < 24 * 12 * 6; i++) step(b, 300); return b.stat?.samlat_rolleka ?? 0; });
    return [
      [`röllekan är ett lager på kartan (${FYND.rolleka.namn}) och växer på ${rutor} rutor på sommaren`, rutor > 50],
      [`under istiden växer den inte (${istid} rutor)`, istid === 0],
      // det som plockats räknas, inte det som ligger i förrådet: rövarna kan ha tagit det, eller byn använt det
      [`den som samlar plockar den (${plockat.join(', ')} plockade på sex dygn i var sin by, minst en per by i snitt)`, plockat.reduce((a, n) => a + n, 0) >= plockat.length],
    ];
  },
};

SCENARIER.blommor = {
  text: 'Steg 10.7.3: blommor i krukorna. Ängsblommor växer vilda på gräsmark på våren och sommaren och sätts i lerkrukorna som örterna. Blomman skördas inte: den växer upp på 3 dygn, blommar i 3 dygn, vissnar och kommer igen, och medan den blommar är krukan ett kvalitetssteg finare pynt. Om en ledig kruka får en ört eller en blomma avgör en poäng: byns brist på örten mot ägarens lust till pynt',
  kor: () => {
    const { stepOrtKrukor, addTool, setAmount, amountOf, GRODOR, grodorNu } = SIM;
    const s = createState(1, START); s.kal = SIM.nyKalender(s.now, 2);
    const p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!; p.tek = { ...(p.tek ?? {}), odling: 1 };
    for (const t of SIM.stationerOf(s)) if (t.ag === p.id) t.ag = undefined; // p har inget pynt, så lusten är full
    const ny = () => { const k = addTool(s, 'lerkruka_liten', p); k.hos = undefined; k.x = Math.floor(p.x); k.y = Math.floor(p.y); return k; };
    // ont om rölleka: örten väger mest
    const k1 = ny(); setAmount(s, 'rolleka', 1); setAmount(s, 'blomma', 1);
    const pOrt = SIM.krukPoang(s, p, 'rolleka'), pBlom = SIM.krukPoang(s, p, 'blomma');
    const satt = () => SIM.ortSattaKlar(s, p, SIM.ortSattaVal(s, p)?.t.id); // ägaren sätter växten (steg 10.10.11)
    satt();
    const forst = k1.vaxt?.g;
    // gott om rölleka: blomman väger mest, och byn vill ha en blomma till den lediga krukan
    setAmount(s, 'rolleka', SIM.ORTKRUKA.ortMal); s.now += SIM.HOUR;
    const k2 = ny(); const vill = SIM.blommaVill(s);
    satt();
    const sedan = k2.vaxt?.g, blomKvar = amountOf(s, 'blomma');
    // blomman växer upp på 3 dygn, blommar i 3 och vissnar
    const q0 = SIM.krukaPyntQ(k2);
    let upp = 0; for (; upp < 96 && !SIM.krukaBlommar(k2); upp++) { s.now += SIM.HOUR; stepOrtKrukor(s); }
    const blommar = SIM.krukaBlommar(k2), q1 = SIM.krukaPyntQ(k2), bild = SIM.krukaBild(k2);
    let tim = 0; while (SIM.krukaBlommar(k2) && tim < 24 * 5) { s.now += SIM.HOUR; stepOrtKrukor(s); tim++; }
    const vissnat = !SIM.krukaBlommar(k2) && !!k2.vaxt && amountOf(s, 'blomma') === blomKvar;
    // vilda på gräsmark på våren
    const fynd = SIM.FYND.blomma, ar = fynd.arstid ?? [];
    return [
      [`blomman odlas i kruka (${GRODOR.blomma.plats}) och sås aldrig på fältet`, GRODOR.blomma.plats === 'kruka' && !grodorNu(s).includes('blomma')],
      [`ont om rölleka: örten väger mer (${pOrt.toFixed(2)} mot ${pBlom.toFixed(2)}) och sätts (${forst})`, pOrt > pBlom && forst === 'rolleka'],
      [`gott om rölleka: byn vill ha en blomma (${vill}) och den sätts i den lediga krukan (${sedan})`, vill === 1 && sedan === 'blomma'],
      [`blomman blommar efter ${upp} timmar (3 år i spelet), och krukan är då ett steg finare pynt (${q0} blir ${q1}), ritad med blommorna`, blommar && upp >= 71 && upp <= 73 && q1 === q0 + 1 && !!bild.vaxt?.blommar],
      [`den blommar i ${tim} timmar (${(tim / 24).toFixed(1)} år i spelet), vissnar och kommer igen, och ger inget att skörda`, vissnat && tim >= 70 && tim <= 74],
      [`ängsblommorna växer vilda på gräsmark på våren och sommaren (${ar.join(', ')})`, ar[1] > 0 && ar[2] > 0 && ar[0] === 0 && ar[3] === 0],
    ];
  },
};

SCENARIER.ortkruka = {
  lang: true,
  text: 'Steg 9.7.16 och 10.10.11: örter i krukor. Örterna odlas inte på fälten utan i lerkrukor vid husen (kolumnen plats i GRODOR), och krukorna är också pynt. Ägaren sätter fröet och plockar den mogna örten som arbeten; inget flyttas utan att någon står vid krukan, örten växer lika mycket med korta som med långa slag, en kruka som bärs sås inte, och två tar aldrig samma kruka',
  kor: () => {
    const { stepOrtKrukor, addTool, setAmount, amountOf, GRODOR, grodorNu, ortSattaVal, ortSattaKlar, ortPlockaVal, ortPlockaKlar, ORTKRUKA } = SIM;
    const s = createState(1, START); s.kal = SIM.nyKalender(s.now, 2);
    const [p, q] = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen);
    for (const r of [p, q]) r.tek = { ...(r.tek ?? {}), odling: 1 };
    const kr = addTool(s, 'lerkruka_liten', p); kr.hos = undefined; kr.x = Math.floor(p.x); kr.y = Math.floor(p.y);
    setAmount(s, 'rolleka', 1);
    // ingen står vid krukan: inget sätts av sig självt
    for (let h = 0; h < 24; h++) { s.now += SIM.HOUR; stepOrtKrukor(s); }
    const ingetSatt = !kr.vaxt && amountOf(s, 'rolleka') === 1;
    // den som bär krukan sår inte i den
    kr.hos = p.id; const buren = ortSattaVal(s, p); kr.hos = undefined;
    // en annan arbetar vid krukan: ägaren tar den inte
    q.task = { act: 'ortSatta', ref: kr.id } as never; const tagen = ortSattaVal(s, p); q.task = undefined;
    const v = ortSattaVal(s, p), od0 = p.skill.odling;
    ortSattaKlar(s, p, v?.t.id);
    const satt = v?.t === kr && kr.vaxt?.g === 'rolleka' && amountOf(s, 'rolleka') === 0;
    // örten växer och väntar mogen: ingen plockar den av sig själv
    for (let h = 0; h < 24 * 6; h++) { s.now += SIM.HOUR; stepOrtKrukor(s); }
    const vantar = kr.vaxt?.v === 1 && amountOf(s, 'rolleka') === 0;
    const pv = ortPlockaVal(s, p), qv = ortPlockaVal(s, q);
    ortPlockaKlar(s, p, pv?.id);
    const plockad = amountOf(s, 'rolleka') === ORTKRUKA.plock && kr.vaxt?.v === ORTKRUKA.ater && Number.isInteger(amountOf(s, 'rolleka'));
    // lika mycket med korta som med långa slag
    const v0 = kr.vaxt!.v;
    for (let k = 0; k < 60; k++) stepOrtKrukor(s, 60);
    const kort = kr.vaxt!.v - v0; kr.vaxt!.v = v0;
    stepOrtKrukor(s, 3600);
    const lang = kr.vaxt!.v - v0;
    // i byn: ägaren väljer att plocka den mogna örten. Örten plockas efter hur mycket byn behöver den (steg 16.3.165): ägaren
    // kokar örtte, och röllekan hen plockade har gått åt
    kr.vaxt!.v = 1; const st0 = s.stat?.ortKruka ?? 0;
    p.habit = { ...p.habit, koka_te: 10 }; setAmount(s, 'rolleka', 0);
    tandEld(s, 20);
    setFood(s, 400); setAmount(s, 'ved', 60); // byn har mat och ved, så att Försörjningen kommer i tur
    for (const r of SIM.living(s)) SIM.put(s, 'torrkott', 60, { [r.id]: 60 }); // var och en har egen mat
    kor(s, 24);
    return [
      [`röllekan odlas i kruka (${GRODOR.rolleka.plats}) och sås aldrig på fältet (${grodorNu(s).includes('rolleka') ? 'på fältet' : 'inte på fältet'})`, GRODOR.rolleka.plats === 'kruka' && !grodorNu(s).includes('rolleka')],
      [`inget sätts utan att någon står vid krukan (${ingetSatt ? 'ja' : 'nej'})`, ingetSatt],
      [`en kruka som bärs sås inte (${buren ? 'sås' : 'nej'}), och den som en annan arbetar vid tas inte (${tagen ? 'tas' : 'nej'})`, !buren && !tagen],
      [`ägaren sätter röllekan i sin lediga kruka, och odlingen växer (${satt ? 'ja' : 'nej'}, ${od0.toFixed(3)} → ${p.skill.odling.toFixed(3)})`, satt && p.skill.odling > od0],
      [`den mogna örten väntar i krukan (${(kr.vaxt?.v ?? 0).toFixed(2)})`, vantar],
      [`ägaren plockar den (${pv === kr ? 'ja' : 'nej'}), inte en annan (${qv ? 'ja' : 'nej'}), och får ${ORTKRUKA.plock} hela örter och örten växer igen (${plockad ? 'ja' : 'nej'})`, pv === kr && !qv && plockad],
      [`örten växer lika mycket med korta som med långa slag (${kort.toFixed(4)} och ${lang.toFixed(4)})`, Math.abs(kort - lang) < 1e-9 && kort > 0],
      [`i byn plockar ägaren den mogna örten (${(s.stat?.ortKruka ?? 0) - st0} plock)`, (s.stat?.ortKruka ?? 0) > st0],
    ];
  },
};

SCENARIER.tamdjur = {
  text: 'Steg 9.8.1: de tama djuren är rader i registret TAMDJUR, individer med art, ålder, hunger och ägare. De blir hungriga, matas med slaktrens eller kött av den som har det (färdigheten Djurskötsel växer), svälter ihjäl utan mat, ärvs som redskapen och räknas i byns rikedom',
  kor: () => {
    const { nyttTamdjur, stepTamdjur, mataVal, mataKlar, tamdjurOf, setAmount, rikedomDelar, die, TAM } = SIM;
    const s = createState(1, START); klockan(s, 10);
    const vuxna = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen), p = vuxna[0]!;
    const rik0 = rikedomDelar(s).redskap;
    const h = nyttTamdjur(s, 'hund', p.x + 1, p.y, p.id);
    const rik1 = rikedomDelar(s).redskap;
    for (let i = 0; i < 14; i++) stepTamdjur(s);
    const hungrig = h.hunger;
    setAmount(s, 'slaktrens', 5);
    const val = mataVal(s, p), sk0 = p.skill.skotsel ?? 0;
    mataKlar(s, p, val?.id);
    const matad = h.hunger, sk1 = p.skill.skotsel;
    // djurets ruta (steg 11.1.59): etiketterna i ord som för de vilda djuren, och hungern som Mättnad där full stapel är bra
    // (djur.ts ritar djuren med kartbilden och går inte att köra utan webbläsare, så källan läses)
    const dr = readFileSync(new URL('../../ui/flikar/djur.ts', import.meta.url), 'utf8');
    const djurRuta = ["rd('Ålder'", "${tamMattnadRad(d)}", "rd('Ägare'", "r('Mod'", "rad('Mättnad', 1 - f.hunger", "av artens bästa", "'varg' : 'vargar'"].every(x => dr.includes(x)) && !/rd\('(🍖|🧑|🕓|🐔)'|rad\('(🍖|❤|💧)'/.test(dr) && tamMattnadRad({ art: 'far', hunger: 0.3 }).includes('<span>70 %</span>');
    // ägaren dör: fåret ärvs (hunden går till den som matat den mest, steg 9.8.3)
    const fa = nyttTamdjur(s, 'far', p.x, p.y + 1, p.id); fa.hunger = 0;
    p.partner = undefined; const barn0 = vuxna[1]!; barn0.mother = p.id; /* en arvinge som säkert finns: ett vuxet barn */
    const barn = SIM.living(s).filter(q => q.mother === p.id || q.father === p.id);
    die(s, p, 'sjukdom');
    const arvinge = fa.agare === barn0.id;
    // ett får utan mat svälter ihjäl
    const f = nyttTamdjur(s, 'far', p.x, p.y + 2);
    for (let i = 0; i < 24 + TAM.svaltTim + 2; i++) stepTamdjur(s);
    return [
      ['djurets ruta har etiketterna i ord (Ålder, Mättnad, Ägare, Mod) som de vilda djuren, styrkan av artens bästa och flocken med artens namn (steg 11.1.59)', djurRuta],
      [`hunden räknas i byns rikedom (${Math.round(rik0)} → ${Math.round(rik1)})`, rik1 > rik0],
      [`hungern växer med tiden (${hungrig.toFixed(2)})`, hungrig > TAM.matas],
      [`den som äger hunden och har slaktrens matar den (${val ? 'vald' : 'inte vald'}, hunger ${hungrig.toFixed(2)} → ${matad.toFixed(2)})`, !!val && matad < hungrig],
      [`djurskötseln växer (${sk0.toFixed(3)} → ${sk1.toFixed(3)})`, sk1 > sk0],
      [`fåret ärvs av barnet när ägaren dör (${barn.length} barn, ägare nu ${fa.agare ?? 'byn'})`, arvinge],
      [`ett djur utan mat dör av hunger (${tamdjurOf(s).includes(f) ? 'lever' : 'dött'})`, !tamdjurOf(s).includes(f)],
    ];
  },
};

SCENARIER.valp = {
  text: 'Steg 9.8.2: vargvalpen blir hund. När jägarna fällt flocken står valpen kvar; svälter byn äts den, annars vill den jägare som har mest Empati ta hem den, och det lyckas efter jaktfärdigheten',
  kor: () => {
    const { vargValp, tamdjurOf, setAmount, amountOf } = SIM;
    // byn svälter: valpen äts
    const s = createState(1, START); klockan(s, 10);
    setMat(s, {});
    const jagare = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen).slice(0, 3);
    vargValp(s, jagare);
    const aten = !tamdjurOf(s).length && amountOf(s, 'vargkott') > 0;
    // byn har mat: den med mest empati tar hem den
    let hund: SIM.Tamdjur | undefined, vem = '', mest = '', bort = 0;
    for (let seed = 1; seed <= 12 && !hund; seed++) {
      const t = createState(seed, START); klockan(t, 10); setAmount(t, 'torrkott', 200);
      const j = SIM.living(t).filter(r => SIM.ageOf(r, t.now) >= SIM.ALDER.vuxen).slice(0, 3);
      for (const q of j) q.skill.jakt = 12;
      vargValp(t, j);
      hund = tamdjurOf(t)[0];
      if (!hund) { bort++; continue; }
      vem = SIM.byId(t, hund.agare!)!.name;
      mest = [...j].sort((a, b) => SIM.stat(b, 'empati', t.now) - SIM.stat(a, 'empati', t.now))[0].name;
    }
    return [
      [`svälter byn äts valpen (${aten ? 'åts' : 'åts inte'})`, aten],
      [`annars tar den jägare med mest empati hem den och den blir en hund (${vem || 'ingen'}, mest empati: ${mest}, ${bort} sprang bort)`, !!hund && hund.art === 'hund' && vem === mest],
      [`hunden är lojal mot den som bar hem den (${hund?.lojal ?? 0})`, (hund?.lojal ?? 0) > 0.5],
    ];
  },
};

SCENARIER.hund = {
  text: 'Steg 9.8.3: hundens lojalitet. Den följer ägaren, lojaliteten växer när ägaren matar den och sjunker när den svälter; under gränsen byter den till den som matat den mer, och när ägaren dör går den till den som matat den mest',
  kor: () => {
    const { nyttTamdjur, tamdjurOf, stepTamdjur, mataKlar, setAmount, HUND } = SIM;
    const s = createState(3, START); klockan(s, 10); setAmount(s, 'kott', 50);
    const [a, b] = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen);
    const h = nyttTamdjur(s, 'hund', a.x + 20, a.y, a.id); h.lojal = 0.5; h.hunger = 0.6;
    mataKlar(s, a, h.id);
    const efterMat = h.lojal!;
    let folj = 0;
    for (let i = 0; i < 24; i++) { h.hunger = 0; stepTamdjur(s); if (Math.hypot(h.x - a.x, h.y - a.y) <= HUND.folj + 0.01) folj++; }
    // b matar hunden, sedan svälter den tills den byter
    for (let i = 0; i < 3; i++) { h.hunger = 0.6; mataKlar(s, b, h.id); }
    let bytte = false;
    for (let i = 0; i < 200 && !bytte; i++) { h.hunger = 1; h.svalt = 0; stepTamdjur(s); bytte = h.agare === b.id; }
    // b dör: hunden går till a, som också matat den
    b.died = s.now; stepTamdjur(s);
    const arv = tamdjurOf(s)[0]?.agare === a.id;
    // a dör och ingen annan matat: den rymmer
    a.died = s.now; stepTamdjur(s);
    return [
      [`lojaliteten växer när ägaren matar den (0,5 → ${efterMat.toFixed(2)})`, efterMat > 0.5],
      [`en lojal hund följer ägaren (${folj} av 24 timmar nära)`, folj >= 8],
      [`en hungrig hund byter till den som matat den mer`, bytte],
      [`när ägaren dör går den till den som matat den mest`, arv],
      [`utan någon som matat den rymmer den (${tamdjurOf(s).length} hundar kvar)`, !tamdjurOf(s).length && (s.stat?.hundRymde ?? 0) > 0],
    ];
  },
};

// en färdig vattenho med vatten i hagen h, om hagen inte når vattnet: utan vatten vallas inga djur dit (steg 15.1.144)
const medHo = (s: SIM.State, h?: SIM.Hage) => {
  if (!h || SIM.hageVidVatten(s, h) || SIM.hoI(s, h)) return;
  for (let y = h.y; y < h.y + h.h; y++) for (let x = h.x; x < h.x + h.w; x++) if (!SIM.blocked(s, x + 0.5, y + 0.5)) {
    s.stationer = [...(s.stationer ?? []), { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'vattenho', x, y, kvar: 0, vatten: SIM.HO.rymmer } as unknown as SIM.Station]; SIM.touch(s); return;
  }
};

SCENARIER.hage = {
  text: 'Steg 9.8.4: hagen. Byn med betesdjur märker ut en hage och sätter staket runt den, djuren leds in med rep och betar gräset, buskarna och ungträden; staketet slits, och genom ett hål rymmer djuren',
  kor: () => {
    const { nyttTamdjur, stepTamdjur: stegaDjur, stepHagar, hagarOf, hageVal, hageKlar, hageHel, vallaVal, vallaKlar, hageRutor, setAmount, groundOf, hageKant, tamdjurOf } = SIM;
    const s = createState(5, START); klockan(s, 10);
    const stepTamdjur = (q: typeof s) => { stegaDjur(q); stepHagar(q); SIM.betesdjurSteg(q, 3600); }; // djuren går till betesrutan och äter (steg 16.1.163)
    const p = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)[0];
    (p.tek ??= {}).staket = 1; setAmount(s, 'grenar', 400); setAmount(s, 'rep', 2);
    const m = SIM.bynsMitt(s);
    const f1 = nyttTamdjur(s, 'far', m.x, m.y), f2 = nyttTamdjur(s, 'get', m.x + 1, m.y);
    const mat = SIM.hageUppgift(s, p); if (mat?.ref === -1) SIM.hageKlar(s, p, -1); // hagen är ett projekt: någon märker ut den (steg 10.2.36)
    const h = hagarOf(s)[0];
    let n = 0;
    for (let v = hageVal(s, p); v && n < 200; v = hageVal(s, p), n++) hageKlar(s, p, v.i);
    const hel = !!h && hageHel(s, h);
    medHo(s, h);
    for (let d = vallaVal(s, p); d; d = vallaVal(s, p)) vallaKlar(s, p, d.id);
    const inne = tamdjurOf(s).every(d => d.hage === h?.id);
    const g = groundOf(s), gras0 = h ? hageRutor(h).reduce((a, i) => a + g.cover[i], 0) : 0;
    const satt0 = s.staket?.length ?? 0;
    for (let i = 0; i < 48; i++) { stepTamdjur(s); f1.hunger = Math.max(f1.hunger, 0.3); }
    const gras1 = h ? hageRutor(h).reduce((a, i) => a + g.cover[i], 0) : 0;
    // ett hål i staketet: djuren rymmer
    if (h) { const k = hageKant(s, h)[3]; s.staket = s.staket!.filter(j => j !== k); }
    for (let i = 0; i < 200 && tamdjurOf(s).some(d => d.hage !== undefined); i++) stepTamdjur(s);
    const rymt = tamdjurOf(s).filter(d => d.hage === undefined).length;
    return [
      [`någon märker ut en hage när byn har betesdjur, så stor som de behöver (${h ? `${h.w} × ${h.h}` : 'ingen'}, projektet hage, steg 10.2.36)`, mat?.ref === -1 && SIM.projektVarde(s, 'hage') >= 0 && !!h && h.w === SIM.hageSida(s)],
      [`staketet sätts runt hela hagen (${n} rutor)`, hel],
      [`djuren leds in i hagen med rep`, inne],
      [`djuren betar gräset (${gras0.toFixed(1)} → ${gras1.toFixed(1)})`, gras1 < gras0],
      [`hagens staket byggdes (${satt0} rutor)`, satt0 > 0],
      [`genom ett hål rymmer djuren (${rymt} av ${tamdjurOf(s).length})`, rymt > 0],
      [`ett rymt djur leds tillbaka när hålet lagats`, (() => { for (let v = hageVal(s, p); v; v = hageVal(s, p)) hageKlar(s, p, v.i); for (let d = vallaVal(s, p); d; d = vallaVal(s, p)) vallaKlar(s, p, d.id); return tamdjurOf(s).every(d => d.hage !== undefined); })()],
      [`fåret och geten lever (${[f1, f2].filter(d => d.dog === undefined).length})`, f1.dog === undefined && f2.dog === undefined],
      ...(() => { /* steg 16.3.49: djuret står kvar där det kommit fram till until, och det hungriga behåller sitt mål tills det är framme */
        if (!h) return [['en hage att pröva stunden i', false]] as [string, boolean][];
        const W = SIM.W, rutor = hageRutor(h).filter(i => !SIM.blocked(s, i % W + 0.5, Math.floor(i / W) + 0.5));
        const langst = (x: number, y: number) => rutor.reduce((b, i) => Math.hypot(i % W + 0.5 - x, Math.floor(i / W) + 0.5 - y) > Math.hypot(b % W + 0.5 - x, Math.floor(b / W) + 0.5 - y) ? i : b);
        const d = f1, sek = (n: number) => { s.now += n * SIM.SEC; SIM.betesdjurSteg(s, n); };
        // det hungriga fåret på väg till rutan längst bort i hagen: valet varje sekund ger det inget nytt mål förrän det är framme
        d.hunger = 1; d.torst = 0;
        const j = langst(d.x, d.y), mal = { x: j % W + 0.5, y: Math.floor(j / W) + 0.5, i: j, slag: 'gras' as const };
        groundOf(s).cover[j] = 1; d.mal = { ...mal };
        let beholl = true, t = 0;
        for (; t < 3600 && d.mal?.until === undefined; t++) { stepHagar(s, 1); d.torst = 0; if (d.mal?.until === undefined && (d.mal?.x !== mal.x || d.mal?.y !== mal.y)) beholl = false; sek(1); }
        const framme = d.mal?.until !== undefined && d.x === mal.x && d.y === mal.y;
        // framme står det kvar till until, också när det är mätt och valet görs varje minut; sedan går det vidare
        const tA = s.now, until = d.mal?.until ?? s.now, x0 = d.x, y0 = d.y;
        let stod = true, vidare = false;
        for (let k = 0; k < 3 * 3600 && !vidare; k += 10) {
          d.hunger = 0; d.torst = 0;
          if (k % 60 === 0) stepHagar(s, 60);
          sek(10);
          if (s.now < until && (d.x !== x0 || d.y !== y0 || d.mal?.until !== until)) stod = false;
          if (s.now >= until && d.mal?.until !== until) vidare = true;
        }
        return [
          [`det hungriga fåret behåller sitt mål tills det är framme (${beholl ? 'ja' : 'nej'}, framme efter ${t} sekunder: ${framme ? 'ja' : 'nej'})`, beholl && framme && t > 1],
          [`framme står det kvar till until (${stod ? 'ja' : 'nej'}), och sedan får det ett nytt mål (${vidare ? 'ja' : 'nej'}, stunden ${((until - tA) / SIM.HOUR).toFixed(2)} timmar)`, stod && vidare && until > tA],
        ] as [string, boolean][];
      })(),
      (() => { /* staketet slits: en ruta går sönder av sig själv (chans per timme, HAGE.slit), så vi väntar tills det hänt */
        const sonder0 = Number(s.stat?.staketSonder ?? 0), rutor0 = s.staket?.length ?? 0; let t = 0;
        for (; t < 6000 && Number(s.stat?.staketSonder ?? 0) === sonder0; t++) { for (const d of tamdjurOf(s)) d.hunger = 0; stepTamdjur(s); }
        const sonder1 = Number(s.stat?.staketSonder ?? 0), rutor1 = s.staket?.length ?? 0;
        return [`staketet slits: en ruta går sönder (${sonder0} → ${sonder1} efter ${t} timmar, ${rutor0} → ${rutor1} rutor)`, sonder1 > sonder0 && rutor1 < rutor0] as [string, boolean];
      })(),
    ];
  },
};

SCENARIER.boskap = {
  text: 'Steg 9.8.5: får och getter köps av handlaren som levande djur och blir djur som ägs av köparen; på våren får en vuxen hona unga om det finns en hane av arten; fårens ull växer ut och klipps med kniven',
  kor: () => {
    const { stepBoskap, tamdjurOf, put, setAmount, amountOf, klippVal, klippKlar, kalender, VAR, HANDLARVAROR, hona } = SIM;
    const s = createState(2, START); klockan(s, 10);
    const p = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)[0];
    const iHandeln = HANDLARVAROR.some(w => w.k === 'levfar') && HANDLARVAROR.some(w => w.k === 'levget');
    put(s, 'levfar', 2, { [p.id]: 2 });
    stepBoskap(s);
    const far = tamdjurOf(s).filter(d => d.art === 'far');
    const agda = far.every(d => d.agare === p.id), kvar = amountOf(s, 'levfar');
    // könet slumpas (steg 10.2.42): bland många djur blir det både honor och hanar; provet gör de två köpta till ett par
    const manga = Array.from({ length: 20 }, (_, i) => SIM.nyttTamdjur(createState(2, START), 'far', 1, 1, undefined, s.now - i)).concat(Array.from({ length: 20 }, () => SIM.nyttTamdjur(s, 'get', 1, 1)));
    const blandat = manga.some(hona) && manga.some(q => !hona(q));
    s.tamdjur = (s.tamdjur ?? []).filter(d => d.art === 'far'); far[0].hona = true; far[1].hona = false;
    // ullen klipps med kniven
    setAmount(s, 'kniv', 1);
    const ull0 = amountOf(s, 'ull'), d = klippVal(s, p);
    if (d) klippKlar(s, p, d.id);
    const ull1 = amountOf(s, 'ull');
    // våren: honan får unga, när betet i en hage och höet räcker för ett till (steg 10.2.33)
    const var0 = kalender(s).ai === VAR;
    const hg = { id: 1, x: Math.floor(p.x) - 4, y: Math.floor(p.y) - 4, w: 8, h: 8 }; s.hagar = [hg]; for (const q of tamdjurOf(s)) q.hage = hg.id; medHo(s, hg);
    for (const i of SIM.hageRutor(hg)) SIM.groundOf(s).cover[i] = 1;
    setAmount(s, 'torrgras', 200);
    let h = 0;
    for (; h < 160 && kalender(s).ai === VAR && tamdjurOf(s).length <= 2; h++) { s.now += SIM.HOUR; for (const q of tamdjurOf(s)) q.hunger = 0; stepBoskap(s); }
    const unga = tamdjurOf(s).length - 2;
    return [
      [`handlaren har får och getter med sig`, iHandeln],
      [`det köpta blir ${far.length} får som ägs av köparen, och varan är borta (${kvar})`, far.length === 2 && agda && kvar < 1],
      [`könet slumpas, så bland många djur finns både honor och hanar`, blandat && far.some(hona) && far.some(q => !hona(q))],
      [`fåret klipps med kniven och ger ull (${ull0} → ${ull1})`, !!d && ull1 - ull0 === SIM.tamArt('far').ull],
      [`ullen växer ut igen (${(far.find(q => q.id === d?.id)?.ull ?? 0).toFixed(2)})`, (far.find(q => q.id === d?.id)?.ull ?? 0) > 0],
      [`på våren får honan ${unga} lamm (${h} timmar)`, var0 && unga >= 1],
    ];
  },
};

SCENARIER.hagflytt = {
  text: 'Steg 9.8.6: flytta djuren. När hagen betats ner märker någon ut en ny hage, och handlingen valla leder ett djur i ett rep dit, eller hela flocken med en hund som är lojal nog; den gamla hagen står kvar och växer igen av sig själv tills betet där räcker för flocken igen (steg 16.3.119)',
  kor: () => {
    const { nyttTamdjur, hagarOf, hageVal, hageKlar, vallaVal, vallaKlar, hageRutor, setAmount, groundOf, tamdjurOf, nedbetad, djurIHagen } = SIM;
    const matUt = () => { const u = SIM.hageUppgift(s, p); if (u?.ref === -1) hageKlar(s, p, -1); }; // hagen är ett projekt (steg 10.2.36)
    const s = createState(5, START); klockan(s, 10);
    const p = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)[0];
    (p.tek ??= {}).staket = 1; setAmount(s, 'grenar', 800); setAmount(s, 'rep', 2);
    const m = SIM.bynsMitt(s);
    nyttTamdjur(s, 'far', m.x, m.y); nyttTamdjur(s, 'far', m.x + 1, m.y); nyttTamdjur(s, 'get', m.x, m.y + 1);
    const bygg = () => { for (let v = hageVal(s, p), n = 0; v && n < 400; v = hageVal(s, p), n++) hageKlar(s, p, v.i); };
    matUt(); bygg(); medHo(s, hagarOf(s)[0]);
    for (let d = vallaVal(s, p); d; d = vallaVal(s, p)) vallaKlar(s, p, d.id);
    const h1 = hagarOf(s)[0];
    // hagen har betats ner till bar jord (att djuren i en för liten hage betar ner den prövar scenariot hagtrang, steg 16.3.119)
    const g = groundOf(s);
    for (const i of hageRutor(h1)) { g.cover[i] = SIM.BAR; g.trees[i] = 0; if (g.buske) g.buske[i] = 0; }
    const ned = nedbetad(s, h1);
    matUt();
    const ny = hagarOf(s).length;
    bygg(); medHo(s, hagarOf(s)[1]);
    const d1 = vallaVal(s, p);
    if (d1) vallaKlar(s, p, d1.id);
    const flyttad = djurIHagen(s, h1).length;
    // med en lojal hund flyttas resten på en gång
    const hund = nyttTamdjur(s, 'hund', p.x, p.y, p.id); hund.lojal = 0.9;
    const d2 = vallaVal(s, p);
    if (d2) vallaKlar(s, p, d2.id);
    const kvar = djurIHagen(s, h1).length;
    // den gamla hagen växer igen av sig själv: bara markens egen rad i TAKTER räknas, timme för timme, tills betet där räcker för
    // flocken igen så länge att den kan flyttas tillbaka (malHage, minst dubbelt flyttDygn), eller högst sex dygn (sex år i spelet)
    const h2 = hagarOf(s).find(h => h !== h1)!, n = SIM.atarSom(SIM.betesdjurOf(s)), mat0 = SIM.hageMat(s, h1);
    let tim = 0;
    for (; tim < 6 * 24 && SIM.malHage(s, n, h2, true) !== h1; tim++) SIM.taktRader(s, ['growGround'], 3600);
    const mat1 = SIM.hageMat(s, h1), tillbaka = SIM.malHage(s, n, h2, true) === h1;
    return [
      [`hagen är nedbetad när betet tar slut`, ned],
      [`någon märker ut en ny hage (${ny} hagar)`, ny === 2],
      [`valla leder ett djur i rep till den nya hagen (${3 - flyttad} av 3 flyttade)`, flyttad === 2],
      [`med en lojal hund flyttas resten på en gång (${kvar} kvar i den gamla)`, kvar === 0],
      [`den gamla hagen står kvar`, hagarOf(s).includes(h1) && tamdjurOf(s).length === 4],
      [`den gamla hagen växer igen av sig själv, och betet kommer tillbaka (hunger betet stillar ${mat0.toFixed(1)} → ${mat1.toFixed(1)} på ${tim} timmar)`, mat1 > mat0 && tillbaka],
    ];
  },
};

SCENARIER.tamslakt = {
  text: 'Steg 9.8.7: slakt av tamdjur och slaktrens. Ett gammalt får, en hane när flocken blivit för stor och djur när byn svälter avlivas och slaktas vid slaktbänken som viltet; slakten ger slaktrens som hunden äter, och fiskrensen blir agn',
  kor: () => {
    const { nyttTamdjur, avlivaVal, avlivaKlar, slaktOrsak, setAmount, amountOf, DJUR, canProcess, mataVal, tamdjurOf, hona, DAY } = SIM;
    const s = createState(3, START); klockan(s, 10);
    const p = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)[0];
    (s.stationer ??= []).push({ id: 9901, k: 'slaktbank', x: Math.floor(p.x) + 2, y: Math.floor(p.y), kvar: 0 }); SIM.touch(s);
    (p.tek ??= {}).kniv = 1; setAmount(s, 'kniv', 1); setAmount(s, 'kott', 200);
    const gammal = nyttTamdjur(s, 'far', p.x + 1, p.y, undefined, s.now - 9 * DAY);
    const ung = nyttTamdjur(s, 'far', p.x + 1, p.y + 1, undefined, s.now - 2 * DAY);
    const val = avlivaVal(s, p);
    if (val) avlivaKlar(s, p, val.id);
    const ungOrsak = slaktOrsak(s, ung), ungKvar = tamdjurOf(s).includes(ung); /* innan flocken fylls på */
    const kropp = amountOf(s, 'slaktfar');
    const rens0 = amountOf(s, 'slaktrens'), horn0 = amountOf(s, 'djurhorn'), skinn0 = amountOf(s, 'farskinn');
    const kan = canProcess(s, p, DJUR.far);
    if (kan) bearbetaVid(s, p, DJUR.far, 2);
    const rens1 = amountOf(s, 'slaktrens');
    // hunden äter slaktrensen
    const hund = nyttTamdjur(s, 'hund', p.x, p.y, p.id); hund.hunger = 0.9;
    const mat = mataVal(s, p) === hund && SIM.foderFor(s, p, hund) === 'slaktrens';
    // fisken ger fiskrens, inte slaktrens
    setAmount(s, 'abborre', 2);
    bearbetaVid(s, p, DJUR.abborre, 1);
    const fiskrens = amountOf(s, 'fiskrens'), rens2 = amountOf(s, 'slaktrens');
    // flera djur: det som är minst värt att behålla slaktas först, en hane före en hona (steg 10.2.33)
    const flock = [ung]; for (let i = 0; flock.length < 8; i++) flock.push(nyttTamdjur(s, 'far', p.x, p.y, undefined, s.now - 2 * DAY));
    const hane = flock.find(d => !hona(d)), honan = flock.find(d => hona(d));
    return [
      [`det gamla fåret väljs och avlivas (${val === gammal ? 'det gamla' : val ? 'ett annat' : 'inget'})`, val === gammal && !tamdjurOf(s).includes(gammal)],
      [`det unga fåret slaktas inte (${ungOrsak ?? '–'})`, ungKvar && !ungOrsak],
      [`det avlivade fåret ligger vid slaktbänken (${kropp})`, kropp === 1],
      [`det slaktas som viltet och ger horn, skinn och slaktrens (horn ${horn0} → ${amountOf(s, 'djurhorn')}, fårskinn ${skinn0} → ${amountOf(s, 'farskinn')}, rens ${rens0} → ${rens1})`, kan && amountOf(s, 'djurhorn') > horn0 && amountOf(s, 'farskinn') > skinn0 && rens1 > rens0],
      [`hunden får slaktrensen`, mat],
      [`fisken ger fiskrens till agn (${fiskrens}), inte slaktrens (${rens1} → ${rens2})`, fiskrens >= 1 && rens2 === rens1],
      [`en hane är mindre värd att behålla än en hona (${SIM.behallVarde(s, hane!).toFixed(2)} mot ${SIM.behallVarde(s, honan!).toFixed(2)}), så att hanen slaktas först när betet, höet eller maten inte räcker`, SIM.behallVarde(s, hane!) < SIM.behallVarde(s, honan!)],
    ];
  },
};

SCENARIER.ko = {
  text: 'Steg 10.10.1: kon. Handlaren säljer kon dyrare än fåret; hon blir hungrig dubbelt så fort, betar av hagen dubbelt så fort och behöver dubbelt så mycket hö över istiden. Hon ger 4 mjölk i den minsta krukan som rymmer allt (annars den största, och resten stannar i henne), och slakten ger mycket kött, ben, hud, talg och horn',
  kor: () => {
    const { nyttTamdjur, stepTamdjur, stepBoskap, mjolkaVal, mjolkaKlar, addTool, setAmount, amountOf, tamdjurOf, hoRacker, betesTal, HANDLARVAROR, DJUR, canProcess, tamArt, DAY, VINTER } = SIM;
    const s = createState(4, START); klockan(s, 10);
    const p = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)[0];
    const iHandeln = HANDLARVAROR.some(w => w.k === 'levko'), pris = SIM.grundvarde('levko'), farPris = SIM.grundvarde('levfar'); // den levande varan är värd det som slaktas ur arten (steg 16.3.94)
    // den köpta kon blir ett djur
    setAmount(s, 'levko', 1); stepBoskap(s);
    const ko = tamdjurOf(s).find(d => d.art === 'ko');
    const far = nyttTamdjur(s, 'far', p.x + 2, p.y, undefined, s.now - 3 * DAY);
    if (ko) { ko.x = p.x + 1; ko.y = p.y; ko.hona = true; }
    ko!.hunger = 0; far.hunger = 0;
    for (let h = 0; h < 6; h++) stepTamdjur(s);
    const hk = ko?.hunger ?? 0, hf = far.hunger;
    // höet över istiden: kon räknas som två får
    const tal = betesTal(s);
    setAmount(s, 'torrgras', 3 * VINTER.hoPerDjur - 1); const for1 = hoRacker(s);
    setAmount(s, 'torrgras', 3 * VINTER.hoPerDjur); const for2 = hoRacker(s);
    // mjölken: den minsta krukan som rymmer allt
    const liten = addTool(s, 'lerkruka_liten', p), mellan = addTool(s, 'lerkruka_mellan', p), stor = addTool(s, 'lerkruka_stor', p);
    for (const k of [liten, mellan, stor]) k.hos = undefined;
    ko!.mjolk = 1; ko!.hunger = 0;
    const v1 = mjolkaVal(s, p); if (v1) mjolkaKlar(s, p, v1.id);
    const nMellan = mellan.inne?.n ?? 0, iMellan = nMellan === 4 && !liten.inne && !stor.inne;
    // bara en liten kruka ledig: hon ger det som ryms, resten stannar i henne
    for (const k of [mellan, stor]) k.inne = { v: 'saft', n: SIM.karRymmer(k) }; // de större är fulla av saft: en kruka som bara blivit kvar i en hand är ledig (steg 16.3.446)
    ko!.mjolk = 1;
    const v2 = mjolkaVal(s, p); if (v2) mjolkaKlar(s, p, v2.id);
    const rest = ko!.mjolkRest ?? 0, iLiten = liten.inne?.n ?? 0;
    // slakten
    setAmount(s, 'slaktko', 1); (p.tek ??= {}).kniv = 1; setAmount(s, 'kniv', 1);
    (s.stationer ??= []).push({ id: 9902, k: 'slaktbank', x: Math.floor(p.x) + 2, y: Math.floor(p.y), kvar: 0 }); SIM.touch(s);
    p.skill.jakt = 0; // köttet följer jakten (kottFaktor)
    const kan = canProcess(s, p, DJUR.ko);
    if (kan) bearbetaVid(s, p, DJUR.ko, DJUR.ko.maxTim);
    const kott = amountOf(s, 'kokott'), hud = amountOf(s, 'kohud'), ben = amountOf(s, 'ben'), talg = amountOf(s, 'talg');
    return [
      [`handlaren säljer kor, dyrare än fåren (${pris.toFixed(1)} mot ${farPris.toFixed(1)})`, iHandeln && pris > 0 && pris > farPris],
      ['den köpta kon blir byns ko', !!ko && amountOf(s, 'levko') === 0],
      [`kon blir hungrig dubbelt så fort som fåret (${hk.toFixed(3)} mot ${hf.toFixed(3)})`, Math.abs(hk - 2 * hf) < 1e-9 && hf > 0],
      [`en ko och ett får äter som tre får (${tal}), och höet räcker först vid ${3 * VINTER.hoPerDjur} (${for1} → ${for2})`, tal === 3 && !for1 && for2],
      [`mjölken hälls i den minsta krukan som rymmer allt (${nMellan} i den mellanstora)`, iMellan],
      [`finns bara en liten kruka får den det som ryms och resten stannar i kon (${iLiten} i krukan, ${rest} kvar)`, iLiten === 2 && rest === 2],
      [`kon ger ${tamArt('ko').mjolk} mjölk, geten ${tamArt('get').mjolk}`, tamArt('ko').mjolk === 4 && tamArt('get').mjolk === 2],
      [`slakten ger 20 kött, 4 hudar, 5 ben och 5 talg (${kott} av ${SIM.kottAv(p, 20)} efter jakten, ${hud}, ${ben}, ${talg})`, kan && kott === SIM.kottAv(p, 20) && hud === 4 && ben >= 5 && talg >= 5],
    ];
  },
};

SCENARIER.mjolk = {
  text: 'Steg 9.8.8: mjölken. En vuxen get som inte är hungrig får mjölk utom i istiden; hon mjölkas i en lerkruka, och mjölken dricks av den törstige som är hemma: den släcker törsten och fyller protein',
  kor: () => {
    const { nyttTamdjur, stepBoskap, mjolkaVal, mjolkaKlar, addTool, vatskaAv, drickHemma: drickDryck, naringNu, DAY } = SIM;
    const s = createState(4, START); klockan(s, 10);
    const p = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)[0];
    const g = nyttTamdjur(s, 'get', p.x + 1, p.y, undefined, s.now - 3 * DAY);
    g.hona = true; // en hona (den första geten i byn är annars en hane)
    const ingenKruka = !mjolkaVal(s, p);
    const kr = addTool(s, 'lerkruka_mellan', p); kr.hos = undefined;
    for (let h = 0; h < 24; h++) { g.hunger = 0; stepBoskap(s); }
    const val = mjolkaVal(s, p);
    if (val) mjolkaKlar(s, p, val.id);
    const mjolk = vatskaAv(s, 'mjolk');
    const n0 = naringNu(p).protein;
    p.torst = 0.3; (p.naring ??= { ...naringNu(p) }).protein = 0.2; p.hunger = SIM.mattnad(p.naring);
    drickDryck(s, p);
    const drack = vatskaAv(s, 'mjolk') === mjolk - 1 && p.torst > 0.3, prot = naringNu(p).protein;
    // i istiden får geten ingen mjölk
    g.mjolk = 0; s.kal = SIM.nyKalender(s.now, SIM.ISTID);
    for (let h = 0; h < 24; h++) { g.hunger = 0; stepBoskap(s); }
    const istid = g.mjolk ?? 0;
    return [
      [`utan ledig kruka mjölkas ingen`, ingenKruka],
      [`geten får mjölk och mjölkas i krukan (${mjolk} delar)`, val === g && mjolk >= 1],
      [`den törstige dricker mjölken (törst ${p.torst.toFixed(2)})`, drack],
      [`mjölken fyller protein (${n0.toFixed(2)} → 0,20 → ${prot.toFixed(2)})`, prot > 0.2],
      [`i istiden får geten ingen mjölk (${istid})`, istid === 0],
    ];
  },
};

SCENARIER.slatter = {
  text: 'Steg 9.8.9: djurens vinter. Byn med hage och betesdjur märker ut en slåtteräng; på sensommaren slås den med skäran till hö. I istiden står djuren i fähuset och ger gödsel till komposten; de som inte får plats fryser ihjäl, och på hösten slaktar byn de djur den inte har hö till',
  kor: () => {
    const { nyttTamdjur, stepVinter, hageVal, hageKlar, angarOf, angRutor, slaVal, slaKlar, setAmount, amountOf, addTool, groundOf, tamdjurOf, HIGH, VINTER, fahusAkut, mataVal, foderFor, slaktOrsak, DAY } = SIM;
    const s = createState(5, START); klockan(s, 10);
    const p = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)[0];
    (p.tek ??= {}).staket = 1; setAmount(s, 'grenar', 800); setAmount(s, 'rep', 2); setAmount(s, 'torrgras', 0);
    const m = SIM.bynsMitt(s);
    const djur = [nyttTamdjur(s, 'far', m.x, m.y, undefined, s.now - 3 * DAY), nyttTamdjur(s, 'far', m.x + 1, m.y, undefined, s.now - 3 * DAY), nyttTamdjur(s, 'far', m.x + 1, m.y + 1, undefined, s.now - 3 * DAY), nyttTamdjur(s, 'get', m.x, m.y + 1, undefined, s.now - 3 * DAY)];
    hageKlar(s, p, -1); for (let v = hageVal(s, p), n = 0; v && n < 400; v = hageVal(s, p), n++) hageKlar(s, p, v.i);
    const angBrist = SIM.angBrist(s), au = SIM.angUppgift(s, p); if (au) SIM.angKlar(s, p); // ängen är ett projekt (steg 10.2.36)
    const ang = angarOf(s)[0];
    // på sommaren slås ängen med skäran
    s.kal = SIM.nyKalender(s.now, SIM.SOMMAR);
    const g = groundOf(s); for (const i of angRutor(ang)) g.cover[i] = Math.max(g.cover[i], HIGH);
    const utan = slaVal(s, p) === undefined;
    addTool(s, 'skara', p);
    let slagna = 0; for (let i = slaVal(s, p); i !== undefined && slagna < 50; i = slaVal(s, p), slagna++) slaKlar(s, p, i);
    const ho = amountOf(s, 'torrgras');
    // på hösten: fähuset behövs, och utan hö nog slaktas djur
    s.kal = SIM.nyKalender(s.now, SIM.HOST);
    const akut = fahusAkut(s).v > 0;
    setAmount(s, 'torrgras', 0);
    const slakt = djur.filter(d => slaktOrsak(s, d) === 'host').length;
    setAmount(s, 'torrgras', djur.length * VINTER.hoPerDjur);
    const ingenSlakt = djur.every(d => slaktOrsak(s, d) !== 'host');
    // i istiden: ett fähus med en krubba (steg 10.2.88), med plats för några; de andra djuren fryser ihjäl (det tåligaste djuret
    // tål kylan 1 + INDIVID.spann gånger så länge, steg 10.10.29)
    const fh = medFahus(s), id = fh?.id ?? -1, plats = SIM.fahusPlats(s);
    for (let i = 0; i < 2; i++) nyttTamdjur(s, 'far', m.x + 3 + i, m.y, undefined, s.now - 3 * DAY); // fler djur än fähuset rymmer
    const n = tamdjurOf(s).filter(d => d.art !== 'hund').length;
    s.kal = SIM.nyKalender(s.now, SIM.ISTID);
    s.stationer = [...(s.stationer ?? []), { id: 990, k: 'kompost', x: m.x + 14, y: m.y + 14, kvar: 0 } as SIM.Station]; SIM.touch(s); /* en färdig kompost, som i scenariot kompost */
    const ko = SIM.komposten(s), rest0 = ko?.kompost?.rest ?? 0;
    for (let h = 0; h < Math.ceil(VINTER.frysTim * (1 + SIM.INDIVID.spann)); h++) { for (const d of tamdjurOf(s)) d.hunger = Math.min(d.hunger, 0.5); stepVinter(s); }
    const inne = tamdjurOf(s).filter(d => d.fahus === id).length, kvar = tamdjurOf(s).filter(d => d.art !== 'hund').length;
    const rest1 = ko?.kompost?.rest ?? 0;
    // djuren i fähuset äter hö
    const d0 = tamdjurOf(s).find(d => d.fahus === id)!; d0.hunger = 0.9;
    for (const d of tamdjurOf(s)) if (d !== d0) d.hunger = 0;
    const matas = mataVal(s, p) === d0 && foderFor(s, p, d0) === 'torrgras';
    // slåttern på Rädda bara när gräset annars går förlorat (steg 10.11.21): mitt i sommaren är det långt kvar, i slutet av hösten inte
    s.kal = SIM.nyKalender(s.now, SIM.SOMMAR); const tidigt = SIM.slatterKvar(s);
    s.kal = SIM.nyKalender(s.now, SIM.HOST); const nu0 = s.now; s.now = SIM.kalender(s).slut - 10 * SIM.HOUR; const sent = SIM.slatterKvar(s); s.now = nu0;
    s.kal = SIM.nyKalender(s.now, SIM.ISTID);
    const raddaSent = sent < SIM.VAL.raddaTim && tidigt > 7 * 24 && SIM.ARBETEN.some(a => a.id === 'slatterForb' && a.niva === 8);
    return [
      [`slåttern räddar gräset sent på hösten (${sent.toFixed(0)} h kvar, mot ${tidigt.toFixed(0)} h på sommaren) och görs annars på Förbättra`, raddaSent],
      [`någon märker ut en slåtteräng när byn har hage och djur, så stor som höet till dem kräver (${ang ? `${ang.w} × ${ang.h}` : 'ingen'})`, angBrist === 1 && !!au && !!ang && ang.w * ang.h * VINTER.angMarg >= djur.length * VINTER.hoPerDjur / VINTER.ho && SIM.angBrist(s) === 0],
      [`utan skära slås ingen äng`, utan],
      [`med skäran slås ängen till hö (${slagna} rutor, ${ho} hö)`, slagna >= 1 && ho === slagna * VINTER.ho],
      [`på hösten behövs ett fähus åt djuren`, akut],
      [`utan hö slaktar byn djur på hösten (${slakt})`, slakt >= 1],
      [`med hö nog slaktas inga för vinterns skull`, ingenSlakt],
      [`i istiden står ${plats} djur i fähuset (${inne}) och de andra fryser ihjäl (${kvar} kvar)`, inne === Math.min(plats, n) && kvar === inne && inne < n],
      [`gödseln hamnar i komposten (${rest0} → ${rest1})`, !!ko && rest1 > rest0],
      [`djuren i fähuset får hö`, matas],
    ];
  },
};

SCENARIER.hons = {
  text: 'Steg 9.8.10 och 16.3.60: hönsen är individer. Köpta hönor blir tamdjur med köparen som ägare, letar mat själva (ingen hunger, ingen matar dem), var och en värper ett ägg om dygnet till sin ägare utom i istiden, de strövar i byn utan att gå på en blockerad ruta eller längre än HONS.r från byns mitt, går ute så att vargen kan ta dem, räknas i ägarens förmögenhet, och en sparad flock blir lika många hönor',
  kor: () => {
    const { stepBoskap, stepTamdjur, honsStrovar, tamdjurOf, setAmount, amountOf, ownsAmount, put, bynsMitt, blocked, HONS, formogenheter, mataVal, tamUte, tamAlder, tamArt } = SIM;
    const s = createState(4, START); klockan(s, 10);
    const [p, q] = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen);
    s.kal = SIM.nyKalender(s.now, SIM.SOMMAR);
    setAmount(s, 'agg', 0);
    const fore = formogenheter(s).egen.get(p.id) ?? 0;
    put(s, 'levhons', 3, { [p.id]: 3 }); put(s, 'levhons', 1, { [q.id]: 1 });
    stepBoskap(s);
    const honor = tamdjurOf(s).filter(d => tamArt(d.art).varper), pHonor = honor.filter(d => d.agare === p.id).length, qHonor = honor.filter(d => d.agare === q.id).length;
    const varde = (formogenheter(s).egen.get(p.id) ?? 0) - fore, ute = tamUte(s).filter(d => honor.includes(d)).length;
    for (let t = 0; t < 48; t++) stepTamdjur(s, 3600);
    const pAgg = ownsAmount(s, p, 'agg'), qAgg = ownsAmount(s, q, 'agg'), hunger = Math.max(...honor.map(d => d.hunger)), matas = mataVal(s, p) ?? mataVal(s, q);
    s.kal = SIM.nyKalender(s.now, SIM.ISTID);
    const agg = amountOf(s, 'agg');
    for (let t = 0; t < 48; t++) stepTamdjur(s, 3600);
    const istid = amountOf(s, 'agg') - agg;
    // två dygn i sommaren, en minut i taget: hönorna strövar
    s.kal = SIM.nyKalender(s.now, SIM.SOMMAR);
    const m = bynsMitt(s), start = honor.map(d => ({ x: d.x, y: d.y }));
    let langst = 0, pa = 0;
    for (let t = 0; t < 48 * 60; t++) {
      s.now += SIM.MIN; honsStrovar(s, 60);
      for (const d of honor) { langst = Math.max(langst, Math.hypot(d.x - m.x, d.y - m.y)); if (blocked(s, d.x, d.y)) pa++; }
    }
    const flyttat = honor.filter((d, i) => Math.hypot(d.x - start[i].x, d.y - start[i].y) > 0.5).length;
    // en sparad by med den gamla flocken
    const g = createState(4, START), r = SIM.living(g)[0], gm = bynsMitt(g);
    (g as SIM.State & { hons?: unknown }).hons = { n: 5, x: gm.x + 0.5, y: gm.y + 0.5, agare: r.id, agg: 0 };
    SIM.honsFranFlock(g);
    const gHonor = tamdjurOf(g).filter(d => tamArt(d.art).varper);
    return [
      [`fyra köpta hönor blir fyra tamdjur med köparna som ägare (${pHonor} och ${qHonor}), och varan är borta (${amountOf(s, 'levhons')})`, honor.length === 4 && pHonor === 3 && qHonor === 1 && amountOf(s, 'levhons') === 0],
      [`hönorna letar mat själva: ingen hunger på två dygn (${hunger}) och ingen matar dem`, hunger === 0 && !matas],
      [`på två dygn värper var och en ett ägg om dygnet till sin ägare (${pAgg} och ${qAgg})`, pAgg === 6 && qAgg === 2],
      [`i istiden värper de inte (${istid})`, istid === 0],
      [`hönorna strövar (${flyttat} av ${honor.length} har flyttat sig) högst ${langst.toFixed(1)} rutor från mitten (HONS.r ${HONS.r}) och aldrig på en blockerad ruta (${pa})`, flyttat === honor.length && langst <= HONS.r + 0.01 && pa === 0],
      [`hönorna går ute, så vargen och rövarna kan ta dem (${ute} av 4)`, ute === 4],
      [`de räknas i ägarens förmögenhet (${Math.round(varde)})`, varde >= 3 * SIM.tamVarde('hona') - 0.01],
      [`en sparad flock om fem blir fem vuxna hönor med flockens ägare (${gHonor.length}), på fria rutor, och flocken är borta`, gHonor.length === 5 && gHonor.every(d => d.agare === r.id && tamAlder(g, d) >= tamArt(d.art).vuxen - 1e-9 && !blocked(g, d.x, d.y)) && (g as { hons?: unknown }).hons === undefined],
    ];
  },
};

SCENARIER.vakthund = {
  text: 'Steg 9.8.11: vakthunden. En lojal hund hör vargarna längre bort än vakten ser dem, skäller och väcker sin ägare, som larmar byn; en hund som inte är lojal bryr sig inte',
  kor: () => {
    const prova = (lojal: number) => {
      const s = createState(2, START); klockan(s, 2);
      const folk = SIM.living(s), p = folk.filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)[0];
      for (const q of folk) q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: s.now + 8 * SIM.HOUR, carry: 0 };
      const h = SIM.nyttTamdjur(s, 'hund', p.x + 1, p.y, p.id); h.lojal = lojal;
      const f: SIM.Vargflock = { id: s.vargNr = 1, vargar: [10_000_008, 10_000_009], x: h.x + 28, y: h.y, mx: h.x + 28, my: h.y, gar: s.now + 48 * SIM.HOUR, hunger: 0.5, gor: 'stryker' };
      (s.vargar ??= []).push(f);
      SIM.vargSteg(s, 1);
      return { s, p, f };
    };
    const ja = prova(0.9), nej = prova(0.3);
    return [
      ['den lojala hunden hör flocken 28 rutor bort, och byn ser den', ja.f.sedd !== undefined && ja.f.sag === ja.p.id],
      [`ägaren vaknar (${ja.p.task?.act ?? 'vaken'}) och har hört larmet`, ja.p.task?.act !== 'sova' && !!ja.p.larm],
      ['skallet räknas', (ja.s.stat?.hundSkallde ?? 0) >= 1],
      ['en hund som inte är lojal skäller inte, och ingen ser flocken', nej.f.sedd === undefined && nej.p.task?.act === 'sova'],
    ];
  },
};

SCENARIER.djurfara = {
  text: 'Steg 9.8.12: djuren i fara. En hungrig vargflock söker upp ett får som står ute 22 rutor bort och tar det inom ett dygn (steg 15.1.134), men inte ett som står i fähuset; rövarna driver bort boskap i räden; den som svälter slaktar någon annans djur, och boskapsstölden är ett brott som byn kan stifta en lag mot',
  kor: () => {
    const { nyttTamdjur, tamdjurOf, HOUR } = SIM;
    const varg = (inne: boolean) => {
      const s = createState(3, START); klockan(s, 11); s.kal = SIM.nyKalender(s.now, SIM.ISTID); // på dagen: flocken smyger inte till förrådet, den söker bytet
      const folk = SIM.living(s);
      for (const q of folk) q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: s.now + 20 * HOUR, carry: 0 };
      const c = SIM.bynsMitt(s);
      const d = nyttTamdjur(s, 'far', c.x + 12, c.y);
      if (inne) d.fahus = 1;
      // flocken 22 rutor bort, elden släckt: den söker upp fåret (steg 15.1.134) och tar det inom ett dygn i spelet
      s.fire.lit = false;
      const f: SIM.Vargflock = { id: s.vargNr = 1, vargar: [10_000_008, 10_000_009], x: d.x, y: d.y + 22, mx: d.x, my: d.y + 22, gar: s.now + 48 * HOUR, hunger: 0.9, gor: 'stryker', sedd: s.now };
      (s.vargar ??= []).push(f);
      const t0 = s.now;
      for (let i = 0; i < 24 * 360 && tamdjurOf(s).includes(d); i++) { if (inne) d.fahus = 1; SIM.taktRader(s, ['vargarnas timme', 'vargarna'], 10); }
      return { s, d, tid: (s.now - t0) / HOUR };
    };
    const ute = varg(false), inne = varg(true);
    // rövarna
    const r = createState(5, START); klockan(r, 12);
    const rc = SIM.bynsMitt(r);
    for (let i = 0; i < 3; i++) nyttTamdjur(r, 'far', rc.x + 3 + i, rc.y + 2);
    SIM.rovarnaKommer(r, 2, true);
    const rf = r.rovare!; rf.x = rc.x + 2; rf.y = rc.y + 2;
    SIM.stallUpp(r, rf, rc.x + 2, rc.y + 2); SIM.taKlart(r, rf); // plundringen är klar: boskapen drivs bort
    const drivna = 3 - tamdjurOf(r).length;
    // boskapsstölden
    const b = createState(4, START); klockan(b, 10);
    const [agare, tjuv] = SIM.living(b).filter(q => SIM.ageOf(q, b.now) >= SIM.ALDER.vuxen);
    (b.stationer ??= []).push({ id: 9901, k: 'slaktbank', x: Math.floor(tjuv.x) + 2, y: Math.floor(tjuv.y), kvar: 0 }); SIM.touch(b);
    (tjuv.tek ??= {}).kniv = 1; SIM.setAmount(b, 'kniv', 1);
    const fa = nyttTamdjur(b, 'far', tjuv.x + 1, tjuv.y, agare.id);
    const mett = SIM.avlivaVal(b, tjuv);
    tjuv.hunger = 0; tjuv.health = 0.3; tjuv.pot.empati = 4;
    const val = SIM.avlivaVal(b, tjuv);
    SIM.avlivaKlar(b, tjuv, fa.id);
    const kott = SIM.ownedStock(b, tjuv).slaktfar ?? 0;
    const lag = SIM.LAGAR.boskapsforbud;
    return [
      [`vargarna tar fåret som står ute (${ute.s.stat?.vargTogTam ?? 0}) efter ${ute.tid.toFixed(1)} timmar`, !tamdjurOf(ute.s).includes(ute.d) && (ute.s.stat?.vargTogTam ?? 0) === 1],
      ['fåret i fähuset tar de inte', tamdjurOf(inne.s).includes(inne.d)],
      [`två rövare driver bort två får (${drivna})`, drivna === 2 && (r.stat?.boskapStulen ?? 0) === 2],
      [`den som är mätt slaktar inte någon annans får (${mett ? 'jo' : 'nej'})`, !mett],
      [`den som svälter slaktar grannens får och får köttet (${kott})`, val === fa && kott === 1 && !tamdjurOf(b).includes(fa)],
      [`boskapsstölden blir ett rykte (${b.stat?.rykte_boskapsstold ?? 0}) och väcker lagen (${lag.prio(b).toFixed(2)})`, (b.stat?.rykte_boskapsstold ?? 0) === 1 && lag.prio(b) > 0 && lag.brott!.includes('boskapsstold')],
    ];
  },
};

SCENARIER.ylle = {
  text: 'Steg 9.8.14: ull till tyg. Ullen från fåren spinns till ulltråd med sländan och vävs till ylletyg i vävstolen, som linet, och ylletyget är ett nytt tygmaterial för plaggen, varmare än linet',
  kor: () => {
    const { KLAR_FOR, TILLVERKA, setAmount, amountOf, KLAD_SLAG, STATIONER, KLADMATERIAL } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    setAmount(s, 'ull', 4);
    KLAR_FOR[TILLVERKA.spinna_ull.act]!(s, p, p.task!, 0);
    const trad = amountOf(s, 'ulltrad'), ull = amountOf(s, 'ull');
    setAmount(s, 'ulltrad', 3);
    KLAR_FOR[TILLVERKA.vava_ull.act]!(s, p, p.task!, 0);
    const tyg = amountOf(s, 'ylle');
    const vav = STATIONER.vavstol.gor.includes('vava_ull') && STATIONER.vavstol.gor.includes('spinna_ull');
    return [
      [`2 ull blir ${trad} ulltråd (${4 - ull} ull åtgick)`, trad === 1 && ull === 2],
      [`3 ulltråd blir ${tyg} ylletyg i vävstolen`, tyg === 1 && amountOf(s, 'ulltrad') === 0],
      [`vävstolen väver ylle och spinner ull fortare (${vav ? 'ja' : 'nej'})`, vav],
      [`tunikan och skjortan kan göras av ylle (${KLAD_SLAG.filter(k => k.endsWith('_ylle')).join(', ')})`, (KLAD_SLAG as readonly string[]).includes('tunika_ylle') && (KLAD_SLAG as readonly string[]).includes('skjorta_ylle')],
      [`ylletyget är varmare än linet (${KLADMATERIAL.ylle.varme} mot ${KLADMATERIAL.lintyg.varme})`, KLADMATERIAL.ylle.varme > KLADMATERIAL.lintyg.varme],
    ];
  },
};

SCENARIER.ullplagg = {
  text: 'Steg 9.8.15: kappa, mantel och sjal av ull. Ylletyget blir kappan över kroppen, ledarens mantel och sjalen över axlarna; de görs bara av ylle (manteln också av skinn), kappan är den varmaste klädnaden över kroppen, och byn vill ha dem när det finns ylle',
  kor: () => {
    const { KLAD_SLAG, SAKER, REDSKAPMAL, setAmount, PLATSER } = SIM;
    const s = createState(1, START);
    const kl = KLAD_SLAG as readonly string[];
    const finns = ['kappa_ylle', 'sjal_ylle', 'mantel_ylle'].every(k => kl.includes(k));
    const bara = !kl.includes('kappa_lintyg') && !kl.includes('sjal_lintyg') && !kl.includes('kappa_kaninskinn');
    const varm = (k: string) => SAKER[k]?.klad?.varme ?? 0;
    const vill0 = REDSKAPMAL.kappa(s); setAmount(s, 'ylle', 3); const vill = REDSKAPMAL.kappa(s);
    return [
      [`kappan, sjalen och manteln finns av ylle (${finns ? 'ja' : 'nej'})`, finns],
      [`kappan och sjalen görs bara av ylle (${bara ? 'ja' : 'nej'})`, bara],
      [`kappan av ylle är varmare än rocken av harskinn (${varm('kappa_ylle').toFixed(2)} mot ${varm('rock_kaninskinn').toFixed(2)})`, varm('kappa_ylle') > varm('rock_kaninskinn')],
      [`sjalen bärs över axlarna (${SAKER.sjal_ylle?.klad?.plats}, ${PLATSER.axlar?.namn})`, SAKER.sjal_ylle?.klad?.plats === 'axlar'],
      [`byn vill ha kappor när det finns ylle (${vill0} → ${vill})`, vill0 === 0 && vill > 0],
    ];
  },
};

SCENARIER.hamla = {
  text: 'Steg 9.8.16: hamlade träd. När höet inte räcker åt betesdjuren hamlar byn en björk nära byn: grenarna kapas och trädet skjuter nya skott, som vart tredje dygn skärs till lövkärvar som djuren äter som hö. Det hamlade trädet fälls inte för ved',
  kor: () => {
    const { nyttTamdjur, hamlaVal, hamlaKlar, hamladeOf, amountOf, setAmount, groundOf, VINTER, hoAv, foderFor, W } = SIM;
    const s = createState(5, START); klockan(s, 10);
    s.kal = SIM.nyKalender(s.now, SIM.SOMMAR);
    const p = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)[0]!;
    const m = SIM.bynsMitt(s);
    nyttTamdjur(s, 'get', m.x, m.y, undefined, s.now - 3 * SIM.DAY); nyttTamdjur(s, 'far', m.x + 1, m.y, undefined, s.now - 3 * SIM.DAY);
    setAmount(s, 'torrgras', 0);
    // en vuxen björk nära byn
    const g = groundOf(s), bj = SIM.TRADARTER.findIndex(a => a.id === 'bjork');
    const ti = Math.round(m.y) * W + Math.round(m.x) + 6; g.trees[ti] = 1; (g.art ??= new Uint8Array(g.trees.length))[ti] = bj; if (g.alder) g.alder[ti] = 0;
    const i = hamlaVal(s, p);
    const valt = i !== undefined && SIM.tradArt(g, i).id === 'bjork';
    hamlaKlar(s, p, i);
    const hamlat = hamladeOf(s).length === 1 && amountOf(s, 'lovkarve') === 0;
    const genast = hamlaVal(s, p) !== i; // skotten är inte klara än (räcker inte lövet kan en björk till hamlas, steg 10.2.44)
    s.now += VINTER.lovDygn * SIM.DAY + SIM.HOUR; klockan(s, 10); s.kal = SIM.nyKalender(s.now, SIM.SOMMAR);
    const igen = hamlaVal(s, p);
    hamlaKlar(s, p, igen);
    const lov = amountOf(s, 'lovkarve');
    const geten = SIM.tamdjurOf(s).find(d => d.art === 'get')!;
    const foder = foderFor(s, p, geten);
    return [
      [`höet räcker inte, och byn väljer en björk nära byn (${valt ? 'ja' : 'nej'})`, valt],
      [`björken hamlas och skjuter nya skott (${hamladeOf(s).length} hamlat träd)`, hamlat],
      [`skotten skärs först när de vuxit (${genast ? 'väntar' : 'genast'})`, genast],
      [`efter ${VINTER.lovDygn} dygn skärs skotten till ${lov} lövkärvar, som räknas som hö (${hoAv(s)})`, igen === i && lov === VINTER.lov && hoAv(s) === lov],
      [`geten äter lövkärvarna (${foder})`, foder === 'lovkarve'],
      [`det hamlade trädet står kvar`, g.trees[ti] >= 1],
    ];
  },
};

SCENARIER.fangstgrop = {
  text: 'Steg 10.2.84: fångstgropen grävs på plats. Den görs inte vid fångstbänken: den som har benspaden går ut i skogen där viltkartan säger att viltet går, gräver gropen där och täcker den med grenar, och gropen ligger kvar på kartan och fångar rådjur',
  kor: () => {
    const { PROJEKT, STATIONER, KLAR_FOR, addTool, mjardarOf, stepMjardar, iByn, amountOf } = SIM;
    const s = createState(4, START); klockan(s, 10);
    const p = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)[0]!;
    p.tek = { ...(p.tek ?? {}), grop: 1, fangstbank: 1, benspade: 1 };
    const inteBank = !(STATIONER.fangstbank.gor as string[]).includes('grop');
    const utan = PROJEKT.grop.kan(s, p, { kyla: false, gras: 0 });
    addTool(s, 'benspade', p);
    const med = PROJEKT.grop.kan(s, p, { kyla: false, gras: 0 });
    const u = PROJEKT.grop.uppgift(s, p);
    const at = u?.spot, x = at ? Math.floor(at.x) : -1, y = at ? Math.floor(at.y) : -1;
    const ute = !!at && !iByn(s, x, y) && Math.hypot(at.x - p.x, at.y - p.y) >= SIM.MJARDE.skogUt;
    const rik = at ? SIM.viltNara(s, SIM.FALLOR.grop.arter!, x, y, SIM.MJARDE.viltR).length : 0; // gropen grävs där de stora djuren går (steg 13.4.3 och 16.3.516)
    const t: SIM.Task = { act: 'grop', phase: 'do', tx: at?.x ?? p.x, ty: at?.y ?? p.y, until: s.now, carry: 0, why: '' };
    KLAR_FOR.grop!(s, p, t, 0);
    const g = mjardarOf(s).find(m => m.k === 'grop');
    const dar = !!g && g.x === x && g.y === y;
    for (let h = 0; h < 2000 && g && g.n === 0; h++) { s.now += SIM.HOUR; stepMjardar(s); }
    const fangat = !!g && (g.fisk.radjur ?? 0) > 0;
    if (g) vittjaHem(s, p, g);
    return [
      ['fångstbänken gör ingen grop längre', inteBank],
      [`utan benspade grävs ingen grop (${utan ? 'grävs' : 'nej'}), med spaden ja (${med ? 'ja' : 'nej'})`, !utan && med],
      [`gropen grävs med benspaden i skogen, utanför byn, där det finns vilt (${u?.tool ?? 'inget redskap'}, stora djur nära: ${rik})`, u?.act === 'grop' && u.tool === 'benspade' && ute && rik > 0],
      ['gropen ligger där den grävdes', dar],
      [`gropen fångar ett rådjur, som den som vittjar får (${amountOf(s, 'radjur')})`, fangat && amountOf(s, 'radjur') >= 1],
    ];
  },
};

SCENARIER.stationseld = {
  text: 'Steg 10.2.85–10.2.86: örtköket, bakugnen och rökeriet har egna eldar. Den som ska arbeta där lägger på ved och tänder den, den brinner så länge veden räcker och glöder sedan, och arbetet går bara när den brinner: degen gräddas och köttet röks inte förrän elden tänts. Veden går åt i elden och inte i recepten, och örtkökets eld värmer lite',
  kor: () => {
    const { bakaKlar, kanBaka, stepBak, setAmount, amountOf, torka, kanTorka, torrDel, stepStationsEld, eldaForst, vidStation, heatAt, STATIONSELD, ELDSTATIONER, RECEPT } = SIM;
    const s = createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    const ugn = { id: 991, k: 'bakugn', x: 2, y: 8, kvar: 0 } as SIM.Station, rok = { id: 992, k: 'rokeri', x: 2, y: 2, kvar: 0 } as SIM.Station;
    const ort = { id: 993, k: 'ortkok', x: 8, y: 2, kvar: 0 } as SIM.Station;
    s.stationer = [...(s.stationer ?? []), ugn, rok, ort];
    p.tek = { ...(p.tek ?? {}), bakugn: 1, rokeri: 1, ortkok: 1 }; p.skill.matlagning = SIM.MATLAG.brannFull;
    const tim = (n: number) => { for (let h = 0; h < n; h++) { s.now += SIM.HOUR; stepStationsEld(s, 3600); stepBak(s); } };
    // bakugnen: degen står i en kall ugn och blir inget bröd
    setAmount(s, 'mjol', 8); setAmount(s, 'ved', 0); setAmount(s, 'brod', 0);
    medVatska(s, p, 'vattensack', 'vatten', 1);
    const utanVed = !kanBaka(s, p);
    bakaKlar(s, p); tim(3);
    const kallUgn = !!ugn.deg && amountOf(s, 'brod') === 0;
    // bagaren kommer till ugnen, lägger på ved och tänder: då gräddas degen
    setAmount(s, 'ved', 3); const at = vidStation(ugn); p.x = at.x; p.y = at.y;
    const tk: SIM.Task = { act: 'baka', phase: 'do', tx: p.x, ty: p.y, until: s.now + 3 * SIM.MIN, carry: 0, why: '' };
    const tand = eldaForst(s, p, tk), brann = !!ugn.eld?.lit, vedTagen = 3 - amountOf(s, 'ved');
    tim(1);
    const brod = amountOf(s, 'brod');
    tim(1); const slackt = !ugn.eld?.lit && (ugn.eld?.glod ?? 0) > s.now;
    tim(STATIONSELD.glodTim + 1); const kall = !ugn.eld?.lit && ugn.eld?.glod === undefined;
    // rökeriet: fisken hänger men röks inte förrän elden brinner
    setMat(s, {}); setAmount(s, 'fisk', 10); setAmount(s, 'ved', 0);
    vidStack(s, p, 'fisk'); torka(s, p, 1, 'rokeri'); const uppe = rok.tork?.[0]; // fiskaren når fisken (steg 11.1.74)
    tim(30);
    const intRokt = !!uppe && torrDel(s, uppe, 'rokeri') === 0 && amountOf(s, 'rokfisk') === 0;
    setAmount(s, 'ved', 20); const vill = kanTorka(s, p, 'rokeri');
    for (let h = 0; h < 30; h++) { SIM.elda(s, p, rok, 24); tim(1); }
    torka(s, p, 1, 'rokeri'); const rokt = amountOf(s, 'rokfisk');
    // örtköket: utan ved blir det ingen kokning; med eld värmer det lite nära
    setAmount(s, 'ved', 0); const oa = vidStation(ort); p.x = oa.x; p.y = oa.y;
    const kok: SIM.Task = { act: 'koka_salva', phase: 'do', tx: p.x, ty: p.y, until: s.now + 5 * SIM.MIN, carry: 0, why: '' };
    const ingen = eldaForst(s, p, kok) === false;
    setAmount(s, 'ved', 2); eldaForst(s, p, kok);
    const e = SIM.eldPlatsAv(ort), nara = heatAt(s, e.x + 0.5, e.y), langt = heatAt(s, e.x + ELDSTATIONER.ortkok.radie + 0.5, e.y);
    const utanBransle = !('ved' in RECEPT.salva.av!) && RECEPT.tjara.av!.ved === 3;
    return [
      [`utan ved kan ingen baka (${utanVed ? 'nej' : 'ja'}), och en deg i den kalla ugnen blir inget bröd (${kallUgn ? 'inget' : 'bröd'})`, utanVed && kallUgn],
      [`bagaren lägger på ved (${vedTagen}) och tänder ugnen (${tand} min), och då blir degen ${brod} bröd`, brann && tand === STATIONSELD.tandMin && vedTagen >= 1 && brod > 0],
      [`när veden brunnit upp glöder elden en stund och slocknar sedan helt`, slackt && kall],
      [`fisken i det kalla rökeriet röks inte (${intRokt ? 'nej' : 'ja'}), och byn vill elda där (${vill ? 'ja' : 'nej'})`, intRokt && vill],
      [`med elden tänd blir fisken rökt (${rokt})`, rokt > 0],
      [`i ett kallt örtkök utan ved kokas ingen salva`, ingen],
      [`örtkökets eld värmer lite nära (${nara.toFixed(2)}) men inte ${ELDSTATIONER.ortkok.radie} rutor bort (${langt.toFixed(2)})`, nara > 0 && nara < 0.5 && langt === 0],
      ['veden går åt i elden och inte i recepten (salvan utan ved, tjäran av 3 ved)', utanBransle],
    ];
  },
};

// ett färdigt fähus med en krubba (steg 10.2.88): Byggplanen bygger hus tills det finns ett fähus, och krubban ställs där den vill
const byggFahus = (s: SIM.State) => { for (let i = 0; i < 6 && !SIM.fahusHus(s).length; i++) { s.byggSok = undefined; medHus(s); } return SIM.fahusHus(s)[0]; };
const stallKrubba = (s: SIM.State, at: ReturnType<typeof SIM.stationSite> | undefined) => { if (at) { s.stationer = [...(s.stationer ?? []), { id: 989, k: 'krubba', x: at.x, y: at.y, kvar: 0, inne: 1, ...(at.rot ? { rot: 1 } : {}) } as SIM.Station]; SIM.touch(s); } };
function medFahus(s: SIM.State) {
  const forut = SIM.kalender(s).ai;
  s.kal = SIM.nyKalender(s.now, SIM.HOST);
  const h = byggFahus(s);
  stallKrubba(s, h && SIM.stationSite(s, 'krubba'));
  s.kal = SIM.nyKalender(s.now, forut);
  return h;
}

SCENARIER.krubba = {
  text: 'Steg 10.2.88: fähuset får sin funktion av krubban. Byggplanen bygger fähuset som andra hus, med väggar, dörr och golv, och byn ställer en krubba där; rummet med krubban får taggen Fähus, och där står djuren i istiden. Utan krubba står inga djur där',
  kor: () => {
    const { nyttTamdjur, stepVinter, tamdjurOf, fahusOf, stationBrist, DAY } = SIM;
    const s = createState(5, START); klockan(s, 10);
    for (const p of SIM.living(s)) (p.tek ??= {}).staket = 1;
    const m = SIM.bynsMitt(s);
    for (let i = 0; i < 3; i++) nyttTamdjur(s, 'far', m.x + i, m.y, undefined, s.now - 3 * DAY);
    s.kal = SIM.nyKalender(s.now, SIM.HOST);
    const h = byggFahus(s);
    const vill = stationBrist(s, 'krubba');
    s.kal = SIM.nyKalender(s.now, SIM.ISTID);
    stepVinter(s);
    const utanKrubba = !!h && tamdjurOf(s).every(d => d.fahus === undefined) && !fahusOf(s).length;
    const at = h && SIM.stationSite(s, 'krubba');
    const iHuset = !!at && at.x > h.x && at.y > h.y && at.x < h.x + h.w - 1 && at.y < h.y + h.h - 1;
    stallKrubba(s, at);
    const rum = h && SIM.gridOf(s).rooms.find(r => r.hus === h.id), tagg = !!rum && SIM.rumTaggar(s, rum).has('fahus');
    stepVinter(s);
    const inne = tamdjurOf(s).filter(d => d.fahus === h?.id);
    const iRummet = !!rum && inne.length > 0 && inne.every(d => rum.tiles.includes(Math.floor(d.y) * SIM.W + Math.floor(d.x)));
    const nojd = stationBrist(s, 'krubba') === 0;
    return [
      [`Byggplanen bygger ett fähus åt djuren (${h ? `${h.w} × ${h.h}` : 'inget'}), och byn vill ha en krubba där (brist ${vill})`, !!h && vill === 1],
      ['utan krubba står inga djur i fähuset', utanKrubba],
      [`krubban ställs i fähuset, och rummet får taggen Fähus (${tagg ? 'ja' : 'nej'})`, iHuset && tagg],
      [`i istiden står djuren i rummet med krubban (${inne.length} av ${tamdjurOf(s).length})`, iRummet && inne.length === 3],
      ['med en krubba i fähuset vill byn inte ha fler', nojd],
    ];
  },
};

SCENARIER.kompostfalt = {
  text: 'Steg 10.2.93: komposten läggs nära fälten. Platsen får poäng efter avståndet till närmaste fält, så att den som bär ut komposten går kort, och utan fält ligger den som förut i byns utkant',
  kor: () => {
    const s = createState(3, START); klockan(s, 10);
    SIM.addTool(s, 'yxa', SIM.living(s)[0]);
    const utan = SIM.stationSite(s, 'kompost');
    const w = 5, n = 15, at = SIM.faltSite(s, w, n);
    if (at) { s.falt = [{ ...({} as SIM.Falt), id: 1, x: at.x, y: at.y, w, dir: SIM.faltRiktning(s, at.y), n, agare: SIM.living(s)[0].id, steg: 'bereda', klara: 0, kvar: 0, rord: s.now } as SIM.Falt]; s.byggV = (s.byggV ?? 0) + 1; }
    const med = SIM.stationSite(s, 'kompost');
    const rutor = s.falt ? SIM.faltRutor(s.falt[0]) : [];
    const avst = (q?: { x: number; y: number }) => q && rutor.length ? Math.min(...rutor.map(i => Math.hypot(i % SIM.W - q.x, Math.floor(i / SIM.W) - q.y))) : Infinity;
    return [
      [`utan fält finns en plats i utkanten (${utan ? `${utan.x},${utan.y}` : 'ingen'})`, !!utan],
      [`med ett fält hamnar komposten intill det (${avst(med).toFixed(1)} rutor bort, utan fält ${avst(utan).toFixed(1)})`, !!at && avst(med) <= 1.5 && avst(med) < avst(utan)],
    ];
  },
};
