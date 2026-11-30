export const meta = {
  name: 'varldgranska',
  description: 'Världsgranskningen (steg 15.7.3): fyra läsare går igenom underlaget från npm run varldgranska, prövare, lösare, kritiker och en sista agent som letar efter det som saknas',
  whenToUse: 'I fasens Balans och när Björn säger "kör världsgranskningen": kör först npm run varldgranska och ge mappen som args.mapp',
  phases: [
    { title: 'Läs', detail: 'fyra läsare: rörelsen och balansen, täckningen, bilden, färderna' },
    { title: 'Pröva', detail: 'en prövare per läsare prövar fynden mot koden' },
    { title: 'Lös', detail: 'tre lösningar på varje fynd som håller: grundregel, balanstal, minsta ändringen' },
    { title: 'Kritik', detail: 'en kritiker per fynd försöker fälla lösningarna och väljer den bästa' },
    { title: 'Saknas', detail: 'en sista agent letar efter det ingen läst eller prövat; det nya går genom leden en gång till' },
  ],
}

// args: { mapp: underlagets mapp (npm run varldgranska skriver den) }
const MAPP = args && args.mapp
if (!MAPP) throw new Error('args.mapp saknas: kör npm run varldgranska först och ge mappen')

const FYND = {
  type: 'object',
  properties: {
    fynd: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          vad: { type: 'string', description: 'vad som är fel i världen, på svenska, en eller två meningar' },
          varld: { type: 'string', description: 'världen (fröet) eller "alla"' },
          nar: { type: 'string', description: 'dygnet eller dygnen' },
          rader: { type: 'string', description: 'raderna i underlaget som visar det, ordagrant, eller bildens fil' },
          vanligt: { type: 'string', enum: ['en värld', 'några världar', 'alla världar'] },
          orsak: { type: 'string', description: 'den troliga orsaken i koden: fil och funktion' },
          slag: { type: 'string', enum: ['grundregel', 'balanstal'] },
        },
        required: ['vad', 'varld', 'nar', 'rader', 'vanligt', 'orsak', 'slag'],
      },
    },
  },
  required: ['fynd'],
}
const DOM = {
  type: 'object',
  properties: {
    domar: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          nr: { type: 'integer', description: 'fyndets nummer i listan, från 1' },
          bekraftat: { type: 'boolean', description: 'true bara om koden visar att det är ett verkligt fel, inte slump, balans som håller sig inom gränserna eller något avsiktligt' },
          varfor: { type: 'string', description: 'vad i koden som visar det (fil:rad), eller varför det inte är ett fel' },
          orsak: { type: 'string', description: 'orsaken i koden, rättad efter prövningen' },
        },
        required: ['nr', 'bekraftat', 'varfor', 'orsak'],
      },
    },
  },
  required: ['domar'],
}
const LOSNING = {
  type: 'object',
  properties: {
    losningar: {
      type: 'array', minItems: 3, maxItems: 3,
      items: {
        type: 'object',
        properties: {
          hall: { type: 'string', enum: ['grundregel', 'balanstal', 'minsta ändringen'] },
          vad: { type: 'string', description: 'lösningen, på svenska, två till fyra meningar' },
          filer: { type: 'string', description: 'filerna och registren den rör (t.ex. src/sim/rad.ts, PERIODRADER, blocket RAD)' },
          prov: { type: 'string', description: 'hur den prövas: ett scenario, npm run varldgranska, radhandel, radanfall eller varldkostnad, och vad som ska synas' },
        },
        required: ['hall', 'vad', 'filer', 'prov'],
      },
    },
  },
  required: ['losningar'],
}
const KRITIK = {
  type: 'object',
  properties: {
    kritik: {
      type: 'array',
      items: { type: 'object', properties: { nr: { type: 'integer', description: 'lösningens nummer, 1–3' }, haller: { type: 'boolean' }, mot: { type: 'string', description: 'det starkaste skälet mot lösningen' } }, required: ['nr', 'haller', 'mot'] },
    },
    vald: { type: 'string', description: 'den valda lösningen, eller två ihopsatta, med orden ur lösningarna; tom om alla föll' },
    varfor: { type: 'string', description: 'varför den valdes framför de andra' },
    motVald: { type: 'string', description: 'kritiken som står kvar mot den valda' },
    markt: { type: 'string', enum: ['grundregel', 'balanstal', 'fråga till Björn'], description: 'fråga till Björn när alla tre föll' },
  },
  required: ['kritik', 'vald', 'varfor', 'motVald', 'markt'],
}
const SAKNAS = {
  type: 'object',
  properties: {
    oprovat: { type: 'array', items: { type: 'string' }, description: 'det ingen läst eller prövat, kort' },
    fynd: FYND.properties.fynd,
  },
  required: ['oprovat', 'fynd'],
}

