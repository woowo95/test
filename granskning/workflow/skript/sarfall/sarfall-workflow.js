export const meta = {
  name: 'sarfall',
  description: 'Leta efter gaffatejp och regler som är för specifika för en sak eller handling, och pröva varje fynd med en skeptiker',
  whenToUse: 'I fasens kodgenomgång, eller när Björn vill veta om koden har särfall som borde vara en del av ett generellt system. Kör först sarfall.ts (kandidaterna) i en worktree och ge sökvägarna i args.',
  phases: [{ title: 'Granska' }, { title: 'Pröva' }],
}
// args: { fil: kandidaterna från sarfall.ts (JSON), kod: worktree med koden, utan?: [grupper att hoppa över] }
const FIL = args.fil, KOD = args.kod
const FYND = { type: 'object', properties: { fynd: { type: 'array', items: { type: 'object', properties: {
  vad: { type: 'string' }, fil_rad: { type: 'string' },
  slag: { type: 'string', enum: ['sarregel', 'saknat_registerfalt', 'dubbelrad', 'gaffatejp', 'gar_emot_dokumentet'] },
  regeln: { type: 'string' }, varfor: { type: 'string' }, system: { type: 'string' }, andring: { type: 'string' },
  dokumentet: { type: 'string' }, spelet: { type: 'string' }, storlek: { type: 'string', enum: ['liten', 'mellan', 'stor'] },
  sakerhet: { type: 'string', enum: ['saker', 'trolig', 'osaker'] } },
  required: ['vad', 'fil_rad', 'slag', 'regeln', 'varfor', 'system', 'andring', 'storlek', 'sakerhet'] } },
  grundregler: { type: 'array', items: { type: 'string' } } }, required: ['fynd'] }
const DOM = { type: 'object', properties: { domar: { type: 'array', items: { type: 'object', properties: {
  index: { type: 'number' }, verkligt: { type: 'boolean' }, skal: { type: 'string' }, battre_andring: { type: 'string' } },
  required: ['index', 'verkligt', 'skal'] } } }, required: ['domar'] }

const BAKGRUND = `Koden: ${KOD} (läs ARKITEKTUR.md där först). Ändra INGET och kör inga tester eller simuleringar; läs bara (grep, sed, cat, git log -L för en rads historik). Kandidaterna står i ${FIL} (JSON från sarfall.ts). Designdokumentet (Claude Docs, projekt McP5446XiGQaJ3hbs9YXrc) läses med mcp__Claude_Docs__read (ladda med ToolSearch "select:mcp__Claude_Docs__read"), payload {"kind":"search","pattern":"..."} med smala regex på en flik: Färdplan a9cc2e7b-e289, Människan 8a49fa38-f44f, Samhället cdfbe33f-786f, Världen 732feac8-86ac, Bygga odla och äta 7615db37-c94c (ref {"object":"node","id":"<flik>"}, container {"kind":"project","id":"McP5446XiGQaJ3hbs9YXrc"}). Svara på svenska.

Det du letar efter (CLAUDE.md: Kärnan, "Samma regler för alla saker", "System, inte regler"; GRANSKNING.md: Gaffatejp och onödiga hårda regler):
- sarregel: en regel som bara en sak, handling, station eller annan rad har fast den borde gälla alla av samma slag (en egen väg för byten, eget ägande, egen poäng, eget villkor), eller kod som frågar efter ett radnamn ('fackla', act === 'jakt') där ett fält i registret borde avgöra.
- saknat_registerfalt: samma radnamn räknas upp på flera ställen i koden i stället för att registret har ett fält som koden frågar.
- dubbelrad: en rad som är ett särfall av en annan (elda och eldaFryser) och borde vara samma rad med en parameter.
- gaffatejp: kod som tvingar fram ett resultat (någon dör inte, ett system används, ett scenario blir grönt) i stället för att systemet ger det.
- gar_emot_dokumentet: koden gör något annat än designdokumentet säger.
Inget fynd: en grundregel om hur världen är (vad ett recept kräver, vad en station tar emot, att vattnet fryser), och ett register som med rätta har varianter (garva_<skinn> när varje skinn verkligen har egna tal). Provet: tänk bort regeln. Skulle det generella systemet ge samma sak om det fick ett fält eller en faktor? Då är det ett fynd. Blir världen orimlig utan den är det en grundregel.

För varje fynd: var (fil:rad), regeln i en mening, varför den är för specifik, vilket generellt system som borde avgöra det (ARBETEN och poängen, förrådsmålen, projekten, SAKER, BRUK, ägandet, värdet, värmekartorna, TAKTER, recepten, balanstalen ...), den exakta ändringen (fältet i registret, faktorn i poängen), vad designdokumentet säger, vad som märks i spelet, och storleken. En lösning får aldrig själv vara en ny egen regel för en sort.`

