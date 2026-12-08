---
name: curiosidades-shorts
description: Cria e agenda os shorts animados do Curiosidades Assistidas (roteiro, voz ElevenLabs, vídeo 3D legendado, posts no Instagram e TikTok via Metricool). Use na rotina da madrugada ou em vídeo novo.
---

# Curiosidades Assistidas: criar e publicar shorts sem o dono fazer nada

O dono (Matheus) quer tudo automático: ele não faz nada e o computador dele pode estar desligado. Tudo acontece no
workspace na nuvem, no repositório do GitHub e no conector do Metricool. Fale com ele em português, curto e informal.

## Onde está cada coisa
- Repositório `matheusraffu/curiosidades-videos` (público). Anexe com `add_repo` (owner `matheusraffu`, repo
  `curiosidades-videos`, access `push`), rode o comando de clone que ele devolver e trabalhe no clone.
  - `pipeline/`: o estúdio (renderizador 3D toon, elenco e cartões, timing, legendas, música/efeitos, mixagem, QA).
    `pipeline/PIPELINE.md` é o passo a passo técnico. Siga-o.
  - `references/`: filmes prontos (roteiro, spans, world.js, story.js, audio.py, posições de legenda). Os mais novos
    (`taca-do-tri/`, `guerra-dos-mundos/`) já usam as regras de roteiro e o pipeline novos: comece por eles. `mona-lisa/`
    tem o cenário do Louvre (galeria, escada de serviço, quarto com baú) e o pedestal com vitrine; `eiffel/` tem Paris,
    o salão, a mesa e a cela; `149-a-0/` tem o estádio.
  - `narration/<slug>.txt` → a action `narration` grava `narration/<slug>.mp3` com a voz do canal ("Matheus",
    ElevenLabs, estabilidade 0.5, similaridade 0.75). Precisa do segredo `ELEVENLABS_API_KEY` no repositório; quando
    falha, ela grava o motivo em `narration/ERRORS.txt`.
  - `posts/<slug>.md`: textos dos posts. `topics.md`: temas já usados (nunca repetir).
  - Ramo `media`: só os vídeos e capas atuais, com force-push. O Metricool copia o arquivo quando o post é criado, então
    o ramo pode ser sobrescrito logo depois do agendamento.
- Metricool: blogId pelo `getBrandSettings` (8405159), Instagram @curiosidadesassistidas, TikTok @curiosidades.assi,
  fuso America/Sao_Paulo.

## Uma execução
Em cada passo abaixo, registre a etapa no Estúdio (seção "Estúdio ao vivo", mais abaixo): é por lá que o Matheus acompanha.

1. **Horários primeiro.** Para o dia que vai ser preenchido (a rotina da madrugada preenche o próprio dia), chame
   `getScheduledPosts` e `getBestTimeToPostByNetwork` para instagram e tiktok. Em cada rede, os horários do dia são as duas
   horas de maior volume, com pelo menos 3 h entre elas. No máximo 2 posts por dia em cada rede, contando os já
   agendados ou publicados nesse dia. Vídeos a fazer = horários que sobram (no máximo 2). Nenhum → pare.
   **Cota do Metricool** (plano grátis: só 20 posts *publicados* por mês, cada rede conta 1, zera no dia 1º). Chame também
   `getScheduledPosts` do dia 1º do mês até agora (ele traz os publicados, os pendentes e os com erro). Se um post deste
   mês deu ERROR com "You have reached your Metricool account limit" e nenhum post saiu (PUBLISHED) depois dele, a cota
   acabou: não produza nem agende nada (ia falhar e gastar uso à toa); registre `horarios` e `erro` no Estúdio, mande um
   aviso curto e pare. Volta sozinho no dia 1º do mês seguinte, ou antes se um post voltar a sair (sinal de plano pago).
   **Fila:** vídeos prontos que nunca foram ao ar (seção "Fila" da `pauta.md`, arquivos no ramo `fila`) ocupam os horários
   antes de qualquer vídeo novo: agende direto, sem produzir (as regras de duplicidade estão na própria seção).
2. **Orçamento.** Nunca estoure o limite de uso: reaproveite cenários, personagens e cartões das referências; 25 a 35
   planos por filme; só renderize de novo os planos que mudaram; se estiver ficando longo, termine e publique 1 vídeo
   bem feito e explique.
