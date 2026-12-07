# Lessons from episode 1 ("จ็อบปิดตึก", 17 min): problems met and how to avoid them

Read this before planning a long episode. Every item below happened and cost a re-render or a rejected draft.
The user is detail-strict and wants to SEE pictures before big work, and wants it said plainly what was and was not checked.

## 1. Story and script
- Ask what the user wants, then show the script and wait for OK. Keep the premise simple (e.g. the guard is just sick, the lead takes the job, meets a ghost); make it fun to follow rather than complicated.
- Open with the hook ("ถ้าคุณทำงานคืนละ 500 แต่ต้องเจอแบบนี้ คุณจะทำไหม") then cut to the narrator introducing himself. End with a small knot, but no loose threads: re-read the whole script for consistency (rules, nights, objects, who knows what).
- Length: plan by characters, not feelings. The script grew to about 23 min after additions and had to be trimmed (keep `script_full.txt`). The TTS log prints chars/min; 17 min is about 15 to 18 min of what the user asked for.
- Use the user's own words (he said "สมุด", not "หนังสือ"; "ตึก", not "ห้องสมุด").
- Facts in the script are law: the number of floors, which hand does what, who is in the room. The building had 5 floors in the script, so the model has 5 floors.

## 2. Voice (OpenRouter, Gemini TTS)
- The API key lives in `note.txt` next to the episode folder or in `$OPENROUTER_API_KEY`. Never print it, never copy it into the skill folder or the zip.
- HTTP 402 appeared with 4 parallel requests: call sequentially, check the balance first.
- Several speakers: give every quoted line to a character with its own voice (`tools/cast.py`), cache clips by content so only changed lines are paid for again. Tell the user which characters speak.
- Verify with local Whisper (`check.py`, `check_cast.py`, `check_subs.py`): lines that do not sound like their text are re-generated.
- Subtitle text comes from the script, timing from the audio (`align.py` breaks lines on real pauses).

## 3. Sets and scenes (the biggest source of complaints)
- **Never reuse a scene over and over.** The user noticed at once ("ห้ามมีฉากซ้ำ"). Plan many locations and inserts, vary the camera angle for each cut (a table of named angles per location, cycle through them), and put a close-up of an object between wide shots.
- **Dress every scene.** The first laundromat preview was loved because the back wall was full of things. Every location needs props, light sources, floor and wall detail, not just walls (see `templates/long-episode` for the `dress.js` approach: one function per location that adds small props). Empty close-up backdrops and empty roads/gates were rejected.
- **One building = one model.** The gate, front, back and booth views of the same building must be the same object (build it once in `building.js` and reuse it). A building built separately for every view looked "split and hollow" and different in each scene. Count the floors from the script, and never leave the sides of a building bare; fill the sides with trees, wall, other buildings.
- Props must rest on something. Rejected: floating chain rings, a blocky toilet hand, white rounded boxes on the floor that read as bugs, glowing white cubes (hotpot), loose amulet rings, over-sized air-conditioner boxes, diagonal tape boxes that read as floating sticks, glow balls floating in empty close-ups.
- Day scenes need a sun light, dark rooms (fan room) need a visible fill, lift interiors glare: check every location at least once in a still.
- JS scope traps in `sets.js`: a module-level `S` (scene) is replaced when the next set builds, so capture `const here = S` inside each builder and pass the parent explicitly to helpers (a chain helper used a stale scene and the chain leaked into the gate scene). A helper that should return a light returned the scene (`hemi()`).
- Flicker: shimmering walls in lift shots came from two coplanar surfaces (wall inner face on the same plane as the door post): move one by a few millimetres. A shadow normalBias did not help. Scan every shot with `templates/long-episode/qa/flick.cjs` + `flick.py` after changing sets. Light flicker that is meant (a failing tube) is fine but tell the user, and offer to make it steady.
- Film grain: the first grain looked noisy ("ซ่า"). Use `grain: 0.03` at most (thin). Heavy grain also makes the 16:9 file about 1 GB for 17 min.

