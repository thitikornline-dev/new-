#!/usr/bin/env python3
"""cast.py [--plan]  ->  voice/cast/*.wav (one per run of lines by the same speaker), vo.mp3, voice/timeline.json
Quoted lines are assigned to characters in SPEAKERS (in script order, per section). Clips are cached by
content, so only changed lines are generated (and paid for) again."""
import os, hashlib, json, re, subprocess, sys, urllib.request, urllib.error, wave
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tts import ROOT, MODEL, RATE, STYLE, sections

CAST = {  # speaker: (voice, delivery)
    'ton':     ('Puck', STYLE),
    'boy':     ('Fenrir', 'A big, loud, easily scared Thai male university student talking to his best friend. Casual and lively.'),
    'fake':    ('Fenrir', 'A Thai male university student talking to his best friend. Casual and lively, friendly.'),
    'creepy':  ('Fenrir', 'Something imitating a young man. Slow, soft, flat and unsettling, with a smile in the voice.'),
    'lung':    ('Algenib', 'An older Thai security guard, hoarse from fever, plain and kind, serious when warning.'),
    'ajarn':   ('Sadaltager', 'A Thai university lecturer speaking to a class at the end of a lesson. Matter-of-fact.'),
    'ghost_t': ('Charon', 'A ghostly Thai lecturer. Slow, cold, formal and quiet.'),
    'girl':    ('Leda', 'A young Thai woman, very soft, polite and a little eerie.'),
    'mom':     ('Gacrux', 'A middle-aged Thai mother calling her child gently and warmly, slightly too sweet.'),
}
SPEAKERS = {  # section number: speaker of each quoted phrase, in order
    3: 'ajarn ajarn ajarn boy', 4: 'lung lung lung', 5: 'ton', 6: 'girl girl girl girl',
    7: 'ghost_t ghost_t ton ghost_t', 8: 'mom creepy',
    9: 'fake boy boy creepy boy creepy creepy creepy',
    10: 'mom ghost_t girl girl girl', 11: 'boy', 12: 'girl creepy boy',
    13: 'fake ton fake fake fake', 14: 'lung lung lung lung lung lung lung lung lung fake fake creepy',
}


def runs():
    """[(section, speaker, text)] in reading order, neighbours by the same speaker merged."""
    out = []
    for i, (name, lines) in enumerate(sections(), 1):
        who = SPEAKERS.get(i, '').split()
        quotes = sum(len(re.findall(r'"[^"]+"', l)) for l in lines)
        assert quotes == len(who), f'section {i} [{name}]: {quotes} quotes, {len(who)} speakers listed'
        parts, k = [], 0
        for line in lines:
            for n, piece in enumerate(re.split(r'"([^"]+)"', line)):
                if not piece.strip():
                    continue
                speaker = 'ton'
                if n % 2:
                    speaker, k = who[k], k + 1
                parts.append((speaker, piece.strip()))
        for speaker, text in parts:
            if out and out[-1][0] == i and out[-1][1] == speaker:
                out[-1][2] += '\n' + text
            else:
                out.append([i, speaker, text])
    return out


def clip_path(speaker, text):
    voice, style = CAST[speaker]
    return ROOT / 'voice' / 'cast' / (hashlib.sha1(f'{voice}|{style}|{text}'.encode()).hexdigest()[:16] + '.wav')


def generate(job, key):
    speaker, text = job
    voice, style = CAST[speaker]
    body = {'model': MODEL, 'voice': voice, 'input': text, 'instructions': style, 'response_format': 'pcm'}
    req = urllib.request.Request('https://openrouter.ai/api/v1/audio/speech', json.dumps(body).encode(),
                                 {'Authorization': f'Bearer {key}', 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            kind, pcm = r.headers.get('Content-Type', ''), r.read()
    except urllib.error.HTTPError as e:
        return f'{speaker} {text[:30]!r} HTTP {e.code}: {e.read()[:300].decode(errors="replace")}'
    except OSError as e:
        return f'{speaker} {text[:30]!r}: {e}'
    if 'json' in kind or len(pcm) < RATE // 5:
        return f'{speaker} {text[:30]!r} unexpected response {kind}'
    with wave.open(str(clip_path(speaker, text)), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes(pcm)


def load(path):
    """Clip as floats, silence trimmed off both ends, speech level evened out."""
    with wave.open(str(path)) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float64) / 32768
    hop = RATE // 100
    rms = np.sqrt((x[:len(x) // hop * hop].reshape(-1, hop) ** 2).mean(axis=1))
    voiced = np.flatnonzero(rms > 10 ** (-42 / 20))
    assert len(voiced), f'silent clip {path}'
    x = x[max(0, voiced[0] - 5) * hop:(voiced[-1] + 9) * hop]
    level = np.sqrt((rms[voiced] ** 2).mean())
    gain = min(10 ** (-20 / 20) / level, 0.97 / np.abs(x).max())
    return x * gain


def main():
    todo = runs()
    (ROOT / 'voice' / 'cast').mkdir(parents=True, exist_ok=True)
    jobs = list(dict.fromkeys((s, t) for _, s, t in todo if not clip_path(s, t).exists()))
    count = {}
    for _, s, _t in todo:
        count[s] = count.get(s, 0) + 1
    print('runs', len(todo), 'to generate', len(jobs), 'chars', sum(len(t) for _, t in jobs), count, flush=True)
    if '--plan' in sys.argv:
        return
    key = os.environ.get('OPENROUTER_API_KEY') or next(p for p in (ROOT / 'note.txt', ROOT.parent / 'note.txt') if p.exists()).read_text().strip()
    if jobs:
        error = generate(jobs[0], key)        # one first: stop early if the key or request is wrong
        if error:
            sys.exit(error)
        for job in jobs[1:]:                  # one at a time: parallel requests can exceed the credit hold (HTTP 402)
            error = generate(job, key)
            if error:
                sys.exit(error)
    audio, timeline, t, last = [], [], 0.0, None
    for sec, speaker, text in todo:
        if last:
            gap = 0.8 if sec != last[0] else 0.45 if speaker != last[1] else 0.3
            audio.append(np.zeros(int(gap * RATE))); t += len(audio[-1]) / RATE
        x = load(clip_path(speaker, text))
        audio.append(x)
        timeline.append({'section': sec, 'speaker': speaker, 'start': round(t, 2), 'end': round(t + len(x) / RATE, 2), 'text': text})
        t += len(x) / RATE; last = (sec, speaker)
    pcm = (np.clip(np.concatenate(audio), -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-',
                    '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-b:a', '192k', str(ROOT / 'vo.mp3')],
                   input=pcm, check=True)
    (ROOT / 'voice' / 'timeline.json').write_text(json.dumps(timeline, ensure_ascii=False, indent=1), encoding='utf-8')
    slow = [(round((e['end'] - e['start']), 1), e['speaker'], e['text']) for e in timeline
            if (e['end'] - e['start']) > 2 + len(re.sub(r'[\s".]', '', e['text'])) / 5]
    print(f'vo.mp3 {int(t // 60)}:{int(t % 60):02d}')
    print('suspiciously long clips:', slow)


if __name__ == '__main__':
    main()
