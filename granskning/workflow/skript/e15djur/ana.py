import json,sys,statistics as st
d=json.load(open(sys.argv[1])); F=d['frames']; S=d['statDiff']
print('dygn',d['dygn'],'bilder',len(F))
def ser(f,step=None):
  step=step or max(1,len(F)//10); return [f(F[i]) for i in range(0,len(F),step)]+[f(F[-1])]
print('folk',ser(lambda x:x['folk']))
print('harar synliga',ser(lambda x:x['vilda'].get('kanin',0)))
print('har n/n0 summa',ser(lambda x:(sum(g[0] for g in x['harGrupper']),sum(g[1] for g in x['harGrupper']))))
print('flockar',ser(lambda x:x['flockar']))
print('faglar',ser(lambda x:x['faglar']),'bjornar',ser(lambda x:x['bjornar']))
print('tama',ser(lambda x:{k:v['n'] for k,v in x['tama'].items()}))
print('tamK sista',F[-1]['tamK'], 'max person', max(sum(v['person'] for v in x['tamK'].values()) for x in F))
print('hagar',ser(lambda x:x['hagar']),'krubbor',ser(lambda x:x['krubbor']),'hons',ser(lambda x:x.get('hons')))
print('vargbilder',sum(1 for x in F if x['vargar']), 'max vargar', max((sum(v['n'] for v in x['vargar']) for x in F),default=0))
svalt=sum(1 for x in F for v in x['tama'].values() if v['svalt'])
print('bilder med svältande tamdjur',svalt)
fr=d['fiskRik']; 
if fr: fr=sorted(fr); print('fiskrik n',len(fr),'median',fr[len(fr)//2],'p10',fr[len(fr)//10],'p90',fr[9*len(fr)//10])
keys=['jaktForsok','jaktSoker','jaktLetar','jaktFangst','radjurFangst','vildsvinFangst','fagelFangst','fiskeForsok','fiskeNapp','fiskeByter','prod_fiske','prod_samla','boskapKopt','boskapFangad','klippt','mjolkat','vallat','hoFylld','angSlagen','vargflockar','vargTogTam','vargSmygerTam','vargStal','vargStalKg','vargSkydd','vargstrid','vargAnfall','vargjakt','bjornmote','bjornmoteAnfall','bjornstrid','bjornTogGris','bjornHundLarm','dodBjorn','dodVarg','hundSkallde','handlare','honsKopt','tamFryser','tamRymde','plojt']
print({k:S.get(k,0) for k in keys})
print('övriga djurnycklar',{k:v for k,v in S.items() if any(w in k for w in ['tam','fodd','slakt','lev','varg','bjorn','hund','krubb','hage','ho','djur','kop','handl','ull','dog','Dog','infek','bett'])})
T=d['timmar']; acts={}
for p,m in T.items():
  for a,h in m.items(): acts[a]=acts.get(a,0)+h
tot=sum(acts.values())
dj=['mata','mjolka','klippa','valla','avliva','slatter','hamla','skatta','jakt','fiske','samla']
print('tot h',round(tot), {a:round(acts.get(a,0),2) for a in dj})
herd=sorted(((sum(m.get(a,0) for a in ['mata','mjolka','klippa','valla','avliva','slatter']),p) for p,m in T.items()),reverse=True)[:3]
print('mest djurtid',herd,'skotsel max',max(d['skotsel'].values()) if d['skotsel'] else None)
