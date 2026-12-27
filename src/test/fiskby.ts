// Byn i scenariot andrasfisk ur ett frö och en slumpföljd, för scenariot fastival (fas16-3.ts, steg 16.3.602), i en egen process:
// tsx src/test/fiskby.ts <frö> <slumpföljd>
import './scenarier/storlek';
import './utc';
import { fiskBy } from './scenarier/fas16-3';
console.log(JSON.stringify(fiskBy(Number(process.argv[2]), Number(process.argv[3]))));
