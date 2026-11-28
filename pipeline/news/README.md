# Formato notícia: "IA em 1 minuto" (teste de 28/11/2026)

Motion graphics em vez do mundo 3D: números grandes, gráficos, carimbos, ícones em SVG, a mesma voz (action `narration`),
as mesmas legendas palavra por palavra e a mesma mixagem/finalização. Tudo é função do tempo, então qualquer quadro pode
ser desenhado fora de ordem. Exemplo completo em `references/teste-ia-nvidia/` (a volta do chefe da Nvidia).

Numa cópia de `pipeline/` (como no PIPELINE.md):
1. Roteiro + narração + timing: PIPELINE.md §1–3 (gera `web/timing.js` e `work/phrases.json`).
2. `news/story.js`: uma cena por batida (`C(i)` = corte, `R(i, palavra)` = reação). Componentes em `news/lib.js`
   (Tag, Stamp, Big, Chart, Calendar, ícones). Mantenha a faixa y 1260–1440 livre para a legenda.
3. `node news/render.mjs timeline` → `work/timeline.json`; `node news/render.mjs stills out/stills "0,90,..."` e
   `python3 tools/contact_sheet.py out/stills /tmp/sheet.jpg` para olhar antes de renderizar.
4. `node news/render.mjs shots out/shots` (rode 2 vezes em paralelo; ~250 ms por quadro cada), depois
   `python3 tools/flicker.py work/timeline.json out/shots` (contadores trocando de dígito são alarme falso).
5. Som: `python3 audio/audio_news.py` e `python3 audio/mix.py work/voice.wav work/music.wav work/sfx.wav --out work/mix.wav`.
6. Legendas e final: `python3 captions.py work/phrases.json work/captions.ass` e
   `CAPTIONS=work/captions.ass bash finish.sh "<título>"` (tem que dar `RESULT: OK`).
