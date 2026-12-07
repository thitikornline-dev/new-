# Cover (thumbnail) for a story3d-cartoon episode

16:9 only (1920x1080, jpg under 2 MB). No vertical cover unless asked. Drawn in code, flat 2D, with the episode's own puppet and place.
Tool: `tools/cover.cjs`. Options: `cover.example.json`. Episode 1 ("จ็อบปิดตึก") went through about ten drafts; this file is what finally worked.

## Recipe
1. **Pick the one idea the title sells** (what the story IS: "รับจ็อบปิดตึก คืนละ 500", not a prop like keys). Ask the user for the series tag (e.g. "งานเสริมที่มหาลัย") and the two lines of type.
2. **Background = a real frame of the episode**, the story's place, with no actors and no cards:
   `CLEAN=1 node SKILL/tools/render.js video stills video/build/cover 36.5` (pick a time from the shot list where the place is empty; a wide exterior or the key room). Look at it. If lettering in the picture (a building sign) would sit behind the title, hide it with `patches` in cover.json.
3. **One clue in the picture** that hints at the horror but is not scary: one lit window with a black figure (`litWindow`), a door ajar, a notebook. Do not paint monsters.
4. **The lead, big, frightened** (`actor.mood: "scared"`): the puppet's own face with the eye/brow parameters pushed (`turn .35, wide 3, brow 1.4, look 1.3, lookY .2`), plus the tool's trembling open mouth, pale tint and under-eye lines, plus three small sweat beads. The face must match the clip. Do not repaint eyes or brows (a painted face "is not him"). Not smiling, not blank: v3 was "same as the clip but does not look scared", v4 fixed it.
5. **Type: at most 2 lines.** Line 1 white (Kanit-Bold), line 2 larger, white with a red glow, ending with "!" if it fits. A small yellow series tag at the top of the type block. Optional small plain quote under the lines. Type on one side, character on the other; vary the side from episode to episode (`text.side: "right" | "left"`, mirror the actor with `flip`).
6. **Render 3 candidates** (e.g. type right / type left / type at bottom, different faces or crops), view them yourself at full size and at thumbnail size (about 320 px wide: can you read it?), then send the user the pictures and let them pick. Change one thing at a time on feedback.
7. Save the chosen one as `video/final/thumbnail.jpg` and `python3 tools/upload_kit.py` copies it to `upload/`.

Command: `node ~/.claude/skills/story3d-cartoon/tools/cover.cjs PROJECT cover.json` (cover.json in the project folder; `out` sets the file).

## Look rules the user set (channel "Secret World")
- Channel type is the OLD style: white letters with a red glow around them (not solid red letters, not a red banner). Solid red letters, a red strip, tag and circle/arrow looked like copying other channels' covers.
- Flat 2D with the episode's own line art. Rejected: a Codex/AI "polished" repaint (looked 3D), realistic horror (too scary), monsters.
- The title must tell what the story is about. Rejected: a lead holding keys, big sweat drops, a face that does not match the clip.
- Keep the dark overlay behind the type light (about 70%) and short, or the picture becomes a black bar. Do not let background lettering collide with the title.
- Real Lens / Sigma Lens method (studied, not copied): the same flat puppets very large; blurred dim frames from the story as background; at most 2 lines of type; a small series tag; a prop with a clue; character and type on opposite sides.
- Fonts: Kanit-Bold for type and Prompt-SemiBold for tag and quote, both in `engine/fonts` (SIL OFL).
- Never put the user's real name, channel secrets or keys in a cover.

## Checks
- Read the jpg after every change (it is easy to get a blank edge; the tool clamps the background so it always covers the canvas, but a wild `focusAt` still crops oddly).
- Face recognisable at small size, type readable at 320 px, nothing important in the bottom-right corner (YouTube puts the duration there).
- Thai marks (ั ็ ่ ้ ิ ี ึ ื ุ ู) are not clipped: look closely at line 2.

## Upload kit
`python3 tools/upload_kit.py` (from `templates/long-episode/tools`) fills `upload/` with `video.mp4`, `thumbnail.jpg`, `subtitle_th.srt`. Then write `upload/ข้อมูลอัปโหลด.txt` from script.txt:
- Title <= 100 chars, with the hook number and the series, e.g. "กฎ 7 ข้อของจ็อบปิดตึก คืนละ 500 | งานเสริมที่มหาลัย (เต็มเรื่อง)", plus 2 alternates.
- Description: hook line, a no-spoiler summary, chapters (first at 0:00, at least 3, each at least 10 s long; take times from `video/build/lines.js` section starts), the note that the story is fiction and people/places are made up, and at most 3 hashtags.
- Tags: the user gave a list (keywords, up to 500 chars); when asked "make them hashtags", give `#word` without spaces.
- A pinned comment question, and upload settings (not made for kids, language Thai, subtitles file).
- Never upload for the user without an explicit yes.
