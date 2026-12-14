# Quadros PNG (render 2×) → WebP 1600 × 901 com alfa + manifest.json (box por quadro e curva cum pelo ângulo).
#   python3 empacotar.py <pasta-dos-png> <saida>
import sys, json
from pathlib import Path
from PIL import Image
import numpy as np

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
meta = json.loads((src / 'meta.json').read_text())
W, H = 1600, 901
boxes, total = [], 0
for q in range(1, 122):
    im = Image.open(src / f'{q:04d}.png').convert('RGBA').resize((W, H), Image.LANCZOS)
    a = np.asarray(im.getchannel('A'))
    ys, xs = np.where(a > 128)
    boxes.append([round(xs.min() / W, 4), round((xs.max() + 1) / W, 4), round(ys.min() / H, 4), round((ys.max() + 1) / H, 4)])
    p = out / f'{q:04d}.webp'
    im.save(p, 'WEBP', quality=86, method=6, exact=False)
    total += p.stat().st_size
th = [meta[str(q)]['theta'] for q in range(1, 122)]
cum = [round((t - th[0]) / (th[-1] - th[0]), 5) for t in th]
man = dict(count=121, fps=24, width=W, height=H, ext='webp', bytes=total, alpha=True, box=boxes, cum=cum)
(out / 'manifest.json').write_text(json.dumps(man, separators=(',', ':')))
spots = {k: [[q, *meta[str(q)]['spots'][k]] for q in range(1, 122, 4)] + [[121, *meta['121']['spots'][k]]] for k in meta['1']['spots']}
(out.parent / 'spots.json').write_text(json.dumps(spots))
print('bytes', total, 'degrees', round(th[-1] - th[0], 2))
print('top min/max', min(b[2] for b in boxes), max(b[2] for b in boxes), 'bottom max', max(b[3] for b in boxes))
for q in (1, 30, 50, 72, 90, 117, 121): print(q, boxes[q - 1])
