// hur figuren står i bilden (steg 10.2.55): sitter, går eller står. Ingen ritning här, så att testet (scenariot stalle) kan
// gå igenom en by med samma regler som bilden. Sittanimationen visas bara på en sittplats (en stubbe eller stol vid ett bord,
// stationRutor i stationer.ts) eller på stolen vid en bänk, och gåanimationen bara när figuren flyttat sig sedan förra bilden
import { ACTS, STATION, W, arbetsDel, blocked, forflyttar, gastHandling, harStaket, isKlar, kroppFart, lekGang, sittAt, sparPlats, sparUppgift, stationAt, stationDef, stationerOf, storlekAv, tillbehorTacker, vidStation, type Person, type State, type Station, type Task } from '../sim';

// handlingarna man gör sittande när det finns en plats att sitta på (fältet sitta i ACTS); annars står man
export const sittande = (gor: string) => !!(ACTS as Record<string, { sitta?: true }>)[gor]?.sitta;
// utan sittplats ligger man på marken i stället för att stå (fältet liggAnnars i ACTS)
const liggAnnars = (gor: string) => !!(ACTS as Record<string, { liggAnnars?: true }>)[gor]?.liggAnnars;
export type Stalle = 'sitta' | 'ga' | 'sta' | 'ligga';
// gor = handlingen hen gör på platsen (fasen do), vidBank = hen arbetar på stolen vid en bänk, rorde = figuren har flyttat
// sig sedan förra bilden
export function stalle(s: State, l: { ligger: boolean; gor?: string; x: number; y: number; vidBank: boolean; rorde: boolean }): Stalle {
  if (l.ligger) return 'ligga';
  if (l.vidBank || l.gor && sittande(l.gor) && sittAt(s, l.x, l.y)) return 'sitta';
  if (l.gor && liggAnnars(l.gor)) return 'ligga'; // vilan utan sittplats: man ligger på marken, aldrig stående (steg 10.2.76)
  return l.rorde ? 'ga' : 'sta';
}

// stå vid arbetet (steg 10.2.78): den som arbetar med en ruta (fäller ett träd, hugger eller klyver en stam, gräver bort en stubbe) eller med ett djur på den (klipper, mjölkar, slaktar; steg 16.3.388)
// står på en ruta intill, helst söder om den, och är vänd mot den. Simuleringen har arbetet på rutan; bilden ställer figuren bredvid
export type Riktning = 'fram' | 'bak' | 'sida' | 'vast';
const SIDOR: [number, number, Riktning][] = [[0, 1, 'bak'], [-1, 0, 'sida'], [1, 0, 'vast'], [0, -1, 'fram']]; // rutan intill och hållet mot arbetet
// samRuta (steg 12.1.33): rutorna intill som andra som arbetar redan står på i bilden; den som arbetar på samma ruta som en
// annan står då bredvid, på nästa fria sida, i stället för ovanpå. Är alla sidor tagna står hen på den första
export function vidArbetet(s: State, gor: string | undefined, x: number, y: number, samRuta?: Set<number>): { x: number; y: number; rikt: Riktning } | undefined {
  if (!gor || !(ACTS as Record<string, { vidRutan?: true }>)[gor]?.vidRutan) return undefined; // fältet vidRutan i ACTS
  const rx = Math.floor(x), ry = Math.floor(y);
  let forsta: { x: number; y: number; rikt: Riktning } | undefined;
  for (const [dx, dy, rikt] of SIDOR) {
    const nx = rx + dx, ny = ry + dy;
    if (blocked(s, nx + 0.5, ny + 0.5) || stationAt(s, nx + 0.5, ny + 0.5) || harStaket(s, ny * W + nx)) continue; // inte i vattnet, en vägg, en station eller staketet (djuret vid hagens kant)
    const v = { x: nx + 0.5, y: ny + 0.5, rikt };
    forsta ??= v;
    if (!samRuta?.has(ny * 4096 + nx)) { samRuta?.add(ny * 4096 + nx); return v; }
  }
  return forsta ?? { x: rx + 0.5, y: ry + 1.5, rikt: 'bak' };
}

// vänd mot bänken (steg 12.1.154): den som arbetar vid en station (bänken, ställningen, ugnen, smedjan) står framför delen man
// arbetar vid (vidStation) och är vänd mot den, vilket håll hen än kom ifrån och vilken rörelse arbetet än har. Riktningen
// sätts ur var stationen ligger, som vid arbetet på en ruta (steg 10.2.78). Bilden och scenariot stalle frågar samma funktion
export function vidStationen(s: State, gor: string | undefined, x: number, y: number): { st: Station; rikt: Riktning } | undefined {
  if (!gor) return undefined;
  for (const t of stationerOf(s)) {
    if (!isKlar(t) || !stationDef(t.k)?.gor.includes(gor as never)) continue;
    const at = vidStation(t);
    if (Math.hypot(x - at.x, y - at.y) >= STATION.vidBank) continue;
    const q = arbetsDel(t), dx = q.x + q.w / 2 - x, dy = q.y + q.h / 2 - y;
    return { st: t, rikt: mot(dx, dy) };
  }
  return undefined;
}
// hållet mot en punkt dx, dy bort: 'sida' är österut, 'vast' västerut, 'fram' söderut (mot betraktaren) och 'bak' norrut
export const mot = (dx: number, dy: number): Riktning => Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'sida' : 'vast') : dy > 0 ? 'fram' : 'bak';

