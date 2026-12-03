// ---------- sparningen i webbläsarens databas (steg 11.2.1, Världens kostnad och lagringen i designdokumentet) ----------
// Byn och världen ryms inte tillsammans i webbläsarens enkla minne (localStorage, några MB), så byn sparas i webbläsarens
// databas (IndexedDB): en post per del av byn (serializeParts i steg.ts), och en post för byn som säger vilka delar den har.
// Alla poster för en by skrivs i en och samma transaktion, så en sparning som avbryts lämnar den förra hel. En del som inte
// ändrats sedan förra sparningen skrivs inte om, om den är en av historikens veckor.
// Filen frågar bara simuleringen, så att scenariot sparbas kan pröva den med en databas i minnet (minnesBas).
//
// Ur den långa kodkartan (steg 16.1.47):
// `lasBy` läser byn (`tolka`, `tolkaText`; en by sparad före v378 ger `lasFel.forGammal`, steg 12.1.71). Varje del har
// en gräns i KB i registret `SPARGRANS` i steg.ts (steg 11.2.2; `sparStorlek` mäter delarna): det stora testet larmar
// (FEL sparstorlek, nyckeltalet `sparAndel`) när en del växer över sin, och en ny del får en rad där. Veckans kartbilder
// i historiken glesas ut till högst `VECKA_KB` (`glesaVeckan` i kartminne.ts), scenariot `sparstorlek`
import { ForGammalBy, State, arVacktDel, joinParts, lasVackta, migrate, serializeParts } from '../sim';

// en by i databasen: delarnas texter och det som hör till byn utöver den (en annan bys tid, byar.ts)
export interface Post<E> { delar: Record<string, string>; extra?: E }
export interface Bas {
  las(by: string): Promise<Post<unknown> | undefined>;
  // skriver delarna och tar bort de delar byn hade förut men inte har längre; allt eller inget
  skriv(by: string, delar: Record<string, string>, extra?: unknown): Promise<void>;
  taBort(by: string): Promise<void>;
}

// ur delarna (byn först, sedan resten i namnordning) blir byn som den sparades; undefined om den inte går att tolka
export function tolka(post: Post<unknown> | undefined): State | null {
  if (!post?.delar.byn) return null;
  const namn = Object.keys(post.delar).filter(d => d !== 'byn' && !arVacktDel(d)).sort();
  let s: State | null;
  try { s = tolkaText(joinParts([post.delar.byn, ...namn.map(d => post.delar[d])])); } catch { return null; }
  if (s) try { lasVackta(s, post.delar); } catch { /* en trasig väckt by tappas; huvudbyn läses ändå */ }
  return s; // de väckta byarna i egna delar (steg 11.13.9)
}
// texten om den senaste byn som inte gick att läsa för att den är sparad i en för gammal version (steg 12.1.71); '' annars
export const lasFel = { forGammal: '' };
export function tolkaText(txt: string | null | undefined): State | null {
  if (!txt) return null;
  try { const o = JSON.parse(txt); return o && typeof o.v === 'number' && Array.isArray(o.people) ? migrate(o) : null; }
  catch (e) { if (e instanceof ForGammalBy) lasFel.forGammal = e.message; return null; }
}
export const sparaBy = (bas: Bas, by: string, s: State, extra?: unknown) => bas.skriv(by, serializeParts(s), extra);
export async function lasBy<E>(bas: Bas, by: string): Promise<{ by: State; extra?: E } | undefined> {
  const p = await bas.las(by), st = tolka(p);
  return st ? { by: st, extra: p!.extra as E } : undefined;
}