## 4. Characters and acting
- Men need the `male: true` face (jaw, thicker brows, no lipstick). Women with `skirt`, `hairStyle`. The default puppet is a woman in a yellow hoodie.
- Keep faces matching across the cover and the clip: use the puppet's own face (see COVER.md).
- Framing: check characters are not cropped at the frame edge (booth two-shot, exterior at a distance, standing heads on stairs need a lower camera). Check the first and last frame of every shot (`qa/shots.mjs ends`), not only the middle, because the camera moves.
- Legs vanish on a dark floor and the character looks like it floats: light the floor under them.
- Seated characters must not reach into air: put the table/desk where the hands go.
- **Acting is exactly what the script says.** Giving two friends "fear" hands while a ghost beckons made them look like they were beckoning too, and the user was upset. Add a hand action only when the script describes it (`audit.py` approach: a table cue line -> gesture, `None` for no action). Everyone else stands still.
- Phone calls looked ugly in the first versions (elbow across the chest). Use `call: 'A'|'B'|'C'` holds and the explicit elbow in `actor.js`. Always look at a still of the call pose before rendering.
- 2D limits: no true profile, no crouch (only a lean), no crawling. Say so up front and choose camera angles that hide it.

## 5. Cards and inserts
- The user dislikes the old pop-up card for introducing characters. Use the `intro` card (name drawn big in the picture beside the character, a line pointing to them) and show a still first.
- The name must not cover the face (use Boy-only framing when needed). The pointer dot floated beside the body and landed on the face: offset 0.06 of the body size and clamp its y to about 900 (above the subtitle) so it lands on the chest.
- A clock card stayed on screen into the next scene: give every card an end time.

## 6. Sound
- Music and effects must follow the voice. First version used pre-timed events and did not match the picture. Place every cue on a script LINE NUMBER (`video/build/lines.js`), so it follows the voice when lines move (`score.py`, `sound.py`).
- Mood per scene: calm, tense, scary, with effects (door, steps, wind, lift ding). Test a short sample with the voice before mixing the whole thing.
- Loudness: the mix came out at -16 LUFS and a naive gain boost clipped. Re-make from the source wav with a limiter. Target -14 LUFS, true peak about -1 dBFS. `audio.py` cannot run with `python3 -I` (needs numpy).

## 7. Rendering
- 17 minutes at 1080p30 is about 30 to 60 minutes on an M2. Render in 30 s chunks (`render_chunks.sh`), resumable; delete `video/build/parts` after changing episode.js, sets.js or cast.js. A render started in the background is killed if the user asks for changes: that is fine, restart it.
- `finish.sh` can pass the 10 minute foreground limit: run it in the background and wait for the notification.
- Rendering after edits: confirm the new render includes ALL fixes (the user asked). Say which fixes are in.
- Do not call a render "done" because stills look right. Stills do not prove motion or sound. Say exactly what was checked (stills of every shot; not watched in motion; not listened to).

## 8. Process habits that worked
- Make a test scene first, then ask the user's opinion before the full episode.
- Contact sheets of one still per shot (`qa/shots.mjs mid` then `qa/sheets.py 4 3 640`) and read them yourself, then fix, then re-check. Findings come in rounds: repeat until clean.
- Show stills for any new visual idea (intro card, building, thumbnail) before building it for all scenes.
- The user gave long lists of fixes: write them as a task list and finish all of them; a piece left unfinished must be named, not forgotten.
- Keep old versions (`episode_v1.js`, `script_full.txt`) when trimming.

## 9. Cover and upload
See COVER.md. Short version: flat 2D from the episode's own puppet and place, two lines of type, face not scary but frightened, show three layouts, then finalize and make the upload kit.

## 10. Lessons from episode 2 (morgue)
- Every character does only their own action in a scene (`hands(cue, {actorId: [[line, gesture]]})`). Gestures in engine/actor.js: toss, wai, press, pull, elbow, edge, write, writeShake, paper, point, ear, whisper, phoneUp, phoneLook, pocket, pocketHand, wipe, give, take, reach. A prop must sit on the body (pocket phone = `pocketPhone` flag), never a floating dot.
- Puppets are flat planes, not billboards: a camera more than about 50 degrees off their facing shows them edge-on as a thin line. Keep orbit angles within +-45 degrees.
- Do not let a puppet's back hide the person who is speaking: stage the speaker off to one side of the group, never behind them on the camera line.
- Do not repeat a framing: give each kind of close-up a pool of different angles and cycle them; check by listing camera positions per set and by contact sheets.
- Flicker on a wall item = a box sitting exactly on the wall face (z-fighting). Offset wall-mounted props 3 cm or more from the wall face. Whole-frame luminance tests cannot see it; look at consecutive frames.
- Cover: the lead's face and hair must differ from the previous episode's cover.