// om figuren går i bilden vid tiden t (steg 12.1.13, Det visuella: En källa för rörelsen): simuleringens spår (forflyttar i
// steg.ts), leken som går i gångfart mellan sina punkter (lekGang i gang.ts) och gästens väg (gar i ui/gaster.ts).
// Bilden jämför aldrig sina egna ritade platser: svängningen hos den som arbetar
// är ingen gång. Samma funktion ger bilden och scenariot stalle sin indata
export function garIBilden(s: State, p: Person, t: number, gast?: { gar?: boolean }): boolean {
  if (gast) return !!gast.gar;
  if (forflyttar(p, t)) return true;
  const tk = sparUppgift(p, t, s.now), d = tk?.phase === 'do' ? ACTS[tk.act] : undefined, w = d?.vandra;
  if (!tk || !d || !w || d.slag !== 'leka' || d.stilla || d.tur || tk.act === 'sport' && s.sport?.start === tk.ref) return false;
  return lekGang(p.id, w.r * 0.6, (w.h0 + w.h1) / 2, kroppFart(p, t), t).gar;
}

// platsen i simuleringen vid tiden t (steg 12.1.129): spåret (sparPlats), leken mellan sina punkter (lekGang) och gästen
// (ui/gaster.ts), som har sin plats och om hen går med sig. Inget av det bilden själv lägger på (svängningen, knuffarna, arbetet bredvid rutan) räknas
export function simPlats(s: State, p: Person, t: number, gast?: { x: number; y: number }): { x: number; y: number } {
  if (gast) return { x: gast.x, y: gast.y };
  const sp = sparPlats(p, t), x = sp?.x ?? p.x, y = sp?.y ?? p.y;
  const tk = sparUppgift(p, t, s.now), d = tk?.phase === 'do' ? ACTS[tk.act] : undefined, w = d?.vandra;
  if (!tk || !d || !w || d.slag !== 'leka' || d.stilla || d.tur || !(sp?.still ?? true)) return { x, y };
  const l = lekGang(p.id, w.r * 0.6, (w.h0 + w.h1) / 2, kroppFart(p, t), t);
  return { x: x + l.dx, y: y + l.dy };
}
// gånganimationen (steg 12.1.129, Kartan: sömnen, zoomen, skenet och gången): benen rör sig bara när personens plats i
// simuleringen har ändrats sedan förra bilden, oavsett vad aktiviteten säger. Står bildens tid still, eller ligger den
// utanför spåret, står figuren. forra = platserna i förra bilden, per person; bilden och scenariot stalle frågar samma funktion
export const GANG_MIN = 1e-4; // så många rutor måste platsen ha flyttats för att det ska vara gång
export function garNu(s: State, p: Person, t: number, forra: Map<number, { x: number; y: number }>, gast?: { x: number; y: number; gar?: boolean }) {
  const q = simPlats(s, p, t, gast), f = forra.get(p.id);
  forra.set(p.id, q);
  return !!f && Math.hypot(q.x - f.x, q.y - f.y) > GANG_MIN && garIBilden(s, p, t, gast);
}

// bildens steg per bildruta (steg 12.1.257): riktningen och om benen rör sig, ur platsen i bilden och förra bildens plats
// per figur (forraBild). gar = svaret från garNu för byborna; gästerna utan den frågan går när platsen de fått flyttat sig.
// Den som går snett håller sin riktning tills hen svänger tydligt (steg 6.8.2): den gamla riktningen står kvar så länge hen
// fortfarande rör sig åt det hållet och det andra hållet inte är minst SVANG gånger större. Bilden och scenariot stalle
// anropar samma funktion
export const SVANG = 2;
export type BildSteg = { x: number; y: number; rikt: Riktning; rorde: boolean };
export function bildSteg(forraBild: Map<number, BildSteg>, id: number, x: number, y: number, gar?: boolean): BildSteg {
  const f = forraBild.get(id); let rikt: Riktning = f?.rikt ?? 'fram', rorde = false;
  if (f) {
    const dx = x - f.x, dy = y - f.y;
    if (Math.abs(dx) + Math.abs(dy) > 0.01) {
      const langs = rikt === 'sida' ? dx : rikt === 'vast' ? -dx : rikt === 'fram' ? dy : -dy;
      const tvars = rikt === 'sida' || rikt === 'vast' ? Math.abs(dy) : Math.abs(dx);
      if (!(langs > 0 && tvars < langs * SVANG)) rikt = mot(dx, dy);
    }
    rorde = gar ?? Math.abs(dx) + Math.abs(dy) > GANG_MIN;
  }
  const v = { x, y, rikt, rorde };
  forraBild.set(id, v);
  return v;
}

