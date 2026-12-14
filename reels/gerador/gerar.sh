#!/usr/bin/env bash
# Gera o Reels do portfólio do zero. Rode da raiz do projeto: bash reels/gerador/gerar.sh
# Precisa de: npm ci feito, ffmpeg, python3 com numpy, Playwright com Chromium e acesso à API do ElevenLabs
# (a chave vai no cabeçalho xi-api-key; troque "dummy" em tts.py pela sua se o proxy não injetar).
set -euo pipefail
RAIZ=$(pwd)
G="$RAIZ/reels/gerador"
W="${TRABALHO:-/tmp/reels-trabalho}"   # pasta de trabalho (quadros ocupam alguns GB)
mkdir -p "$W/audio" "$W/comp/fonts" "$W/comp/img"
cp "$G"/*.mjs "$G"/*.py "$G"/*.json "$G"/roteiro.txt "$W"/
cp "$G/comp/index.html" "$W/comp/"
cp node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2 \
   node_modules/@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2 \
   node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2 "$W/comp/fonts/"
cp public/img/proj-barbergest.webp public/img/proj-gorillaz.webp public/img/comp-barbergest-*.webp public/favicon.svg "$W/comp/img/"

# 1. servidores: o site (5300) e a pasta de trabalho para o compositor (5400)
npm run dev >/dev/null 2>&1 & DEV=$!
(cd "$W" && python3 -m http.server 5400 --bind 127.0.0.1 >/dev/null 2>&1) & SRV=$!
trap 'kill $DEV $SRV 2>/dev/null' EXIT
until curl -s -o /dev/null localhost:5300; do sleep 1; done
cd "$W"

# 2. gravações do site, quadro a quadro (relógio da página controlado)
node capture.mjs mob 405 720 2.6667 10 "" tour.json        # celular: abertura e hero
node capture.mjs desk 1456 840 2 17 "" tour.json           # desktop: hero e grade de projetos
node capture.mjs d_sobre 1456 840 2 6 "" sc_sobre.json     # desktop: Sobre
node capture.mjs d_contato 1456 840 2 16 "" sc_contato.json # desktop: Contato (fundo do final)

# 3. narração (voz Liam, eleven_v3) e tempos de cada palavra para as legendas
python3 -I tts.py TX3LPaxmHKxFdv7VOQHJ eleven_v3 audio/voz_liam
python3 - <<'E'
import json, re
a = json.load(open('audio/voz_liam.json'))
ch, st, en = a['characters'], a['character_start_times_seconds'], a['character_end_times_seconds']
txt = ''.join(ch); words = []
for m in re.finditer(r'\[[^\]]*\]|\S+', txt):
    if m.group().startswith('['): continue
    words.append({'w': m.group(), 's': round(st[m.start()] + 0.2, 3), 'e': round(en[m.end() - 1] + 0.2, 3)})
json.dump(words, open('comp/words.json', 'w'), ensure_ascii=False)
E

# 4. trilha e efeitos (cortes, cliques, riser e impacto no tempo da edição)
python3 -I trilha.py audio 36.6 "7.0,11.3,14.3,17.6,22.7,28.05" \
  "2.4-6.0,17.6-17.75,18.8-18.95,20.2-20.35,21.18-21.33,34.0-34.6" 30.5 32.1

# 5. mixagem: música abaixa sob a voz, -14 LUFS
ffmpeg -v error -y -i audio/voz_liam.mp3 -i audio/musica.wav -i audio/efeitos.wav -filter_complex \
"[0]aresample=48000,aformat=channel_layouts=stereo,adelay=200|200,apad,atrim=0:36.6,highpass=f=70,acompressor=threshold=0.1:ratio=3:attack=5:release=120,asplit=2[v][vk];\
[1]aresample=48000,volume=0.30[m];[m][vk]sidechaincompress=threshold=0.02:ratio=8:attack=15:release=350[md];\
[2]aresample=48000,volume=0.55[fx];[v][md][fx]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,atrim=0:36.6" \
-ar 48000 audio/mix.wav

# 6. compositor quadro a quadro e o MP4 final
rm -rf final_q
node render.mjs final_q 0 18.3 & node render.mjs final_q 18.3 36.6 & wait
ffmpeg -v error -y -framerate 30 -start_number 0 -i final_q/r%05d.jpg -i audio/mix.wav -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 17 -profile:v high -pix_fmt yuv420p -r 30 -g 60 \
  -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$RAIZ/reels/reels-portfolio.mp4"
cp final_q/r00180.jpg "$RAIZ/reels/capa-reels.jpg"
echo "pronto: reels/reels-portfolio.mp4"
