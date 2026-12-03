export const meta = {
  name: 'fas15-granskning',
  description: 'Fas 15 (v542–v547): sex granskare jämför stegen med koden och letar buggar, optimeringar och onödig kod; en skeptiker per granskare prövar fynden',
  phases: [{ title: 'Granska' }, { title: 'Pröva' }],
}
const BAS = `Samhällssimulatorn. Koden för fas 15 ligger i /home/user/wf-f15 (commit f0c7edd3 = v547, grenen varld). Fasen började efter 7488f1f3 (v542). Se ändringarna med "git -C /home/user/wf-f15 diff 7488f1f3 f0c7edd3 -- <fil>" och "git -C /home/user/wf-f15 log --oneline 7488f1f3..f0c7edd3 -- <fil>". Ändra ingenting i /home/user/wf-f15 eller /home/user/test; små mätskript får ligga i /tmp/claude-0/-home-user-test/83305725-47ce-525c-849f-73d62fd848ce/scratchpad/f15/ (kör dem med "npx tsx" från /home/user/wf-f15). Datorn har fyra kärnor: kör bara enstaka scenarier ("flock /tmp/wf-tung.lock npm run -s scenario -- <namn>") eller små skript, aldrig koll, likhet, balans, jamfor eller npm test.
Läs ARKITEKTUR.md och GRANSKNING.md i /home/user/wf-f15 först; GRANSKNING.md säger vad man letar efter. Designdokumentet är Claude Docs-projektet McP5446XiGQaJ3hbs9YXrc (ladda verktygen mcp__Claude_Docs__read med ToolSearch "select:mcp__Claude_Docs__read"). Fliken Färdplan har noden a9cc2e7b-e289; sök med read(ref {object:'node', id:'a9cc2e7b-e289'}, container {kind:'project', id:'McP5446XiGQaJ3hbs9YXrc'}, payload {kind:'search', pattern:'^15\\\\.5\\\\.[0-9]+'}). Andra flikar: Människan 8a49fa38-f44f, Samhället cdfbe33f-786f, Världen 732feac8-86ac, Bygga odla och äta 7615db37-c94c, Spelaren och bilden 4da7159f-9102, Läget 88ea8163-75b8. Läs stegets "Läs:"-avsnitt genom att söka på dess rubrik i rätt flik.`
const FYND = { type: 'object', properties: { sammanfattning: { type: 'string' }, fynd: { type: 'array', items: { type: 'object', properties: {
  sort: { type: 'string', enum: ['avviker från dokumentet', 'bugg', 'optimering', 'onödig kod', 'konstigt', 'hård regel'] },
  titel: { type: 'string' }, steg: { type: 'string' }, plats: { type: 'string' },
  vad: { type: 'string' }, bevis: { type: 'string' }, losning: { type: 'string' },
  allvar: { type: 'string', enum: ['högt', 'medel', 'lågt'] } },
  required: ['sort','titel','plats','vad','bevis','losning','allvar'] } } }, required: ['sammanfattning','fynd'] }
const DOM = { type: 'object', properties: { domar: { type: 'array', items: { type: 'object', properties: {
  titel: { type: 'string' }, haller: { type: 'boolean' }, varfor: { type: 'string' },
  losning: { type: 'string' }, bjorn: { type: 'boolean' }, gaffatejp: { type: 'boolean' },
  steg: { type: 'string' } }, required: ['titel','haller','varfor','losning','bjorn','gaffatejp','steg'] } } }, required: ['domar'] }
