g() { node grava.mjs "$@" > "log_$1.txt" 2>&1; }
U=up.railway.app
g cardapio https://cardapio-ar-production.$U/ 8 2 '[{"t":2.2,"rola":900,"dur":3}]' &
g estoque https://estoque-production-543bda86.$U/ 7 1.5 '[{"t":1.4,"rola":1000,"dur":3}]' &
g lupa https://lupa-production-1d2e9090.$U/ 10 1.5 '[{"t":0.8,"click":"Qual produto está parado?"}]' &
g atendente https://atendente-production-1c361fcb.$U/ 12 1 '[{"t":0.5,"click":"Ver demonstração"}]' &
wait
g delivery https://delivery-production-31d3f93c.$U/ 7 1.5 '[{"t":1.2,"rola":1200,"dur":3}]' &
g alvio https://alvio-production.$U/ 7 2 '[{"t":1.5,"rola":900,"dur":3}]' &
g argila https://argila-production.$U/ 5 1.5 '[{"t":0.8,"rola":600,"dur":2.5}]' &
g quadra https://imobiliaria-production-e75921bd.$U/ 6 2 '[{"t":1.0,"rola":700,"dur":3}]' &
wait
echo LOTE_FIM
