// djurens håll på kartan (steg 16.3.439): varje djurbild säger åt vilket håll den är ritad (vand: huvudet åt öster, höger i
// bilden, eller åt väster), och här, på det enda stället, blir den djurets fyra håll. Raden står på bilden i bildstil/bilder.json
// (Kartbild.vand) och på ritningarna i djurbilder.ts; ett nytt djur säger sitt håll där och speglas aldrig någon annanstans
export type Vand = 'ost' | 'vast';
// hållet djuret går åt: sida är österut och vast västerut, fram söderut och bak norrut
export const DJUR_HALL = ['sida', 'vast', 'fram', 'bak'] as const;
export type DjurHall = typeof DJUR_HALL[number];

const spegla = (r: readonly string[]) => r.map(x => [...x].reverse().join(''));

// en djurbild från sidan, och framifrån och bakifrån när de är ritade; annars syns djuret från sidan också då (österut när det går
// framåt, västerut när det går bakåt)
export function djuretsHall<B extends { rader: readonly string[] }>(vand: Vand, sida: B, fram?: B, bak?: B): Record<DjurHall, B> {
  const speglad = { ...sida, rader: spegla(sida.rader) }, ost = vand === 'ost' ? sida : speglad, vast = vand === 'ost' ? speglad : sida;
  return { sida: ost, vast, fram: fram ?? ost, bak: bak ?? vast };
}
