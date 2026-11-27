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
  - `references/eiffel/` (o mais recente e limpo) e `references/149-a-0/`: filmes prontos (roteiro, spans, world.js,
    story.js, audio.py, posições de legenda). Copie os padrões.
  - `narration/<slug>.txt` → a action `narration` grava `narration/<slug>.mp3` com a voz do canal ("Matheus",
    ElevenLabs, estabilidade 0.5, similaridade 0.75). Precisa do segredo `ELEVENLABS_API_KEY` no repositório; quando
    falha, ela grava o motivo em `narration/ERRORS.txt`.
  - `posts/<slug>.md`: textos dos posts. `topics.md`: temas já usados (nunca repetir).
  - Ramo `media`: só os vídeos e capas atuais, com force-push. O Metricool copia o arquivo quando o post é criado, então
    o ramo pode ser sobrescrito logo depois do agendamento.
- Metricool: blogId pelo `getBrandSettings` (8405159), Instagram @curiosidadesassistidas, TikTok @curiosidades.assi,
  fuso America/Sao_Paulo.

## Uma execução
1. **Horários primeiro.** Para o dia que vai ser preenchido (a rotina da madrugada preenche o próprio dia), chame
   `getScheduledPosts` e `getBestTimeToPostByNetwork` para instagram e tiktok. Em cada rede, os horários do dia são as duas
   horas de maior volume, com pelo menos 3 h entre elas. No máximo 2 posts por dia em cada rede, contando os já
   agendados ou publicados nesse dia. Vídeos a fazer = horários que sobram (no máximo 2). Nenhum → pare.
2. **Orçamento.** Nunca estoure o limite de uso: reaproveite cenários, personagens e cartões das referências; 25 a 35
   planos por filme; só renderize de novo os planos que mudaram; se estiver ficando longo, termine e publique 1 vídeo
   bem feito e explique.
3. **Tema.** Histórias reais, surpreendentes e visuais, com uma virada (golpes, história, recordes, leis estranhas,
   animais, esquisitices do esporte), no estilo das referências do canal: personagens cartoon cabeça-de-feijão num
   mundo 3D colorido, narração animada, legenda palavra por palavra. Fora do `topics.md`. Nada de pessoas reais vivas
   como personagens nem logos de marcas. Confira cada fato em 2+ fontes confiáveis; na dúvida, corte.
4. **Roteiro** (PT-BR, 160 a 185 palavras ≈ 60 a 68 s). A primeira frase é o gancho: "Espera." sussurrado + a
   afirmação chocante em até 8 palavras. Frases curtas, uma virada, um final de efeito. Versão com tags para o
   ElevenLabs + versão simples com uma batida por linha.
5. **Narração** pela action do GitHub (PIPELINE.md §2). Faltou o segredo ou acabou a cota → pare esse vídeo e avise.
6. **Imagem** (§3–5): timing com spans, cenários/elenco/cartões, story.js. O primeiro segundo tem que prender (close
   expressivo ou um visual forte já em movimento no quadro 0, uma batida grande até ~1,7 s). Olhe a prancha de stills e
   corrija o enquadramento antes do render completo.
7. **Som** (§6): trilha estilo caper e efeitos nos cues, níveis do `mix.py`. Nunca mexa na voz.
8. **Legendas, finalização, QA** (§7): confira cada legenda contra a imagem (nunca em cima de rosto, crachá ou texto de
   documento); `finish.sh` tem que imprimir `RESULT: OK`. Cópia para redes com menos de 100 MB e a capa (§8).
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

## Estilo do texto do post
Informal e em minúsculas, como uma pessoa escreveria: o gancho, uma linha de contexto, uma pergunta para quem assiste,
5 hashtags (`#curiosidades` + 4 do tema). TikTok: a mesma ideia em uma linha, mais um título curto.

## Quando faltar algo
- `add_repo` recusou ou não tem acesso de push → avise; sem o repositório nada é publicado.
- Metricool recusou o link da mídia → avise com o texto do erro; não tente outros serviços com os arquivos dele.
- A narração falhou → leia `narration/ERRORS.txt`, avise e pare esse vídeo.
