# Recorta e converte as fotos de banco do site (rodar da raiz do projeto, onde fica a pasta public/):
#   python3 fonte/fotos.py <pasta-com-os-originais>
# A pasta tem os JPG originais com o nome px-<id>.jpg (baixados do Pexels, links e autores em fonte/CREDITOS.md).
# Saída: public/img/*.webp no tamanho em que a página usa. Uma correção de cor leve e igual para todas
# (preto um pouco erguido, saturação contida) deixa as fotos de fontes diferentes com cara de um ensaio só.
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ORIG = Path(sys.argv[1])
OUT = Path.cwd() / 'public' / 'img'
OUT.mkdir(parents=True, exist_ok=True)

# nome: (id, recorte (x0, y0, x1, y1) em fração da foto, largura final, proporção final, ajuste)
FOTOS = {
    # três cards (5:7)
    'reservar':        (34229738, (0.00, 0.00, 1.00, 1.00), 1000, 0.72, dict(sat=0.92)),
    'vistoria':        (34226756, (0.30, 0.00, 0.95, 1.00), 1000, 0.72, dict(sat=0.9)),
    'revisao':         (18900460, (0.18, 0.00, 0.82, 1.00), 1000, 0.72, dict(sat=0.9, warm=0.02)),
    # reserva (card largo) e fecho
    'reserva':         (1188532,  (0.00, 0.08, 1.00, 0.92), 2400, 2.05, dict(sat=0.9, q=60)),
    'reserva-celular': (1188532,  (0.30, 0.00, 0.85, 1.00), 1080, 0.80, dict(sat=0.9, q=62)),
    'fecho':           (15256032, (0.00, 0.00, 1.00, 1.00), 2400, 1.40, dict(sat=0.95)),
    'fecho-celular':   (15256032, (0.24, 0.00, 0.62, 1.00), 1080, 0.50, dict(sat=0.95)),
    # frota (3:4)
    'frota-mini':          (38245846, (0.28, 0.00, 0.84, 1.00), 760, 0.75, dict(sat=0.9)),
    'frota-plataforma':    (26492573, (0.00, 0.00, 1.00, 1.00), 760, 0.75, dict(sat=0.9)),
    'frota-betoneira':     (2333694,  (0.34, 0.00, 0.94, 1.00), 760, 0.75, dict(sat=0.88)),
    'frota-gerador':       (18816918, (0.36, 0.00, 0.96, 1.00), 760, 0.75, dict(sat=0.88)),
    'frota-retro':         (5125782,  (0.18, 0.00, 0.76, 1.00), 760, 0.75, dict(sat=0.9)),
    'frota-escavadeira':   (36102634, (0.20, 0.00, 0.80, 1.00), 760, 0.75, dict(sat=0.9)),
    'frota-minicarregadeira': (15110000, (0.14, 0.00, 0.74, 1.00), 760, 0.75, dict(sat=0.9)),
    'frota-rolo':          (41349998, (0.26, 0.00, 0.86, 1.00), 760, 0.75, dict(sat=0.88)),
    'frota-trator':        (12495799, (0.28, 0.00, 0.82, 1.00), 760, 0.75, dict(sat=0.9)),
    'frota-pulverizador':  (12612073, (0.38, 0.00, 0.96, 1.00), 760, 0.75, dict(sat=0.9)),
    'frota-plantadeira':   (21711143, (0.22, 0.00, 0.80, 1.00), 760, 0.75, dict(sat=0.9)),
    'frota-forrageira':    (2252479,  (0.36, 0.00, 0.96, 1.00), 760, 0.75, dict(sat=0.9)),
}


def ajusta(arr, sat=1.0, warm=0.0, lift=0.018):
    # preto erguido de leve e saturação contida: o mesmo "papel" em todas
    arr = lift + arr * (1 - lift * 1.4)
    lum = (0.2126 * arr[..., 0] + 0.7152 * arr[..., 1] + 0.0722 * arr[..., 2])[..., None]
    arr = lum + (arr - lum) * sat
    if warm:
        arr[..., 0] += warm * 0.6
        arr[..., 2] -= warm * 0.6
    return np.clip(arr, 0, 1)


for nome, (pid, (x0, y0, x1, y1), largura, prop, aj) in FOTOS.items():
    aj = dict(aj); q = aj.pop('q', 80); liso = aj.pop('liso', 0)
    im = Image.open(ORIG / f'px-{pid}.jpg').convert('RGB')
    W, H = im.size
    caixa = [x0 * W, y0 * H, x1 * W, y1 * H]
    # ajusta a caixa à proporção final pelo centro, sem sair da foto
    cw, ch = caixa[2] - caixa[0], caixa[3] - caixa[1]
    cx, cy = (caixa[0] + caixa[2]) / 2, (caixa[1] + caixa[3]) / 2
    if cw / ch > prop:
        cw = ch * prop
    else:
        ch = cw / prop
    cx = min(max(cx, cw / 2), W - cw / 2)
    cy = min(max(cy, ch / 2), H - ch / 2)
    rec = im.crop((round(cx - cw / 2), round(cy - ch / 2), round(cx + cw / 2), round(cy + ch / 2)))
    alt = round(largura / prop)
    rec = rec.resize((largura, alt), Image.LANCZOS)
    rec = rec.filter(ImageFilter.GaussianBlur(liso)) if liso else rec.filter(ImageFilter.UnsharpMask(radius=0.8, percent=35, threshold=2))
    arr = ajusta(np.asarray(rec).astype(np.float32) / 255, **aj)
    destino = OUT / f'{nome}.webp'
    Image.fromarray((arr * 255).round().astype(np.uint8)).save(destino, 'WEBP', quality=q, method=6)
    print(f'{destino.name:24s} {largura}x{alt}  {destino.stat().st_size // 1024} KB  (de {W}x{H})')

# ---- sombra de folhas: a luz que atravessa a página (camada fixa, sem foto por baixo) ----
# da foto da parede: a densidade da sombra vira alfa. As sombras retas da janela (o fio vertical e a barra da
# direita) saem subtraindo o perfil de cada coluna medido onde não há folha.
im = Image.open(ORIG / 'px-5797992.jpg').convert('L')
W, H = im.size
rec = im.crop((0, round(H * 0.585), round(W * 0.53), round(H * 0.83)))  # o ramo de baixo, sem a haste reta
g = np.asarray(rec.filter(ImageFilter.GaussianBlur(3))).astype(np.float32) / 255
parede = np.percentile(g, 95)
dens = np.clip((parede - g) / parede, 0, 1)
fundo = np.where(dens < 0.22, dens, np.nan)
perfil = np.nan_to_num(np.nanmedian(fundo, axis=0), nan=0.0)
perfil = np.convolve(np.pad(perfil, 6, mode='edge'), np.ones(13) / 13, mode='valid')
dens = np.clip(dens - perfil[None, :] * 1.15, 0, 1)
a = np.clip((dens - 0.05) / (0.30 - 0.05), 0, 1)
a = a * a * (3 - 2 * a)
alfa = Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9))
alfa = alfa.resize((1500, round(1500 * rec.height / rec.width)), Image.LANCZOS)
alfa = alfa.transpose(Image.FLIP_LEFT_RIGHT)  # o ramo entra pela direita da tela
cor = Image.new('RGB', alfa.size, (26, 42, 28))
cor.putalpha(alfa)
cor.save(OUT / 'sombra-folhas.webp', 'WEBP', quality=82, alpha_quality=80, method=6)
print('sombra-folhas.webp', alfa.size, (OUT / 'sombra-folhas.webp').stat().st_size // 1024, 'KB')
