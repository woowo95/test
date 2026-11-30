// Scenarier för fas 15, grupp 31 (steg 15.1.207, 15.1.212, 15.1.213 och familjens rad för mat).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, setMat } from './hjalp';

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