const OMR = [
  { k: 'manniskan', namn: '15.1, människan och arbetet', text: 'Stegen i 15.1 (Rättningar från spelgranskningen, sök ^15\\.1\\.[0-9]+; det är över 200 steg, ta de bockade) som rör människorna, arbetet, maten, odlingen, lagret, stationerna, förrådsmålen, jakten, djuren, hälsan och sjukdomen. Filer bland annat: src/sim/val.ts, steg.ts, behov.ts, halsa.ts, matlagning.ts, odling.ts, lager.ts, stationer.ts, forradsmal.ts, mattimme.ts, jakt.ts, djur.ts, boskap.ts, varg.ts, bjorn.ts, sjukdom.ts, projekt.ts, byggplan.ts, dagsarbete.ts, liv.ts, uppvaxt.ts, trana.ts, vildbo.ts, tryckkrok.ts, grupper.ts.' },
  { k: 'varlden', namn: '15.1, världen, resorna och handeln', text: 'Stegen i 15.1 som rör världen, byarnas färder, handlarna, marknaden, företagen, rykten och anfallen mellan byarna, och 15.7.2–15.7.4 (världsgranskningens underlag och arbetsflöden). Filer bland annat: src/sim/resa.ts, fardresa.ts, vagval.ts, rad.ts, radanfall.ts, byflytt.ts, vagran.ts, handel.ts, marknad.ts, marknadsgast.ts, foretag.ts, foretagsgast.ts, foretagsvaror.ts, affar.ts, kassa.ts, rykten.ts, resstat.ts, src/ui/varldskarta.ts, varldbild.ts, src/test/varldgranska.ts, varldgrans.ts, fardrisk.ts, resor.ts.' },
  { k: 'syns', namn: '15.2 Det som syns om de nya systemen', text: 'Alla bockade steg i 15.2 (sök ^15\\.2\\.[0-9]+). Filer bland annat: src/sim/berattelser.ts (stor ändring), src/ikoner.ts, src/portrattkarna.ts, src/ui/ och flikarna. Kör gärna npm run texter -- 2 10 (litet) för att se texterna.' },
  { k: 'styre', namn: '15.3 De nya systemen i de äldre och 15.4 Ämbetena', text: 'Alla bockade steg i 15.3 och 15.4 (sök ^15\\.[34]\\.[0-9]+). Filer bland annat: src/sim/styre.ts, lagar.ts, rost.ts, seder.ts, religion.ts, baner.ts, flagga.ts, src/ui/flaggbild.ts, kassa.ts, teknik.ts.' },
  { k: 'haren', namn: '15.5 Hären', text: 'Alla bockade steg i 15.5 (sök ^15\\.5\\.[0-9]+). Filer bland annat: src/sim/strid.ts, hird.ts, vakt.ts, rovare.ts, kartstrid.ts, byhandling.ts, radanfall.ts.' },
  { k: 'rus', namn: '15.6 Rus och syner', text: 'Alla bockade steg i 15.6 (sök ^15\\.6\\.[0-9]+). Filer bland annat: src/sim/syner.ts och det som rör drycker, rus, bakfylla och syner (sök i src/sim efter rus, syn, berus).' },
]
const res = await pipeline(OMR,
  o => agent(`${BAS}

Du granskar det som är nytt i fas 15 inom: ${o.namn}. ${o.text}

Uppdrag, i den här ordningen:
1. För varje bockat steg: läs stegets text och dess "Läs:"-avsnitt och jämför med koden. Finns allt, gör koden det steget och avsnittet säger, och kan det hända i en by (inget villkor som gör det omöjligt)? Ett bockat men halvbyggt steg är ett fynd (avviker från dokumentet).
2. Buggar: kantfall, NaN, negativa förråd, platser i vatten eller väggar, slump utan ström, nya sparfält utan migrate, cacher på modulnivå, räkning ur s.log, chans per anrop i stället för per tid (TAKTER), skillnad mellan levande läge och ikappräkning.
3. Optimeringar som spelar roll i snabbläget: loopar över hela kartan eller alla personer i varje slag, samma sak räknad flera gånger.
4. Onödig kod: död kod, registerrader som inget läser, dubbletter av samma sak, system som gör nästan samma sak som ett annat.
5. Annat konstigt, och hårda regler om människornas val (CLAUDE.md, System inte regler) samt gaffatejp (Kärnan).
Varje fynd: plats som fil:rad, vad, ett konkret bevis (kodrader, ett mätt tal eller ett scenario du körde) och en lösning som följer CLAUDE.md (systemet byggs om efter dokumentet, aldrig ett villkor som rättar ett utfall). Hellre tio säkra fynd än trettio gissningar; skriv inte fynd du inte själv har sett i koden. Säg i sammanfattningen vilka steg du gick igenom och vilka du inte hann.`,
    { label: `granska:${o.k}`, phase: 'Granska', schema: FYND }),
  (r, o) => r && r.fynd.length ? agent(`${BAS}

Du är skeptiker. En granskare har gått igenom ${o.namn} i fas 15 och hittat fynden nedan. Försök fälla varje fynd: läs själv koden och dokumentet. Stämmer platsen och orsaken? Kan det hända i spelet, eller hindrar något annat det? Gör koden kanske just det dokumentet säger? Är lösningen rätt i sak, eller gaffatejp (ett villkor som rättar ett utfall)? Är det något som Björn måste avgöra (dokumentet säger inget, eller det är en smaksak eller en hård regel som inte går emot dokumentet)? Är du osäker, säg haller=false och förklara.
För de fynd som håller: skriv steg, en text på svenska i Färdplanens form utan nummer. Först en kort mening om vad som är rätt efter steget, sedan orsaken med fil:rad, sedan "Efter steget ..." med den exakta ändringen, ett scenario som prövar verkan, och sist "Läs: <avsnitt> i fliken <flik>." Korta meningar, inga datum, inga ord som "förslag". Är bjorn sant, skriv steget efter den lösning du rekommenderar. Håller fyndet inte: steg tomt.

Fynden:
${JSON.stringify(r.fynd, null, 1)}`,
    { label: `pröva:${o.k}`, phase: 'Pröva', schema: DOM }).then(d => ({ omr: o.k, namn: o.namn, granskning: r, domar: d ? d.domar : [] })) : ({ omr: o.k, namn: o.namn, granskning: r, domar: [] })
)
return res.filter(Boolean)