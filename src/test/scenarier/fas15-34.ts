// Scenarier för fas 15, grupp 34 (15.2.9–15.2.11 och stenhämtningen vid larmet).
import * as SIM from '../../sim';
import { SCENARIER, klockan, rovarGang } from './hjalp';
import { lasBy } from '../delby';

// den sparade rövarbyn vid klockan timme, med ovänliga grannar
const rovarBy = (timme: number) => { const s = lasBy('test/rovarby.json.gz'); klockan(s, timme); for (const c of SIM.klanerOf(s)) c.inst = -60; return s; };

// stenarna vid larmet (efter steg 15.1.189): byns enda stenhög ligger i det lager som är längst från målet (det första lagret), och en
// kämpe utan vapen står vid målet. Gänget står antingen 6 rutor från målet eller 80
function stenProv(avstGang: number) {
  const s = rovarBy(11), m = SIM.malet(s);
  SIM.setAmount(s, 'sten', 0);
  const z = SIM.zonesOf(s).filter(q => Math.hypot(q.x + q.w / 2 - m.x, q.y + q.h / 2 - m.y) < 30).sort((a, b) => Math.hypot(b.x - m.x, b.y - m.y) - Math.hypot(a.x - m.x, a.y - m.y))[0]!;
  SIM.setAmount(s, 'sten', 10); const st = s.stackar!.find(q => q.k === 'sten')!; st.x = z.x; st.y = z.y; SIM.changed(s); // högen flyttas dit
  const hog = { x: z.x + 0.5, y: z.y + 0.5 };
  const vid = SIM.freeNear(s, m.x + avstGang, m.y), f = rovarGang(s, 2, vid, { anfaller: true }); s.rovareFler = undefined; s.rovare = f; f.sedd = s.now;
  const p = SIM.living(s).filter(q => !q.gast && SIM.vuxenKan(s, q)).find(q => SIM.ammoVidLarm(s, q)?.sten)!;
  Object.assign(p, SIM.freeNear(s, m.x + 1, m.y)); p.pot.mod = 16;
  p.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 2, led: 0, varnat: 1, om: [f.id] } };
  p.larmRoll = { hot: 'rovare', roll: 'kampe', v: s.larmV ?? 0, t: s.now };
  p.task = undefined; SIM.chooseTask(s, p);
  const tk = p.task as SIM.Task | undefined;
  return { act: tk?.act, hamtar: !!tk?.site && !!tk.hamta?.sten, gang: Math.round(Math.hypot(vid.x - m.x, vid.y - m.y)), hog: Math.round(Math.hypot(hog.x - m.x, hog.y - m.y)) };
}

SCENARIER.stenhinner = {
  text: 'Rättningen av stenhämtningen (efter steg 15.1.189): hämtningen vid larmet väger tiden. Försvararen hämtar stenarna när hen hinner till högen och tillbaka till platsen innan gänget är framme vid målet, och går annars i strid med det hen har',
  kor: () => {
    const nara = stenProv(6), langt = stenProv(80);
    return [
      [`gänget ${nara.gang} rutor från målet, högen ${nara.hog}: hen går till platsen utan att hämta (${nara.act}, hämtar ${nara.hamtar})`, nara.act === 'forsvarRovare' && !nara.hamtar],
      [`gänget ${langt.gang} rutor från målet: hen hämtar stenarna först (${langt.act}, hämtar ${langt.hamtar})`, langt.act === 'forsvarRovare' && langt.hamtar],
    ];
  },
};
