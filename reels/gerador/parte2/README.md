# Parte 2: os projetos

Vídeo `reels/reels-portfolio-parte2.mp4` (59,6 s). Os arquivos seguem o mesmo esquema da parte 1 (veja `../README.md`), com estas diferenças:

- `grava.mjs`: grava as demos no ar (Railway) na tela de celular, com ações roteirizadas: `click`, `rola`, `digita`, `tecla`, `js`.
- `lote.sh`: as 8 gravações, com as ações de cada demo. A Lupa foi regravada com `[{"t":0.6,"click":"Qual produto está parado?"},{"t":1.6,"rola":3000,"dur":1.6}]`, 9 s, pulando 1,5 s.
- `roteiro2.txt` + `tts.py voz-id eleven_v3 voz2 roteiro2.txt`: a narração. As pausas acima de 0,4 s foram encurtadas para 0,4 s e os tempos das palavras foram reajustados (`comp2/words.json`).
- `trilha2.py`: a trilha, rodada com `audio 59.6 "4.35,10.8,17.6,20.9,26.45,30.85,34.75,39.65,44.25,48.65,51.0" "35.0-35.15,40.0-43.0" 52.4 53.95`.
- `comp2/index.html`: o compositor. A lista `P` tem o trecho e a velocidade de cada demo. O fundo da abertura (`fundo_intro`) são os quadros 900 a 1100 da gravação `mob` da parte 1.

O ambiente precisa liberar os 8 domínios `*.up.railway.app` das demos.
