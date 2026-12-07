#!/usr/bin/env python3
"""Transcribe voice/NN.wav with local Whisper and report how much of each section's text was heard."""
import difflib, re, subprocess, sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tts import ROOT, sections
sys.path.append(str(Path.home() / '.claude' / 'skills' / 'story3d-cartoon' / 'tools'))
from timing import decode, speech_stretches, transcribe

norm = lambda t: re.sub(r'[^ก-๙a-z0-9]', '', t.lower())
(ROOT / 'voice' / 'asr').mkdir(exist_ok=True)
for i, (name, lines) in enumerate(sections(), 1):
    wav = ROOT / 'voice' / f'{i:02d}.wav'
    out = ROOT / 'voice' / 'asr' / f'{i:02d}.txt'
    if not out.exists():
        spans = speech_stretches(decode(wav, 48000), 48000)
        merged = []                       # join short stretches into chunks Whisper can take (<28 s)
        for a, b in spans:
            if merged and b - merged[-1][0] < 14:
                merged[-1][1] = b
            else:
                merged.append([a, b])
        transcribe(wav, merged, out)
    heard = norm(''.join(l[14:] for l in out.read_text(encoding='utf-8').splitlines()))
    m = difflib.SequenceMatcher(None, norm(''.join(lines)), heard, autojunk=False)
    cover = sum(b.size for b in m.get_matching_blocks()) / len(norm(''.join(lines)))
    # lines with little or no match are candidates for being skipped
    missing, pos = [], 0
    hit = np.zeros(len(m.a), bool)
    for b in m.get_matching_blocks():
        hit[b.a:b.a + b.size] = True
    for line in lines:
        n = len(norm(line))
        if n and hit[pos:pos + n].mean() < 0.4:
            missing.append(line)
        pos += n
    print(f'{i:02d} [{name}] match {cover:.0%} heard/text {len(heard) / len(m.a):.2f}' + (f'  CHECK: {missing}' if missing else ''), flush=True)
