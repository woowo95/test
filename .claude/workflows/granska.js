export const meta = {
  name: 'granska',
  description: 'Spelgranskningen (steg 12.1.44 och 15.7.4): läsare går igenom underlaget från npm run granska, prövare, lösare, kritiker och en sista agent som letar efter det som saknas',
  whenToUse: 'När ett system i Färdplanen är klart: kör först npm run granska och ge mappen som args.mapp',
  phases: [
    { title: 'Läs', detail: 'sex läsare, var och en med sina listor ur Att hitta felen' },
    { title: 'Pröva', detail: 'varje läsares fynd prövas mot koden innan det kommer med' },
    { title: 'Lös', detail: 'tre lösningar på varje fynd som håller: grundregel, balanstal, minsta ändringen' },
    { title: 'Kritik', detail: 'en kritiker per fynd försöker fälla lösningarna och väljer den bästa' },
    { title: 'Saknas', detail: 'en sista agent letar efter det ingen läst eller prövat; det nya går genom leden en gång till' },
  ],
}

// args: { mapp: underlagets mapp (npm run granska skriver den) }
const MAPP = args && args.mapp
if (!MAPP) throw new Error('args.mapp saknas: kör npm run granska först och ge mappen')

const FYND = {
  type: 'object',
  properties: {
    fynd: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          vad: { type: 'string', description: 'vad som hände, på svenska, en eller två meningar' },
          by: { type: 'string' }, vem: { type: 'string' }, nar: { type: 'string', description: 'klockslaget eller dygnet' },
          rader: { type: 'string', description: 'raderna i underlaget som visar det, ordagrant' },
          vanligt: { type: 'string', enum: ['en person', 'en by', 'de flesta byarna'] },
          orsak: { type: 'string', description: 'den troliga orsaken i koden: fil och funktion' },
          slag: { type: 'string', enum: ['grundregel', 'balanstal'], description: 'är rättelsen en grundregel för hur världen är, eller ett balanstal' },
        },
        required: ['vad', 'by', 'vem', 'nar', 'rader', 'vanligt', 'orsak', 'slag'],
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
          bekraftat: { type: 'boolean', description: 'true bara om koden visar att det är ett verkligt fel, inte balans, slump eller något som är avsiktligt' },
          varfor: { type: 'string', description: 'vad i koden som visar det (fil:rad), eller varför det inte är ett fel' },
          orsak: { type: 'string', description: 'orsaken i koden, rättad efter prövningen' },
          rattelse: { type: 'string', description: 'kort: vad som skulle rättas, och var' },
          matbart: { type: 'boolean', description: 'går det att mäta, så att det kan bli en vakt i RIMLIGT eller FORMVAKTER' },
        },
        required: ['nr', 'bekraftat', 'varfor', 'orsak', 'rattelse', 'matbart'],
      },
    },
  },
  required: ['domar'],
}

const GEMENSAMT = `Du är en av granskarens läsare i Samhällssimulatorn (steg 12.1.44). Underlaget ligger i mappen ${MAPP}: läs först LASMIG.md, sedan by-*.md (och bilderna om din del gäller dem). Leta efter det som är ologiskt, inte det som är balans eller slump: en by som är fattig eller hungrig är inget fynd, men en hungrig person som går förbi maten är det. Varje fynd ska säga vad som hände, i vilken by, vem och när, raderna som visar det (ordagrant ur underlaget), hur vanligt det är, den troliga orsaken i koden (läs ARKITEKTUR.md för att hitta filen, och titta i koden) och om rättelsen är en grundregel eller ett balanstal. Hellre få säkra fynd än många osäkra. Rätta ingenting, ändra inga filer. Svara på svenska.`

