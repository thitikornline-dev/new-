#!/usr/bin/env python3
"""Transcribe each timed subtitle span and list the lines that do not sound like their text."""
import difflib, json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.append(str(Path.home() / '.claude' / 'skills' / 'story3d-cartoon' / 'tools'))
from timing import transcribe
L = json.loads((ROOT / 'video' / 'build' / 'lines.js').read_text(encoding='utf-8')[len('export default '):].rstrip(';\n'))
out = ROOT / 'video' / 'build' / 'subs_asr.txt'
transcribe(ROOT / 'vo.mp3', [[a, b] for a, b, *_ in L], out)
norm = lambda t: re.sub(r'[^ก-๙a-z0-9]', '', t.lower())
bad = 0
for (a, b, t, *_), h in zip(L, out.read_text(encoding='utf-8').splitlines()):
    r = difflib.SequenceMatcher(None, norm(t), norm(h[14:]), autojunk=False).ratio()
    if r < 0.45:
        bad += 1
        print(f'{a:7.2f}-{b:7.2f} {r:.2f} | {t}  <>  {h[14:].strip()[:60]}')
print('bad', bad, 'of', len(L))
