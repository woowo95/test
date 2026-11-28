# sammanställer zz_e15dod.ts-körningarna: döda per orsak, räknare och farliga arbetstimmar
import json, sys, glob, collections
filer = sorted(glob.glob(sys.argv[1] + '/*.json'))
orsak = collections.Counter(); tot = collections.Counter(); tim = collections.Counter(); ar = 0
for f in filer:
    try: d = json.load(open(f))
    except Exception: continue
    ar += d['dagar']
    o = collections.Counter(x['orsak'] for x in d['doda'] if not x['gast'])
    print(f"{d['src'].split('/')[-1]:18} {d['dagar']} dygn folk {d['pop0']}->{d['pop1']} (min {d['minPop']}, max {d['maxPop']}) döda {sum(o.values())}: {dict(o)}")
    print('   ', {k: v for k, v in d['diff'].items() if not k.startswith('dog ')})
    print('    farliga arbetstimmar', d['farligTim'])
    orsak.update(o); tot.update(d['diff']); tim.update(d['farligTim'])
print('\nTOTALT', ar, 'byår; döda', sum(orsak.values()))
for k, v in orsak.most_common(): print(f'  {v:3}  {k}')
print('räknare', {k: round(v, 1) for k, v in tot.items() if not k.startswith('dog ')})
print('farliga timmar', {k: round(v, 1) for k, v in tim.items()}, 'summa', round(sum(tim.values()), 1))
