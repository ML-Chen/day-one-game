import json,urllib.request,os,sys,concurrent.futures as cf
os.chdir(os.path.dirname(os.path.abspath(__file__)));UA={"User-Agent":"city-prototype/0.1"}
def g(u):return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=90).read()
def one(n):
    m=json.loads(g(f"https://api.polyhaven.com/files/{n}"))['gltf']['1k']['gltf'];d=f'models/sh/{n}';os.makedirs(d,exist_ok=True)
    open(f'{d}/{n}.gltf','wb').write(g(m['url']));s=0
    for p,v in m['include'].items():
        if '..' in p or p.startswith('/'):continue
        f=f'{d}/{p}';os.makedirs(os.path.dirname(f),exist_ok=True);b=g(v['url']);s+=len(b);open(f,'wb').write(b)
    j=json.load(open(f'{d}/{n}.gltf'));tr=sum(j['accessors'][p['indices']]['count']//3 for me in j['meshes'] for p in me['primitives'] if 'indices' in p)
    bb=[(a.get('min'),a.get('max')) for a in j['accessors'] if a.get('type')=='VEC3' and 'min' in a]
    mn=[min(b[0][i] for b in bb) for i in range(3)];mx=[max(b[1][i] for b in bb) for i in range(3)]
    return n,tr,s//1024,[n.get('name') for n in j['nodes']][:8],[round(v,2) for v in mn+mx]
with cf.ThreadPoolExecutor(8) as ex:
    for f in [ex.submit(one,a) for a in sys.argv[1:]]:
        try:print(f.result(),flush=True)
        except Exception as e:print('ERR',e,flush=True)
