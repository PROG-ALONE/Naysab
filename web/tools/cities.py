"""مدن كل دولة من GeoNames (CC BY 4.0): ملف لكل دولة في public/cities، يُجلب عند اختيارها. python tools/cities.py"""
import geonamescache,json,re,os,glob
O='public/cities'; os.makedirs(O,exist_ok=True); [os.remove(f) for f in glob.glob(O+'/*.json')]
OLD=json.loads(open('tools/cities-ar.json',encoding='utf8').read())  # أسماء راجعناها بأنفسنا
AR=re.compile(r'^[\u0621-\u063a\u0641-\u064a\u064b-\u0652 \-]+$'); by={}
for mn in (5000,):
    for c in geonamescache.GeonamesCache(min_city_population=mn).get_cities().values(): by.setdefault(c['countrycode'],[]).append(c)
for c in geonamescache.GeonamesCache(min_city_population=500).get_cities().values():
    if c['countrycode'] in ('IQ','SA','KW','BH','QA','AE','OM','YE','JO','PS','LB','SY') and not any(x['geonameid']==c['geonameid'] for x in by.get(c['countrycode'],[])): by.setdefault(c['countrycode'],[]).append(c)
n=ar=0
for k,cs in by.items():
    seen=set(); out=[]
    for c in sorted(cs,key=lambda c:-c['population']):
        xs=[a.strip() for a in c.get('alternatenames',[]) if AR.match(a.strip()) and 2<len(a.strip())<26]; old=OLD.get(c['name'])
        bad=lambda x:(bool(re.search('محافظ|بلدية|ولاية',x))*9+bool(x.startswith('مدينة'))*4+bool(x.startswith('آ'))*2+bool(x.endswith('ه'))*2,xs.index(x)); a=old or (min(xs,key=bad) if xs else '') ; key=(a or c['name'])
        if key in seen: continue
        seen.add(key); n+=1; ar+=bool(a); out.append([a,c['name'],round(c['latitude'],3),round(c['longitude'],3)])
    json.dump(out,open(f'{O}/{k}.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
json.dump(sorted(by),open('src/countries.json','w')); print(len(by),'دولة',n,'مدينة',ar,'باسم عربي')
