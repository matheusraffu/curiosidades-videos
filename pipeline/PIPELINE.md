# Making one Curiosidades Assistidas short (1080×1920, 30 fps, ~60–70 s)

Everything runs in the cloud workspace. Paths below are relative to a working copy of `pipeline/`
(`cp -r pipeline /home/claude/shorts/<slug>` and `cd` there). Read `references/eiffel/` (latest, cleanest) before writing a new story;
`references/149-a-0/` holds the stadium set and a football cast.

## 0. Setup (once per session)
`bash setup.sh` (Whisper model for timing). Playwright/Chromium lives in `/opt/node-tools`.

## 1. Topic and script
- A true, surprising, visual story with a twist; check every fact against 2+ reliable sources (Wikipedia + a museum/official/
  major-press page). No real *living* people as characters, no brand logos. Avoid topics in `topics.md`.
- 160–185 words of Brazilian Portuguese (≈ 60–68 s). **The first sentence is the hook**: a whispered "Espera." then the shocking
  claim in ≤ 8 words ("Esse homem vendeu a Torre Eiffel. E ela NEM era dele."). Short punchy sentences, a twist in the middle,
  a punchline at the end. CAPS for stressed words.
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
- **The first second must grab attention**: a close, expressive face or a big bold visual already moving at frame 0, and a
  strong beat (stamp, whip pan, slam) by ~1.7 s.
- Stills: `node tools/stillsheet.mjs out/stills "extra,frames"` then `python3 tools/contact_sheet.py out/stills /tmp/sheet.jpg`
  and LOOK at it: faces in frame, nothing important hidden behind tables, cards not cut off, text readable and not mirrored.

## 5. Render (≈ 30 min for 2 000 frames)
Two workers in the background: `node render.mjs shots out/shots` twice (20 s apart). Check with the frame-count script
(sum of `fb − fa` of finished shots vs `TIMELINE.total`); remove `*.lock` at the end.

## 6. Sound
`node tools/timeline.mjs` (writes `work/timeline.json` with the cues from story.js), then write `audio/audio.py` from
`references/eiffel/audio.py` (caper groove + SFX on the cues) and run `python3 audio/audio.py`, then
`python3 audio/mix.py work/voice.wav work/music.wav work/sfx.wav --out work/mix.wav` (music and SFX at −6 dB vs the voice).
Never edit or re-time the voice.

## 7. Captions, finish, QA
- `python3 captions.py work/phrases.json work/captions.ass [work/caption_pos.json]`; words to highlight in yellow go in
  `work/keywords.txt` (one per line, 4–6 of them).
- Check every caption against the picture (burn on `out/video_raw.mp4` and crop each caption moment); move captions that sit
  on a face, a name tag or document text with per-shot y in `caption_pos.json` (keep 300–1450 for the Reels safe zone).
- `CAPTIONS=work/captions.ass bash finish.sh "<title>"` → must print `RESULT: OK`.
- Social copy under 100 MB for GitHub: `ffmpeg -i out/<slug>-legendado.mp4 -c:v libx264 -preset slow -crf 18 -maxrate 7.5M
  -bufsize 15M -pix_fmt yuv420p -c:a copy -movflags +faststart out/<slug>-social.mp4`.

## 8. Cover
A plate from `web/covers.js` (`node tools/cover.mjs out/cover 0`) with a headline box in Anton laid over it in HTML and
screenshotted to a 1080×1920 JPG. Keep the headline inside y 240–1680 (Instagram grid crop).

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