const GEMENSAMT = `Du är en av världsgranskningens läsare i Samhällssimulatorn (steg 15.7.3, Världsgranskningen efter varje fas i Färdplanen). Underlaget ligger i mappen ${MAPP}: läs först LASMIG.md, där gränserna och det som sticker ut redan är räknade, och gå bara till de långa filerna (varld-*/tidslinje.tsv, byar.tsv, rorelse.md, farder.md, tackning.md, bilder/) när du behöver. Leta efter det som är fel i världen, inte det som är slump: en värld där en by dör ut är inget fynd, men en värld där inget händer på tjugo dygn är det. Varje fynd ska säga vad, i vilken värld, när, raderna som visar det (ordagrant ur underlaget, eller bildens fil), hur vanligt det är, den troliga orsaken i koden (läs ARKITEKTUR.md för att hitta filen och titta i koden) och om rättelsen är en grundregel eller ett balanstal. Fynd som är samma sak slås ihop till ett. Hellre få säkra fynd än många osäkra. Rätta ingenting, ändra inga filer. Svara på svenska.`

const LASARE = [
  { id: 'rorelse', namn: 'Rörelsen och balansen', listor: 'Lever världen eller stannar den av, och håller balansen? Läs gränserna (a)–(d) och (f) i LASMIG.md och rorelse.md i varje värld: tal som planat ut, byar där inget hänt på länge, långa tider utan något nytt, byar som blir lika varandra (olikheten), en by som tar en stor del av världens folk, världens datortid. Tidslinjerna: en by vars folk växer utan slut eller står helt still, mat som aldrig tar slut eller alltid är noll, silver som aldrig bryts, rövarläger som aldrig slås upp eller aldrig löses upp, inga nya byar på 90 dygn. Handeln och anfallen i handel.txt och anfall.txt: priser som aldrig närmar sig, anfall som alltid vinner eller aldrig.' },
  { id: 'tackning', namn: 'Täckningen', listor: 'Får alla systemen ett uttryck? Läs tackning.md och gränsen (e): rader i PERIODRADER, KOHANDELSER, LANDMARKEN, RESMAL och BYHANDLINGAR som aldrig händer eller bara i en värld, det som händer men aldrig syns (inget tecken på kartan, inte i byns ruta, inte i krönikan eller notiserna), krönikans slag som aldrig skrivs, och notiser om världen som aldrig kommer. Avgör för varje rad som inte händer om det är för att villkoren aldrig uppfylls under 90 dygn (titta i koden) eller för att något är trasigt.' },
  { id: 'bild', namn: 'Bilden', listor: 'Ser kartan rätt och snygg ut? Titta på översiktsbilderna bilder/oversikt-*.png först (Read visar dem) och på bilderna i full storlek i bilder/varld-*/ när något ser fel ut, och läs form.txt (formvakterna). Leta efter tecken ritade på varandra, namn som krockar eller inte går att läsa, en plats som finns men inte syns eller syns fast den är borta, leder som ritas fel, färder och sällskap på fel ställe eller i vattnet, byns ruta som säger något annat än tidslinjen, skillnader mellan ljust och mörkt läge och mobilen, och det som uppenbart kan göras snyggare. Formvakternas larm är redan listade; ta bara med det som de inte fångar, eller det viktigaste av dem.' },
  { id: 'farder', namn: 'Färderna', listor: 'Går färderna rimligt? Läs farder.md i varje värld: tre färder följda från start till mål, med platsen varje timme, det de bär och det som hänt. Leta efter en färd som står still, går fram och tillbaka, går genom vatten eller berg utan väg, tar mycket längre eller kortare tid än avståndet säger, bär något den inte borde ha eller tappar lasten utan att något hänt, aldrig kommer fram, ritas i land byn inte känner eller inte ritas där byn känner landet, och en dagbok som inte stämmer med vägen.' },
]

const fyndText = f => `${f.vad} (värld ${f.varld}, ${f.nar}; ${f.vanligt}; orsak enligt läsaren: ${f.orsak}; ${f.slag})\n   Raderna: ${f.rader}`

