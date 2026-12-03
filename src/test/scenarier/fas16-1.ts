// Scenarier för fas 16.1: natten i byn och rättningarna efter Björns by (steg 16.1.1–16.1.49).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, klockan, tandEld } from './hjalp';

const { createState, living, HOUR } = SIM;

// tio bybor vid samma eld (fler läggs till som kopior av den första): var och en står på sin plats vid elden
export function tioVidElden(seed: number, timme = 23) {
  const s = createState(seed, START); klockan(s, timme); tandEld(s);
  const folk = living(s);
  while (folk.length < 10) { const q = SIM.cloneState(s).people[0]; q.id = 1000 + folk.length; s.people.push(q); folk.push(q); }
  for (const p of folk.slice(0, 10)) {
    p.task = undefined;
    const u = SIM.spotFor(s, 'varma', p);
    p.x = u.x; p.y = u.y;
    p.task = { act: 'varma', phase: 'do', tx: u.x, ty: u.y, until: s.now + HOUR, carry: 0 };
  }
  return { s, folk: folk.slice(0, 10) };
}

SCENARIER.samtalglest = {
  text: 'Steg 16.1.1: samtalets plats följer trängseln. Den som går fram för att prata ställer sig på den av åtta platser bredvid den andra där trängseln är minst (trangselVid), och står någon annan för nära på alla blir hen kvar på platsen vid elden. Tio vid samma eld på natten: ingen utom samtalspartnern står närmare än TRANGSEL.isar',
  kor: () => {
    let par = 0, tatt = 0, bredvid = 0;
    for (const seed of [1, 2, 3, 4, 5]) {
      const { s, folk } = tioVidElden(seed);
      for (const p of folk) {
        const u = SIM.spotFor(s, 'samtal', p);
        p.task = { act: 'samtal', phase: 'go', tx: u.x, ty: u.y, until: s.now + HOUR, carry: 0 };
        SIM.samtalMed(s, p);
        const t = p.task;
        if (t.med === undefined) continue;
        bredvid++;
        for (const q of folk) {
          if (q === p || q.id === t.med) continue;
          par++;
          const qt = q.task && q.task.phase !== 'back' ? Math.hypot(q.task.tx - t.tx, q.task.ty - t.ty) : Infinity;
          if (Math.min(Math.hypot(q.x - t.tx, q.y - t.ty), qt) < SIM.TRANGSEL.isar) tatt++;
        }
      }
    }
    return [
      [`någon går fram och pratar bredvid en annan (${bredvid} gånger av 50)`, bredvid > 0],
      [`ingen utom samtalspartnern står närmare än ${SIM.TRANGSEL.isar} rutor där man ställer sig (${tatt} av ${par})`, tatt === 0],
    ];
  },
};
