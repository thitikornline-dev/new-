#!/usr/bin/env python3
"""audio.py PROJECT  ->  PROJECT/build/{sfx,amb,mus}.wav (48 kHz mono, synthesized, no samples)

Reads PROJECT/sound.json:
  { "dur": 21.5,
    "fluor": [[start, end], ...],                    fluorescent-tube hum
    "events": [{"t": 6.4, "type": "pop"}, {"t": 10, "type": "footsteps", "d": 2.5}, ...],
    "music": {"duck": [[start, end, gain]], "cut": 19.6} }

event types: pop msg knock thud hit paper creak
             footsteps(d) ticks(d) buzz(d) heartbeat(d) riser(d) drone(d)
"""
import json
import sys
import wave
from pathlib import Path

import numpy as np

RATE = 48000
rng = np.random.default_rng(11)


def times(seconds):
    return np.arange(int(seconds * RATE)) / RATE


def noise(seconds, low, high):
    """White noise limited to a frequency band."""
    n = int(seconds * RATE)
    spectrum = np.fft.rfft(rng.standard_normal(n))
    freqs = np.fft.rfftfreq(n, 1 / RATE)
    spectrum[(freqs < low) | (freqs > high)] = 0
    out = np.fft.irfft(spectrum, n)
    return out / (np.abs(out).max() or 1)


def fade(signal, attack, release):
    out = signal.copy()
    a, r = min(len(out), int(attack * RATE)), min(len(out), int(release * RATE))
    if a:
        out[:a] *= np.linspace(0, 1, a)
    if r:
        out[-r:] *= np.linspace(1, 0, r)
    return out


def tone(freq, seconds, decay, gain):
    t = times(seconds)
    return fade(np.sin(2 * np.pi * freq * t) * np.exp(-decay * t) * gain, 0.003, 0.01)


def drum(freq, seconds, decay, gain):
    """A low body that drops in pitch, with a short click of noise on top."""
    t = times(seconds)
    sweep = freq * (0.6 + 0.4 * np.exp(-18 * t))
    body = np.sin(2 * np.pi * np.cumsum(sweep) / RATE) * np.exp(-decay * t)
    click = noise(seconds, 80, 1500) * np.exp(-60 * t) * 0.35
    return fade((body + click) * gain, 0.002, 0.02)


def place(track, start, sound):
    i = int(start * RATE)
    if 0 <= i < len(track):
        n = min(len(sound), len(track) - i)
        track[i:i + n] += sound[:n]


def event(sfx, amb, start, kind, length):
    if kind == 'pop':
        place(sfx, start, tone(rng.uniform(700, 950), 0.12, 38, 0.22))
    elif kind == 'msg':
        place(sfx, start, tone(1180, 0.12, 22, 0.16))
        place(sfx, start + 0.1, tone(1570, 0.2, 16, 0.16))
    elif kind in ('knock', 'thud'):
        place(sfx, start, drum(110 if kind == 'knock' else 70, 0.4, 13, 0.75))
    elif kind == 'hit':
        place(sfx, start, drum(46, 2.4, 1.8, 0.9))
        place(sfx, start, fade(noise(1.4, 60, 1800), 0.005, 1.35) * 0.22)
    elif kind == 'paper':
        place(sfx, start, fade(noise(0.45, 1800, 6500), 0.03, 0.3) * 0.14)
    elif kind == 'creak':
        t = times(0.9)
        wobble = np.sin(2 * np.pi * np.cumsum(330 + 140 * t + 45 * np.sin(2 * np.pi * 19 * t)) / RATE)
        place(sfx, start, fade(wobble, 0.08, 0.35) * 0.08)
    elif kind == 'footsteps':
        for when in np.arange(start, start + length, 0.44):
            place(sfx, when, drum(150 * rng.uniform(0.9, 1.1), 0.14, 34, 0.24))
    elif kind == 'ticks':
        for when in np.arange(start, start + length, 0.33):
            place(sfx, when, tone(2900, 0.03, 120, 0.12))
    elif kind == 'buzz':
        for when in np.arange(start, start + length, 0.62):
            t = times(0.34)
            place(sfx, when, fade(np.sign(np.sin(2 * np.pi * 165 * t)), 0.01, 0.05) * 0.05)
    elif kind == 'heartbeat':
        for when in np.arange(start, start + length, 0.66):
            place(sfx, when, drum(56, 0.22, 20, 0.45))
            place(sfx, when + 0.19, drum(50, 0.22, 22, 0.3))
    elif kind == 'riser':
        swell = noise(length, 350, 3200) * np.linspace(0, 1, int(length * RATE)) ** 3
        place(sfx, start, fade(swell, 0.01, 0.03) * 0.16)
    elif kind == 'drone':
        t = times(length)
        low = np.sin(2 * np.pi * 38 * t) + 0.5 * np.sin(2 * np.pi * 57.2 * t)
        place(amb, start, fade(low, 0.7, 0.9) * 0.11)
    else:
        print('unknown event type:', kind)


