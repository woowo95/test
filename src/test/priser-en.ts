// En sparad by öppnas och världen går tre dygn (tre år i spelet): påslaget på varje varugrupp utom maten i varje grannby som lever, direkt
// och efteråt. Scenariot sparadepriser kör den med det nya och det gamla målet för byarnas rikedom (BALANS, rad.rikPer).
// npx tsx src/test/priser-en.ts test/by-v548.json.gz (utan fil: en ny värld efter tio dygn)
import './utc';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as SIM from '../sim';

const DYGN = 3, NY_DYGN = 10, fil = process.argv[2];
export type Priser = { forst: Record<string, number>; sedan: Record<string, number>; har: Record<string, number>; /* så mycket byn har av gruppen från början */ delarna: boolean };
const priser = (s: SIM.State, tal: (r: SIM.VarldRad, g: SIM.VarugruppId) => number = (r, g) => SIM.radGruppPaslag(s, r, g)) => {
  const vl = s.varld!, ut: Record<string, number> = {};
  for (const r of vl.rader!) if (r.nr !== vl.huvud && SIM.lever(vl, r)) for (const g of SIM.VARUGRUPP_IDS) if (g !== 'mat') ut[`${r.nr} ${g}`] = tal(r, g);
  return ut;
};
const s = fil ? JSON.parse(gunzipSync(readFileSync(fil)).toString('utf8')) as SIM.State : SIM.createState(4, Date.UTC(2026, 0, 1));
if (fil) { SIM.migrate(s); SIM.useMap(s); } else { SIM.varldTill(s, s.now + NY_DYGN * SIM.DAY); s.now += NY_DYGN * SIM.DAY; }
const forst = priser(s), har = priser(s, SIM.radHar), delarna = s.varld!.rader!.every(r => r.nr === s.varld!.huvud || r.tal.rikedom === SIM.radRikedomUr(r));
SIM.varldTill(s, s.now + DYGN * SIM.DAY);
console.log(JSON.stringify({ forst, sedan: priser(s), har, delarna } satisfies Priser));
