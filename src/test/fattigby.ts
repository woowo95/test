// Den fattiga byn för scenariot fulltlagermat (fas16-3.ts, steg 16.3.593), i en egen process: tsx src/test/fattigby.ts <slumpföljd>
import './scenarier/storlek';
import './utc';
import { fattigBy } from './scenarier/fas16-3';
console.log(JSON.stringify(fattigBy(Number(process.argv[2]))));