def music(track, until):
    """Slow minor-key pad with a sparse bell on top."""
    hz = lambda note: 440 * 2 ** ((note - 69) / 12)
    chords = [(45, 52, 60), (41, 48, 57), (38, 45, 53), (40, 47, 56)]
    for i, start in enumerate(np.arange(0, until, 7.0)):
        t = times(8.4)
        pad = sum(np.sin(2 * np.pi * hz(n) * d * t) for n in chords[i % 4] for d in (0.998, 1.002))
        place(track, start, fade(pad, 2.2, 2.0) * 0.022)
    bells = [81, 76, 72, 74, 76, 69, 71, 72]
    for i, start in enumerate(np.arange(0.8, max(0.8, until - 1.5), 3.2)):
        freq = hz(bells[i % len(bells)])
        place(track, start, tone(freq, 1.8, 3.2, 0.045) + tone(freq * 2.01, 1.8, 6, 0.012))


def save(path, signal):
    pcm = (np.clip(signal, -1, 1) * 32767).astype('<i2')
    with wave.open(str(path), 'wb') as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes(pcm.tobytes())


def main():
    project = Path(sys.argv[1])
    cfg = json.loads((project / 'sound.json').read_text(encoding='utf-8'))
    build = project / 'build'
    build.mkdir(exist_ok=True)
    total = cfg['dur']
    size = int(total * RATE)
    sfx, mus = np.zeros(size), np.zeros(size)
    amb = noise(total, 60, 500) * 0.045

    for start, end in cfg.get('fluor', []):
        t = times(end - start)
        hum = np.sin(2 * np.pi * 100 * t) + 0.35 * np.sin(2 * np.pi * 200 * t)
        place(amb, start, fade(hum, 0.3, 0.3) * 0.01)
    for e in cfg.get('events', []):
        event(sfx, amb, e['t'], e['type'], e.get('d', 1.0))

    settings = cfg.get('music', {})
    cut = min(settings.get('cut', total), total)
    music(mus, cut)
    gain = np.ones(size)
    for start, end, level in settings.get('duck', []):
        gain[int(start * RATE):int(end * RATE)] *= level
    gain[int(cut * RATE):] = 0
    # smooth the gain steps so ducking and the cut do not click
    window = int(0.04 * RATE)
    gain = np.convolve(gain, np.ones(window) / window, mode='same')
    mus *= gain

    ending = np.ones(size)
    tail = min(size, int(1.2 * RATE))
    ending[-tail:] = np.linspace(1, 0, tail)
    for name, track in (('sfx', sfx), ('amb', amb), ('mus', mus)):
        save(build / f'{name}.wav', track[:size] * ending)
    print('ok build/sfx.wav amb.wav mus.wav')


if __name__ == '__main__':
    main()
