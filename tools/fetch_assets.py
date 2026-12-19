"""Download the free (CC0 / OFL) assets the stage needs: Poly Haven textures + HDRI skies and the Baloo 2 font.

    python tools/fetch_assets.py          # 1k textures (fast, enough for 1080x1920)
    python tools/fetch_assets.py 2k       # sharper close-ups, bigger download
"""
import json, os, sys, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = sys.argv[1] if len(sys.argv) > 1 else '1k'
UA = {'User-Agent': 'kisah-studio/1.0'}
TEX = ['asphalt_02', 'painted_plaster_wall', 'concrete_pavers', 'clay_roof_tiles_02', 'brown_planks_05', 'corrugated_iron_02',
       'concrete_wall_006', 'rough_wood', 'bark_brown_02', 'leafy_grass']
HDRI = ['kiara_7_late-afternoon', 'kloofendal_48d_partly_cloudy_puresky']
def get(url, dst):
    if os.path.exists(dst) and os.path.getsize(dst) > 0: return
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r, open(dst + '.part', 'wb') as f:
        while (b := r.read(1 << 20)): f.write(b)
    os.replace(dst + '.part', dst); print('  ', os.path.relpath(dst, ROOT))
files = lambda i: json.load(urllib.request.urlopen(urllib.request.Request(f'https://api.polyhaven.com/files/{i}', headers=UA)))
for t in TEX:
    d = files(t)
    for key, name in (('Diffuse', 'diff'), ('nor_gl', 'nor'), ('Rough', 'rough')):
        if key in d: get(d[key][RES]['jpg']['url'], f'{ROOT}/stage/assets/tex/{t}/{name}.jpg')
for h in HDRI:
    get(files(h)['hdri']['1k']['hdr']['url'], f'{ROOT}/stage/assets/{h}_1k.hdr')
get('https://github.com/google/fonts/raw/main/ofl/baloo2/Baloo2%5Bwght%5D.ttf', f'{ROOT}/stage/assets/fonts/Baloo2-ExtraBold.ttf')
print('assets ok')