// ---------- databasen i webbläsaren: en tabell, nyckeln "by/del" för delarna och "by" för byns post ----------
const DB_NAMN = 'samhallssimulatorn', TABELL = 'delar';
const delNyckel = (by: string, d: string) => `${by}/${d}`;
interface ByPost { delar: string[]; extra?: unknown }
const klar = (tx: IDBTransaction) => new Promise<void>((ok, nej) => { tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => nej(tx.error ?? new Error('sparningen avbröts')); });
let oppen: Promise<IDBDatabase> | undefined;
function oppna(): Promise<IDBDatabase> {
  if (oppen) return oppen;
  const p: Promise<IDBDatabase> = new Promise((ok, nej) => {
    const r = indexedDB.open(DB_NAMN, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(TABELL)) r.result.createObjectStore(TABELL); };
    r.onsuccess = () => {
      // webbläsaren kan stänga förbindelsen (när fliken legat i bakgrunden, eller en annan flik vill uppgradera databasen):
      // då öppnas den på nytt nästa gång (steg 12.1.23)
      const db = r.result;
      db.onclose = () => { if (oppen === p) oppen = undefined; };
      db.onversionchange = () => { db.close(); if (oppen === p) oppen = undefined; };
      ok(db);
    };
    r.onerror = () => { if (oppen === p) oppen = undefined; nej(r.error); };
  });
  return oppen = p;
}
// försöker en gång till med en ny förbindelse när den första inte gick (steg 12.1.23): förbindelsen kan ha stängts mellan gångerna
async function forsok<T>(f: (db: IDBDatabase) => Promise<T>): Promise<T> {
  try { return await f(await oppna()); } catch { oppen = undefined; return f(await oppna()); }
}
// det som skrivits senast för varje del, så att en oförändrad del inte skrivs om
const skrivet = new Map<string, string>();
const arHist = (d: string) => d.startsWith('historik-');
export const webbBas: Bas = {
  las: by => forsok(async db => {
    // delarna frågas i samma händelse som byns post kom, så att transaktionen inte hinner stängas emellan
    const tx = db.transaction(TABELL), t = tx.objectStore(TABELL), slut = klar(tx);
    let post: ByPost | undefined;
    const delar: Record<string, string> = {};
    const r = t.get(by);
    r.onsuccess = () => {
      post = r.result as ByPost | undefined;
      for (const d of post?.delar ?? []) {
        const q = t.get(delNyckel(by, d));
        q.onsuccess = () => { if (typeof q.result === 'string') { delar[d] = q.result; skrivet.set(delNyckel(by, d), q.result); } };
      }
    };
    await slut;
    // en del som byns post nämner men som saknas gör byn oläslig, som i molnet (steg B.76): annars läses en by utan t.ex.
    // händelseloggen, och den sparas sedan så överallt
    const saknas = (post?.delar ?? []).filter(d => !(d in delar));
    if (saknas.length) throw new Error(`delen ${saknas.join(', ')} saknas i webbläsarens databas`);
    return post ? { delar, extra: post.extra } : undefined;
  }),
  skriv: (by, delar, extra) => forsok(async db => {
    // det som skrivs räknas som skrivet redan när det läggs i transaktionen, så att en sparning som börjar innan den förra
    // är klar (transaktionerna går i den ordning de börjar) jämför med det som då står i databasen
    const tx = db.transaction(TABELL, 'readwrite'), t = tx.objectStore(TABELL), slut = klar(tx);
    // byns förra post läses först i transaktionen: de delar den hade men inte har längre (en ny by har färre veckor) tas bort
    const forut = t.get(by);
    forut.onsuccess = () => {
      for (const d of (forut.result as ByPost | undefined)?.delar ?? []) if (!(d in delar)) { t.delete(delNyckel(by, d)); skrivet.delete(delNyckel(by, d)); }
    };
    for (const [d, txt] of Object.entries(delar)) {
      const k = delNyckel(by, d);
      if (!arHist(d) || skrivet.get(k) !== txt) { t.put(txt, k); skrivet.set(k, txt); } // bara historikens gamla veckor hoppas över (steg B.76)
    }
    t.put({ delar: Object.keys(delar), extra } satisfies ByPost, by);
    try { await slut; } catch (e) { for (const d in delar) skrivet.delete(delNyckel(by, d)); throw e; }
  }),
  taBort: by => forsok(async db => {
    const tx = db.transaction(TABELL, 'readwrite'), t = tx.objectStore(TABELL), slut = klar(tx);
    const forut = t.get(by);
    forut.onsuccess = () => {
      for (const d of (forut.result as ByPost | undefined)?.delar ?? []) { t.delete(delNyckel(by, d)); skrivet.delete(delNyckel(by, d)); }
      t.delete(by);
    };
    await slut;
  }),
};

// en databas i minnet med samma regler, för scenariot (sparbas)
export function minnesBas(): Bas & { poster: Map<string, unknown> } {
  const poster = new Map<string, unknown>();
  return {
    poster,
    async las(by) {
      const post = poster.get(by) as ByPost | undefined;
      if (!post) return undefined;
      const delar: Record<string, string> = {};
      for (const d of post.delar) { const txt = poster.get(delNyckel(by, d)); if (typeof txt === 'string') delar[d] = txt; else throw new Error(`delen ${d} saknas`); }
      return { delar, extra: structuredClone(post.extra) };
    },
    async skriv(by, delar, extra) {
      const forut = poster.get(by) as ByPost | undefined;
      for (const d of forut?.delar ?? []) if (!(d in delar)) poster.delete(delNyckel(by, d));
      for (const [d, txt] of Object.entries(delar)) poster.set(delNyckel(by, d), txt);
      poster.set(by, structuredClone({ delar: Object.keys(delar), extra }));
    },
    async taBort(by) {
      const forut = poster.get(by) as ByPost | undefined;
      for (const d of forut?.delar ?? []) poster.delete(delNyckel(by, d));
      poster.delete(by);
    },
  };
}