// leden efter läsaren: prövaren (en per läsare), och för varje fynd som håller lösaren och kritikern
async function prova(namn, fynd, label) {
  if (!fynd.length) return []
  const d = await agent(`Du prövar fynd från världsgranskningens läsare (${namn}) i Samhällssimulatorn mot koden, innan de går vidare. Underlaget ligger i ${MAPP}. Försök för varje fynd visa att det INTE är ett verkligt fel: att raderna inte säger det, att det är slump eller balans inom gränserna, att det är avsiktligt enligt koden eller designdokumentet, eller att orsaken är en annan. Läs koden (ARKITEKTUR.md säger vilken fil som gör vad) och raderna i underlaget. Sätt bekraftat=true bara när koden visar felet. Rätta ingenting och ändra inga filer. Svara på svenska.\n\nFynden:\n${fynd.map((f, i) => `${i + 1}. ${fyndText(f)}`).join('\n')}`, { label: `pröva:${label}`, phase: 'Pröva', schema: DOM })
  return ((d && d.domar) || []).filter(x => x.bekraftat && fynd[x.nr - 1]).map(x => ({ ...fynd[x.nr - 1], lasare: label, varfor: x.varfor, orsak: x.orsak }))
}
async function losOchKritik(f, label) {
  const l = await agent(`Du är lösaren i världsgranskningen i Samhällssimulatorn. Ett prövat fynd:\n${fyndText(f)}\nPrövarens skäl: ${f.varfor}\nOrsaken: ${f.orsak}\n\nFöreslå tre lösningar från tre håll: (1) grundregel: vad i världen som saknas eller är fel, en regel för hur världen är; (2) balanstal: vilket tal som ska ändras (npm run talen visar dem) och till vad; (3) minsta ändringen: en rad i ett register eller en faktor i en poäng i ett system som redan finns. Följ Kärnan och Principerna i CLAUDE.md: ingen gaffatejp, inga hårda regler om människornas val, allt per tid med en rad i TAKTER, hela resurser, samma utveckling i snabbläget. Varje lösning säger vilka filer och register den rör och hur den prövas. Läs koden, ändra inga filer. Svara på svenska.`, { label: `lös:${label}`, phase: 'Lös', schema: LOSNING })
  const los = (l && l.losningar) || []
  if (!los.length) return { ...f, losningar: [], vald: '', varfor: 'lösaren gav inget', motVald: '', markt: 'fråga till Björn' }
  const k = await agent(`Du är kritikern i världsgranskningen i Samhällssimulatorn. Försök fälla var och en av de tre lösningarna på fyndet nedan med arbetsreglernas frågor (CLAUDE.md): beskriver den hur världen är, eller rättar den ett resultat (gaffatejp)? Har den en hård regel om människornas val (bara, alltid, aldrig, högst)? Räknas den per tid, med en rad i TAKTER? Är resurserna hela? Ger den samma utveckling i snabbläget? Vad kostar den i datortid? Löser den fyndet? Läs koden där det behövs. Välj sedan den lösning som klarade sig bäst, eller sätt ihop två, och säg varför. Föll alla, sätt markt till "fråga till Björn". Ändra inga filer. Svara på svenska.\n\nFyndet:\n${fyndText(f)}\nOrsaken: ${f.orsak}\n\nLösningarna:\n${los.map((x, i) => `${i + 1}. (${x.hall}) ${x.vad}\n   Rör: ${x.filer}\n   Prövas: ${x.prov}`).join('\n')}`, { label: `kritik:${label}`, phase: 'Kritik', schema: KRITIK })
  return { ...f, losningar: los, kritik: (k && k.kritik) || [], vald: (k && k.vald) || '', varfor: (k && k.varfor) || '', motVald: (k && k.motVald) || '', markt: (k && k.markt) || 'fråga till Björn' }
}
// ett fynd i taget går vidare så snart det prövats: läsarens fynd prövas tillsammans, sedan löses och kritiseras vart och ett för sig
const genomLeden = (namn, label, fynd) => prova(namn, fynd, label).then(ok => parallel(ok.map((f, i) => () => losOchKritik(f, `${label}:${i + 1}`))))

const resultat = await pipeline(
  LASARE,
  l => agent(`${GEMENSAMT}\n\nDin del: ${l.namn}. Det du letar efter:\n${l.listor}`, { label: `läs:${l.id}`, phase: 'Läs', schema: FYND }),
  (r, l) => genomLeden(l.namn, l.id, (r && r.fynd) || []),
)
const lista = resultat.filter(Boolean).flat().filter(Boolean)
log(`${lista.length} fynd har gått genom leden`)

// vad saknas: en sista agent läser listan mot de fyra frågorna; bara det nya den hittar går genom leden en gång till
const s = await agent(`Du är den sista agenten i världsgranskningen i Samhällssimulatorn. Underlaget ligger i ${MAPP} (LASMIG.md först). Världsgranskningen svarar på fyra frågor: lever världen eller stannar den av, får alla systemen ett uttryck, ser kartan rätt och snygg ut, och håller balansen. Här är fynden läsarna hittade och som höll:\n${lista.map((f, i) => `${i + 1}. ${f.vad} (värld ${f.varld})`).join('\n') || '(inga)'}\n\nSäg vad ingen läst eller prövat (en fil i underlaget, en värld, en gräns, en del av kartan, ett register), och leta själv i det. Ta bara med nya fynd, inte de som redan står i listan, med samma fält som läsarna. Ändra inga filer. Svara på svenska.`, { label: 'saknas', phase: 'Saknas', schema: SAKNAS })
const nya = (s && s.fynd) || []
const extra = nya.length ? ((await genomLeden('Vad saknas', 'saknas', nya)) || []).filter(Boolean) : []
const alla = [...lista, ...extra].map((f, i) => ({ nr: i + 1, ...f }))
log(`${alla.length} fynd i listan (${extra.length} från den sista agenten); ${alla.filter(f => f.markt === 'fråga till Björn').length} blir frågor till Björn`)
return { fynd: alla, oprovat: (s && s.oprovat) || [] }