const GRUPPER = [
  { id: 'namn1', text: 'Kandidaterna i "topp" med index 0–23 (radnamn som jämförs i flest filer). Läs jämförelserna för varje radnamn i "jamfor" (fil, rad, kod).' },
  { id: 'namn2', text: 'Kandidaterna i "topp" med index 24–47. Läs jämförelserna för varje radnamn i "jamfor".' },
  { id: 'namn3', text: 'Kandidaterna i "topp" med index 48–69, och jämförelser i "jamfor" i filer där samma fil jämför med fem eller fler olika radnamn ur samma register.' },
  { id: 'falt', text: 'Alla rader i "ettFalt": fält som bara en rad i ett register har. Avgör för varje om fältet är en egenskap som fler rader borde ha (då är det en sarregel), eller med rätta bara gäller den raden.' },
  { id: 'par', text: 'Alla rader i "parNamn": rader som heter som en annan rad plus något. Avgör för varje grupp om de borde vara en rad med en parameter eller en kolumn (dubbelrad), eller med rätta är olika.' },
  { id: 'kommentar', text: 'Alla rader i "kommentar": kommentarer som låter som gaffatejp (så att ... inte, undantag, särfall, annars skulle). Läs koden runt varje och avgör om regeln tvingar fram ett resultat eller är en grundregel.' },
].filter(g => !(args.utan ?? []).includes(g.id))

const res = await pipeline(GRUPPER,
  g => agent(`Du letar efter särfall och gaffatejp i Samhällssimulatorn. ${BAKGRUND}\n\nDin del: ${g.text}\n\nTa bara med fynd du kan belägga i koden; pröva varje fynd en gång till. Lägg det som är grundregler, med ett ord om varför, i "grundregler". Hinner du inte allt, ta de kandidater som rör hur byborna väljer först och skriv vilka du hoppade över i "grundregler" ("hoppade över: …").`, { label: `granska ${g.id}`, phase: 'Granska', schema: FYND }),
  (r, g) => {
    if (!r || !r.fynd.length) return { grupp: g.id, fynd: [], domar: [], grundregler: r?.grundregler ?? [] }
    const lista = r.fynd.map((f, k) => `${k}. [${f.slag}] ${f.vad} (${f.fil_rad})\n   Regeln: ${f.regeln}\n   Varför för specifik: ${f.varfor}\n   Systemet och ändringen: ${f.system}: ${f.andring}\n   Dokumentet: ${f.dokumentet ?? '-'}`).join('\n')
    return agent(`Du är skeptiker. En granskare säger att följande i Samhällssimulatorn är särfall eller gaffatejp. ${BAKGRUND}\n\nFörsök motbevisa varje fynd: läs koden och det som anropar den, kolla om regeln är en grundregel om hur världen är, om det generella systemet redan täcker fallet, och om den föreslagna ändringen själv vore en ny särregel eller gaffatejp. Är du osäker, verkligt=false. Är fyndet verkligt men ändringen dålig, ge en bättre i battre_andring.\n\n${lista}`, { label: `pröva ${g.id}`, phase: 'Pröva', schema: DOM })
      .then(d => ({ grupp: g.id, fynd: r.fynd, domar: d?.domar ?? [], grundregler: r.grundregler ?? [] }))
  })
return res.filter(Boolean).map(g => ({ grupp: g.grupp, grundregler: g.grundregler, fynd: g.fynd.map((f, k) => ({ ...f, dom: g.domar.find(d => d.index === k) ?? null })) }))
