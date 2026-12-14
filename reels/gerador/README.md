# Gerador do Reels do portfólio

Refaz `reels/reels-portfolio.mp4` (36,6 s, 1080×1920, 30 fps) e `reels/capa-reels.jpg` do zero.

```bash
bash reels/gerador/gerar.sh
```

Rode da raiz do projeto, depois de `npm ci`. Precisa de ffmpeg, python3 com numpy, Playwright com Chromium e acesso à API do ElevenLabs. Os quadros ocupam alguns GB na pasta de trabalho (`TRABALHO`, padrão `/tmp/reels-trabalho`). Leva uns 15 a 20 minutos.

| arquivo | o que faz |
|---|---|
| `capture.mjs` | grava o site quadro a quadro com o relógio da página controlado (sem engasgos) |
| `tts.py` + `roteiro.txt` | narração no ElevenLabs (voz Liam, `eleven_v3`) com o tempo de cada letra |
| `trilha.py` | trilha e efeitos sintetizados (a chave do ElevenLabs não tem permissão para música e efeitos) |
| `comp/index.html` | o compositor: cada cena, legendas palavra por palavra, cartões e final; `render(t)` desenha um quadro |
| `render.mjs` | tira os quadros do compositor |
| `tour.json`, `sc_*.json` | ações durante a gravação (abrir o tour, rolar até a seção) |

Para mudar o texto, edite `roteiro.txt`. Se a duração da fala mudar, ajuste os tempos das cenas em `comp/index.html`, o array `TAM` (palavras por legenda) e os tempos passados a `trilha.py` em `gerar.sh`.

`capture.mjs` e `render.mjs` importam o Playwright de `/opt/node-tools/node_modules/playwright`; em outra máquina, troque esse caminho por `playwright`.
