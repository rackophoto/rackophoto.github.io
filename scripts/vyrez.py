"""Výrez postavy pre recap roka, aby bol interpret pred veľkým nápisom.
Spúšťa ho scripts/uprac.mjs, len keď pribudla fotka so zapnutou voľbou „Postava pred nápisom“.
Výsledok (čiernobiela maska) sa uloží do content/masky/, takže sa pre každú fotku počíta raz.
Použitie: vyrez.py <fotka> <maska> [<fotka> <maska> ...]"""
import hashlib, os, subprocess, sys, urllib.request, venv
URL = 'https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2net_human_seg.onnx'
SHA = '01eb6a29a5c4d8edb30b56adad9bb3a2a0535338e480724a213e0acfd2d1c73c'
D = os.path.join('.cache', 'vyrez'); V = os.path.join(D, 'v'); M = os.path.join(D, 'model.onnx')
def odtlacok(f):
    h = hashlib.sha256()
    with open(f, 'rb') as s:
        for b in iter(lambda: s.read(1 << 20), b''): h.update(b)
    return h.hexdigest()
try:
    import numpy as np, onnxruntime as ort
    from PIL import Image, ImageOps
except ImportError:
    if os.environ.get('VYREZ'): raise
    venv.create(V, with_pip=True); py = os.path.join(V, 'bin', 'python')
    subprocess.check_call([py, '-m', 'pip', 'install', '-q', 'numpy', 'pillow', 'onnxruntime'])
    sys.exit(subprocess.call([py, *sys.argv], env={**os.environ, 'VYREZ': '1'}))
os.makedirs(D, exist_ok=True)
if not os.path.exists(M) or odtlacok(M) != SHA:
    urllib.request.urlretrieve(URL, M)
    if odtlacok(M) != SHA: os.remove(M); sys.exit('Model na výrezy sa stiahol poškodený')
s = ort.InferenceSession(M, providers=['CPUExecutionProvider'])
for f, ciel in zip(sys.argv[1::2], sys.argv[2::2]):
    im = ImageOps.exif_transpose(Image.open(f)).convert('RGB')
    a = np.asarray(im.resize((320, 320), Image.LANCZOS), np.float32); a = a / max(a.max(), 1e-6)
    a = ((a - (.485, .456, .406)) / (.229, .224, .225)).transpose(2, 0, 1)[None].astype(np.float32)
    p = s.run(None, {s.get_inputs()[0].name: a})[0][0, 0]; p = (p - p.min()) / max(p.max() - p.min(), 1e-6)
    im.thumbnail((1620, 1620)); os.makedirs(os.path.dirname(ciel), exist_ok=True)
    Image.fromarray((p * 255).astype('uint8')).resize(im.size, Image.LANCZOS).save(ciel, quality=88)
    print('Výrez postavy:', f)