3. **Tema.** Primeiro, a `pauta.md` (raiz do repositório): use o primeiro item livre cuja janela de data inclua o dia
   preenchido, confira os fatos e, depois de agendar, marque `feito: AAAA-MM-DD` nele. Pauta vazia → escolha você.
   Histórias reais, surpreendentes e visuais, com uma virada (golpes, história, recordes, leis estranhas,
   animais, esquisitices do esporte), de preferência ligadas a quem assiste (o Brasil, algo que a pessoa acha que sabe,
   algo que podia acontecer com ela). Estilo das referências: personagens cartoon cabeça-de-feijão num mundo 3D colorido,
   narração animada, legenda palavra por palavra. Fora do `topics.md`. Nada de pessoas reais vivas como personagens nem
   logos de marcas. Confira cada fato em 2+ fontes confiáveis; na dúvida, corte.
4. **Roteiro** (PT-BR, 160 a 185 palavras ≈ 60 a 68 s), feito para prender quem assiste até o fim:
   - Gancho (0 a 2 s): "Espera." sussurrado + a afirmação chocante em até 8 palavras, de preferência falando com a pessoa
     ("Você caiu numa fake news de 1938.") ou com algo que ela conhece ("A taça do tri do Brasil foi ROUBADA.").
   - Até os 5 s, abra um loop: avise que vem coisa mais absurda ("E não foi a primeira vez que ela sumiu.").
   - Coloque a pessoa dentro da história 1 ou 2 vezes: "Imagina você...", "adivinha quem...", "você teria...".
   - Re-gancho a cada 10 a 15 s ("Só que tem um detalhe.", "Mas espera, piora."), uma virada clara, um final de efeito
     que responde o gancho.
   - Última linha: uma pergunta direta para comentar ("E você: acha que a taça ainda existe? Comenta aí."), que de
     preferência volte ao começo (o vídeo vira loop).
   - Frases curtas, uma batida por linha, CAPS nas palavras fortes. Versão com tags para o ElevenLabs + versão simples.
5. **Narração** pela action do GitHub (PIPELINE.md §2). Faltou o segredo ou acabou a cota → pare esse vídeo e avise.
6. **Imagem** (§3–5): timing com spans, cenários/elenco/cartões, story.js. O primeiro segundo tem que prender (close
   expressivo ou um visual forte já em movimento no quadro 0, uma batida grande até ~1,7 s). Personagens e câmera já se
   mexem sozinhos (balanço, respiração, "boing" em cada reação, câmera na mão, push-in depois de cada corte, dissolve de
   3 quadros entre lugares). Antes do render: `node tools/framecheck.mjs` (1 min, sem render) acusa rosto cortado na
   borda, cartão em cima de rosto e legenda em cima de rosto; depois olhe a prancha de stills e corrija. Ele não vê
   carimbos e títulos: confira na prancha que estão inteiros no quadro e NA FRENTE do que rotulam (tamanho e distância:
   PIPELINE.md §4). Depois do render, `python3 tools/flicker.py` tem que dar 0 falhas de um quadro só; se acusar,
   corrija e renderize de novo só aquele plano.
7. **Som** (§6): trilha estilo caper e efeitos nos cues. O `mix.py` deixa a voz sempre por cima (música ~20 LU abaixo
   sob as palavras, com ducking; efeitos ~10 LU abaixo). No relatório dele, "music under the words" tem que ficar em
   -18 LU ou menos. Nunca mexa na voz.
8. **Legendas, finalização, QA** (§7): parta das alturas que o framecheck sugere (`work/caption_pos_suggest.json`) e
   confira cada legenda contra a imagem com `tools/capsheet.py` (nunca em cima de rosto, crachá, texto de documento
   ou do balão final "comenta aí"); `finish.sh` tem que
   imprimir `RESULT: OK`. Cópia para redes com menos de 100 MB e a capa (§8: `tools/cover.mjs` + `tools/cover_title.py`).
9. **Publicar** (§9): suba vídeos e capas no `media`; depois, por vídeo, dois `createScheduledPost` (um por rede, cada um
   no horário daquela rede):
   - Instagram: `instagramData {type: "REEL", showReelOnFeed: true, isAiGenerated: true}`, `videoThumbnailUrl` = capa,
     legenda com quebras de linha.
   - TikTok: `tiktokData {title (obrigatório, até 90 caracteres), privacyOption: "PUBLIC_TO_EVERYONE", isAigc: true}`,
     texto em uma linha só (o TikTok perde as quebras), sem `videoThumbnailUrl`.
   - `autoPublish: true`, `draft: false`. O dono pediu para agendar sem perguntar a cada vez; ele pode cancelar no
     Metricool antes de sair. Nunca edite nem apague posts já publicados.
