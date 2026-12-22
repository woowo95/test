// Björns valda ritningar som data (steg 16.3.409): kör bildstilens skript utan webbläsare och plockar fram den valda versionen av
// varje rad i BESLUT (svar/zzz-spelet.js). Testet valdabilder jämför dem med spelets bilder. Kör `node bildstil/valda.cjs <kort …>`
// för att skriva ut raden och ritningarna för ett eller flera kort, när de ska byggas in.
// En ritning är ett rutnät av färger: { namn, w, h, px }, px rad för rad med '#rrggbb' eller '' där inget är ritat.
const { execFileSync } = require('node:child_process'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), vm = require('node:vm');

// sidans skript i en värld där dokumentet svarar på allt med sig självt: ritfunktionerna rör bara sina egna rutnät
function sidan() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'valda-')), ut = path.join(dir, 'b.html');
  let html;
  try { execFileSync(process.execPath, [path.join(__dirname, 'bygg.cjs')], { env: { ...process.env, BILDSTIL_UT: ut }, stdio: 'pipe' }); html = fs.readFileSync(ut, 'utf8'); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  const tom = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : tom, apply: () => tom, construct: () => tom, set: () => true, has: () => true });
  const v = { document: tom, localStorage: tom, performance, location: { hash: '' }, navigator: {}, setTimeout: () => 0, setInterval: () => 0, clearTimeout: () => 0, clearInterval: () => 0, requestAnimationFrame: () => 0, addEventListener: () => 0, matchMedia: () => tom, getComputedStyle: () => tom };
  for (const k of ['Image', 'Blob', 'URL', 'IntersectionObserver', 'ResizeObserver', 'MutationObserver', 'OffscreenCanvas', 'ImageData']) v[k] = tom;
  v.window = v.self = v; vm.createContext(v);
  for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(m[1], v);
  return v;
}

function valda() {
  const v = sidan();
  // texten ut ur skriptens värld och tillbaka, så att testet får vanliga objekt
  return JSON.parse(vm.runInContext(`JSON.stringify((() => {
    const hex = i => PAL.cols[i]?.hex ?? '', kort = id => VAL.find(s => s.id === id), okanda = new Set();
    const rader = (namn, r) => { const w = Math.max(...r.map(x => x.length)); // tecknen i PORTRATT.tecken, som bilderna i bilder/ och forslag/
      return { namn, w, h: r.length, px: r.flatMap(x => [...x.padEnd(w, '.')].map(c => { if (c === '.') return ''; const t = PORTRATT.tecken[c]; if (!t) { okanda.add(namn + ':' + c); return '?'; } return hex(PAL.i(t.slice(0, -1), +t.slice(-1))); })) }; };
    const scen = (namn, s) => Array.from({ length: s.rutor || 1 }, (_, n) => { const B = Bild(s.w, s.h, PAL); s.rita(B, PAL, n); return { namn, w: s.w, h: s.h, scen: true, px: [...B.px].map(i => i < 0 ? '' : hex(i)) }; });
    // version nr av kortet: ritningarna i forslag/, API:ts bild i bilder/ eller det som kortets rita-funktion ritar
    const version = (id, nr) => {
      const f = FORSLAG[id]?.versioner[nr - 1], b = id.startsWith('bild_') ? BILDFILER[id.slice(5)] : undefined;
      if (f) return (f.bilder ?? []).filter(x => x.rader?.length).map(x => rader(x.namn, x.rader));
      if (b) return [rader(id, (b.versioner?.[nr - 1] ?? b).rader)];
      const s = kort(id)?.versioner[nr - 1]; return s?.rita ? scen(id, s) : [];
    };
    // det som bärs: lagren på figuren åt varje håll, och hela kortet när det ritas av en funktion
    const buret = (id, nr) => { const f = FORSLAG[id]?.versioner[nr - 1];
      if (!f) { const s = kort(id)?.versioner[nr - 1]; return s?.rita ? scen(id, s) : []; }
      return ['fram', 'sida', 'bak', 'portratt'].flatMap(h => f[h] ? ['framfor', 'bakom'].flatMap(l => f[h][l]?.some(r => /[^.]/.test(r)) ? [rader(h + ' ' + l, f[h][l])] : []) : []); };
    const ritning = id => !!(FORSLAG[id] || kort(id) || (id.startsWith('bild_') && BILDFILER[id.slice(5)]));
    return {
      rader: Object.entries(BESLUT).map(([id, b]) => { const { val, spel, ej, del, bars, utan, vantar } = b;
        const nr = [...new Set([val, ...Object.values(spel ?? {}).map(x => Array.isArray(x) ? x[0] : x).filter(x => typeof x === 'number')])];
        return { id, val, spel, ej, del, bars, utan, vantar, versioner: Object.fromEntries(nr.map(n => [n, version(id, n)])), buret: bars ? buret(id, val) : [] }; }),
      // korten Björn svarat på med något annat än nej (ja, ett nummer eller bara en kommentar, ”använd min version”) vars ritning finns kvar
      svar: Object.entries(FORRA).filter(([id, f]) => f.svar !== 'nej' && (f.svar || f.kommentar?.trim()) && ritning(id)).map(([id]) => id),
      delar: Object.fromEntries(Object.entries(DELAR).map(([id, d]) => [id, Object.entries(d.bilder ?? {}).map(([n, x]) => rader(n, x.rader))])),
      okanda: [...okanda],
    };
  })())`, v));
}
module.exports = { valda };

if (require.main === module) {
  const ids = process.argv.slice(2), t = valda().rader.filter(r => ids.includes(r.id));
  for (const r of t) {
    console.log(`${r.id} val ${r.val} spel ${JSON.stringify(r.spel ?? {})}${r.utan ? ' utan: ' + r.utan : ''}`);
    for (const b of [...Object.values(r.versioner).flat(), ...r.buret]) {
      const farger = [...new Set(b.px)].filter(Boolean), T = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
      console.log(`${b.namn} ${b.w} × ${b.h}`, JSON.stringify(Object.fromEntries(farger.map((f, i) => [T[i], f]))));
      for (let y = 0; y < b.h; y++) console.log(b.px.slice(y * b.w, (y + 1) * b.w).map(f => f ? T[farger.indexOf(f)] : '.').join(''));
    }
  }
}