const LASARE = [
  { id: 'skal', namn: 'Skäl, text och människorna', listor: 'Skäl och text: skälet stämmer inte med förråden eller läget; handlingen och skälet hör inte ihop; rutan säger en sak och personen gör en annan; en text som är ologisk, har fel ord för personen, nämner någon som är död som levande eller visar delar av en resurs; samma mening om och om igen. Människorna emellan: någon handlar tvärt emot sin personlighet eller sina relationer utan orsak; ett småbarn gör en vuxens arbete; en dom utan brott; en ledare som ingen valt; en tro eller sed som alla får samma dag.' },
  { id: 'val', namn: 'Valen och tiden', listor: 'Valen: många gör samma sak fast behovet är litet; ingen gör det som fattas mest; någon arbetar för ett behov som redan är fyllt; någon byter handling fram och tillbaka; någon är ledig större delen av dagen medan byn saknar något hen kan göra; ett arbete påbörjas och lämnas gång på gång. Tiden: ett arbete tar mycket längre eller kortare tid än Arbetstider säger (en liten sak 2–4 minuter, en stor sak högst 5, en station eller möbel 10–20, en tur att samla 3–10, i riktiga minuter); något som bara ska ta sekunder tar minuter; någon väntar på något som aldrig kommer.' },
  { id: 'rorelse', namn: 'Rörelsen och sakerna', listor: 'Rörelsen: någon står still länge mitt i ett arbete; går fram och tillbaka mellan två platser; går långt förbi en närmare källa; går hem tom eller ut full; fastnar; många står på samma ruta; någon står i vatten, i en vägg eller på en möbel. Sakerna: något hämtas och används inte; samma sak läggs ner och plockas upp; något ligger kvar ute och ruttnar bredvid ett lager med plats; ett förråd växer utan slut; ett redskap, en station eller ett hus byggs och används aldrig; något försvinner eller dyker upp utan att någon burit det.' },
  { id: 'kropp', namn: 'Kroppen och byn över tid', listor: 'Kroppen: någon är hungrig, törstig, fryser, är för varm eller skadad länge fast hjälpen finns inom räckhåll (mat i förrådet, kläder på hyllan, en ledig vårdare, en ledig bädd); någon sover ute bredvid sitt hus; någon arbetar med ett brutet ben. Byn över tid: ett system som aldrig används; ett projekt som aldrig blir klart; ett bygge som står påbörjat i flera dygn med material och händer; samma händelse gång på gång i krönikan eller notiserna; en teknik alla byar fastnar vid. Vakternas larm i underlaget är ledtrådar: pröva dem mot raderna.' },
  { id: 'bild', namn: 'Panelerna och bilden', listor: 'Titta på bilderna i bilder/ och bilder/flikar/ (Read visar dem) och läs form.txt (vakterna för formen). Panelerna: två ställen visar olika tal för samma sak; en lista saknar det kartan visar; en symbol saknas eller är fel; text som inte ryms eller gömmer något. Bilden: saker ritade på varandra; möbler framför dörren; någon bär något annat än rutan säger; något ritas på fel ruta eller i fel storlek; något som finns syns inte, eller syns fast det är borta. Leta också efter det som uppenbart kan göras snyggare, på datorn och i mobilen, i ljust och mörkt läge. Formvakternas larm är redan listade; ta bara med det som de inte fångar, eller det viktigaste av dem.' },
  { id: 'radbryt', namn: 'Radbrytningarna', listor: 'Läs radbryt.md och titta på bilderna i radbryt/ (Read visar dem) och i bilder/flikar/. Leta efter rader som bryts fult: en pil eller en symbol ensam på en rad; ett tal skilt från sin symbol eller enhet; ett skiljetecken först på en rad; ett ensamt ord sist; en knapp eller sak ensam på en ny rad; text trängd till många rader i en smal ruta; ett namn eller en rubrik bruten mitt i ordet; kolumner som inte står i linje. Larmen i radbryt.md är ledtrådar: pröva dem mot bilden, ta inte med det som ser bra ut, och leta efter det som mätningen inte fångar.' },
]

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
          filer: { type: 'string', description: 'filerna och registren den rör' },
          prov: { type: 'string', description: 'hur den prövas: ett scenario, en vakt i RIMLIGT eller FORMVAKTER, npm run granska, och vad som ska synas' },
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
    vald: { type: 'string', description: 'den valda lösningen, eller två ihopsatta; tom om alla föll' },
    varfor: { type: 'string', description: 'varför den valdes framför de andra' },
    motVald: { type: 'string', description: 'kritiken som står kvar mot den valda' },
    markt: { type: 'string', enum: ['grundregel', 'balanstal', 'fråga till Björn'], description: 'fråga till Björn när alla tre föll' },
  },
  required: ['kritik', 'vald', 'varfor', 'motVald', 'markt'],
}
const SAKNAS = {
  type: 'object',
  properties: { oprovat: { type: 'array', items: { type: 'string' }, description: 'det ingen läst eller prövat, kort' }, fynd: FYND.properties.fynd },
  required: ['oprovat', 'fynd'],
}
const fyndText = f => `${f.vad} (by ${f.by}, ${f.vem}, ${f.nar}; ${f.vanligt}; orsak enligt läsaren: ${f.orsak}; ${f.slag})\n   Raderna: ${f.rader}`

