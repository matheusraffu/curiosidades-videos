# Making one Curiosidades Assistidas short (1080×1920, 30 fps, ~60–70 s)

Everything runs in the cloud workspace. Paths below are relative to a working copy of `pipeline/`
(`cp -r pipeline /home/claude/shorts/<slug>` and `cd` there). Start from the newest references, which use the current rules:
`references/vira-lata-da-copa/` (06/12: the duas-bolas world with `estadio` re-dressed for Chile 1962: red, white and blue boards, red
corner flags, no tower; the `interior` locker room for the shirts and the raffle, `cidade` for the house. `vlc_ext.js`: the black stray from
the front (`fxVira`, sitting: moods sly/smug/happy/innocent/shock, o.t wags, o.tilt, o.tag hangs a collar tag) and running (`fxCao`, o.ph,
o.flip), the pee stream `fxXixi` (k), the wet stain `fxMancha`, stink lines with flies `fxFedor`, `fxFlagCL`, the raffle hat `fxChapeu` and
ticket `fxBilhete`. A dog held against a chest = the front card at y 0.95 in front of a person with arms "cross"; "on all fours" = the
person sunk into the ground (y -0.66) seen from a low camera; the slow ffmpeg preset for the social copy takes ~6 min while renders run.)
`references/duas-bolas/` (05/12: the emus world with `estadio` as a 1930 stadium: sky blue and white boards, brown leather balls
(`ballTex(true)`, `S.ball` and `S.ball2`), a tall white tower behind the north-west corner, no floodlights; the interior plates ARQUIVO and
MUSEU DO FUTEBOL, and room x 24 as a museum (`museumMode(on)`: a pedestal with a glass case and the ball; `reset()` turns it on); the
scoreboard via `fxScore` (URU × ARG); football kits with `stripe` for Argentina; a side tracking camera for a run down the street. `bol_ext.js`:
fxBola (o.kind "AR"/"UY", o.tag), fxLivroOficial, fxMapaRio, fxDivisao, fxJornal30, fxMemorias, fxFoto30, fxNavio, fxFlagBE.)
`references/praga-da-danca/` (05/12: the emus world with `cidade` re-dressed as a medieval town: `K.house({ timber: true })`, taller houses,
steep roofs, no streetlights, the cathedral's pink tower and spire (x 6, z -34) and a wooden stage in the square that rises with
`S.stage(k)` (0 = gone; `reset()` hides it); interior plates CONSELHO / SALÃO DA GUILDA; a new set `santuario` (a green hill, a dirt path
`PATH(k)` with the ground height `hillY(x, z)`, a chapel on top). story.js: `dance()` (bounce, rock, arm-pose swaps, march legs; dresses just
bounce), `fallen()` (a character tipped over with `roll`, stars at x - 1.45), `crowd()` (n dancers over a box); a window POV card that
covers the frame (`fxJanela`, needs `still: true` on the shot). Big face close-ups with swaps need `still: true` on the person or
flicker.py flags the squash peak. `dan_ext.js`: fxPao (o.mold, o.x), fxJanela, fxSemMusica, fxReceita, fxDecreto, fxFlauta, fxMoedas,
fxSol, fxCerebro; audio.py: `jig()`, a 6/8 medieval jig (fife, tabor, lute drone)).
`references/guerra-dos-emus/` (04/12: the pele-parou-a-guerra world (interior plates GOVERNO and PARLAMENTO) plus `fazenda`, a wheat farm
in Western Australia: rows of wheat as alpha cards (z -5.6 to -29), the fence at `FENCE_Z` with a gap at `GAP` that `S.broken(on)` knocks
down, the farmhouse, water tank and windmill to the west, eucalyptus (`euc()`), and the 1930s army truck `S.truck` that `S.drive(x, z, ry, t,
dist, bump)` poses and rolls; `frente` lost its baobabs, palms and flag poles and gained eucalyptus and the dam `DAM`; `emu_ext.js`: `fxEmu`
(stand / run / peck, moods, medal, speed lines; story.js `emu()` stands it on the ground), `fxMetralhadora` (Lewis gun, o.fire, o.jam smoke),
`fxMapaAU`, `fxTanque`, `fxCoelho`. Billboard soldiers can't aim away from the camera: put the gun card on the sandbags pointing sideways
and the targets on that side).
`references/pais-que-nao-existia/` (04/12: the ilha-das-cobras world with the office x 0 dressed as POYAIS (nameplate, the painting is
`fxCidade`: domed cathedral, opera house, palms, a river of gold) and the room x 24 as ESCRITÓRIO DE POYAIS; `veleiro()`, a two-masted
1820s sailing ship as `S.ship` in `mar` and `mato` (posed with `S.pose()`; square sails face the bow, so shoot it 3/4 front or back,
never broadside); the PROIBIDO sign is gone from `mato`; `poy_ext.js`: `fxMapaPoyais` (Caribbean, pin, route, red X), `fxCidade`
(o.x crosses it out), `fxGuia`, `fxTitulo` (£200.000 bond), `fxNotaPoyais`, `fxTerra`, `fxMosquito`, `fxFlagVE`, `fxMapaEuropa`
(London -> Paris) and `fxFaixa`, a ribbon whose word is sized to fit (fxRibbon cuts words longer than ~7 letters)).
`references/polvo-paul/` (03/12: the guerra-da-lagosta world as is: `fundo` as the aquarium tank, `estadio` for the stands and the final,
`mesa` for the coin and the grid; `pul_ext.js`: the octopus `fxPolvo` (moods, waving arms, `raise` lifts one arm, `flip`, `crown`), the clear
box `fxCaixa` with a mussel and a flag sticker (lid opens), waving flags `fxBandeira` (DE, ES, RS, NL, AU, GH, EN, AR, UY), a frying pan,
a sushi roll, a coin (CARA/COROA, spin), the 256 grid with one golden winner, the betting slip) and
`references/ilha-das-cobras/` (03/12: the guerra-da-lagosta world plus `ilha`, Queimada Grande seen from the sea (forest dome, cliffs, the
lighthouse and the keeper's house on top, `S.night(on, t)` lights the lamp and turns the beam), and `mato`, on the island: the forest floor
(x 0, a fallen log `LOG` and a low branch `BRANCH`), a clearing (x 16), the landing (x -40: a smooth rock slab `LAND`, the PROIBIDO
DESEMBARCAR sign, the boat posed with `S.pose()`) and the lighthouse with the keeper's house (x 40, the window glows at night);
`ilh_ext.js`: the golden lancehead `fxJararaca` (coil / up / low, moods, tongue; story.js `cobra()` stands it on the ground and pops it
up with `appear`), a bird, a mouse with a red X, the sign, the São Paulo coast map, the viral-post phone, the square-metre tile, dollars,
a VOCÊ arrow). Low-poly `K.rock` reads as broken glass in close shots: use smooth boulders there. Shots with a stamp low in the frame
get their captions at the top (y 330).
`references/furto-banco-central/` (02/12: world.js with `rua`, a Fortaleza street with the pink grass shop (`shopMode("aluga"|"loja")`),
the bank with its plaque and flag pole, palms, and a road in the hills to the west with a car carrier and a police car (`siren(t)`);
`sub`, underground: the shop's back room with the hole and ladder (x -24), a 75 m plank tunnel with a bulb string (`lightUp(n)`), a duct
and a fan (`spin(t)`) (x 0), and a steel vault with a round door that opens (`vault({lights, hole, full, door})`), shelves and pallets
of R$ 50 bricks and a hole in the floor (x 24); `bc_ext.js`: the cross-section with the tunnel growing, an R$ 50 note, the counter,
3,5 t, calendar pages, the paper, jail bars, a thought cloud, a brick) and `references/pele-parou-a-guerra/` (02/12: the proibido-morrer
world plus `frente`, a savanna front line with sandbag walls, trenches, tents and two flag poles; the 149-a-0 stadium re-dressed in
green and white; `pl_ext.js`: the map of Nigeria with Biafra, the Nigerian and Biafran flags, the Lagos paper, the 1977 book, a quote
card, a white flag, a crown, foreign papers). Big close-ups: skip the `swaps` squash on a character that fills the frame (its peak
frame reads as a single-frame glitch in flicker.py). Thin world objects (a flag pole) behind a character get their ink drawn over him:
keep them clear of the characters.
Before those:
`references/proibido-morrer/` (01/12: the `cidade` set, a small Brazilian town built from `K.house` rows, a church, a square with
benches and a flower bed, the municipal cemetery with packed graves, a drawer wall and the gate sign, a fenced empty field and a
reservoir; `interior` with the PREFEITO / CÂMARA MUNICIPAL plates; `pm_ext.js`: the bill, the town paper, the health poster,
NÃO HÁ VAGAS, the water-source map, the environmental rule, a globe, foreign papers, a money sack, an envelope) and
`references/guerra-da-lagosta/` (01/12: the `mar` set, sea and coast with palms, French lobster boats and warships placed per shot
with `S.pose()` and `flagOn()`; the `fundo` sea floor; `lag_ext.js`: a spiny lobster card that walks/swims/hops with moods, a
kangaroo with wings, the French flag, the Northeast map with the continental shelf, the 1963 paper, the 1964 agreement, a
carnival mask, a lobster dinner; audio.py: a musette for France, a batucada for Carnival). Desk shots: keep the paper in the
upper two thirds (camera [0, 1.78, 0.56] looking at [0, 0, 0.2]) and put that shot's captions at 1400, on the wood.
Older references: `references/camisa-amarela/` and `references/india-descalca/` (30/11: the gol-contra world as the 1950 Maracanã, the
office as a newsroom or the federation, the desk; story.js has `popF`, a pop placed by frame pixels and frame-width fraction;
`cam_ext.js`: Uruguay/Sweden flags, a shirt icon in any colours with a red X, the kit sketch that colours itself in, the four
flag colours, the 1953 contest page, the border map, BRASIL × UY/SE; `ind_ext.js` (append after cam_ext.js): the Indian flag,
an old boot, the Asian slot sheet, the FIFA rule page, the sea route with a ship, an empty purse, an alarm clock, a telegram;
barefoot players = socks and boots in skin tones), `references/gol-contra/` (the 149-a-0 stadium re-dressed: football kits, the scoreboard with team colours and names, own goals,
the golden goal) and `references/fuga-de-alcatraz/` (the cell with a corridor and a sleeping lump, Alcatraz island at night
and dawn, the desk; `dom_ext.js` cards: dummy head, vent, spoon, drill, recipe, torch beam, raft, FBI file, a hand-written
letter, both flags, versus, the rules sheet, a double arrow), `references/taca-do-tri/` and `references/guerra-dos-mundos/` (story.js with the per-place dissolves and stamps sized to
the frame, audio.py with whooshes on place changes, `sab_ext.js` cards; their world.js is the Mona Lisa world plus a display
pedestal `S.ped` in the salon and the gallery, and the Paris street without the z-fighting gravel), `references/mona-lisa/`
(the Louvre: gallery x 0, service stairs x 40, a room with a trunk x -40; `mona_ext.js` cards), `references/eiffel/` (Paris,
salon, desk, cell) and `references/149-a-0/` (stadium, football cast). Copy a reference's world.js and its `*_ext.js` files into
`web/` and `web/src/`, then `cd web/src && cat toon.js cast_ext.js eiffel_ext.js mona_ext.js sab_ext.js dom_ext.js > toonx.js`.

## 0. Setup (once per session)
`bash setup.sh` (Whisper model for timing). Playwright/Chromium lives in `/opt/node-tools`.

## 1. Topic and script
- A true, surprising, visual story with a twist; check every fact against 2+ reliable sources (Wikipedia + a museum/official/
  major-press page). No real *living* people as characters, no brand logos. Avoid topics in `topics.md`.
- 160–185 words of Brazilian Portuguese (≈ 60–68 s), written to hold the viewer (retention is what the feed rewards):
  **the first sentence is the hook**: a whispered "Espera." then the shocking claim in ≤ 8 words, ideally speaking to the viewer
  ("Você caiu numa fake news de 1938.") or about something they own ("A taça do tri do Brasil foi ROUBADA."); open a loop by
  5 s ("E não foi a primeira vez que ela sumiu."); put the viewer in the story once or twice ("Imagina você...", "adivinha
  quem..."); re-hook every 10–15 s ("Só que tem um detalhe."); one twist; a punchline that answers the hook; end on a direct
  question to comment on ("E você: acha que a taça ainda existe? Comenta aí."), ideally looping back to the start.
  Short punchy sentences, CAPS for stressed words.
- `work/script_tagged.txt`: one paragraph with ElevenLabs v4 tags (`[urgent, whispering]`, `[pause]`, `[intense]`,
  `[intriguing, low voice]`, `[smirking]`, `[conspiratorial]`, `[serious, low voice]`, `[curious]`, `[amused]`, `[fast]`,
  `[incredulous]`, `[laughs softly]`).
- `work/script.txt`: the same text without tags, **one story beat per line** (these lines are `W(line, word)` in story.js);
  `...` marks a trailing pause.

## 2. Narration (GitHub Action, no computer needed)
Copy the tagged script to the repo as `narration/<slug>.txt`, commit, push to `main`. The `narration` workflow writes
`narration/<slug>.mp3` (+ `.json`) within ~1–2 min: poll `git pull` every 30 s (max 10 min). Then
`ffmpeg -i narration/<slug>.mp3 -ar 48000 -ac 1 -c:a pcm_s16le work/voice.wav`.

## 3. Timing
1. `python3 timing.py work/voice.wav work/script.txt --out work` (auto alignment).
2. `python3 tools/segasr.py work/voice.wav -35dB 0.14` prints every speech segment with its transcript.
3. Write `work/spans.json`: one `[a, b]` per phrase (phrases = script split at `. , : ; ! ?`; count them from the auto run),
   taken from the segments; split segments that hold several phrases with `tools/onsets.py` (latest start whose suffix
   transcript still contains the word ⇒ onset). Add `fix` entries `[line, "word", t]` for the words the picture reacts to.
4. `python3 timing.py work/voice.wav work/script.txt --spans work/spans.json --out work` → `work/phrases.json`, `web/timing.js`.

## 4. Picture
- `web/world.js`: sets (classes with `SETS = { name: Class }`). Reuse/extend: `paris` (Eiffel Tower, Haussmann street, café,
  grand hotel, police), `salao` (salon + table + easel), `mesa` (desk for paper cards, top view), `cela` (cell + Alcatraz at night);
  the stadium/locker room/office in `references/149-a-0/world.js`; `kit.js` props (houses, chalets, trees, streetlights, tables,
  chairs, cars, roads, fences, rocks, sky/clouds, lights). Lights: `LIGHTS`/`LOOK` presets (day, golden, night, room...).
- `web/src/eiffel_ext.js` (+ `cast_ext.js`): faces, hats (hair, cap, tophat, bowler, kepi, shako, bonnet, long) and pen-drawn
  cards (newspaper, letter, stamp, map, certificate, name tag, bulb, cash, envelope, check...). Add new cards there, then
  `cd web/src && cat toon.js cast_ext.js eiffel_ext.js > toonx.js`. Fonts loaded in `main.js`: Anton, Gelasio, Anonymous Pro,
  Crimson Text, Nunito Sans.
- `web/story.js`: one shot per beat. Cut at `C(line, i)` (phrase start − 0.12 s); reactions at `R(line, word)` (word − 2 frames).
  Cameras with `keyCam` keys (smootherstep) that keep creeping in. Characters are camera-facing cards:
  `person(S, c, CAST_ENTRY, { x, y, z, expr, arms, mode, view, dir, phase, headTilt, look, swaps })`.
  Expressions: neutral, smile, grin, laugh, sly, smug, wink, proud, shock, suspicious, nervous, relief_open, sad, angry, bored,
  confused, shout, stern... Arms: hips, cross, shrug, pointL, raiseL, whisperL, wave2, cheer... Modes: stand, sit, stroll
  (front), march (side view, `dir`). Seated people behind a table need a seat lift (`y ≈ 0.22`) so their faces clear it.
  Overlay cards: `pop()` (camera-facing, pops/slams), `popAt()` (world-anchored), `flat()` (lying on a table).
  `pop(..., t0, d, w, h, dx, dy)` puts the card d metres in front of the camera with w, h, dx, dy in metres at that distance.
  The frame there is `2·d·tan(fov/2)` tall and 0.5625 × that wide (only 0.77 m at d 1.7, fov 44): keep w ≤ 0.85 × the width
  or the stamp runs off the frame. A card meant to be read over a character needs a d SMALLER than that character's distance
  from the camera, or it hides behind the body ("PRA SEMPRE!" at 2 m sat behind a captain standing 2.2 m away).
- The frame is narrow (9:16): at distance d it is only `1.125·d·tan(fov/2)` wide, so a kicker and the goal he shoots at,
  a whole scoreboard or two people side by side need the camera further back (or behind the action) than it feels.
  Soft overlay cards (a torch beam, a glow) wash the whole frame out when they cover it: keep them small, opacity ≤ 0.6.
- A set keeps its state between shots (a door left open, a prop shown): every shot that uses the set sets all of it.
- Ground layers must never be coplanar: end a lawn/gravel/plaza plane where the street begins or give it its own height
  (0.01 m steps). Coplanar planes flicker in stripes (z-fighting) and `tools/flicker.py` reports them as single-frame glitches.
- **The first second must grab attention**: a close, expressive face or a big bold visual already moving at frame 0, and a
  strong beat (stamp, whip pan, slam) by ~1.7 s.
- Life is automatic (no per-shot code): cast.js sways every standing character around the feet, breathes, and squashes and
  stretches on every reaction (the `swaps` times); main.js adds a tiny handheld drift and a 4 % push-in over the first
  0.35 s of every shot (`still: true` on a shot turns both off). The timeline helpers in story.js put a 3-frame dissolve
  where the place changes. There is no depth of field: the lens blur never worked (WebGL feedback loop) and was removed;
  `dof()` is still read but ignored.
- Framing QA before any render: `node tools/framecheck.mjs` (about a minute, nothing is drawn) poses every shot every 0.25 s
  and lists faces cut by the frame edge, cards in front of faces and caption lines crossing faces; it writes
  `work/caption_pos_suggest.json`. Fix what it reports, then:
- Stills (empty `out/stills` first: the sheet shows every file in it): `node tools/stillsheet.mjs out/stills "extra,frames"` then `python3 tools/contact_sheet.py out/stills /tmp/sheet.jpg`
  and LOOK at it: faces in frame, nothing important hidden behind tables, cards not cut off, text readable and not mirrored.
  `node tools/frames.mjs out/check "f1,f2,..."` renders only the frames you list.
  Cards and props: framecheck only knows faces. Look at every stamp, title and question mark on the sheet: inside the frame,
  in front of what it labels, readable.

## 5. Render (≈ 30 min for 2 000 frames)
Two workers in the background: `node render.mjs shots out/shots` twice (20 s apart). Check with the frame-count script
(sum of `fb − fa` of finished shots vs `TIMELINE.total`); remove `*.lock` at the end.
Then `node tools/timeline.mjs` and `python3 tools/flicker.py work/timeline.json out/shots`: it must print `single-frame glitches: 0`. For a reported frame,
look at it, fix the scene, delete that shot's mp4 (and lock) and run `node render.mjs shots out/shots` again: it renders only
the missing shots. To fix one shot after the whole film is done, re-render just that shot the same way and re-join
(`finish.sh` joins the shot files itself).

## 6. Sound
`node tools/timeline.mjs` (writes `work/timeline.json` with the cues from story.js), then write `audio/audio.py` from
`references/eiffel/audio.py` (caper groove + SFX on the cues) and run `python3 audio/audio.py`, then
`python3 audio/mix.py work/voice.wav work/music.wav work/sfx.wav --out work/mix.wav`. The voice is always on top: the music
sits 14 LU under it (K-weighted, gated) with its 1–4 kHz band dipped and a −6 dB duck while the voice speaks (≈ −20 LU under
the words), the SFX 10 LU under it with peaks capped at 0.6 × the voice peak. The report must show "music under the words"
at −18 LU or lower. Never edit or re-time the voice.

## 7. Captions, finish, QA
- Start from the framecheck suggestions: `cp work/caption_pos_suggest.json work/caption_pos.json`.
- `python3 captions.py work/phrases.json work/captions.ass [work/caption_pos.json]`; words to highlight in yellow go in
  `work/keywords.txt` (one per line, 4–6 of them).
- Check every caption against the picture: `python3 tools/capsheet.py work/captions.ass out/video_raw.mp4 work/timeline.json
  /tmp/caps.jpg` (join the shots first: `for f in out/shots/shot*.mp4; do echo "file '$PWD/$f'"; done > out/concat.txt` then
  `ffmpeg -f concat -safe 0 -i out/concat.txt -c copy out/video_raw.mp4`) and LOOK at it. End cards ("comenta aí" bubbles) usually need the line moved up. Move captions that sit
  on a face, a name tag or document text with per-shot y in `caption_pos.json` (keep 300–1450 for the Reels safe zone).
- `CAPTIONS=work/captions.ass bash finish.sh "<title>"` → must print `RESULT: OK`.
- Social copy under 100 MB for GitHub: `ffmpeg -i out/<slug>-legendado.mp4 -c:v libx264 -preset slow -crf 18 -maxrate 7.5M
  -bufsize 15M -pix_fmt yuv420p -c:a copy -movflags +faststart out/<slug>-social.mp4`.

## 8. Cover
A plate from `web/covers.js` (`node tools/cover.mjs out/cover 0`), then the headline:
`python3 tools/cover_title.py . "<LINE 1>" "<LINE 2 yellow>" "<SUB>" out/<slug>.jpg` (box at y 250, tag at y 1500, inside
the 240–1680 Instagram grid crop). Plate: one big expressive face plus the key object, nothing cut by the frame edge and
nothing important under the box or the tag (look at the JPG).

## 9. Publish
- Media branch: `git checkout --orphan media-tmp`, keep only the day's `<slug>.mp4` + `<slug>.jpg`, commit, force-push to
  `media`. URLs: `https://raw.githubusercontent.com/matheusraffu/curiosidades-videos/media/<file>` (GitHub serves them as
  octet-stream; Metricool accepts that and copies the file to its own storage when the post is created).
- Slots (Metricool, timezone America/Sao_Paulo): `getScheduledPosts` for the day + `getBestTimeToPostByNetwork` for
  instagram and tiktok. Per network: the two highest-volume hours of the day, at least 3 h apart, not already taken.
- Per video, two `createScheduledPost` calls (one per network, at that network's slot), `autoPublish: true`, `draft: false`:
  - Instagram: `providers [{network: "instagram"}]`, `instagramData {type: "REEL", showReelOnFeed: true,
    isAiGenerated: true}`, `videoThumbnailUrl` = cover JPG, caption with line breaks.
  - TikTok: `providers [{network: "tiktok"}]`, `tiktokData {title (required, ≤ 90 chars), privacyOption:
    "PUBLIC_TO_EVERYONE", isAigc: true, disableComment/Duet/Stitch: false, autoAddMusic: false}`, one-line text (no line
    breaks on TikTok), no `videoThumbnailUrl`.
- Write `posts/<slug>.md` (texts), add the topic to `topics.md`, commit to `main`.