// vaggan som den som sover på (x, y) ligger i (steg 12.4.5): vaggans bild har barnet i sig, och är den tom ritas den utan (vagga_tom)
export function iVaggan(s: State, x: number, y: number, sover: boolean): Station | undefined {
  const b = sover ? stationAt(s, x, y) : undefined;
  return b && isKlar(b) && stationDef(b.k)?.vagga ? b : undefined;
}
// sängen (steg 6.8.5 och 12.1.14): den som sover i en färdig säng ligger längs den mitt i bädden, med huvudet i huvudänden
// (vänster i den liggande bädden, uppåt i den stående) och ansiktet uppåt, vilken väg hen än kom ifrån. Har bädden ett
// tillbehör (fällen) ligger den över kroppen så att bara huvudet syns; utan den syns hela kroppen
export function iSangen(s: State, x: number, y: number, sover: boolean): { sang: Station; rikt: 'fram'; tacke: boolean; staende: boolean } | undefined {
  const b = sover ? stationAt(s, x, y) : undefined;
  if (!b || !isKlar(b) || !stationDef(b.k)?.sover) return undefined;
  const { w, h } = storlekAv(b);
  return { sang: b, rikt: 'fram', tacke: tillbehorTacker(b), staende: h > w };
}

// hur figuren står, sitter eller ligger, var i bilden och åt vilket håll (steg 16.3.394): en väg genom funktionerna ovan för
// alla figurer, byborna och gästerna (ui/manniskor.ts), med var och ens uppgift vid tiden som visas. x, y = platsen i bilden
// (rutor), rikt och rorde = bildens steg (bildSteg), sover = hen sover på platsen, ligger = hen sover, har fallit eller kan inte gå
export interface FigurLage {
  st: Stalle; ligger: boolean; // ligger = ritas liggande: också den som vilar utan sittplats (steg 16.1.12)
  x: number; y: number; rikt: Riktning;
  bank?: Station; // stationen hen sitter vid och arbetar (steg 6.8.6)
  vand: boolean; // vänd mot arbetet: rörelsen vänder hen inte bort från rutan eller stationen
  iS?: ReturnType<typeof iSangen>; // sängen hen sover i (steg 6.8.5)
}
export function figurLage(s: State, l: { x: number; y: number; rikt: Riktning; rorde: boolean; gor?: string; ruta?: number; ligger: boolean; sover: boolean }, samRuta?: Set<number>): FigurLage {
  let { x, y, rikt } = l; const { gor, ligger } = l;
  // vid en bänk med stol (steg 6.8.6): den som arbetar på rutan framför sitter på stolen, vänd mot bänken, med arbetets
  // rörelse i armarna
  const b = gor && !ligger ? stationAt(s, x, y - 1) : undefined, bd = b && isKlar(b) ? stationDef(b.k) : undefined;
  const bank = b && bd?.sitt && bd.gor.includes(gor as never) && Math.floor(y) === b.y + storlekAv(b).h ? b : undefined;
  // sitter bara på en sittplats, går bara när hen flyttat sig (steg 10.2.55)
  const st = stalle(s, { ligger, gor, x, y, vidBank: !!bank, rorde: l.rorde });
  if (st === 'sitta' && rikt === 'bak') rikt = 'fram';
  const liggBild = ligger || st === 'ligga'; // den som vilar utan sittplats ligger på marken i bilden (steg 16.1.12)
  // stå vid arbetet (steg 10.2.78): på en ruta intill arbetsrutan och vänd mot den
  // ... och den som redan står på en annan ruta än den arbetet gäller (Task.ruta, steg 16.3.550) står kvar där, vänd mot den
  const va = liggBild ? undefined : gor && l.ruta !== undefined ? { x, y, rikt: mot(l.ruta % W + 0.5 - x, Math.floor(l.ruta / W) + 0.5 - y) } : vidArbetet(s, gor, x, y, samRuta);
  // vänd mot bänken (steg 12.1.154): den som arbetar vid en station är vänd mot den, inte åt det håll hen gick
  const vs = !liggBild && !bank && !va && st !== 'ga' ? vidStationen(s, gor, x, y) : undefined;
  if (vs) rikt = vs.rikt;
  const iS = iSangen(s, x, y, l.sover);
  if (va) ({ x, y, rikt } = va);
  if (bank) rikt = 'bak';
  if (iS) rikt = iS.rikt;
  return { st, ligger: liggBild, x, y, rikt, bank, vand: !!(va || vs), iS };
}

// gästens uppgift vid tiden som visas, som bilden frågar om (steg 16.3.394): det hen gör nu (gastHandling i sim/gastvardag.ts) och
// annars sin egen (fången). Den som går är på väg till platsen, som en bybo i fasen go, och den som sover gör det vad uppgiften än säger
export function gastUppgift(s: State, p: Person, gar: boolean): Task | undefined {
  const act = p.gast?.sover ? 'sova' : gastHandling(s, p);
  const tk = act && act !== p.task?.act ? { until: 0, carry: 0, why: '', act, phase: 'do' as const, tx: p.x, ty: p.y } : p.task;
  return tk && gar && tk.phase === 'do' ? { ...tk, phase: 'go' } : tk;
}
