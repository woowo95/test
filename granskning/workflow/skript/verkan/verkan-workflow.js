export const meta = {
  name: 'verkan',
  description: 'Gå igenom nyss byggda steg: gör koden det steget säger, prövar scenariot verkan, och kom det in särregler eller gaffatejp',
  whenToUse: 'Efter att många steg byggts i följd, innan systemet publiceras eller fasens kodgenomgång. Kräver en worktree med npm ci och en JSON med stegen.',
  phases: [{ title: 'Granska' }, { title: 'Pröva' }],
}
// args: { kod: worktree, fil: JSON {nr: {nr, text, commits}}, grupper: [[nr, ...], ...] }
const KOD = args.kod, FIL = args.fil
const FYND = { type: 'object', properties: {
  steg: { type: 'array', items: { type: 'object', properties: {
    nr: { type: 'string' }, gjort: { type: 'string', enum: ['helt', 'delvis', 'nej'] }, verkan: { type: 'string', enum: ['provar_verkan', 'provar_bara_saken', 'inget_scenario', 'ej_tillampligt'] },
    kort: { type: 'string' } }, required: ['nr', 'gjort', 'verkan', 'kort'] } },
  fynd: { type: 'array', items: { type: 'object', properties: {
    nr: { type: 'string' }, slag: { type: 'string', enum: ['inte_gjort', 'gor_annat', 'scenario_provar_inte_verkan', 'sarregel', 'gaffatejp', 'regelbrott', 'fel'] },
    fil_rad: { type: 'string' }, vad: { type: 'string' }, steget_sager: { type: 'string' }, koden_gor: { type: 'string' }, andring: { type: 'string' },
    allvar: { type: 'string', enum: ['grundlaggande', 'markbart', 'litet'] } },
    required: ['nr', 'slag', 'fil_rad', 'vad', 'steget_sager', 'koden_gor', 'andring', 'allvar'] } } },
  required: ['steg', 'fynd'] }
const DOM = { type: 'object', properties: { domar: { type: 'array', items: { type: 'object', properties: {
  index: { type: 'number' }, haller: { type: 'boolean' }, skal: { type: 'string' }, battre: { type: 'string' } }, required: ['index', 'haller', 'skal'] } } }, required: ['domar'] }

const BAKGRUND = `Koden: ${KOD} (grenen varld; läs ARKITEKTUR.md där först). Stegen står i ${FIL}: för varje stegnummer texten i Färdplanen och committarna som byggde steget (git -C ${KOD} show <commit>). Ändra INGET i ${KOD}. Kör inga långa tester (koll, likhet, balans, jamfor, npm test). Ett enskilt scenario får köras om det behövs för att avgöra ett fynd, alltid så här: cd ${KOD} && flock /tmp/wf-tung.lock timeout 600 npm run -s scenario -- <namn>. Designdokumentet (Claude Docs, projekt McP5446XiGQaJ3hbs9YXrc) läses med mcp__Claude_Docs__read (ladda med ToolSearch "select:mcp__Claude_Docs__read"), payload {"kind":"search","pattern":"..."} med smala regex på en flik: Människan 8a49fa38-f44f, Samhället cdfbe33f-786f, Världen 732feac8-86ac, Bygga odla och äta 7615db37-c94c, Spelaren och bilden 4da7159f-9102 (ref {"object":"node","id":"<flik>"}, container {"kind":"project","id":"McP5446XiGQaJ3hbs9YXrc"}). Svara på svenska.`

const VAD = `För varje steg:
1. gjort: gör ändringen (git show på stegets committar, och koden som den står nu) det steget säger, helt, delvis eller inte? Läs vad steget säger "Efter steget" och varje konkret sak (ett fält, ett register, ett tal, en text, en kontroll i scenariot) och leta upp den.
2. verkan (CLAUDE.md, Verkan inte bara saken): prövar stegets scenario det som saken ska göra i spelet, eller sätter det upp resultatet själv och läser av det, eller prövar bara att saken finns? Läs scenariots kod (src/test/scenarier/).
3. Kom det in något som går emot CLAUDE.md: ett villkor som nämner en sak, art eller handling vid namn där ett fält i registret borde avgöra (sarregel), kod som tvingar fram ett resultat (gaffatejp), en chans per anrop i stället för per tid, en resurs i decimaler, en arbetstid utanför riktlinjen, eller ett nytt system utan rad i TAKTER (regelbrott), eller ett vanligt fel (fel: fel variabel, ett villkor som aldrig blir sant, en sparad by som inte uppgraderas).
Lägg varje steg i 'steg' (också de som är i ordning, med en kort mening), och bara det som är fel i 'fynd', med fil:rad, vad steget säger ordagrant, vad koden gör och den exakta ändringen. En ändring får aldrig själv vara en ny regel för ett särfall. Ta bara med det du kan belägga i koden.`

const res = await pipeline(args.grupper,
  (g, _o, i) => agent(`Du granskar steg i Samhällssimulatorn som nyss byggts. ${BAKGRUND}\n\nDina steg: ${g.map(n => '16.3.' + n).join(', ')}.\n\n${VAD}`, { label: `granska ${g[0]}–${g[g.length - 1]}`, phase: 'Granska', schema: FYND }),
  (r, g) => {
    if (!r || !r.fynd.length) return { grupp: g, steg: r?.steg ?? [], fynd: [], domar: [] }
    const lista = r.fynd.map((f, k) => `${k}. [${f.slag}, ${f.allvar}] ${f.nr} (${f.fil_rad})\n   Vad: ${f.vad}\n   Steget säger: ${f.steget_sager}\n   Koden gör: ${f.koden_gor}\n   Ändring: ${f.andring}`).join('\n')
    return agent(`Du är skeptiker. En granskare säger att följande steg i Samhällssimulatorn inte byggts som steget säger, eller att de för in särregler eller gaffatejp. ${BAKGRUND}\n\nFörsök fälla varje fynd: läs stegets text i ${FIL}, committarna och koden som den står nu (en senare commit kan ha gjort det), och designdokumentet. Är det avsiktligt enligt steget eller dokumentet, görs det på ett annat ställe, eller läste granskaren fel? Är ändringen själv en särregel? Vid tvekan haller=false. Har du en bättre ändring, skriv den i 'battre'.\n\n${lista}`, { label: `pröva ${g[0]}–${g[g.length - 1]}`, phase: 'Pröva', schema: DOM })
      .then(d => ({ grupp: g, steg: r.steg, fynd: r.fynd.map((f, k) => ({ ...f, dom: d?.domar?.find(x => x.index === k) ?? null })) }))
  })
return res.filter(Boolean)
