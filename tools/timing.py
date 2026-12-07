#!/usr/bin/env python3
"""timing.py PROJECT [--asr]

Analyses PROJECT/vo.mp3 and writes into PROJECT/build:
  env.js         window.ENV = voice loudness per video frame (drives lip movement)
  islands.json   [[start, end], ...] stretches of speech between pauses
  subs_draft.js  script.txt phrases laid over those stretches (a draft: check by ear)
  asr.txt        with --asr, what Whisper hears in each stretch

script.txt: phrases are separated by two spaces, '|' or new lines; [bracketed notes] are skipped.
"""
import argparse
import json
import os
import re
import subprocess
from pathlib import Path

import numpy as np

FPS = 30


def decode(path, rate):
    raw = subprocess.run(
        ['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(rate), '-f', 'f32le', '-'],
        capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def loudness(samples, rate, hop_seconds):
    hop = int(rate * hop_seconds)
    count = len(samples) // hop
    frames = samples[:count * hop].reshape(count, hop)
    return np.sqrt((frames ** 2).mean(axis=1))


def speech_stretches(samples, rate, floor_db=-35.0, min_pause=0.18, min_speech=0.12):
    step = 0.01
    voiced = loudness(samples, rate, step) > 10 ** (floor_db / 20)
    spans = []
    for index in np.flatnonzero(voiced):
        start, end = index * step, (index + 1) * step
        if spans and start - spans[-1][1] < min_pause:
            spans[-1][1] = end
        else:
            spans.append([start, end])
    return [[round(float(a), 2), round(float(b), 2)] for a, b in spans if b - a >= min_speech]


def phrases_of(script):
    text = re.sub(r'\[.*?\]', '', script)
    return [p.strip() for p in re.split(r'\n|\||\s{2,}', text) if p.strip()]


def draft_subtitles(phrases, spans):
    """Give each phrase a share of the total speaking time proportional to its length."""
    if not phrases or not spans:
        return []
    lengths = np.array([len(p) for p in phrases], dtype=float)
    spoken = np.array([b - a for a, b in spans])
    edges = np.concatenate([[0], np.cumsum(spoken)])

    def to_clock(position, is_start):
        # position is in "seconds of speech"; convert it to a time in the recording
        side = 'right' if is_start else 'left'
        i = int(np.clip(np.searchsorted(edges, position, side=side) - 1, 0, len(spans) - 1))
        return spans[i][0] + (position - edges[i])

    marks = np.concatenate([[0], np.cumsum(lengths)]) / lengths.sum() * edges[-1]
    # snap phrase boundaries to a nearby pause, which is where they usually belong
    for k in range(1, len(marks) - 1):
        nearest = edges[np.abs(edges - marks[k]).argmin()]
        if abs(nearest - marks[k]) < 0.7 and marks[k - 1] < nearest < marks[k + 1]:
            marks[k] = nearest
    return [[round(float(to_clock(marks[k], True)), 2), round(float(to_clock(marks[k + 1], False)) + 0.1, 2), p]
            for k, p in enumerate(phrases)]


def transcribe(vo, spans, out):
    import sherpa_onnx
    model = Path(os.environ.get('WHISPER_DIR', '~/asr/sherpa-onnx-whisper-turbo')).expanduser()
    recognizer = sherpa_onnx.OfflineRecognizer.from_whisper(
        encoder=str(model / 'turbo-encoder.int8.onnx'), decoder=str(model / 'turbo-decoder.int8.onnx'),
        tokens=str(model / 'turbo-tokens.txt'), language='th', task='transcribe', num_threads=4)
    audio = decode(vo, 16000)
    lines = []
    for start, end in spans:
        stream = recognizer.create_stream()
        # Thai needs more tokens per second than the library's default, or text is cut off
        if hasattr(stream, 'set_option'):
            stream.set_option('max_tokens_per_second', '30')
        stream.accept_waveform(16000, audio[int(max(0, start - 0.1) * 16000):int((end + 0.1) * 16000)])
        recognizer.decode_stream(stream)
        lines.append(f'{start:6.2f}-{end:6.2f} {stream.result.text}')
    out.write_text('\n'.join(lines) + '\n', encoding='utf-8')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('project', type=Path)
    parser.add_argument('--asr', action='store_true')
    args = parser.parse_args()
    vo = args.project / 'vo.mp3'
    build = args.project / 'build'
    build.mkdir(exist_ok=True)

    samples = decode(vo, 48000)
    level = loudness(samples, 48000, 1 / FPS)
    level = level / (level.max() or 1)
    (build / 'env.js').write_text('window.ENV=' + json.dumps([round(float(v), 3) for v in level]) + ';')

    spans = speech_stretches(samples, 48000)
    (build / 'islands.json').write_text(json.dumps(spans))
    print(f'voice {len(samples) / 48000:.2f}s, {len(spans)} stretches of speech')

    script = args.project / 'script.txt'
    if script.exists():
        subs = draft_subtitles(phrases_of(script.read_text(encoding='utf-8')), spans)
        body = ',\n'.join('  ' + json.dumps(s, ensure_ascii=False) for s in subs)
        (build / 'subs_draft.js').write_text(f'subs: [\n{body}\n],\n', encoding='utf-8')
        print(f'{len(subs)} subtitle phrases -> build/subs_draft.js')
    if args.asr:
        transcribe(vo, spans, build / 'asr.txt')
        print('transcript -> build/asr.txt')


if __name__ == '__main__':
    main()
