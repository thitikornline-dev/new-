#!/usr/bin/env python3
"""align.py -> video/build/lines.js : [start, end, text, speaker, section] for every subtitle line.
Inside each voice run (voice/timeline.json) line breaks are put on real pauses (dynamic programming)."""
import json, re, sys
from pathlib import Path
import numpy as np
ROOT = Path(__file__).resolve().parent.parent
sys.path.append(str(Path.home() / '.claude' / 'skills' / 'story3d-cartoon' / 'tools'))
from timing import decode, speech_stretches

spans = speech_stretches(decode(ROOT / 'vo.mp3', 48000), 48000, min_pause=0.12, min_speech=0.08)
out = []
for run in json.loads((ROOT / 'voice' / 'timeline.json').read_text(encoding='utf-8')):
    lines = run['text'].split('\n')
    parts = [[max(a, run['start']), min(b, run['end'])] for a, b in spans if b > run['start'] and a < run['end']]
    parts = [p for p in parts if p[1] - p[0] > 0.05] or [[run['start'], run['end']]]
    n, m = len(lines), len(parts)
    weight = np.array([max(3, len(re.sub(r'[\s".]', '', l))) for l in lines], float)
    talk = np.concatenate([[0], np.cumsum([b - a for a, b in parts])])
    want = weight / weight.sum() * talk[-1]
    if m < n:      # fewer pauses than lines: share the time by length
        edges = run['start'] + np.concatenate([[0], np.cumsum(weight)]) / weight.sum() * (run['end'] - run['start'])
        cut = [[edges[i], edges[i + 1]] for i in range(n)]
    else:
        gap = [parts[i][0] - parts[i - 1][1] if i else 0 for i in range(m)]
        best = np.full((n + 1, m + 1), np.inf); back = np.zeros((n + 1, m + 1), int); best[0, 0] = 0
        for i in range(1, n + 1):
            for j in range(i, m + 1):
                for k in range(i - 1, j):
                    c = best[i - 1, k] + (talk[j] - talk[k] - want[i - 1]) ** 2 / (0.4 + want[i - 1]) - (min(gap[k], 0.8) * 1.2 if k else 0)
                    if c < best[i, j]:
                        best[i, j], back[i, j] = c, k
        cut, j = [], m
        for i in range(n, 0, -1):
            k = back[i, j]; cut.append([parts[k][0], parts[j - 1][1]]); j = k
        cut.reverse()
    out += [[round(float(a), 2), round(float(b), 2), l, run['speaker'], run['section']] for (a, b), l in zip(cut, lines)]
FIX = {'ห้าทุ่มห้าสิบ': (601.91, 603.0), 'ผมคว้าได้': (603.05, 603.98), 'พอหันกลับมา  ทางลงบันไดมีคนยืนเต็ม': (604.76, 608.38),
       'พอหันกลับมา ทางลงบันไดมีคนยืนเต็ม': (604.76, 608.38)}   # one spot where the pauses misled the aligner (checked by ear model)
for row in out:
    if row[2] in FIX:
        row[0], row[1] = FIX[row[2]]
for i, row in enumerate(out):      # keep short lines on screen long enough to read
    nxt = out[i + 1][0] if i + 1 < len(out) else row[1] + 1
    row[1] = round(max(row[1], min(row[0] + 1.0, nxt)), 2)
(ROOT / 'video' / 'build').mkdir(exist_ok=True)
(ROOT / 'video' / 'build' / 'lines.js').write_text('export default ' + json.dumps(out, ensure_ascii=False, indent=0) + ';\n', encoding='utf-8')
d = [b - a for a, b, *_ in out]
print(len(out), 'lines, end', out[-1][1], 'shortest', round(min(d), 2), 'longest', round(max(d), 2))
for a, b, t, s, sec in out:
    r = len(re.sub(r'[\s".]', '', t)) / max(0.05, b - a)
    if (r > 22 or r < 4) and len(t) > 8:
        print('  check', a, b, round(r, 1), t)
