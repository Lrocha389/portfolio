# Fotos da fita (Pexels, licença livre): recorte 5:7, correção de cor leve e WebP.
#   python3 fonte/fotos.py <pasta-com-os-originais px-<id>.jpg>   (rodar da raiz da demo)
import sys
from pathlib import Path
import numpy as np
from PIL import Image

ORIG = Path(sys.argv[1])
OUT = Path.cwd() / 'public' / 'img'
OUT.mkdir(parents=True, exist_ok=True)
# nome: (id, centro x do recorte em fração da largura)
FOTOS = {
    'detalhe-esteira': (1139553, 0.56),
    'detalhe-solda': (41058214, 0.45),
    'detalhe-radiador': (7541358, 0.48),
    'detalhe-eletrica': (35290678, 0.55),
}
W, H = 900, 1260
for nome, (pid, cx) in FOTOS.items():
    im = Image.open(ORIG / f'px-{pid}.jpg').convert('RGB')
    w, h = im.size
    cw = min(w, h * W / H); ch = cw * H / W
    x0 = min(max(0, cx * w - cw / 2), w - cw); y0 = (h - ch) / 2
    im = im.crop((round(x0), round(y0), round(x0 + cw), round(y0 + ch))).resize((W, H), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255
    lum = (0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2])[..., None]
    a = lum + (a - lum) * 0.85          # saturação contida
    a = np.clip((a - 0.02) * 1.04, 0, 1) ** 1.08  # preto mais fundo, combina com a página
    Image.fromarray((a * 255).astype(np.uint8)).save(OUT / f'{nome}.webp', 'WEBP', quality=80, method=6)
    print(nome, (OUT / f'{nome}.webp').stat().st_size)
