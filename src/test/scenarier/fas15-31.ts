// Scenarier för fas 15, grupp 31 (steg 15.1.207, 15.1.212, 15.1.213 och familjens rad för mat).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, kor, setMat } from './hjalp';

// två stackar av slaget k bredvid varandra i förrådet, med skicken c1 och c2 (n i varje)
function tvaStackar(s: SIM.State, k: string, n: number, c1: number, c2: number) {
  setMat(s, {}); SIM.setAmount(s, k, n);
  const a = SIM.stacksOf(s).find(x => x.k === k)!; a.c = c1;
  const fri = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [2, 0], [0, 2]].map(([dx, dy]) => ({ x: a.x + dx, y: a.y + dy }))
    .find(r => SIM.isStored(s, r.x, r.y) && !SIM.stacksOf(s).some(b => b.x === r.x && b.y === r.y))!;
  const b: typeof a = { k, n, c: c2, x: fri.x, y: fri.y }; SIM.stacksOf(s).push(b);
  return { farsk: a, rutten: b };
}

SCENARIER.matval = {
  text: 'Steg 15.1.207: maten väljs med en poäng per stack. Den hungrige tar det som ruttnar först, så att inget slängs, den som nyss blivit hungrig tar det färskaste, och skämd mat drar ner poängen så mycket att den mätte aldrig väljer den',
  kor: () => {
    const s = SIM.createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    const mat = (hunger: number, c2: number, k = 'fisk') => {
      const st = tvaStackar(s, k, 6, 1, c2);
      p.x = (st.farsk.x + st.rutten.x) / 2 + 0.5; p.y = (st.farsk.y + st.rutten.y) / 2 + 0.5; p.task = undefined;
      p.hunger = hunger; const forst = SIM.forstaMat(s, p); SIM.MAT.anvand(s, p);
      return { farsk: 6 - st.farsk.n, rutten: 6 - st.rutten.n, forst };
    };
    const matt = SIM.KROPP.hungrig - 0.01, hungrig = 0.05;
    const m = mat(matt, 0.3), h = mat(hungrig, 0.3), sk = mat(matt, 0.2), svalt = mat(0.01, 0.2);
    // fisk i skick 0,8 och rötter i skick 1: den hungrige tar fisken, som ruttnar fortare
    setMat(s, {}); SIM.setAmount(s, 'fisk', 6); SIM.setAmount(s, 'rotter', 6);
    for (const a of SIM.stacksOf(s)) if (a.k === 'fisk') a.c = 0.8;
    p.hunger = hungrig; p.task = undefined; SIM.MAT.anvand(s, p);
    const fiskAt = 6 - SIM.amountOf(s, 'fisk'), rotAt = 6 - SIM.amountOf(s, 'rotter');
    return [
      [`den som nyss blivit hungrig tar den färska fisken (${m.farsk}) och inte den nästan ruttna (${m.rutten})`, m.farsk > 0 && m.rutten === 0],
      [`den hungrige tar den nästan ruttna fisken först (${h.rutten}, den färska ${h.farsk})`, h.rutten > 0 && h.farsk === 0],
      [`den mätte tar aldrig den skämda fisken (${sk.rutten}, den färska ${sk.farsk})`, sk.rutten === 0 && sk.farsk > 0],
      [`den svältande tar den skämda, som ruttnar först (${svalt.rutten})`, svalt.rutten > 0],
      [`den hungrige äter fisken i skick 0,8 före rötterna i skick 1 (fisk ${fiskAt}, rötter ${rotAt})`, fiskAt > 0 && rotAt === 0],
      [`det som bärs till bordet följer samma poäng (${m.forst}, ${h.forst})`, m.forst === 'fisk' && h.forst === 'fisk'],
    ];
  },
};

