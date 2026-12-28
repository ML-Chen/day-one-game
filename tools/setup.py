"""Gets everything that is too big for the repository. Run from the repository root:  python3 tools/setup.py
Textures, skies and furniture come from Poly Haven (CC0, public domain). City files are unpacked. Painted skies are baked."""
import concurrent.futures as cf, gzip, json, os, shutil, subprocess, sys, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(os.path.join(ROOT, 'game'))
UA = {'User-Agent': 'city-prototype/0.1'}
def get(url):
    for k in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90).read()
        except Exception as e: err = e
    raise err
def save(path, url):
    if os.path.exists(path): return
    os.makedirs(os.path.dirname(path), exist_ok=True); open(path, 'wb').write(get(url))
def files(name): return json.loads(get(f'https://api.polyhaven.com/files/{name}'))
def texture(n):
    m = files(n)
    for key, s in (('Diffuse', 'diff'), ('nor_gl', 'nor'), ('arm', 'arm')): save(f'tex/{n}_{s}.jpg', m[key]['2k']['jpg']['url'])
def sky(n): save(f'hdr/{n}.hdr', files(n)['hdri']['2k']['hdr']['url'])
def model(d, n):
    m = files(n)['gltf']['1k']['gltf']; save(f'models/{d}/{n}/{n}.gltf', m['url'])
    for p, v in m['include'].items():
        if '..' not in p and not p.startswith('/'): save(f'models/{d}/{n}/{p}', v['url'])
A = json.load(open(os.path.join(ROOT, 'tools/polyhaven.json')))
with cf.ThreadPoolExecutor(8) as ex:
    jobs = [ex.submit(texture, n) for n in A['textures']] + [ex.submit(sky, n) for n in A['skies']] + [ex.submit(model, d, n) for d, l in A['models'].items() for n in l]
    for j in jobs:
        try: j.result()
        except Exception as e: print('could not get a file:', e)
save('tex/waternormals.jpg', 'https://raw.githubusercontent.com/mrdoob/three.js/r180/examples/textures/waternormals.jpg')
for f in ('city.bin', 'ground.bin'):
    with gzip.open(f'data/{f}.gz') as a, open(f'data/{f}', 'wb') as b: shutil.copyfileobj(a, b)
bake = [sys.executable, os.path.join(ROOT, 'tools/skybake.py')]
subprocess.run(bake + 'dawn day gold dusk night'.split(), cwd=ROOT)
for w in ('open gold -10 48 -1 44 3200 8', 'roof gold -11 48 -1 44 2800 15', 'pigeon day 74 48 -1 44 2800 6', 'bagel dawn 169 48 -1 44 2800 12', 'wed gold 26 48 -1 44 2800 23'): subprocess.run(bake + ['win'] + w.split(), cwd=ROOT)
