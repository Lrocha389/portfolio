# Trilha original sintetizada: batida eletrônica 112 BPM em Lá menor + efeitos (whoosh, cliques, riser, impacto).
# uso: python3 trilha.py <saida_dir> <duracao_s> <cortes "t1,t2,..."> <cliques "a-b,c-d"> <riser_ini> <impacto_t>
import sys, wave
import numpy as np

out, dur = sys.argv[1], float(sys.argv[2])
cortes = [float(x) for x in sys.argv[3].split(',') if x]
cliques = [tuple(map(float, p.split('-'))) for p in sys.argv[4].split(',') if p]
riser_ini, impacto = float(sys.argv[5]), float(sys.argv[6])
SR = 44100
N = int(dur * SR)
rng = np.random.default_rng(7)
bpm = 112
beat = 60 / bpm
t_all = np.arange(N) / SR


def env(n, a=0.005, d=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)


def put(buf, sig, t0, g=1.0):
    i = int(t0 * SR)
    if i >= len(buf): return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i] * g


def lp(x, k):  # passa-baixa simples (média móvel exponencial)
    y = np.empty_like(x); acc = 0.0
    a = k
    for i in range(len(x)):
        acc += a * (x[i] - acc); y[i] = acc
    return y


def onepole(x, a):  # versão vetorizada aproximada por convolução
    n = int(min(4000, 5 / a))
    kern = a * (1 - a) ** np.arange(n)
    return np.convolve(x, kern)[: len(x)]


def kick():
    n = int(0.45 * SR); t = np.arange(n) / SR
    f = 48 + 110 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 7) * 0.95 + np.sin(ph * 2) * np.exp(-t * 30) * 0.15


def clap():
    n = int(0.25 * SR); t = np.arange(n) / SR
    no = rng.standard_normal(n)
    no = no - onepole(no, 0.25)  # passa-alta
    e = np.exp(-t * 18) + 0.6 * np.exp(-((t - 0.012) * 400) ** 2) + 0.5 * np.exp(-((t - 0.024) * 400) ** 2)
    return no * e * 0.35


def hat(op=False):
    n = int((0.18 if op else 0.05) * SR); t = np.arange(n) / SR
    no = rng.standard_normal(n); no = no - onepole(no, 0.6)
    return no * np.exp(-t * (14 if op else 70)) * 0.12


def saw(freq, n, det=0.0):
    t = np.arange(n) / SR
    s = 0
    for d in (-det, 0, det):
        ph = (t * freq * (1 + d)) % 1.0
        s = s + (2 * ph - 1)
    return s / 3


def nota(m):
    return 440 * 2 ** ((m - 69) / 12)


musica = np.zeros(N)
bat = np.zeros(N)
baixo = np.zeros(N)
pad = np.zeros(N)
arp = np.zeros(N)

# progressão Am - F - C - G (um compasso cada)
acordes = [(57, [69, 72, 76]), (53, [65, 69, 72]), (48, [64, 67, 72]), (55, [62, 67, 71])]
compasso = 4 * beat
inicio_bateria = 3.1   # entra junto com "Um enxame..."
breaks = [(riser_ini, impacto)]  # tira a bateria no riser
k, c, ho, hc = kick(), clap(), hat(True), hat(False)

nb = int(dur / beat) + 1
for b in range(nb):
    t0 = b * beat
    if any(a <= t0 < z for a, z in breaks): continue
    if t0 >= inicio_bateria:
        put(bat, k, t0, 1.0)
        if b % 2 == 1: put(bat, c, t0, 0.9)
        put(bat, hc, t0 + beat / 2, 1.0)
        put(bat, hc, t0 + beat / 4 * 3, 0.5)
        if b % 4 == 3: put(bat, ho, t0 + beat / 2, 0.8)
    # baixo em colcheias
    ac = acordes[int(t0 // compasso) % 4]
    if t0 >= inicio_bateria:
        for s in (0, 0.5):
            n = int(beat / 2 * SR * 0.9)
            sig = saw(nota(ac[0] - 12), n, 0.004) * env(n, 0.004, 0.12)
            put(baixo, sig, t0 + s * beat, 0.42)

# pad (o tempo todo, mais alto na abertura)
for ci in range(int(dur / compasso) + 1):
    t0 = ci * compasso
    ac = acordes[ci % 4]
    n = int((compasso + 0.4) * SR)
    t = np.arange(n) / SR
    s = sum(saw(nota(m), n, 0.006) for m in ac[1]) / 3
    e = np.minimum(1, t / 0.4) * np.clip((compasso + 0.4 - t) / 0.4, 0, 1)
    put(pad, s * e, t0, 0.22)
pad = onepole(pad, 0.06)

# arpejo pluck em semicolcheias a partir do "Eu sou o Leonardo"
for b in range(nb * 4):
    t0 = b * beat / 4
    if t0 < 11.2 or any(a <= t0 < z for a, z in breaks): continue
    ac = acordes[int(t0 // compasso) % 4][1]
    m = (ac + [a + 12 for a in ac])[[0, 1, 2, 3, 2, 1, 4, 5][b % 8]]
    n = int(0.22 * SR)
    sig = saw(nota(m), n) * env(n, 0.002, 0.07)
    put(arp, sig, t0, 0.16)
arp = onepole(arp, 0.35)

# efeitos
fx = np.zeros(N)
for tc in cortes:  # whoosh: ruído filtrado com varredura
    n = int(0.6 * SR); t = np.arange(n) / SR
    no = rng.standard_normal(n)
    e = np.sin(np.pi * np.clip(t / 0.6, 0, 1)) ** 2
    a = 0.02 + 0.25 * np.sin(np.pi * t / 0.6)
    y = np.empty(n); acc = 0.0
    for i in range(n):
        acc += a[i] * (no[i] - acc); y[i] = acc
    put(fx, y * e * 0.9, tc - 0.3)
for a, z in cliques:  # cliques de mouse e teclado
    tt = a
    while tt < z:
        n = int(0.03 * SR); t = np.arange(n) / SR
        no = rng.standard_normal(n); no = no - onepole(no, 0.5)
        put(fx, no * np.exp(-t * 180) * rng.uniform(0.3, 0.5), tt)
        tt += rng.uniform(0.06, 0.16)
# riser
n = int((impacto - riser_ini) * SR); t = np.arange(n) / SR
f = 200 + 1800 * (t / t[-1]) ** 2
r = (rng.standard_normal(n) * 0.5 + np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.3) * (t / t[-1]) ** 2
put(fx, onepole(r, 0.3) * 0.5, riser_ini)
# impacto (boom + estalo)
n = int(1.6 * SR); t = np.arange(n) / SR
boom = np.sin(2 * np.pi * np.cumsum(38 + 60 * np.exp(-t * 6)) / SR) * np.exp(-t * 2.2)
put(fx, boom * 0.9 + rng.standard_normal(n) * np.exp(-t * 25) * 0.3, impacto)

musica = bat * 0.9 + baixo + pad + arp
# fecha a música no fim
fade = np.ones(N); fl = int(1.2 * SR); fade[-fl:] = np.linspace(1, 0, fl)
musica *= fade


def grava(nome, x):
    x = x / max(1e-9, np.abs(x).max()) * 0.89
    st = np.stack([x, x], 1)
    with wave.open(f'{out}/{nome}.wav', 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype(np.int16).tobytes())


grava('musica', musica)
grava('efeitos', fx)
print('ok')