SCENARIER.mattimme = {
  text: 'Steg 15.1.212: matens rader vägs efter vad en timme ger. Byn räknar portionerna som burits hem per timme i turerna efter mat, med vägen dit och hem, för varje arbete och redskap; innan det finns statistik gäller ett startvärde. Raden är arbetets timme mot samlandets med händerna, och fisket, jakten och samlandet räknas på samma sätt',
  kor: () => {
    const s = SIM.createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!, M = SIM.MATTIMME;
    const start = { samla: SIM.perTimme(s, 'samla'), fiske: SIM.perTimme(s, 'fiske'), metspo: SIM.perTimme(s, 'fiske', 'metspo'), jakt: SIM.perTimme(s, 'jakt') };
    const metspoGer = SIM.redskapGer('fiske', 'metspo');
    // en fiskare med metspö bär hem två abborrar efter en timme ute: det blir byns statistik
    const tur = (act: SIM.Act, tool: string | undefined, items: Record<string, number>, tim: number) => {
      for (let i = 0; i < tim; i++) { p.task = { act, tool, phase: 'go', tx: p.x, ty: p.y, until: s.now + SIM.HOUR, carry: 0 } as SIM.Task; SIM.matTimme(s, 3600); }
      p.task = { act, tool, phase: 'back', tx: p.x, ty: p.y, until: s.now, carry: 0, items: { ...items } } as SIM.Task; SIM.storeLoad(s, p.task); SIM.matTimme(s, 0); p.task = undefined;
    };
    for (let i = 0; i < 60; i++) tur('fiske', 'metspo', { abborre: 2 }, 1); // (startvärdet räknas som några timmar: efter 60 timmar väger det lite)
    for (let i = 0; i < 10; i++) tur('samla', undefined, { bar: 30, grenar: 4 }, 2);
    const fiskNu = SIM.perTimme(s, 'fiske', 'metspo'), samlaNu = SIM.perTimme(s, 'samla'), kvot = SIM.matKvot(s, p, 'fiske', 'metspo');
    // turen efter sten räknas inte som mat, och jakten får det slakten ger
    const fore = SIM.perTimme(s, 'samla');
    p.task = { act: 'samla', sok: 'sten', phase: 'go', tx: p.x, ty: p.y, until: s.now + SIM.HOUR, carry: 0 } as SIM.Task; SIM.matTimme(s, 3600 * 5); p.task = undefined;
    const sten = Math.abs(SIM.perTimme(s, 'samla') - fore) < 1e-9;
    const vilt = SIM.portioner('vilt');
    // i en levande by fylls statistiken av sig själv
    const b = SIM.cloneState(SIM.createState(3, START)); kor(b, 12);
    const m = b.matTimmar?.samla;
    return [
      [`startvärdena: samla ${start.samla}, fiske med händerna ${start.fiske}, med metspö ${start.metspo.toFixed(2)} (gånger ${metspoGer.toFixed(2)}, ur napp och fäste), jakt ${start.jakt}`, start.samla === M.samla && start.fiske === M.fiske && Math.abs(start.metspo - M.fiske * metspoGer) < 1e-9 && start.jakt === M.jakt],
      [`två abborrar i timmen med metspö blir raden (${fiskNu.toFixed(2)} portioner i timmen)`, fiskNu > 1.6 && fiskNu < 2.4],
      [`samlandet 15 bär i timmen (grenarna är ingen mat): ${samlaNu.toFixed(1)}`, Math.abs(samlaNu - 15) < 0.5],
      [`raden tror inte att metspöet ger mer än samlandet (kvoten ${kvot.toFixed(2)})`, kvot < 0.2],
      [`turen efter stenar räknas inte bland maten (${sten ? 'ja' : 'nej'})`, sten],
      [`ett fällt vilt är det slakten ger av mat (${vilt} portioner)`, vilt >= 1.5],
      [`i en levande by har samlandet egen statistik efter 12 timmar (${m ? `${m.n.toFixed(0)} portioner på ${m.h.toFixed(1)} timmar` : 'ingen'})`, !!m && m.h > 1 && m.n > 0],
    ];
  },
};

SCENARIER.faltrad = {
  text: 'Steg 15.1.213: fältarbetet är en av matens rader. Poängen är matens vikt gånger vad en timme på fältet ger (skörden per ruta delad med arbetstimmarna per ruta fram till skörden, med redskapen och skickligheten) mot samlandets timme, och ett fält till vägs på samma sätt',
  kor: () => {
    const s = SIM.createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    p.skill.odling = 0;
    const hand = SIM.faltPerTimme(s, p, 'rovor'), min = SIM.ODLING.rojaMin + SIM.ODLING.beredaMin + SIM.ODLING.saMin + SIM.ODLING.skordaMin;
    const vantat = SIM.GRODOR.rovor.perRuta / (min / 60);
    const halv = SIM.faltPerTimme(s, p, 'rovor', 0.5);
    p.skill.odling = 30; const skicklig = SIM.faltPerTimme(s, p, 'rovor'); p.skill.odling = 0;
    SIM.addTool(s, 'benspade', p); const spade = SIM.faltPerTimme(s, p, 'rovor');
    const kvot = hand / SIM.perTimme(s, 'samla');
    // ett fält med rovor: raden faltArbete väger som matens rader
    const vikt = (SIM.VAL as Record<string, number>).faltVikt;
    return [
      [`en timme med rovor för hand ger ${hand.toFixed(1)} portioner (${SIM.GRODOR.rovor.perRuta} per ruta på ${min} minuter: ${vantat.toFixed(1)})`, Math.abs(hand - vantat) < 1e-9],
      [`halva skörden ger halva timmen (${halv.toFixed(1)})`, Math.abs(halv - hand / 2) < 1e-9],
      [`den skicklige (${skicklig.toFixed(1)}) och den med benspade (${spade.toFixed(1)}) får mer ut av timmen`, skicklig > hand && spade > hand],
      [`mot samlandets timme med händerna: ${kvot.toFixed(2)}`, kvot > 0],
      [`den fasta vikten VAL.faltVikt finns inte längre (${vikt})`, vikt === undefined],
    ];
  },
};
