// Pixelbilderna för möblerna och sakerna i hemmet (system 12.4), platshållare i paletten med 16 punkter per ruta tills Björn valt
// bilder i bildstilen. laggTillMobler anropas sist i ikoner.ts med dess register, så att bilderna finns som alla andra
type Pix = Record<string, string[]>;
type Pal = Record<string, Record<string, string>>;
const TRA = { k: '#24201d', j: '#5e3c24', J: '#7d5b40', d: '#3f2415' };
const BILDER: Record<string, { pix: string[]; pal: Record<string, string> }> = {
  // snideriet (steg 16.3.19, platshållare): två snidade dörrposter med mönster, och ett djurhuvud till gaveln
  dorrposter: { pix: [
    '................', '...kkk....kkk...', '...kJk....kJk...', '...kjk....kjk...',
    '...kJk....kJk...', '...kdk....kdk...', '...kJk....kJk...', '...kjk....kjk...',
    '...kJk....kJk...', '...kdk....kdk...', '...kJk....kJk...', '...kjk....kjk...',
    '...kJk....kJk...', '...kkk....kkk...', '................', '................'],
    pal: { ...TRA } },
  gavelhuvud: { pix: [
    '................', '................', '..kk............', '..kJk...........',
    '...kJkkkk.......', '...kJJJJJkk.....', '....kJdJJJJk....', '....kJJJJJJJk...',
    '.....kkJJjjJJk..', '.......kJJkkJk..', '.......kJk..kk..', '......kJJk......',
    '......kJk.......', '.....kJJk.......', '.....kkk........', '................'],
    pal: { ...TRA } },
  // osten (steg 12.4.7): en rund ost av ljus ostmassa med en skuren kil
  ost: { pix: [
    '................', '................', '................', '................',
    '.....kkkkkk.....', '...kkYYYYYYkk...', '..kYYYyYYYYYYk..', '..kYYYYYYYkkkk..',
    '..kyYYYYYYkYYk..', '..kyyYYYYYkyYk..', '...kyyyyyykyk...', '....kkkkkkkk....',
    '................', '................', '................', '................'],
    pal: { k: '#24201d', Y: '#d8b25f', y: '#b2921b' } },
  // kubben (steg 16.1.139): en kort stock på högkant vid elden, den ljusa snittytan med årsringar överst och barken runt
  kubbe: { pix: [
    '................', '................', '................', '.....kkkkkk.....',
    '....kwWWWWwk....', '...kwWyyyyWwk...', '...kWyWWWWyWk...', '...kWyWyyWyWk...',
    '...kwWyyyyWwk...', '...kJwWWWWwJk...', '...kjJJJJJJjk...', '...kjjJjjJjjk...',
    '...kjjjjjjjjk...', '....kkkkkkkk....', '................', '................'],
    pal: { ...TRA, w: '#dad0bb', W: '#bdb39b', y: '#987e62' } },
};
export function laggTillMobler(PIX: Pix, PAL: Pal) {
  for (const [k, b] of Object.entries(BILDER)) { PIX[k] = b.pix; PAL[k] = b.pal; }
  PIX.laggkar = PIX.tunna; PAL.laggkar = PAL.tunna; // tekniken Laggkärl har tunnans bild
  for (const k of ['sjukbadd', 'sjukstuga']) { PIX[k] = PIX.sang; PAL[k] = PAL.sang; } // sjukstugans tagg och teknik har sängens bild (steg 13.7.8)
  for (const e of ['_karta', '_karta_v']) { PIX['kubbe' + e] = PIX.kubbe; PAL['kubbe' + e] = PAL.kubbe; } // kubben är en ruta stor och har samma bild på kartan
}
