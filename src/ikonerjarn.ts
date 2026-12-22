// Pixelbilderna för myren och järnet (fas 12), platshållare i paletten med 16 punkter per ruta tills Björn valt bilder i
// bildstilen. laggTillJarn anropas sist i ikoner.ts med dess register, så att bilderna finns som alla andra
import { KARTBILDER } from './kartbilder';
type Pix = Record<string, string[]>;
type Pal = Record<string, Record<string, string>>;
const BILDER: Record<string, { pix: string[]; pal: Record<string, string> }> = {
  // kolmilan (steg 12.2.1): en kupa av jord och torv över veden, med rökhålet i toppen; på kartan 16 punkter per ruta (2 × 2)
  kolmila: { pix: ['................', '................', '................', '................', '................', '.....kkkkkk.....', '...kkjJKKjJkk...', '..kjjJjKKJjjjk..', '..kjJjjjJjjjJk..', '..jJjjjJjjjJjj..', '..JjjjJjjjJjjj..', '..kjjJjjjJjjjk..', '..kjJjjjJjjjJk..', '...kkjjJjjjkk...', '................', '................'],
    pal: { k: '#24201d', K: '#474138', j: '#3f2415', J: '#5e3c24', g: '#4b4f00' } },
  kolmila_karta: { pix: ['................................', '................................', '................................', '................................', '................................', '................................', '................................', '................................', '................................', '............kkkkkkkk............', '.........kkkkjKKgKjkkkk.........', '.......kkkjgjjKKKKjJjjkkk.......', '......kkJjjjjJKKKgJjjjjJkk......', '.....kkJjjjjgjKKKKjjjjJgjkk.....', '....kkJgjjjJjjjjJjgjjJjjjjkk....', '....kJjjjjJjjgjJjjjjJjjjgJjk....', '...kkjjjgJjjjjJjjjjgjjjjJjjkk...', '...kjjjjJjjjjJgjjjJjjjjJjgjjk...', '...kjjjJjgjjJjjjjJjjgjJjjjjJk...', '..kkgjJjjjjJjjjgJjjjjJjjjjgjkk..', '...kjJjjjjgjjjjJjjjjJgjjjJjjk...', '...kJgjjjJjjjjJjgjjJjjjjJjjgk...', '...kkjjjJjjgjJjjjjJjjjgJjjjkk...', '....kjgJjjjjJjjjjgjjjjJjjjjk....', '....kkJjjjjJgjjjJjjjjJjgjjkk....', '.....kkgjjJjjjjJjjgjJjjjjkk.....', '......kkjJjjjgJjjjjJjjjjkk......', '.......kkkjjjJjjjjJgjjkkk.......', '.........kkkkjgjjJjkkkk.........', '................................', '................................', '................................'],
    pal: { k: '#24201d', K: '#474138', j: '#3f2415', J: '#5e3c24', g: '#4b4f00' } },
  // järnyxan (steg 12.2.6): en grå egg av järn på ett skaft av trä
  jarnyxa: { pix: ['................', '................', '.....kkkk.......', '....kSSSSk......', '...kSSSSSk......', '...kSsSSkj......', '....kkkkjj......', '.......jj.......', '......jj........', '.....jj.........', '....jj..........', '...jj...........', '..jj............', '..j.............', '................', '................'], pal: { k: '#233035', S: '#8a9c9e', s: '#61767a', j: '#7d5b40' } },
  // järnspjutet (steg 12.2.8)
  jarnspjut: { pix: ['................', '..............kS', '.............kSk', '............kSk.', '...........jk...', '..........j.....', '.........j......', '........j.......', '.......j........', '......j.........', '.....j..........', '....j...........', '...j............', '..j.............', '................', '................'], pal: { k: '#233035', S: '#8a9c9e', j: '#7d5b40' } },
  // vapensmidet (steg 12.2.9): svärdet och ringbrynjan
  svard: { pix: ['................', '.............kS.', '............kSk.', '...........kSk..', '..........kSk...', '.........kSk....', '........kSk.....', '.......kSk......', '...j..kSk.......', '...jjkSk........', '....jjk.........', '....jjj.........', '...jj.jj........', '..jj............', '................', '................'], pal: { k: '#233035', S: '#8a9c9e', j: '#5e3c24' } },
  ringbrynja_jarn: { pix: ['................', '....kkk..kkk....', '...kSsSkkSsSk...', '..kSsSsSsSsSsk..', '..kSsSsSsSsSsk..', '..kskSsSsSsksk..', '..kk.SsSsSs.kk..', '.....sSsSsS.....', '.....SsSsSs.....', '.....sSsSsS.....', '.....kkkkkk.....', '................', '................', '................', '................', '................'], pal: { k: '#233035', S: '#8a9c9e', s: '#61767a' } },
  // järngrytan (steg 12.5.5): en rund mörk gryta av järn med en bygel över, sedd snett uppifrån
  jarngryta: { pix: ['................', '................', '.....kkkkkk.....', '....k......k....', '...k........k...', '...kkkkkkkkkk...', '..kSSSSSSSSSSk..', '..kSssssssssSk..', '..kkSSSSSSSSkk..', '..ksSsSsSsSssk..', '..kssssssssssk..', '...kssssssssk...', '....kkkkkkkk....', '....k......k....', '................', '................'], pal: { k: '#233035', S: '#61767a', s: '#3e5156' } },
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
