// En by på spelets karta för scenariot bartombyar (samlande.ts, steg 16.3.539), i en egen process:
// tsx src/test/bymat.ts <invånare> <frö>. 50 invånare plockar i två timmar, resten av bären tas bort och de
// följs i två timmar till (de tomma turerna, steg 16.3.585); färre följs i sju (maten)
import './scenarier/storlek';
import './utc';
import { FORRADSMAL } from '../sim';
import { barenSlut, byMedMat, foljTurer, korTillsSlut } from './scenarier/samlande';
const [antal, fro] = process.argv.slice(2).map(Number), s = byMedMat(fro, antal, 0.5);
if (antal >= 50) { foljTurer(s, 2); barenSlut(s); }
const { tomt, arbete } = antal >= 50 ? foljTurer(s, 2) : (korTillsSlut(s, 7, () => undefined), { tomt: 0, arbete: 0 });
console.log(JSON.stringify({ mat: FORRADSMAL.mat.nu(s), tomt, arbete }));
