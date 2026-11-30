// Scenarier för fas 15, grupp 35 (steg 15.2.12).
import * as SIM from '../../sim';
import { SCENARIER } from './hjalp';

SCENARIER.radglomska = {
  text: 'Steg 15.2.12: en by i världen tappar en teknik efter hur få som kan den (RAD.kunniga och RAD.tappa i rad.ts): en hög teknik som en eller två kan tappas, det hela byn kan nästan aldrig, och en teknik som en ny teknik samma dygn bygger på tappas aldrig',
  kor: () => {
    const s = SIM.createState(6, Date.UTC(2026, 0, 1)), vl = s.varld!;
    const a = vl.rader!.find(r => SIM.lever(vl, r) && r.sort === 'by')!;
    // en hög teknik utan efterföljare, och kraven under den
    const grund = (id: string): string[] => [...SIM.TEK[id].krav.flatMap(grund), id];
    const hog = SIM.TEKNIK.find(t => t.niva === 5 && !SIM.TEKNIK.some(o => o.krav.includes(t.id)))!;
    const krav = [...new Set(grund(hog.id))];
    const tappad = (folk: number, id: string) => { let n = 0; for (let d = 0; d < 400; d++) { const r = { ...a, tal: { ...a.tal, folk }, tek: [...krav] }; SIM.radKunskap(vl, r, 5000 + d); if (!r.tek.includes(id)) n++; } return n; };
    const litenHog = tappad(4, hog.id), storHog = tappad(200, hog.id);
    const kunLiten = SIM.kunniga(4, hog.niva), kunStor = SIM.kunniga(40, 1);
    return [
      [`så många kan en teknik: ${kunLiten.toFixed(1)} av 4 på nivå ${hog.niva}, ${kunStor} av 40 på nivå 1 (minst en)`, kunLiten === 1 && kunStor === 40],
      [`en by med 4 tappar ${hog.namn} (nivå ${hog.niva}) ${litenHog} av 400 dygn, en med 200 ${storHog} gånger`, litenHog > 5 && litenHog > storHog * 3],
    ];
  },
};

SCENARIER.radglomska2 = {
  text: 'Steg 15.2.12: en teknik som en ny teknik samma dygn bygger på tappas inte (radKunskap i rad.ts), också när byn tappar allt annat och kommer på allt som är öppet',
  env: { BALANS: 'karta.bredd=120,karta.hojd=120,start.klader=0,forhist.ar=0,rad.tappa=1,rad.troghet=0.000000001' },
  kor: () => {
    const s = SIM.createState(6, Date.UTC(2026, 0, 1)), vl = s.varld!;
    const a = vl.rader!.find(r => SIM.lever(vl, r) && r.sort === 'by')!;
    const t = SIM.TEKNIK.find(x => x.krav.length === 1 && SIM.TEK[x.krav[0]].krav.length === 0)!, bas = t.krav[0];
    let ny = 0, skyddad = 0, tappad = 0;
    for (let d = 0; d < 50; d++) {
      const r = { ...a, tal: { ...a.tal, folk: 1 }, tek: [bas] }; SIM.radKunskap(vl, r, 9000 + d);
      if (r.tek.includes(t.id)) { ny++; if (r.tek.includes(bas)) skyddad++; }
      const u = { ...a, tal: { ...a.tal, folk: 1 }, tek: SIM.TEKNIK.map(x => x.id) }; SIM.radKunskap(vl, u, 9000 + d);
      if (u.tek.length < SIM.TEKNIK.length && u.tek.every(id => SIM.TEK[id].krav.every(k => u.tek.includes(k)))) tappad++;
    }
    return [
      [`byn kommer på ${t.namn} (${ny} av 50 dygn) och behåller då alltid ${SIM.TEK[bas].namn} (${skyddad} av ${ny})`, ny === 50 && skyddad === ny],
      [`med samma tal tappar en by som kan allt det som inget bygger på, och kan kraven för det som är kvar (${tappad} av 50 dygn)`, tappad === 50],
    ];
  },
};
