// Smedjan (steg 12.2.4, Landskapet och järnet: Järnet: Smedjan). Smedjan är en station inne, 3 × 2 rutor, med delarna Ässjan och
// Städet, där allt smide görs och bara där (Regeln för stationerna), och där det oftare blir bra kvalitet, som vid
// snickarbänken. Järnet i den är hammaren och tången, så byns första järn går in i smedjan. Ässjan är en stationseld
// (ELDSTATIONER i stationseld.ts) som brinner på kol: 2 kol i timmen, och den rymmer 4, så en kol räcker en halvtimme, sex
// smiden i rad. Smidet går bara när ässjan brinner. En ässja som redan brinner höjer poängen för att smida, som varje
// stationseld (eldLockar i stationseld.ts, steg 16.3.132), så smeden samlar gärna sina arbeten. Ett rum med smedjan i får rumstaggen Smedja (rum.ts).
// Tekniken Smide (id smedja, som stationen) kräver Kolning och Stenhuggarplats och öppnas när byn har haft järn, också köpt;
// byn har haft järn räknas i haftSteg i teknik.ts (steg 12.1.4)
//
// Ur den långa kodkartan (steg 16.1.47):
// Ässjan är en rad i ELDSTATIONER (lagd härifrån) med fältet `bransle: 'kol'`: stationseld.ts tar det fältets sak i
// stället för ved (`elda`, `eldKan`, `eldBransle` till hämtningen), och smidet går bara när den brinner. `haftSteg`
// (raden bränningarna i TAKTER) räknar `malmHaft` och `jarnHaft` första gången byn har malm och järn, köpt eller gjort,
// och teknikernas `haft` läser dem.
import { balans } from './balans';
import { ELDSTATIONER, HARD_GNISTOR } from './stationseld';

export const SMIDE = balans('smide', {
  kolTim: 2, // ässjan bränner så här många kol i timmen ...
  kolMax: 4, // ... och rymmer så här många
  varme: 0.35, radie: 2.5, // ässjan värmer den som står nära, som örtkökets eld
});
ELDSTATIONER.smedja = { burn: SMIDE.kolTim, max: SMIDE.kolMax, varme: SMIDE.varme, radie: SMIDE.radie, kravs: true, bransle: 'kol', gnistor: HARD_GNISTOR }; // ässjan gnistrar som härden (steg 13.1.10)