10. **Fechamento.** Escreva `posts/<slug>.md`, adicione os temas ao `topics.md`, faça commit no `main`. Mande um resumo
    curto (`SendUserMessage`): títulos, horários em cada rede e qualquer problema. Não mande os vídeos, a menos que ele
    peça.

## Estúdio ao vivo (o Matheus acompanha por aqui)
A página **Estúdio Curiosidades** (https://claude.ai/artifact/4TtabuzaSX63z3drfBkLss) mostra o prédio do estúdio com uma
sala por etapa e o acervo no porão; os personagens acordam e trabalham conforme o diário que a rotina escreve. Custa pouco:
uma chamada curta por etapa.
- Carregue a ferramenta uma vez: ToolSearch `select:ArtifactData`.
- A cada etapa, **crie um documento novo** (nunca atualize nem apague os antigos): `ArtifactData` com action `set`, url
  acima, collection `eventos`, doc_id `AAAAMMDDTHHMMSS-<etapa>` (hora de Brasília) e data
  `{"t": "<saída de TZ=America/Sao_Paulo date -Iseconds>", "rodada": "<AAAA-MM-DD do dia preenchido>", "etapa": "<chave>",
  "texto": "<frase curta em minúsculas: o que está acontecendo>", "video": 1, "videos": 2, "tema": "<título curto>"}`.
- Chaves de `etapa`, na ordem (cada uma acende uma sala): `horarios` (conferindo os horários), `tema` (tema e checagem
  dos fatos), `roteiro`, `narracao`, `cenas` (timing, cenários, framecheck, stills), `render`, `som`, `legendas`
  (legendas, finish, QA, capa), `publicacao` (ramo media + Metricool), `fim` (rodada encerrada: todo mundo comemora) e
  `erro` (parou por um problema; o `texto` diz qual, por exemplo "a narração falhou: falta o segredo ELEVENLABS_API_KEY").
- Extras: em `horarios` e em `fim`, mande também `"agenda": [{"rede": "instagram" ou "tiktok", "hora": "HH:MM",
  "tema": "...", "status": "agendado" ou "livre"}]` com os posts do dia (os que já existiam e os novos); em `narracao`,
  `"fala"` com o gancho ("Espera."); no `render`, `"progresso"` (0 a 1) quando conferir a contagem de quadros (no máximo
  um documento a cada ~10 min).
- Dia cheio (nenhum vídeo a fazer): `horarios` e depois `fim` com `"videos": 0` e a agenda do dia.
- Quando um vídeo for agendado nas duas redes, crie também `acervo/<slug>` (collection `acervo`, doc_id = slug):
  `{"slug": "<slug>", "tema": "<título>", "rotulo": "<até 14 letras, vai na lombada da fita>", "data": "AAAA-MM-DD",
  "instagram": "HH:MM", "tiktok": "HH:MM"}`. É isso que soma a contagem de vídeos no acervo.
- Se uma escrita no Estúdio falhar, siga em frente: ele é só para ver e nunca trava a produção.

## Estilo do texto do post
Informal e em minúsculas, como uma pessoa escreveria: o gancho, uma linha de contexto, uma pergunta para quem assiste,
5 hashtags (`#curiosidades` + 4 do tema). TikTok: a mesma ideia em uma linha, mais um título curto.

## Quando faltar algo
- `add_repo` recusou ou não tem acesso de push → avise; sem o repositório nada é publicado.
- Metricool recusou o link da mídia → avise com o texto do erro; não tente outros serviços com os arquivos dele.
- Post em ERROR com "You have reached your Metricool account limit" → é a cota do plano grátis (passo 1). Em dezembro/2026 os 20
  posts saíram de 01 a 05/12 e os do vira-lata (06/12) falharam. O vídeo que não saiu vai para a Fila da `pauta.md` (e o
  arquivo para o ramo `fila`); não reenvie nem apague os posts com erro no Metricool.
- A narração falhou → leia `narration/ERRORS.txt`, avise e pare esse vídeo.
