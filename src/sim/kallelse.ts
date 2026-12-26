// ---------- kallelsen till en samling (steg 16.3.499, Samlingar i fliken Samhället) ----------
// Den som kallar till något (matchen, framträdandet, jakterna, besöket) avbryter ingen. Var och en som vill komma väger samlingen
// mot det hen redan gör, och frågan ställs bara här: gå nu, gå när arbetet är klart, eller tacka nej (`fraga`). `svara` gör det
// svaret säger. Larm och bränder är ingen kallelse: de avbryter som förut.
//
// Samlingens värde är radens skala i valet av aktivitet (fältet samling i ARBETEN, val.ts, t.ex. VAL.tillSport) om hen hinner fram
// innan fönstret stänger, annars noll. Går hen nu förloras det som är gjort: arbetets poäng när det valdes (Task.poang) gånger den
// del av arbetet som är gjord (tiden sedan Task.valt mot den och tiden som är kvar). Den som gör klart först står kvar på listan
// och går dit genom samma rad under Tillfälle när arbetet är klart. Fara och Nöd går före ett Tillfälle: den som valt något där (Task.fore)
// slutar inte med det för en samling, och den som gör något som inte ens ett larm avbryter får inte frågan. Den som sover väcks inte och räknas
// inte bland dem som kommer (`kommer`), men står kvar på listan: vaknar hen i tid går hen genom raden som de andra. Också den som kallar
// får frågan när hen gör något (jaktKallare i rovdjursjakt.ts): bara den som kan gå nu kallar.
import { gangKrok } from './gang';
import { ACTS, isWork, vaken } from './handlingar';
import { backSpot, barHem, avbryt } from './lager';
import type { Fonster } from './tid';
import type { Person, State, Task } from './typer';

type Plats = { x: number; y: number };
// en samling för den som får frågan: vad den är värd (skala), när man senast kan komma och var
export interface Samling { skala: number; fonster: Fonster; spot: Plats }
export type KallSvar = 'nu' | 'sen' | 'nej' | 'sover';
export interface Svar { q: Person; svar: KallSvar }
// fylls i val.ts. av: samlingen p är kallad till, ur raden id på nivån Tillfälle; inget när raden inte skulle ge något för p. arbTid: arbetets
// tid (ms) när den räknas från framkomsten (startsOnArrival i paborjat.ts) och hen är på väg dit
export const samlingKrok: { av: (s: State, p: Person, id: string) => Samling | undefined; arbTid: (s: State, t: Task) => number | undefined } = { av: () => undefined, arbTid: () => undefined };

// bördan bärs hem när arbetet är slut; materialet som är på väg till ett bygge eller ett arbete hör till det arbetet
const horTillArbetet = (t: Task) => !!(t.hamta || t.hamtad || t.kom);
const barBorda = (t: Task) => barHem(t) && !horTillArbetet(t);
// tiden som är kvar av uppgiften (ms) och var hen är när den är klar: vägen hem för den som bär en börda, annars det som är kvar av passet
function kvarAv(s: State, p: Person, t: Task): { tid: number; vid: Plats } {
  const mal = { x: t.tx, y: t.ty };
  if (t.phase === 'back') return { tid: gangKrok.tid(s, p, p, mal), vid: mal };
  if (barBorda(t)) { const hem = backSpot(s, t); return { tid: gangKrok.tid(s, p, p, hem), vid: hem }; }
  const arb = samlingKrok.arbTid(s, t);
  if (arb !== undefined) { // arbetets tid räknas från framkomsten
    const vag = t.site ? gangKrok.tid(s, p, p, t.site) + gangKrok.tid(s, p, t.site, mal) : gangKrok.tid(s, p, p, mal);
    return { tid: vag + arb, vid: mal };
  }
  return { tid: Math.max(0, t.until - s.now, (t.pass ?? 0) - s.now), vid: t.phase === 'do' ? p : mal };
}
// p, som vill komma, väger samlingen m mot det hen gör. Den som inget gör går genom sin rad när hen väljer
export function vagKallelse(s: State, p: Person, m: Samling | undefined): KallSvar {
  const t = p.task;
  if (!m || t && ACTS[t.act].fortsatter?.length) return 'nej';
  if (!vaken(p)) return 'sover';
  // hinner hen fram om hen går från platsen efter tiden tid? I ett fönster för att ge sig av (ivag) räknas inte vägen
  const varde = (fran: Plats, tid: number) => s.now + tid + (m.fonster.ivag ? 0 : gangKrok.tid(s, p, fran, m.spot)) <= m.fonster.till ? m.skala : 0;
  if (!t) return varde(p, 0) > 0 ? 'nu' : 'nej';
  // en uppgift från ett annat system än valet har ingen poäng: ett arbete väger som en rad utan poäng (1), och vilan inget
  const kvar = kvarAv(s, p, t), gjord = Math.max(0, s.now - (t.valt ?? s.now)), hela = gjord + kvar.tid;
  const nu = t.fore ? 0 : varde(p, 0) - (hela > 0 ? (t.poang ?? (isWork(t.act) ? 1 : 0)) * gjord / hela : 0), sen = varde(kvar.vid, kvar.tid);
  return nu > 0 && nu >= sen ? 'nu' : sen > 0 ? 'sen' : 'nej';
}
// frågan till dem som vill komma till samlingen med raden id. Ingen har slutat med något än: den som kallar kan ställa in
export const fraga = (s: State, folk: readonly Person[], id: string): Svar[] => folk.map(q => ({ q, svar: vagKallelse(s, q, samlingKrok.av(s, q, id)) }));
// de som svarat gör det de sagt: den som går nu slutar, och den som bär en börda och gör klart först går hem med den direkt och
// tar ingen vända till. De andra arbetar vidare
export function svara(s: State, svar: readonly Svar[]) {
  for (const { q, svar: v } of svar) {
    const t = q.task;
    if (!t || v === 'nej' || v === 'sover') continue;
    if (v === 'nu') { avbryt(s, q); continue; }
    if (!barBorda(t)) continue;
    t.res = undefined;
    if (t.phase !== 'back') { t.until = Math.min(t.until, s.now); t.pass = undefined; }
  }
}
// de som är på väg eller kommer när de är klara: de som räknas när den som kallar ser om de är nog
export const kommer = (svar: readonly Svar[]) => svar.filter(x => x.svar === 'nu' || x.svar === 'sen').map(x => x.q);
export const tackadeNej = (svar: readonly Svar[]) => new Set(svar.filter(x => x.svar === 'nej').map(x => x.q.id));
