// Scenarier för fas 15, grupp 25 (steg 15.1.204–15.1.208, 15.1.227 och 15.1.228).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, setMat } from './hjalp';

SCENARIER.soppvarm = {
  text: 'Steg 15.1.206: soppan värmer den som fryser. Kategorin soppa har varm (TE.varm), och den som fryser och äter soppa blir varmare än den som äter gröt; den som inte fryser blir inte varmare',
  kor: () => {
    const { MAT, setAmount, rattId, KROPP } = SIM;
    const s = SIM.createState(1, START), [p, q] = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen);
    const ata = (r: SIM.Person, k: string, warm: number) => { setMat(s, {}); setAmount(s, k, 4); r.hunger = 0.2; r.warm = warm; MAT.anvand(s, r); return r.warm - warm; };
    const kall = KROPP.fryser - 0.1;
    const soppa = ata(p, rattId('fisk', 'soppa', 'lagad'), kall), grot = ata(q, rattId('rot', 'grot', 'lagad'), kall);
    const varmFore = KROPP.fryser + 0.1, inteKall = ata(p, rattId('fisk', 'soppa', 'lagad'), varmFore);
    return [
      [`soppan har varm (${SIM.KATEGORIER.soppa.varm}), som teet (${SIM.TE.varm})`, SIM.KATEGORIER.soppa.varm === SIM.TE.varm && SIM.TE.varm > 0],
      [`den som fryser och äter soppa blir varmare (${soppa.toFixed(3)}) än den som äter gröt (${grot.toFixed(3)})`, soppa > grot + 1e-6],
      [`den som inte fryser blir inte varmare av soppan (${inteKall.toFixed(3)})`, Math.abs(inteKall) < 1e-9],
    ];
  },
};

SCENARIER.overskottval = {
  text: 'Steg 15.1.208: överskottet väljer mellan torkning, rökning, saltning och syrning efter värdet per arbetsminut (overskottTill). En by med fisköverskott, en torkställning och salt saltar i hela recept och torkar resten, och saltar inget när fisken hinner ätas',
  kor: () => {
    const { overskottTill, sparFordelning, TILLVERKA, tillverkVill, grundvarde, RECEPT, TORK } = SIM;
    const s = SIM.createState(1, START), folk = SIM.living(s);
    for (const p of folk) p.tek = { ...(p.tek ?? {}), tork: 1 };
    (s.stationer ??= []).push({ id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'tork', x: 5, y: 5, kvar: 0 } as SIM.Station); SIM.touch(s);
    setMat(s, { fisk: 60 }); SIM.setAmount(s, 'salt', 2);
    const f = sparFordelning(s), salt = overskottTill(s, 'salt', ['fisk']), tork = overskottTill(s, 'tork', ['fisk']);
    const vSalt = (grundvarde('saltfisk') - grundvarde('fisk')) / (RECEPT.saltfisk.min / RECEPT.saltfisk.ger!), vTork = (grundvarde('torrfisk') - grundvarde('fisk')) / (2 * 60 / TORK.timme);
    const vill = tillverkVill(s, TILLVERKA.salta_fisk);
    // utan salt torkas allt som får plats
    SIM.setAmount(s, 'salt', 0);
    const utanSalt = overskottTill(s, 'tork', ['fisk']), utanSaltSalt = overskottTill(s, 'salt', ['fisk']);
    // fisken hinner ätas: inget överskott, inget saltas
    SIM.setAmount(s, 'salt', 2); setMat(s, { fisk: Math.floor(SIM.matPerDygn(s) * (SIM.SAKER.fisk!.haller ?? 1)) });
    const lite = overskottTill(s, 'salt', ['fisk']), villLite = tillverkVill(s, TILLVERKA.salta_fisk);
    return [
      [`saltningen ger mer per arbetsminut (${vSalt.toFixed(2)}) än torkningen (${vTork.toFixed(2)})`, vSalt > vTork],
      [`med 2 salt saltas två hela recept (${salt} fisk), och resten torkas så långt ställningen räcker (${tork} av ${TORK.rymd})`, salt === 2 * RECEPT.saltfisk.ger! && tork === TORK.rymd && !(f.syra.fisk)],
      [`byn vill ha ${vill} saltfisk (det som saltas)`, vill === salt],
      [`utan salt saltas inget (${utanSaltSalt}) och ställningen fylls (${utanSalt})`, utanSaltSalt === 0 && utanSalt === TORK.rymd],
      [`när fisken hinner ätas saltas inget (${lite}) och byn vill inte ha saltfisk (${villLite})`, lite === 0 && villLite === 0],
    ];
  },
};

