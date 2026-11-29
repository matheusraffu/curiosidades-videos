# Curiosidades Assistidas

Repositório do processo automático dos vídeos do perfil (Instagram @curiosidadesassistidas e TikTok @curiosidades.assi).

- `narration/`: roteiros (`.txt`, com as tags do ElevenLabs). Quando um roteiro novo entra aqui, a action `narration` gera a narração (`.mp3`) com a voz **Matheus** e salva ao lado.
- `pipeline/`: o estúdio que monta os vídeos (cenários 3D, personagens, legendas, música, mixagem, QA). Ver `pipeline/PIPELINE.md`.
- `references/`: os vídeos já feitos, como exemplo de roteiro, cenas e trilha.
- `posts/`: os textos de cada post (Instagram e TikTok).
- `automation/`: as instruções da rotina da madrugada (`SKILL.md`).
- `topics.md`: temas já usados.
- `pauta.md`: próximos temas, pesquisados e em ordem de prioridade (a rotina pega o primeiro livre).
- Ramo `media`: só os vídeos e capas do dia (é de lá que o Metricool baixa). É sobrescrito a cada publicação.

Para funcionar sozinho precisa de um segredo no repositório: `ELEVENLABS_API_KEY` (Settings → Secrets and variables → Actions).
