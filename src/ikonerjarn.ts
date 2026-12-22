// Pixelbilderna för myren och järnet (fas 12), platshållare i paletten med 16 punkter per ruta tills Björn valt bilder i
// bildstilen. laggTillJarn anropas sist i ikoner.ts med dess register, så att bilderna finns som alla andra
import { KARTBILDER } from './kartbilder';
type Pix = Record<string, string[]>;
type Pal = Record<string, Record<string, string>>;
const BILDER: Record<string, { pix: string[]; pal: Record<string, string> }> = {
  // malmen (steg 12.1.2): rostbruna klumpar med mörka hål
  malm: { pix: [
    '................', '................', '................', '................',
    '......rrr.......', '....rrRRrr......', '...rRRrRRrr.....', '...rRkrRRRr.rr..',
    '..rrRRRrkRr.rRr.', '..rRRrRRRrrrRRr.', '..rrRRkRRRRrRkr.', '...rrRRRrrrrRRr.',
    '....rrrrr..rrrr.', '................', '................', '................'],
    pal: { r: '#742a01', R: '#a14808', k: '#3f2415' } },
  // torven (steg 12.1.3): mörkbruna tegel av torv i en liten trave, den blöta med vatten som glänser
  torv: { pix: [
    '................', '................', '................', '................',
    '................', '....kkkkkkk.....', '...kJjjJjjk.....', '...kjjJjjjkkkkk.',
    '..kkkkkkkkkJjjk.', '..kJjjjJjkjjJjk.', '..kjjJjjjkjjjjk.', '..kkkkkkkkkkkkk.',
    '................', '................', '................', '................'],
    pal: { k: '#3f2415', j: '#5e3c24', J: '#7d5b40' } },
  blottorv: { pix: [
    '................', '................', '................', '................',
    '................', '....kkkkkkk.....', '...kJjvjjjk.....', '...kjjjjVjkkkkk.',
    '..kkkkkkkkkJjvk.', '..kjVjjjjkjjjjk.', '..kjjjvjjkjVjjk.', '..kkkkkkkkkkkkk.',
    '...v.......v....', '................', '................', '................'],
    pal: { k: '#2f261d', j: '#3f2415', J: '#5e3c24', v: '#3e5156', V: '#61767a' } },
  // kolmilan (steg 12.2.1): en kupa av jord och torv över veden, med rökhålet i toppen; på kartan 16 punkter per ruta (2 × 2)
  kolmila: { pix: ['................', '................', '................', '................', '................', '.....kkkkkk.....', '...kkjJKKjJkk...', '..kjjJjKKJjjjk..', '..kjJjjjJjjjJk..', '..jJjjjJjjjJjj..', '..JjjjJjjjJjjj..', '..kjjJjjjJjjjk..', '..kjJjjjJjjjJk..', '...kkjjJjjjkk...', '................', '................'],
    pal: { k: '#24201d', K: '#474138', j: '#3f2415', J: '#5e3c24', g: '#4b4f00' } },
  kolmila_karta: { pix: ['................................', '................................', '................................', '................................', '................................', '................................', '................................', '................................', '................................', '............kkkkkkkk............', '.........kkkkjKKgKjkkkk.........', '.......kkkjgjjKKKKjJjjkkk.......', '......kkJjjjjJKKKgJjjjjJkk......', '.....kkJjjjjgjKKKKjjjjJgjkk.....', '....kkJgjjjJjjjjJjgjjJjjjjkk....', '....kJjjjjJjjgjJjjjjJjjjgJjk....', '...kkjjjgJjjjjJjjjjgjjjjJjjkk...', '...kjjjjJjjjjJgjjjJjjjjJjgjjk...', '...kjjjJjgjjJjjjjJjjgjJjjjjJk...', '..kkgjJjjjjJjjjgJjjjjJjjjjgjkk..', '...kjJjjjjgjjjjJjjjjJgjjjJjjk...', '...kJgjjjJjjjjJjgjjJjjjjJjjgk...', '...kkjjjJjjgjJjjjjJjjjgJjjjkk...', '....kjgJjjjjJjjjjgjjjjJjjjjk....', '....kkJjjjjJgjjjJjjjjJjgjjkk....', '.....kkgjjJjjjjJjjgjJjjjjkk.....', '......kkjJjjjgJjjjjJjjjjkk......', '.......kkkjjjJjjjjJgjjkkk.......', '.........kkkkjgjjJjkkkk.........', '................................', '................................', '................................'],
    pal: { k: '#24201d', K: '#474138', j: '#3f2415', J: '#5e3c24', g: '#4b4f00' } },
  // järnet (steg 12.2.3): en grå tacka
  jarn: { pix: ['................', '................', '................', '................', '................', '.....kkkkkk.....', '....kSSsSSSk....', '...kSsSSSSsSk...', '...kSSSSsSSSk...', '....kkkkkkkk....', '................', '................', '................', '................', '................', '................'],
    pal: { k: '#233035', s: '#61767a', S: '#8a9c9e' } },
  // järnredskapen (steg 12.2.6): grå eggar av järn på skaft av trä
  jarnyxa: { pix: ['................', '................', '.....kkkk.......', '....kSSSSk......', '...kSSSSSk......', '...kSsSSkj......', '....kkkkjj......', '.......jj.......', '......jj........', '.....jj.........', '....jj..........', '...jj...........', '..jj............', '..j.............', '................', '................'], pal: { k: '#233035', S: '#8a9c9e', s: '#61767a', j: '#7d5b40' } },
  jarnkniv: { pix: ['................', '................', '............k...', '...........kS...', '..........kSk...', '.........kSk....', '........kSk.....', '.......kSk......', '......kSk.......', '.....jjk........', '....jj..........', '...jj...........', '..jj............', '................', '................', '................'], pal: { k: '#233035', S: '#8a9c9e', j: '#7d5b40' } },
  lie: { pix: ['................', '..kkkkkkkk......', '.kSSSSSSSSk.....', '..........Sk....', '...........j....', '...........j....', '..........j.....', '..........j.....', '.........j......', '.........j......', '........j.......', '........j.......', '.......j........', '.......j........', '................', '................'], pal: { k: '#233035', S: '#8a9c9e', j: '#7d5b40' } },
  // järnskrotet (steg 12.2.7): trasiga bitar av järn
  jarnskrot: { pix: ['................', '................', '................', '................', '................', '......k.........', '.....kSk...kk...', '....kSsk..kSsk..', '...kSsk....kk...', '...kkk..k.......', '.......kSk......', '......kSsSk.....', '.......kkk......', '................', '................', '................'], pal: { k: '#233035', S: '#8a9c9e', s: '#a14808' } },
  // järnvapnen (steg 12.2.8): järnspjutet, och järnskölden: rundskölden med grå järnbuckla och brun läderkant
  jarnspjut: { pix: ['................', '..............kS', '.............kSk', '............kSk.', '...........jk...', '..........j.....', '.........j......', '........j.......', '.......j........', '......j.........', '.....j..........', '....j...........', '...j............', '..j.............', '................', '................'], pal: { k: '#233035', S: '#8a9c9e', j: '#7d5b40' } },
  jarnskold: { pix: ['................', '................', '.....jjjjjj.....', '....jJJJJJJj....', '...jJJJJJJJJj...', '..jJJJJkkJJJJj..', '..jJJJkSSkJJJj..', '..jJJJkSSkJJJj..', '..jJJJJkkJJJJj..', '...jJJJJJJJJj...', '....jJJJJJJj....', '.....jjjjjj.....', '................', '................', '................', '................'], pal: { j: '#5e3c24', J: '#987e62', k: '#233035', S: '#8a9c9e' } },
  // vapensmidet (steg 12.2.9): svärdet, järnhjälmen och ringbrynjan
  svard: { pix: ['................', '.............kS.', '............kSk.', '...........kSk..', '..........kSk...', '.........kSk....', '........kSk.....', '.......kSk......', '...j..kSk.......', '...jjkSk........', '....jjk.........', '....jjj.........', '...jj.jj........', '..jj............', '................', '................'], pal: { k: '#233035', S: '#8a9c9e', j: '#5e3c24' } },
  jarnhjalm_jarn: { pix: ['................', '................', '................', '.....kkkkkk.....', '....kSSSSSSk....', '...kSSsSSSSSk...', '...kSSSSSSSSk...', '...kSkkSkkSSk...', '...kk..k...kk...', '................', '................', '................', '................', '................', '................', '................'], pal: { k: '#233035', S: '#8a9c9e', s: '#61767a' } },
  ringbrynja_jarn: { pix: ['................', '....kkk..kkk....', '...kSsSkkSsSk...', '..kSsSsSsSsSsk..', '..kSsSsSsSsSsk..', '..kskSsSsSsksk..', '..kk.SsSsSs.kk..', '.....sSsSsS.....', '.....SsSsSs.....', '.....sSsSsS.....', '.....kkkkkk.....', '................', '................', '................', '................', '................'], pal: { k: '#233035', S: '#8a9c9e', s: '#61767a' } },
  // spännet av järn (steg 12.2.10)
  spanne_jarn: { pix: ['................', '................', '................', '................', '.....kkkkkk.....', '....kSSSSSSk....', '...kSkkkkkkSk...', '...kSk....kSk...', '...kSkkkkkkSk...', '....kSSSSSSk....', '.....kkSkkk.....', '.......S........', '................', '................', '................', '................'], pal: { k: '#233035', S: '#8a9c9e' } },
  // isborren (steg 12.2.11)
  isborr: { pix: ['................', '......kkkk......', '.......jj.......', '.......kk.......', '.......kS.......', '.......kS.......', '.......kS.......', '.......kS.......', '.......kS.......', '......kSSk......', '.......kS.......', '......kSSk......', '.......kS.......', '........k.......', '................', '................'], pal: { k: '#233035', S: '#8a9c9e', j: '#7d5b40' } },
  // eldstålet (steg 12.2.12): ett böjt stål med en gnista
  eldstal: { pix: ['................', '................', '................', '................', '.....kkkkkk.....', '....kSSSSSSk....', '...kSkkkkkkSk...', '...kSk....kSk...', '....k......k....', '................', '.........y......', '........yoy.....', '.........y......', '................', '................', '................'], pal: { k: '#233035', S: '#8a9c9e', y: '#d8b25f', o: '#a14808' } },
  // sågen (steg 12.5.1): ett brett blad av järn med tänder på underkanten och ett handtag av trä
  sag: { pix: ['................', '................', '................', '................', '..jjj...........', '.jJJjkkkkkkkkk..', '.jJ.jkSSSSSSSSk.', '.jJJjkSSSSSSSSk.', '..jjjkSSSSSSSk..', '.....kSkSkSkSk..', '......k.k.k.k...', '................', '................', '................', '................', '................'], pal: { k: '#233035', S: '#8a9c9e', j: '#5e3c24', J: '#7d5b40' } },
  // ullsaxen (steg 12.5.2): två breda skär av järn som sitter ihop i en böjd fjäder
  ullsax: { pix: ['................', '................', '................', '.....kkkkkk.....', '....kSk..kSk....', '....kSk..kSk....', '.....kSkkSk.....', '.....kSkkSk.....', '.....kSSSSk.....', '.....kSSSSk.....', '......kSSk......', '......kSSk......', '.......kk.......', '................', '................', '................'], pal: { k: '#233035', S: '#8a9c9e' } },
  // järnnålen (steg 12.5.3): en tunn grå nål med ett öga, snett
  jarnnal: { pix: ['................', '................', '................', '.............kk.', '............k.k.', '...........kSk..', '..........kSk...', '.........kSk....', '........kSk.....', '.......kSk......', '......kSk.......', '.....kSk........', '....kSk.........', '...kk...........', '................', '................'], pal: { k: '#233035', S: '#8a9c9e' } },
  // järnhackan (steg 12.5.4): ett spetsigt huvud av järn på tvären över ett långt skaft av trä
  jarnhacka: { pix: ['................', '................', '..kk........kk..', '..kSkk....kkSk..', '...kSSkkkkSSk...', '....kkSSSSkk....', '......kjjk......', '.......jj.......', '.......jj.......', '.......jj.......', '.......jj.......', '.......jj.......', '.......jj.......', '.......jj.......', '................', '................'], pal: { k: '#233035', S: '#8a9c9e', j: '#7d5b40' } },
  // järngrytan (steg 12.5.5): en rund mörk gryta av järn med en bygel över, sedd snett uppifrån
  jarngryta: { pix: ['................', '................', '.....kkkkkk.....', '....k......k....', '...k........k...', '...kkkkkkkkkk...', '..kSSSSSSSSSSk..', '..kSssssssssSk..', '..kkSSSSSSSSkk..', '..ksSsSsSsSssk..', '..kssssssssssk..', '...kssssssssk...', '....kkkkkkkk....', '....k......k....', '................', '................'], pal: { k: '#233035', S: '#61767a', s: '#3e5156' } },
  // låset (steg 12.5.6): ett grått hänglås med en bygel och ett nyckelhål
  las: { pix: ['................', '................', '................', '......kkkk......', '.....kSkkSk.....', '.....kk..kk.....', '.....kk..kk.....', '....kkkkkkkk....', '....kSSSSSSk....', '....kSSkkSSk....', '....kSSkkSSk....', '....kSSSkSSk....', '....kSSSSSSk....', '....kkkkkkkk....', '................', '................'], pal: { k: '#233035', S: '#8a9c9e' } },
  // halmhatten (steg 12.1.34), platshållare: en bred brätte av halm med ett mörkare band runt kullen
  hatt_halm: { pix: ['................', '................', '................', '................', '......dddd......', '.....dYYYYd.....', '.....dYyYYd.....', '.....deeeed.....', '..ddddYYYYdddd..', '.dYYYyYYYYyYYYd.', '..ddYYYyyYYYdd..', '....dddddddd....', '................', '................', '................', '................'],
    pal: { d: '#7d5b40', Y: '#bdb39b', y: '#a0947d', e: '#5e3c24' } },
};
export function laggTillJarn(PIX: Pix, PAL: Pal) {
  // det som har en godkänd kartbild (kartbilder.ts) har den som symbol (iRutan i ikoner.ts), som kolmilan och ringbrynjan (steg 15.7.1)
  for (const [k, b] of Object.entries(BILDER)) if (!KARTBILDER[k]) { PIX[k] = b.pix; PAL[k] = b.pal; }
  PIX.vapensmide = PIX.svard; PAL.vapensmide = PAL.svard; // tekniken Vapensmide har svärdets bild
  // den låsta dörren i en vägg som går uppåt (steg 12.5.6): trädörrens stående bild med ett handtag av järn; den liggande är kartbilden lasdorr
  if (PIX.tradorr_karta_v) { PIX.lasdorr_karta_v = PIX.tradorr_karta_v.map(r => r.replace(/k/g, 'S')); PAL.lasdorr_karta_v = { ...(PAL.tradorr_karta_v ?? PAL.tradorr), S: '#8a9c9e' }; }
  PIX.kolmila_karta_v = PIX.kolmila_karta; PAL.kolmila_karta_v = PAL.kolmila_karta;
}
