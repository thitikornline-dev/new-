#!/usr/bin/env python3
"""Transcribe vo.mp3 run by run (voice/timeline.json) and list runs that sound different from their text."""
import difflib, json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tts import ROOT
sys.path.append(str(Path.home() / '.claude' / 'skills' / 'story3d-cartoon' / 'tools'))
from timing import decode, speech_stretches, transcribe

norm = lambda t: re.sub(r'[^ก-๙a-z0-9]', '', t.lower())
tl = json.loads((ROOT / 'voice' / 'timeline.json').read_text(encoding='utf-8'))
quiet = speech_stretches(decode(ROOT / 'vo.mp3', 48000), 48000)
chunks, owner = [], []
for n, e in enumerate(tl):                      # cut long runs at pauses so Whisper gets <15 s pieces
    inside = [s for s in quiet if s[0] < e['end'] and s[1] > e['start']] or [[e['start'], e['end']]]
    cur = None
    for a, b in inside:
        a, b = max(a, e['start']), min(b, e['end'])
        if cur and b - cur[0] < 14:
            cur[1] = b
        else:
            cur = [a, b]; chunks.append(cur); owner.append(n)
out = ROOT / 'voice' / 'asr' / 'cast.txt'
out.parent.mkdir(parents=True, exist_ok=True)
transcribe(ROOT / 'vo.mp3', chunks, out)
heard = [''] * len(tl)
for n, line in zip(owner, out.read_text(encoding='utf-8').splitlines()):
    heard[n] += line[14:]
total = 0
for e, h in zip(tl, heard):
    a, b = norm(e['text']), norm(h)
    cover = sum(m.size for m in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks()) / max(1, len(a))
    total += cover * len(a)
    ratio = len(b) / max(1, len(a))
    if cover < 0.7 or ratio > 1.35 or ratio < 0.7:
        print(f"{e['start']:7.1f} {e['speaker']:8} match {cover:.0%} len {ratio:.2f} | text: {e['text']!r}\n{'':17}heard: {h.strip()!r}")
print(f"overall match {total / sum(len(norm(e['text'])) for e in tl):.0%}")
