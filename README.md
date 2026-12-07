# story3d-cartoon

A Claude Code skill for Thai story and horror narration videos: 2D vector characters acting inside 3D sets,
all drawn in code (three.js, rendered with Playwright and ffmpeg). No image generation, no stock assets.

## Install

```bash
git clone <this-repo-url> ~/.claude/skills/story3d-cartoon
cd ~/.claude/skills/story3d-cartoon
npm ci
npx playwright install chromium
python3 -m pip install numpy
```

Also needed: Node.js 18+ and ffmpeg. Tested on an Apple Silicon Mac; Windows and Linux are untested.

Optional Thai transcription to help time subtitles: `pip install sherpa-onnx` and put the
[sherpa-onnx Whisper turbo model](https://github.com/k2-fsa/sherpa-onnx/releases/tag/asr-models) in
`~/asr/sherpa-onnx-whisper-turbo` (or set `WHISPER_DIR`).

## Use

Ask Claude Code: `ใช้สกิล story3d-cartoon ทำเรื่อง...`. The full pipeline and the episode format are in [SKILL.md](SKILL.md).

To try the example, record the lines in `example/laundromat/script.txt` as `vo.mp3` in a copy of that folder.
The example's shot times assume a voice-over of about 19.5 seconds.

## What is in the folder

- `SKILL.md`: the pipeline and the episode format. `LESSONS.md`: problems met in the first 17 minute episode and how to avoid them.
- `COVER.md`, `tools/cover.cjs`, `cover.example.json`: 16:9 cover drawn in code (flat 2D, the episode's own puppet).
- `templates/long-episode/`: tools for a long episode (TTS with several voices, subtitle alignment, music and effects, chunked render, QA scans, upload kit) and the episode 1 files as a reference.

## Third-party

- [three.js](https://github.com/mrdoob/three.js) (MIT) and [Playwright](https://github.com/microsoft/playwright) (Apache-2.0), installed by npm
- Prompt and Kanit fonts by Cadson Demak, SIL Open Font License 1.1 (`engine/fonts/OFL-Prompt.txt`; the same terms apply to Kanit)