SCENARIER.agg = {
  text: 'Steg 15.1.227: råa ägg är ofarliga. Ägget är inte rått kött eller rå fisk (inget ra i SAKER), så den som äter ett rått ägg får ingen tanke "Åt rått" och blir inte matförgiftad; den som äter rå fisk kan bli det',
  kor: () => {
    const { MAT, setAmount } = SIM;
    const s = SIM.createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    const ata = (k: string) => { let tanke = 0, sjuk = 0; s.stat = {}; for (let i = 0; i < 200; i++) { setMat(s, {}); setAmount(s, k, 4); p.hunger = 0.2; p.sjuk = undefined; p.thoughts = []; MAT.anvand(s, p); if (p.thoughts.some(t => t.text === 'Åt rått')) tanke++; } sjuk = (s.stat.matforgiftad as number) ?? 0; return { tanke, sjuk, ratt: (s.stat.rattAtit as number) ?? 0 }; };
    const agg = ata('agg'), fisk = ata('fisk');
    return [
      [`ägget är inte rått kött (ra: ${SIM.SAKER.agg!.ra ?? 'nej'})`, !SIM.SAKER.agg!.ra],
      [`200 råa ägg: ${agg.tanke} dåliga tankar, ${agg.sjuk} matförgiftningar, ${agg.ratt} rått ätet`, agg.tanke === 0 && agg.sjuk === 0 && agg.ratt === 0],
      [`200 råa fiskar: ${fisk.tanke} dåliga tankar, ${fisk.sjuk} matförgiftningar`, fisk.tanke > 0 && fisk.sjuk > 0],
    ];
  },
};

SCENARIER.familjemat = {
  text: 'Steg 15.1.228: familjens mat före byns. Den som äter tar sitt eget först, sedan familjens och sedan byns (takeOrder, som Eget i förrådet säger), och det ett barn äter av förälderns mat är en gåva. En som inte är familj äter inte av den',
  kor: () => {
    const { MAT, setAmount, put, ownsAmount } = SIM;
    const s = SIM.createState(1, START), folk = SIM.living(s);
    const barn = folk.find(p => p.mother !== undefined && folk.some(q => q.id === p.mother))!, mor = folk.find(q => q.id === barn.mother)!;
    const annan = folk.find(q => q !== barn && q !== mor && q.partner !== mor.id && !SIM.isKin(q, mor) && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    const ata = (p: SIM.Person) => { setMat(s, {}); setAmount(s, 'rotter', 10); put(s, 'kott', 4, { [mor.id]: 4 }); s.stat = {}; p.hunger = 0.2; MAT.anvand(s, p); return { kott: 4 - SIM.amountOf(s, 'kott'), rot: 10 - SIM.amountOf(s, 'rotter'), morsKott: ownsAmount(s, mor, 'kott') }; };
    const op0 = SIM.getRel(s, barn, mor).op;
    const b = ata(barn), gava = (s.stat?.gava_familjemat as number) ?? 0, op1 = SIM.getRel(s, barn, mor).op;
    const a = ata(annan);
    // ordningen: eget, familjens, byns, andras (till sig själv), och byns först till byns eld och hus
    const ordn = SIM.takeOrder(s, barn, { [SIM.BYN]: 5, [mor.id]: 5, [barn.id]: 5, [annan.id]: 5 }, 20).map(([o]) => o === SIM.BYN ? 'byn' : o === barn.id ? 'eget' : o === mor.id ? 'familj' : 'andra');
    const gem = SIM.takeOrder(s, barn, { [SIM.BYN]: 5, [mor.id]: 5, [barn.id]: 5 }, 15, true).map(([o]) => o === SIM.BYN ? 'byn' : o === barn.id ? 'eget' : 'familj');
    return [
      [`barnet äter förälderns kött (${b.kott.toFixed(2)}) i stället för byns rötter (${b.rot.toFixed(2)})`, b.kott > 0 && b.rot === 0],
      [`det räknas som en gåva (${gava.toFixed(2)}), och barnet tycker bättre om föräldern (${op0} → ${op1})`, gava > 0 && op1 > op0],
      [`en som inte är familj äter byns rötter (${a.rot.toFixed(2)}) och inte förälderns kött (${a.kott.toFixed(2)})`, a.kott === 0 && a.rot > 0],
      [`till sig själv: ${ordn.join(', ')}; till byn: ${gem.join(', ')}`, ordn.join() === 'eget,familj,byn,andra' && gem.join() === 'byn,eget,familj'],
    ];
  },
};
