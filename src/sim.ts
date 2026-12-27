// Samhällssimulatorn – simuleringskärna (ingen grafik). Varje system ligger i en egen fil under sim/.
//
// Ur den långa kodkartan (steg 16.1.47):
// Det som bara syns i bilden (hur man rör sig på platsen) tar sin slump i gränssnittet och rör aldrig byns följder.
// Spelet (main.ts) räknar slag tills byns klocka hunnit förbi visningstiden `ui.nu`, och ritar folk efter den inspelade
// vägen (`spar` i steg.ts, `posOf` i ui/manniskor.ts). Att röra sig på platsen (vandra) finns bara i bilden. Den äldsta
// by som går att öppna är sparad i v378 (`ALDSTA_SPARNING`, uppgradering 24); en äldre by går inte att öppna, `migrate`
// kastar `ForGammalBy` och spelet säger att byn är för gammal (steg 12.1.71). Kvar för äldre byar är bara kartflytten
// med förskjutningen (`s.kart`, OX och OY), risväggen och hö-golvet, som en by sparad i dag kan bära. Det som kan räknas
// fram (förrådets summor, vems något är) sparas inte en gång till. En sparad och inläst by fortsätter inte exakt som den
// obrutna. `serialize` avrundar talen till tre decimaler (en stacks ägardelar nedåt, om de annars blir mer än stacken)
// och kartorna (mark, skog, fynd) till 1/255, och cacherna (regel 4) är tomma efter inläsning. Det får aldrig ligga i en
// enda variabel för hela modulen, och en kopia av byn görs med `cloneState(s)` (steg.ts: sparad och inläst igen), aldrig
// med `structuredClone`, som tar med gamla packade kartor men inte cacherna. Undantaget är det som är en ren funktion av
// ett frö, kartans storlek eller registren och därför är lika för alla byar: kartans lager per frö (`perKarta` i
// karta.ts), viltkartan per frö, dygn och tidsålder (`viltStart` i fynd.ts, som jägarna som letar frågar ofta), värdena
// i varde.ts (`grundvarde`, `nivaOf`), det senaste klockslaget (`hourOf` i tid.ts) och arbetsminne som är tomt mellan
// anropen (vägsökningens fält i vag.ts, `iTopp` i minne.ts). Det får ligga på modulnivå. En cache vars svar beror på när
// den räknas och inte bara på nyckeln (som lärdomarnas värde, `areaValue` i minne.ts) har därför två delar, `tvaDelar`:
// `sim` fylls bara av simuleringen och `bild` av den som frågar (`egen(c)` ger delen att fylla; `fragMinne` är samma sak som
// en WeakMap). Scenarierna `ui-ren` och `fraganlaser` kör två likadana byar i takt, låter gränssnittet eller ett mätskript
// fråga den ena och kräver att sparfilerna blir lika. Timräkningen (steg
// 6.2.21): det som varje person frågar i varje val räknas en gång i timmen. Byns brist för varje projekt räknas i
// `arbetsTimme` (val.ts) in i `s.arbBehov.brist` och i nästa slag efter ett bygge (`bristEfterBygge` i projekt.ts), bärlistan (`barLista` i lager.ts) och
// stationernas plats ute (`siteUte` i stationer.ts) sparas med timmen och `s.byggV` som nyckel; haulJob stryker det som
// någon redan bär och det som flyttats, och en plats ute där något har lagts söks om. Platserna söks runt byns område
// (`omrade(s)`: x0–x1, y0–y1), inte över hela kartan: huset (planBuild, rutorna prövas först när sökningen frågar),
// lagerplatsen (newZone), stationerna, fälten och `nearestWanted` (val.ts, som börjar runt området och växer tills
// svaret ligger närmare än allt utanför). `p.kallad` för yrkestaggarna). Tal som flera filer läser ligger i filen längst
// ner i importkedjan (`KROPP`, `ALDER` och `REL` i folk.ts) och läses bara inne i funktioner: importerna är delvis
// cirkulära (en ring av samtal.ts, minne.ts, teknik.ts, historik.ts, varde.ts, varld.ts och delning.ts), så ett block i
// en annan fil får inte läsas på modulnivå. Ersätt aldrig ett tal med ett namn utan att behålla uttrycket (ordningen,
// `<` mot `<=`), och slå inte ihop två tal som bara råkar vara lika.
export * from './sim/typer';
export * from './sim/format';
export * from './sim/handlingar';
export * from './sim/trana';
export * from './sim/hird';
export * from './sim/saker';
export * from './sim/klader';
export * from './sim/slump';
export * from './sim/kvalitet';
export * from './sim/karta';
export * from './sim/mark';
export * from './sim/trad';
export * from './sim/folk';
export * from './sim/ute';
export * from './sim/varldmark';
export * from './sim/varlden';
export * from './sim/varldslag';
export * from './sim/varldkronika';
export * from './sim/vagval';
export * from './sim/grannat';
export * from './sim/landmarken';
export * from './sim/radtal';
export * from './sim/varldnamn';
export * from './sim/placering';
export * from './sim/tid';
export * from './sim/varld';
export * from './sim/kartflytt';
export * from './sim/matlagning';
export * from './sim/special';
export * from './sim/ratter';
export * from './sim/brygg';
export * from './sim/rus';
export * from './sim/syner';
export * from './sim/rester';
export * from './sim/brasor';
export * from './sim/historik';
export * from './sim/kartminne';
export * from './sim/notiser';
export * from './sim/ekonomi';
export * from './sim/eld';
export * from './sim/eldarbeten';
export * from './sim/ljus';
export * from './sim/skogsvard';
export * from './sim/buskar';
export * from './sim/eldflytt';
export * from './sim/seder';
export * from './sim/relationer';
export * from './sim/uppvaxt';
export * from './sim/religion';
export * from './sim/trotext';
export * from './sim/fangelse';
export * from './sim/fangeval';
export * from './sim/val';
export * from './sim/varme';
export * from './sim/samtal';
export * from './sim/humor';
export * from './sim/skuld';
export * from './sim/rykten';
export * from './sim/styre';
export * from './sim/forradsmal';
export * from './sim/teknik';
export * from './sim/sport';
export * from './sim/framtradande';
export * from './sim/framber';
export * from './sim/matchber';
export * from './sim/pynt';
export * from './sim/tankar';
export * from './sim/tankelage';
export * from './sim/drommar';
export * from './sim/byte';
export * from './sim/handel';
export * from './sim/gast';
export * from './sim/gastvardag';
export * from './sim/handelsber';
export * from './sim/klaner';
export * from './sim/rovare';
export * from './sim/liv';
export * from './sim/flyttskal';
export * from './sim/steg';
export * from './sim/sjo';
export * from './sim/torst';
export * from './sim/odling';
export * from './sim/rundmal';
export * from './sim/tamdjur';
export * from './sim/fordon';
export * from './sim/byggsten';
export * from './sim/hage';
export * from './sim/boskap';
export * from './sim/slatter';
export * from './sim/hons';
export * from './sim/halsa';
export * from './sim/barsele';
export * from './sim/halsonotiser';
export * from './sim/naring';
export * from './sim/vag';
export * from './sim/gang';
export * from './sim/kallelse';
export * from './sim/vagnytta';
export * from './sim/skog';
export * from './sim/husarbete';
export * from './sim/fynd';
export * from './sim/kunskap';
export * from './sim/minne';
export * from './sim/ort';
export * from './sim/vader';
export * from './sim/motgang';
export * from './sim/torka';
export * from './sim/flod';
export * from './sim/tornado';
export * from './sim/brand';
export * from './sim/berattelser';
export * from './sim/is';
export * from './sim/redskap';
export * from './sim/paborjat';
export { START } from './sim/varld'; // START i paborjat.ts (det som händer när ett arbete börjar) heter likadant och finns här som START_ARBETE
export { START as START_ARBETE } from './sim/paborjat';
export * from './sim/hamtning';
export * from './sim/stationer';
export * from './sim/stationfalt';
export * from './sim/recept';
export * from './sim/smuts';
export * from './sim/blod';
export * from './sim/projekt';
export * from './sim/gargora';
export * from './sim/arbetsvantan';
export * from './sim/nabar';
export * from './sim/stationsvarde';
export * from './sim/teknikvarde';
export * from './sim/agande';
export * from './sim/utrustning';
export * from './sim/egendom';
export * from './sim/behov';
export * from './sim/lager';
export * from './sim/fraga';
export * from './sim/omrade';
export * from './sim/strak';
export * from './sim/plats';
export * from './sim/kvarlevor';
export * from './sim/kult';
export * from './sim/rader';
export * from './sim/kyrka';
export * from './sim/troshus';
export * from './sim/kultlatt';
export * from './sim/grav';
export * from './sim/skrift';
export * from './sim/bildsten';
export * from './sim/rost';
export * from './sim/grupper';
export * from './sim/lagar';
export * from './sim/radsla';
export * from './sim/byggnad';
export * from './sim/bygg';
export * from './sim/byggnader';
export * from './sim/rum';
export * from './sim/byggplan';
export * from './sim/forradsrum';
export * from './sim/fisk';
export * from './sim/stationseld';
export * from './sim/tillverka';
export * from './sim/blotved';
export * from './sim/delning';
export * from './sim/omtanke';
export * from './sim/skatt';
export * from './sim/budget';
export * from './sim/lon';
export * from './sim/dagsarbete';
export * from './sim/foretag';
export * from './sim/foretagsvaror';
export * from './sim/kassa';
export * from './sim/affar';
export * from './sim/konkurrens';
export * from './sim/foretagsrykte';
export * from './sim/foretagsgast';
export * from './sim/marknadsgast';
export * from './sim/verksamheter';
export * from './sim/stangning';
export * from './sim/marknad';
export { harOver } from './sim/utlysa'; // marknad.ts har en egen harOver (steg 15.1.173), som scenarierna läser därifrån
export * from './sim/kopbuffert';
export * from './sim/mattimme';
export * from './sim/varde';
export * from './sim/uppdrag';
export * from './sim/arv';
export * from './sim/djur';
export * from './sim/varg';
export * from './sim/bjorn';
export * from './sim/styckning';
export * from './sim/vakt';
export * from './sim/balans';
export * from './sim/tider';
export * from './sim/kampar';
export * from './sim/strid';
export * from './sim/jakt';
export * from './sim/gastliv';
export * from './sim/gastrel';
export * from './sim/efterstrid';
export * from './sim/kartstrid';
export * from './sim/sjukdom';
export * from './sim/personlogg';
export * from './sim/lera';
export * from './sim/kruka';
export * from './sim/tatuering';
export * from './sim/farg';
export * from './sim/tjarlatt';
export * from './sim/tjara';
export * from './sim/malning';
export * from './sim/prydnad';
export * from './sim/stada';
export * from './sim/forvantan';
export * from './sim/vatskor';
export * from './sim/protes';
export * from './sim/roller';
export * from './sim/forlossning';
export * from './sim/klocka';
export * from './sim/bynamn';
export * from './sim/bin';
export * from './sim/djurflykt';
export * from './sim/vattenho';
export * from './sim/djurtorst';
export * from './sim/grannbyar';
export * from './sim/rad';
export * from './sim/byrel';
export * from './sim/priser';
export * from './sim/kartrecept';
export * from './sim/byhandling';
export * from './sim/fardresa';
export * from './sim/frammemat';
export * from './sim/gastmat';
export * from './sim/fardfolk';
export * from './sim/byflytt';
export * from './sim/giftermal';
export * from './sim/radperson';
export * from './sim/leder';
export * from './sim/resa';
export * from './sim/vagmote';
export * from './sim/radanfall';
export * from './sim/vagran';
export * from './sim/vaktat';
export * from './sim/lagervapen';
export * from './sim/gravfynd';
export * from './sim/gomma';
export * from './sim/kyrkuppdrag';
export * from './sim/utlysa';
export * from './sim/vilsegang';
export * from './sim/sandebud';
export * from './sim/utpost';
export * from './sim/platsbygge';
export * from './sim/gruva';
export * from './sim/forhistoria';
export * from './sim/vackt';
export * from './sim/vacktplats';
export * from './sim/vacktrester';
export * from './sim/vacktgast';
export * from './sim/vacktsomna';
export * from './sim/vacktfasta';
export * from './sim/vacktliv';
export * from './sim/vacktkronika';
export * from './sim/vacktrel';
export * from './sim/vacktro';
export * from './sim/vacktfalt';
export * from './sim/vacktskog';
export * from './sim/vackthjalp';
export * from './sim/myr';
export * from './sim/malm';
export * from './sim/mossa';
export * from './sim/varubruk';
export * from './sim/torv';
export * from './sim/brann';
export * from './sim/smedja';
export * from './sim/jarnsaker';
export * from './sim/nyvarld';
export * from './sim/mobler';
export * from './sim/tunna';
export * from './sim/kunna';
export * from './sim/flagga';
export * from './sim/baner';
export * from './sim/tjanst';
