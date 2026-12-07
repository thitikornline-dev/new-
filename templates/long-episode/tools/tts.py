#!/usr/bin/env python3
"""tts.py [section numbers...]  ->  voice/NN.wav, one file per [section] of script.txt (OpenRouter, Gemini TTS).
The key comes from $OPENROUTER_API_KEY or a note.txt next to the episode folder (never inside the skill) and is never printed. Existing files are kept (delete one to redo it)."""
import os, json, re, sys, wave, urllib.request, urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODEL, VOICE, RATE = 'google/gemini-3.8-flash-tts', 'Puck', 24000
STYLE = ('Thai ghost story told by a young male university student about his own experience. '
         'Natural storytelling at a brisk conversational pace with short pauses. Hushed and tense in scary moments, '
         'dry and playful on jokes. Keep the same voice and energy throughout.')


def sections():
    out, name, lines = [], None, []
    for line in (ROOT / 'script.txt').read_text(encoding='utf-8').splitlines():
        head = re.fullmatch(r'\[(.+)\]', line.strip())
        if head:
            if lines:
                out.append((name, lines))
            name, lines = head[1], []
        elif line.strip():
            lines.append(re.sub(r'\s{2,}', ' ', line.strip()))
    out.append((name, lines))
    return out


def main():
    key = os.environ.get('OPENROUTER_API_KEY') or next(p for p in (ROOT / 'note.txt', ROOT.parent / 'note.txt') if p.exists()).read_text().strip()
    wanted = {int(a) for a in sys.argv[1:]}
    (ROOT / 'voice').mkdir(exist_ok=True)
    for i, (name, lines) in enumerate(sections(), 1):
        out = ROOT / 'voice' / f'{i:02d}.wav'
        if (wanted and i not in wanted) or out.exists():
            continue
        body = {'model': MODEL, 'voice': VOICE, 'input': '\n'.join(lines), 'instructions': STYLE, 'response_format': 'pcm'}
        req = urllib.request.Request('https://openrouter.ai/api/v1/audio/speech', json.dumps(body).encode(),
                                     {'Authorization': f'Bearer {key}', 'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(req, timeout=600) as r:
                kind, pcm = r.headers.get('Content-Type', ''), r.read()
        except urllib.error.HTTPError as e:
            sys.exit(f'section {i} [{name}] HTTP {e.code}: {e.read()[:500].decode(errors="replace")}')
        if 'json' in kind or len(pcm) < RATE:
            sys.exit(f'section {i} unexpected response {kind}: {pcm[:300]!r}')
        with wave.open(str(out), 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes(pcm)
        chars = len(re.sub(r'[\s".,]', '', ''.join(lines)))
        sec = len(pcm) / 2 / RATE
        print(f'{i:02d} [{name}] {sec:.1f}s {chars} chars ({chars / sec * 60:.0f}/min) {kind}', flush=True)


if __name__ == '__main__':
    main()
