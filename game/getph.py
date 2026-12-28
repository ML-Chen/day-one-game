# usage: python3 getph.py hdr:<name>:<res> tex:<name>:<res> ...   downloads CC0 assets from Poly Haven into hdr/ and tex/
import sys,json,urllib.request,concurrent.futures as cf,os
os.chdir(os.path.dirname(os.path.abspath(__file__)));UA={"User-Agent":"city-prototype/0.1"}
def g(u):
    for k in range(4):
        try:return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=90).read()
        except Exception as e:err=e
    raise err
def one(a):
    k,n,r=a.split(':');m=json.loads(g(f"https://api.polyhaven.com/files/{n}"))
    if k=='hdr':open(f'hdr/{n}.hdr','wb').write(g(m['hdri'][r]['hdr']['url']))
    else:
        for key,s in (('Diffuse','diff'),('nor_gl','nor'),('arm','arm')):
            open(f'tex/{n}_{s}.jpg','wb').write(g(m[key][r]['jpg']['url']))
    return a
with cf.ThreadPoolExecutor(8) as ex:
    for f in [ex.submit(one,a) for a in sys.argv[1:]]:
        try:print('ok',f.result(),flush=True)
        except Exception as e:print('ERR',e,flush=True)
