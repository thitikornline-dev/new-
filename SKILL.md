---
name: story3d-cartoon
description: Make Thai story/horror narration clips where 2D vector people act inside code-built 3D sets (three.js) with depth of field, glow, dust, slow camera moves, rule/name/clock cards and subtitles, from a voice-over. Use for "คลิปการ์ตูน 3D", "ฉาก 3D ตัวละคร 2D", "เรื่องเล่ากฎข้อ 1", "story3d". For the flat all-2D detective look use crime-cartoon-story-video instead.
---

# Story 3D cartoon

**Before a long episode read [LESSONS.md](LESSONS.md)** (every problem met in episode 1 and its fix). **For the cover read [COVER.md](COVER.md).**

Everything is drawn in code: no image generation, no stock assets. 3D sets (three.js), 2D puppet characters stood in them,
rendered frame by frame with Playwright + ffmpeg at 1920x1080 30 fps.
One episode = one folder with `vo.mp3`, `script.txt`, `episode.js`, `project.json`, `sound.json`.
Output: 16:9 and 9:16 (the 16:9 picture in a black frame), each with and without music, about -14 LUFS.

## Pipeline
`SKILL` = the folder this file is in. Work in the user's project folder, never inside the skill.
```
bash SKILL/tools/new_project.sh work/ep1        # copies the example episode
# write script.txt (SKILL/templates/script-template.txt), show it to the user, wait for OK
# the user records or generates the voice -> work/ep1/vo.mp3 (required; none ships with the skill)
python3 SKILL/tools/timing.py work/ep1 --asr    # build/env.js (lip-sync), islands.json, subs_draft.js, asr.txt
# edit episode.js: subs from subs_draft.js (text from the script, not the ASR), shot times at island starts,
#   dur = voice end + ~2 s for the title card. Edit sound.json: same dur, event times.
node SKILL/tools/render.js work/ep1 stills work/ep1/build/st 2,7,12    # Read the jpgs before a full render
bash SKILL/tools/render_all.sh work/ep1 3       # about 90 s per 20 s of video on an M2
python3 SKILL/tools/audio.py work/ep1
bash SKILL/tools/finish.sh work/ep1             # final/*.mp4
```
Needs node, ffmpeg, python3 with numpy; `--asr` needs sherpa-onnx and `~/asr/sherpa-onnx-whisper-turbo`.
First install: `npm ci` in the skill folder (three, playwright). A GPU is used (Metal on Mac; not tested on Windows/Linux).

## Style rules
- One phrase = one idea; shots 3-5 s, hard cuts, every shot has a slow camera move. (The shipped example is a demo and holds some shots longer.)
- Open on a hook with a `rule` card, introduce the narrator with a `name` card, stamp time/place with a `clock` card.
- Mix wide, medium and object close-ups. Twist near the end, then a `title` card.
- Each story gets its own palette: `theme`, set colours, character colours. Name and watermark are the user's.
- Characters, places and lines are original; never copy another channel's.
- Narration over a silent character: leave `talk` off. Set `talk: true` only when that character is speaking.

## episode.js
`export default { dur, set, setOptions, theme:{panel:'r,g,b',accent,soft}, cast:{id:look}, subs:[[s,e,text]], shots:[...] }`

Shot: `{ s, e, cam:[from,to], look:[from,to], focus:[x,y,z], aperture, actors, cards, fx }`
- `aperture` 0.0004 (all sharp) to 0.004 (blurred background).
- `actors`: array, or `(lt, t) => array` for reactions over time.
  `{ id, y, lit, phone, grin:0..1, dead, headFront, at:[x,z] | from:[x,z], to:[x,z], walk:seconds, then:'back'|'stand', mode:'sit'|'stand'|'back'|'walk', flip, turn:0..1,
     tilt, blink, mouth:0..1, wide:0..1, brow:0..1, look:-1..1, lookY:-1..1, talk }`
- `cards` (`at` = seconds into the shot): `{type:'rule', tag, a, b}`, `{type:'name', name, role}`, `{type:'clock', time, place}`,
  `{type:'list', head, items:[...]}`, `{type:'title', text, sub}`.