// prövaren: en per läsare, alla läsarens fynd på en gång
async function prova(namn, fynd, label) {
  if (!fynd.length) return { ok: [], avfardade: 0 }
  const d = await agent(`Du prövar fynd från granskarens läsare (${namn}) i Samhällssimulatorn mot koden, innan de går till Björn. Underlaget ligger i ${MAPP}. Försök för varje fynd visa att det INTE är ett verkligt fel: att raderna inte säger det, att det är balans eller slump, att det är avsiktligt enligt koden eller designen, eller att orsaken är en annan. Läs koden (ARKITEKTUR.md säger vilken fil som gör vad) och raderna i underlaget. Sätt bekraftat=true bara när koden visar felet. Rätta ingenting och ändra inga filer. Svara på svenska.\n\nFynden:\n${fynd.map((f, i) => `${i + 1}. ${fyndText(f)}`).join('\n')}`, { label: `pröva:${label}`, phase: 'Pröva', schema: DOM })
  const domar = (d && d.domar) || []
  return { ok: domar.filter(x => x.bekraftat && fynd[x.nr - 1]).map(x => ({ ...fynd[x.nr - 1], lasare: label, varfor: x.varfor, orsak: x.orsak, rattelse: x.rattelse, matbart: x.matbart })), avfardade: domar.filter(x => !x.bekraftat).length }
}
// lösaren och kritikern för ett fynd som håller (samma led som världsgranskningen, .claude/workflows/varldgranska.js)
async function losOchKritik(f, label) {
  const l = await agent(`Du är lösaren i spelgranskningen i Samhällssimulatorn. Ett prövat fynd:\n${fyndText(f)}\nPrövarens skäl: ${f.varfor}\nOrsaken: ${f.orsak}\nPrövarens förslag: ${f.rattelse}\n\nFöreslå tre lösningar från tre håll: (1) grundregel: vad i världen som saknas eller är fel, en regel för hur världen är; (2) balanstal: vilket tal som ska ändras (npm run talen visar dem) och till vad; (3) minsta ändringen: en rad i ett register eller en faktor i en poäng i ett system som redan finns. Följ Kärnan och Principerna i CLAUDE.md: ingen gaffatejp, inga hårda regler om människornas val, allt per tid med en rad i TAKTER, hela resurser, samma utveckling i snabbläget. Varje lösning säger vilka filer och register den rör och hur den prövas. Läs koden, ändra inga filer. Svara på svenska.`, { label: `lös:${label}`, phase: 'Lös', schema: LOSNING })
  const los = (l && l.losningar) || []
  if (!los.length) return { ...f, losningar: [], vald: '', varfor: 'lösaren gav inget', motVald: '', markt: 'fråga till Björn' }
  const k = await agent(`Du är kritikern i spelgranskningen i Samhällssimulatorn. Försök fälla var och en av de tre lösningarna på fyndet nedan med arbetsreglernas frågor (CLAUDE.md): beskriver den hur världen är, eller rättar den ett resultat (gaffatejp)? Har den en hård regel om människornas val (bara, alltid, aldrig, högst)? Räknas den per tid, med en rad i TAKTER? Är resurserna hela? Ger den samma utveckling i snabbläget? Vad kostar den i datortid? Löser den fyndet? Läs koden där det behövs. Välj sedan den lösning som klarade sig bäst, eller sätt ihop två, och säg varför. Föll alla, sätt markt till "fråga till Björn". Ändra inga filer. Svara på svenska.\n\nFyndet:\n${fyndText(f)}\nOrsaken: ${f.orsak}\n\nLösningarna:\n${los.map((x, i) => `${i + 1}. (${x.hall}) ${x.vad}\n   Rör: ${x.filer}\n   Prövas: ${x.prov}`).join('\n')}`, { label: `kritik:${label}`, phase: 'Kritik', schema: KRITIK })
  return { ...f, losningar: los, kritik: (k && k.kritik) || [], vald: (k && k.vald) || '', varfor: (k && k.varfor) || '', motVald: (k && k.motVald) || '', markt: (k && k.markt) || 'fråga till Björn' }
}
let avfardade = 0
const genomLeden = (namn, label, fynd) => prova(namn, fynd, label).then(p => { avfardade += p.avfardade; return parallel(p.ok.map((f, i) => () => losOchKritik(f, `${label}:${i + 1}`))) })

const resultat = await pipeline(
  LASARE,
  l => agent(`${GEMENSAMT}\n\nDin del: ${l.namn}. Det du letar efter:\n${l.listor}`, { label: `läs:${l.id}`, phase: 'Läs', schema: FYND }),
  (r, l) => genomLeden(l.namn, l.id, (r && r.fynd) || []),
)
const lista = resultat.filter(Boolean).flat().filter(Boolean)
log(`${lista.length} fynd har gått genom leden, ${avfardade} avfärdade`)

// vad saknas: en sista agent läser listan; bara det nya den hittar går genom leden en gång till
const s = await agent(`Du är den sista agenten i spelgranskningen i Samhällssimulatorn. Underlaget ligger i ${MAPP} (LASMIG.md först, med det som sticker ut överst). Läsarna hade sex delar: ${LASARE.map(l => l.namn).join(', ')}. Här är fynden som höll:\n${lista.map((f, i) => `${i + 1}. ${f.vad} (by ${f.by}, ${f.vem})`).join('\n') || '(inga)'}\n\nSäg vad ingen läst eller prövat (en by, en person som följdes, en fil i underlaget, en flik eller bild, ett larm i LASMIG.md som ingen tog upp), och leta själv i det. Ta bara med nya fynd, inte de som redan står i listan, med samma fält som läsarna. Ändra inga filer. Svara på svenska.`, { label: 'saknas', phase: 'Saknas', schema: SAKNAS })
const nya = (s && s.fynd) || []
const extra = nya.length ? ((await genomLeden('Vad saknas', 'saknas', nya)) || []).filter(Boolean) : []
const fynd = [...lista, ...extra].map((f, i) => ({ nr: i + 1, ...f }))
log(`${fynd.length} fynd i listan (${extra.length} från den sista agenten), ${avfardade} avfärdade; ${fynd.filter(f => f.markt === 'fråga till Björn').length} blir frågor till Björn`)
return { fynd, avfardade, oprovat: (s && s.oprovat) || [] }
