// Proteserna (steg 9.5.11, Hälsosystemet i detalj: Proteser): den som förlorat en del får en protes när byn har en ledig. Träbenet
// och kryckan görs bara vid snickarbänken och ger tillbaka ungefär hälften av gångfarten för ett förlorat ben eller en fot, kroken
// görs av virke bara vid snickarbänken och ger tillbaka en del av greppet, och ögonlappen görs av skinn för hand (fortare och bättre
// vid slöjdbänken) och är bara utseende. Här vilka delar varje protes passar och hur mycket den ger (fel),
// vem som behöver en, och vem som får den först när en vårdare sätter den på (steg 10.11.19). En protes med skador är också ett stöd
// för ett sår på sina delar (kryckan till ett brutet ben, steg 9.5.28 och 16.3.111): den bärs då så länge såret finns (p.stod)
import { tingOf, type Ting, ingenHar } from './agande';
import { tingNas } from './lager';
import { living } from './folk';
import { HALSA, type Kroppsdel, PA_DELEN, type Skada, type SkadaTyp } from './halsa';
import { count } from './folk';
import { Person, State } from './typer';
import { tanke } from './tankar';

// fel: hur mycket en förlorad del med protesen fattas (delFel i halsa.ts, steg 9.5.11). Med träbenet eller kryckan går den som mist ett
// helt ben igen (kanGa), i ungefär hälften av sin vanliga gångfart (steg 16.3.501: benet och foten med tårna väger 1,1 i KROPPSDELAR,
// så 1 − 1,1 × 0,45 ≈ 0,5); kroken ger en del av greppet, och ögonlappen är bara utseende. skador = de sår på delarna som protesen är ett stöd för, och
// skadaFel = hur stor del av sårets fel som är kvar med stödet (kryckan: HALSA.krycka)
const BENDELAR: Kroppsdel[] = ['benV', 'benH', 'fotV', 'fotH'];
export const PROTESER: Record<string, { namn: string; delar: Kroppsdel[]; fel: number; skador?: SkadaTyp[]; skadaFel?: number }> = {
  traben: { namn: 'Träben', delar: BENDELAR, fel: 0.45 },
  krycka: { namn: 'Krycka', delar: BENDELAR, fel: 0.45, skador: ['benbrott'], get skadaFel() { return HALSA.krycka; } },
  krok: { namn: 'Krok', delar: ['handV', 'handH'], fel: 0.6 },
  ogonlapp: { namn: 'Ögonlapp', delar: ['ogaV', 'ogaH'], fel: 1 },
};
export const PROTES_LIST = Object.keys(PROTESER);
// stöden först när en vårdare väljer (protesFor): såret läker snart, och stödet behövs bara så länge
const ORDNING = [...PROTES_LIST].sort((a, b) => (PROTESER[a].skador ? 0 : 1) - (PROTESER[b].skador ? 0 : 1));
// de förlorade delarna (de översta, inte det som satt på dem) som saknar en protes av slaget k
const utan = (p: Person, k: string) => (p.saknas ?? []).filter(d => PROTESER[k].delar.includes(d) && !p.protes?.[d] && !(p.saknas ?? []).some(u => PA_DELEN[u]?.includes(d) && PROTESER[k].delar.includes(u)));
// ett sår på en av delarna som protesen k är ett stöd för (kryckan: ett brutet ben)
const stodSar = (p: Person, k: string) => { const r = PROTESER[k]; return !!r.skador && (p.skador ?? []).some(w => r.skador!.includes(w.k) && r.delar.includes(w.d)); };
// den som har ett sådant sår och inget stöd än behöver ett
const stodBehov = (p: Person, k: string) => stodSar(p, k) && !p.stod ? 1 : 0;
// hur stor del av sårets fel som är kvar på delen (delFel i halsa.ts): stödet p bär för just det såret
export const stodFel = (p: Person, w: Skada) => { const r = p.stod ? PROTESER[p.stod] : undefined; return r?.skador?.includes(w.k) && r.delar.includes(w.d) ? r.skadaFel ?? 1 : 1; };
// hur många byn vill ha av protesen k (REDSKAPMAL i forradsmal.ts): en per förlorad del utan protes, och ett stöd per sår som
// behöver ett. Ett stöd räknas bara för såren, så att kryckan och träbenet inte båda räknas för samma förlorade ben
export const protesVill = (s: State, k: string) => living(s).reduce((n, p) => n + (PROTESER[k].skador ? stodBehov(p, k) : utan(p, k).length), 0);
// en protes av slaget k som ingen har på sig eller bär, och som ägaren får ta: i byns förråd eller hens egen
const fri = (t: Ting, k: string, agare: (a: number) => boolean) => t.k === k && t.pa === undefined && ingenHar(t) && agare(t.agare);
const ledig = (s: State, q: Person, k: string) => tingOf(s).filter(t => fri(t, k, a => a === 0 || a === q.id) && tingNas(s, t));
// hur mycket q behöver en protes av slaget k: de förlorade delarna den passar, och stödet till ett sår (kryckan till ett brutet ben)
const behov = (q: Person, k: string) => utan(q, k).length + stodBehov(q, k);
// den protes q ska få (steg 10.11.19): en ledig av ett slag hen behöver, när den som behöver den mest får den först. De som behöver
// slaget ställs i ordning efter behovet (de som saknar fler delar först); finns det n lediga får de n första en var
export function protesFor(s: State, q: Person): { k: string; t: Ting } | undefined {
  if (!q.saknas?.length && !q.skador?.length) return undefined;
  for (const k of ORDNING) {
    if (!behov(q, k)) continue;
    const fria = ledig(s, q, k);
    if (!fria.length) continue;
    const fore = living(s).filter(o => o !== q && (behov(o, k) > behov(q, k) || behov(o, k) === behov(q, k) && behov(o, k) > 0 && o.id < q.id)).length;
    if (fore < tingOf(s).filter(t => fri(t, k, a => a === 0) && tingNas(s, t)).length + (fria.some(t => t.agare === q.id) ? 1 : 0)) return { k, t: fria.find(t => t.agare === q.id) ?? fria[0] };
  }
  return undefined;
}
// vårdaren sätter protesen på q (behandlingen protes i VARD, halsa.ts): hen har den på sig
export function protesPa(s: State, q: Person) {
  const v = protesFor(s, q);
  if (!v) return;
  const { k, t } = v;
  t.pa = q.id; t.bar = q.id; t.x = undefined; t.y = undefined;
  if (stodBehov(q, k)) { q.stod = k; count(s, k + 'Pa'); return; } // stödet till såret (kryckan: kryckaPa)
  t.agare = q.id;
  const d = utan(q, k)[0];
  p_protes(q, d, k);
  count(s, 'protesPa'); tanke(q, 'fickProtes', s.now); // (steg 12.1.131)
}
function p_protes(q: Person, d: Kroppsdel, k: string) {
  q.protes ??= {};
  for (const u of [d, ...PA_DELEN[d] ?? []]) if (q.saknas!.includes(u)) q.protes[u] = k;
}
// mer av kroppen går förlorat (forlora i halsa.ts): protesen på en av delarna har inget att sitta på längre och tas av. Den är
// fortfarande hens, så en vårdare kan sätta den på det som är kvar (steg 16.3.501)
export function protesAv(s: State, p: Person, delar: Kroppsdel[]) {
  const k = delar.map(d => p.protes?.[d]).find(v => v);
  if (!k) return;
  for (const d of delar) delete p.protes![d];
  if (!Object.keys(p.protes!).length) p.protes = undefined;
  slapp(s, p, k);
}
// en protes eller ett stöd av slaget k som p har på sig tas av
function slapp(s: State, p: Person, k: string) { const t = tingOf(s).find(q => q.k === k && q.pa === p.id); if (t) { t.pa = undefined; t.bar = undefined; } }
// en gång i timmen: stödet tas av när såret läkt (kryckan när benet läkt), och den som tappat sin protes (den gick sönder) har ingen längre
export function protesTimme(s: State) {
  for (const p of living(s)) {
    const k = p.stod;
    if (k && !stodSar(p, k) && !Object.values(p.protes ?? {}).includes(k)) { slapp(s, p, k); p.stod = undefined; }
    for (const d of Object.keys(p.protes ?? {}) as Kroppsdel[]) if (!tingOf(s).some(t => t.pa === p.id && t.k === p.protes![d])) delete p.protes![d];
    if (p.protes && !Object.keys(p.protes).length) p.protes = undefined;
  }
}
