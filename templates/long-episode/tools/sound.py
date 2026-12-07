#!/usr/bin/env python3
"""sound.py -> video/sound.json : effects and ambience placed on script lines (then run skill tools/audio.py)."""
import json
from pathlib import Path
V = Path(__file__).resolve().parent.parent / 'video'
L = json.loads((V / 'build' / 'lines.js').read_text(encoding='utf-8')[len('export default '):].rstrip(';\n'))
T = lambda i: L[i][0]
E = lambda i: L[i][1]
dur = int(L[-1][1] + 3.5) + 1
ev = []
def at(i, kind, off=0.0, d=None):
    ev.append({'t': round(T(i) + off, 2), 'type': kind, **({'d': round(d, 2)} if d else {})})
def span(a, b, kind):
    at(a, kind, 0, E(b) - T(a))

for i in (0, 3, 14, 17, 52, 80, 107, 132, 160, 194, 227, 238, 277, 312, 352):
    at(i, 'hit' if i in (14, 194) else 'thud')
for i in (9, 13, 77, 79, 105, 130, 159, 203, 284, 346):            # notebook pages
    at(i, 'paper', -0.15)
for i in (43, 44, 45, 46, 47, 48, 49):                              # the rules
    at(i, 'pop')
for i in (84, 93, 216):                                            # knocking
    for k in range(3):
        at(i, 'knock', 0.1 + k * 0.45)
at(96, 'knock'); at(98, 'creak'); at(65, 'creak'); at(66, 'creak', 1.2); at(118, 'creak'); at(127, 'thud')
for i in (58, 63):
    at(i, 'thud', -0.1)
at(138, 'msg'); at(139, 'creak', 0.4); at(151, 'creak'); at(151, 'thud', 1.9)
at(108, 'msg'); at(155, 'buzz', 0, 1.8); at(170, 'buzz', 0, 2.4); at(341, 'buzz', 0, 2.2); at(343, 'msg'); at(278, 'msg')
for i in (248, 249, 255, 258):                                      # the copier
    at(i, 'paper'); at(i, 'thud', 0.45)
at(264, 'hit'); at(266, 'paper', 0.5)
span(68, 69, 'footsteps'); at(70, 'footsteps', 0, 1.6); at(102, 'footsteps', 0, 1.6); at(161, 'footsteps', 0, 2.4); at(164, 'footsteps', 0, 2.4)
span(186, 188, 'footsteps'); span(214, 215, 'footsteps'); span(279, 280, 'footsteps'); at(225, 'thud', 1.6); at(295, 'footsteps', 0, 2)
for a, b in ((75, 78), (91, 99), (142, 147), (178, 184), (208, 213), (259, 263), (294, 298), (303, 307), (347, 351)):
    span(a, b, 'drone')
for a, b in ((92, 95), (182, 184), (209, 213), (259, 261)):
    span(a, b, 'heartbeat')
for i in (117, 144, 178, 213, 256, 302, 349):                       # build-up into a scare
    at(i, 'riser', -1.8, 1.8)
    at(i, 'hit')
at(196, 'ticks', 0, 4); at(226, 'ticks', 0, 3)

fluor = [[T(a), E(b)] for a, b in ((54, 55), (80, 99), (110, 111), (121, 124), (137, 153), (161, 185), (207, 208), (241, 246), (279, 281))]
scary = [(T(a), E(b), g) for a, b, g in ((63, 66, .25), (91, 101, .25), (115, 126, .35), (142, 150, .25), (176, 192, .3), (208, 213, .45), (256, 264, .25), (292, 298, .25), (302, 307, .4), (344, 351, .2))]
cfg = {'dur': dur, 'fluor': [[round(a, 2), round(b, 2)] for a, b in fluor], 'events': sorted(ev, key=lambda e: e['t']),
       'music': {'duck': [[round(a, 2), round(b, 2), g] for a, b, g in scary]}}
(V / 'sound.json').write_text(json.dumps(cfg, ensure_ascii=False), encoding='utf-8')
print('dur', dur, 'events', len(ev))