Character look (all optional): `hairStyle:'bob'|'short'|'long'|'bun'`, `hair`, `hairHi`, `skin`, `skinSh`, `top`, `topSh`,
`pants`, `pantsSh`, `shoe`, `lip`, `clip` (null = none), `glasses`, `old`, `cap` (colour), `height` (1 = adult).
Also `male`, `outfit:'hoodie'|'tee'|'shirt'|'jacket'`, `skirt`, `tie`, `badge`, `width`.
The default is a woman in a yellow hoodie. There is one body; for children or other costumes add drawing code in `engine/actor.js`.
Gestures: `gesture:'wave'|'beckon'|'point'|'raise'|'wai'|'nod'|'think'|'explain'|'give'|'take'|'reach'|'knock'|'hug'|'whisper'|'shout'|'stop'|'cover'|'ear'|'torch'|'glass'|'paper'|'money'|'tissue'|'wipe'|'sniff'|'fear'|'knees'|'throw'|...` (the list is in `gesturePose` in `engine/actor.js`),
with `gt` = seconds since it began. `phone:true` + `call:'A'|'B'|'C'` choose how a call is held. **Use a gesture only when the script describes it**; never give bystanders a gesture while someone else acts.
Pose extras: `grin` (unnaturally wide smile), `dead` (no eye light), `headFront` with `mode:'back'` (only the head turned round),
`phone` (false hides it when sitting, true holds it when standing), `y` (raise or lower), `lit` (self-light, default 0.42).

## Several locations
`sets:{ name:'./file.js' | { file, options } }` instead of `set`, and `set:'name'` on each shot (also `exposure`).
Extra cards: `{type:'book', head, items, step, write}` (handwritten page), `{type:'call', name, note}`,
`{type:'intro', who:'ton', name, role, side:'left'|'right'}` (the name is drawn big in the picture beside the character, a line points to them: the user prefers this to the pop-up `name` card; show a still first, keep the name off the face).
`grain: 0.03` in episode.js adds thin film grain (off by default; heavier looks noisy and makes files about 1 GB per 17 min).

## New sets
Each new story usually needs its own set. Write `myset.js` in the episode folder, `set:'./myset.js'`, starting from
`engine/sets/laundromat.js`: `export function build(scene, opts)` returns `{ update(t, fx) }`. Import helpers with
`import { setRoot, reseed, rnd, mat, glow, add, box, cyl, ball, textPlane, label } from '/engine/kit.js'` and call `setRoot(scene)` first.
Everything must depend only on `t` (frames render in parallel, in any order). Fill the set with small props, use one main
shadow light plus coloured point lights, fog, and dust. A seated actor stands parallel to the x axis, slightly in front of the seat.

## Known limits
- Characters face three-quarters or straight back; no true profile or front view. Hands: only the listed gestures; no crouching (only a lean), no crawling.
- Walking keeps the same face. Lip movement follows loudness, not words.
- sound.json events and music are synthesized by `audio.py` (event types are listed at its top).

## Long episode (15 to 18 min, several voices, music, QA, cover, upload)
Work in a folder per episode: `script.txt`, `vo.mp3`, `video/` (the project: episode.js, cast.js, sets, building.js, dress.js, sound.json) and `upload/`.
`templates/long-episode/` holds the tools and a finished reference (episode 1):
- `tools/tts.py` (OpenRouter Gemini TTS per `[section]`), `cast.py` (one voice per speaker, cached), `align.py` (subtitle lines on real pauses -> `video/build/lines.js`), `check*.py` (Whisper check),
  `sound.py` + `score.py` (effects and mood music placed on script line numbers, then `-14 LUFS`), `render_chunks.sh` + `rebuild.sh` (resumable 30 s chunks, final 16:9 and 9:16), `upload_kit.py`.
  Copy them into the episode's `tools/`; the key comes from `$OPENROUTER_API_KEY` or `note.txt` beside the episode folder, never from the skill. Edit the voices in `cast.py`, the style in `tts.py`, the cues in `sound.py`/`score.py`.
- `qa/` : `prep.mjs` (episode.js -> build/ep_m.mjs), `shots.mjs mid|ends` (one still per shot), `sheets.py` (contact sheets to read), `flick.cjs` + `flick.py` (flicker scan).
- `video/` : the real episode 1 files as a reference for a cue-based episode.js with named camera angles per location, `building.js` (one building shared by every view), `dress.js` (props for every location), `cast.js`.
Order: script (show, wait for OK) -> voice -> `align.py` -> sets and dressing -> episode.js -> stills of every shot, read them, fix, repeat -> `sound.py`/`score.py` -> render -> check the audio -> cover -> upload kit.
Always say exactly what was checked (stills only, or watched, or listened).

## Cover
`CLEAN=1 node tools/render.js PROJECT stills OUT t` for a clean background frame, then `node tools/cover.cjs PROJECT cover.json` -> `final/thumbnail.jpg`. Recipe, look rules and what the user rejected: [COVER.md](COVER.md); options: `cover.example.json`.
