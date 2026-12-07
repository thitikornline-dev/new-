#!/usr/bin/env python3
"""upload_kit.py [--no-video]  ->  upload/{video.mp4, thumbnail.jpg, subtitle_th.srt}
Run from the episode folder. Needs video/build/lines.js (python3 tools/align.py), final/<name>_16x9_music.mp4 and final/thumbnail.jpg.
video.mp4 is an APFS clone (cp -c: no extra disk space); it falls back to a normal copy.
The text file (title, description, chapters, tags, pinned comment) is written by Claude from script.txt, see SKILL.md > Upload kit.
Nothing is uploaded anywhere: the user does that."""
import json, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
V, OUT = ROOT / 'video', ROOT / 'upload'
OUT.mkdir(exist_ok=True)
L = json.loads((V / 'build' / 'lines.js').read_text(encoding='utf-8')[len('export default '):].rstrip(';\n'))


def ts(t):
    ms = round(t * 1000)
    return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'


# one cue per script line; lines in [ ] sections that are not subtitles were already dropped by align.py
(OUT / 'subtitle_th.srt').write_text(
    ''.join(f'{i}\n{ts(a)} --> {ts(b)}\n{text}\n\n' for i, (a, b, text, *_) in enumerate(L, 1)).rstrip('\n') + '\n', encoding='utf-8')

thumb = V / 'final' / 'thumbnail.jpg'
if thumb.exists():
    shutil.copyfile(thumb, OUT / 'thumbnail.jpg')
else:
    print('no video/final/thumbnail.jpg yet: node SKILL/tools/cover.cjs . cover.json')

if '--no-video' not in sys.argv:
    vids = sorted((V / 'final').glob('*_16x9_music.mp4'))
    if not vids:
        sys.exit('no final/*_16x9_music.mp4 yet')
    dst = OUT / 'video.mp4'
    dst.unlink(missing_ok=True)
    if subprocess.run(['cp', '-c', str(vids[-1]), str(dst)], capture_output=True).returncode:
        shutil.copyfile(vids[-1], dst)
    dur = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(dst)],
                         capture_output=True, text=True).stdout.strip()
    print(f'video.mp4 {float(dur) / 60:.1f} min')
print(f'{len(L)} subtitle cues -> {OUT}')
