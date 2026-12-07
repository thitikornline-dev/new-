#!/usr/bin/env python3
"""score.py -> mood music + sound effects + ambience for the episode, all synthesized (no samples).

  python3 tools/score.py            -> video/build/score/{music,sfx,amb}.wav, mix_{music,nomusic}.wav,
                                       loud_{music,nomusic}.m4a, sample.m4a
Cues are placed on script line numbers (video/build/lines.js), so they follow the voice.
"""
import json
import subprocess
import sys
import wave
from functools import lru_cache
from pathlib import Path

import numpy as np

SR = 48000
V = Path(__file__).resolve().parent.parent / 'video'
OUT = V / 'build' / 'score'
L = json.loads((V / 'build' / 'lines.js').read_text(encoding='utf-8')[len('export default '):].rstrip(';\n'))
DUR = json.loads((V / 'sound.json').read_text(encoding='utf-8'))['dur']
N = int(DUR * SR)
rng = np.random.default_rng(7)
T = lambda i: L[i][0]
E = lambda i: L[i][1]
F = np.float32


# ---------------------------------------------------------------- basics
def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(sec):
    return np.arange(int(sec * SR), dtype=F) / F(SR)


def noise(sec, lo, hi):
    n = int(sec * SR)
    sp = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    sp *= 1 / (1 + (lo / (f + 1)) ** 4) / (1 + (f / hi) ** 4)
    x = np.fft.irfft(sp, n).astype(F)
    return x / (np.abs(x).max() or 1)


def fade(x, a=0.005, r=0.02):
    x = x.astype(F, copy=True)
    na, nr = min(len(x), int(a * SR)), min(len(x), int(r * SR))
    if na:
        x[:na] *= np.linspace(0, 1, na, dtype=F)
    if nr:
        x[-nr:] *= np.linspace(1, 0, nr, dtype=F)
    return x


def add(track, at, x, g=1.0):
    i = int(at * SR)
    if i < 0:
        x, i = x[-i:], 0
    n = min(len(x), len(track) - i)
    if n > 0:
        track[i:i + n] += x[:n] * F(g)


def sine(f, t):
    return np.sin(2 * np.pi * f * t, dtype=F)


def sweep(freqs):
    return np.sin(2 * np.pi * np.cumsum(freqs, dtype=np.float64) / SR).astype(F)


# ---------------------------------------------------------------- instruments
@lru_cache(maxsize=512)
def pluck(m, sec=0.9):
    """ukulele / pizzicato: harmonics that die faster the higher they are"""
    t, f = tt(sec), hz(m)
    x = sum(sine(f * k, t) * np.exp(-t * (3.5 + 2.8 * k)) / k ** 1.2 for k in range(1, 8))
    return fade(x, 0.003, 0.05) * F(0.5)


@lru_cache(maxsize=512)
def piano(m, sec=3.0):
    t, f = tt(sec), hz(m)
    x = sum(sine(f * k * (1 + 0.0004 * k * k), t) * np.exp(-t * (0.9 + 0.75 * k)) / k ** 1.6 for k in range(1, 9))
    return fade(x, 0.004, 0.2) * F(0.5)


@lru_cache(maxsize=256)
def bell(m, sec=2.4):
    """music box"""
    t, f = tt(sec), hz(m)
    x = sine(f, t) * np.exp(-2.2 * t) + 0.35 * sine(f * 2.76, t) * np.exp(-5 * t) + 0.15 * sine(f * 5.4, t) * np.exp(-9 * t)
    return fade(x, 0.002, 0.1) * F(0.5)


@lru_cache(maxsize=256)
def marimba(m, sec=0.8):
    t, f = tt(sec), hz(m)
    return fade(sine(f, t) * np.exp(-6 * t) + 0.3 * sine(f * 4, t) * np.exp(-18 * t), 0.002, 0.05) * F(0.5)


@lru_cache(maxsize=256)
def bass(m, sec=0.6):
    t, f = tt(sec), hz(m)
    return fade((sine(f, t) + 0.35 * sine(2 * f, t) + 0.12 * sine(3 * f, t)) * np.exp(-3.2 * t), 0.006, 0.06) * F(0.6)


@lru_cache(maxsize=128)
def pad(notes, sec):
    t = tt(sec)
    x = np.zeros_like(t)
    for m in notes:
        for d in (0.996, 1.004):
            f = hz(m) * d
            x += sine(f, t) + 0.28 * sine(2 * f, t) + 0.1 * sine(3 * f, t)
    return fade(x / F(len(notes) * 2.4), min(1.6, sec / 3), min(1.8, sec / 3))


def strings(notes, sec, trem=7.0, swell=True):
    """bowed tremolo cluster for suspense"""
    t = tt(sec)
    x = np.zeros_like(t)
    for m in notes:
        f = hz(m)
        vib = 1 + 0.004 * sine(5.3, t + F(rng.uniform(0, 1)))
        ph = np.cumsum(f * vib, dtype=np.float64) / SR
        x += sum(np.sin(2 * np.pi * k * ph).astype(F) / k ** 1.5 for k in range(1, 6))
    x /= F(len(notes) * 1.8)
    x *= 0.65 + 0.35 * sine(trem, t)
    if swell:
        x *= np.linspace(0.35, 1.0, len(t), dtype=F)
    return fade(x, min(1.2, sec / 3), min(0.8, sec / 4))


def kick(g=1.0, f=58):
    t = tt(0.35)
    return fade(sweep(f * (1 + 1.6 * np.exp(-30 * t))) * np.exp(-11 * t), 0.002, 0.05) * F(g)


@lru_cache(maxsize=8)
def shaker(g=1.0):
    return fade(noise(0.09, 4500, 11000) * np.exp(-40 * tt(0.09)), 0.008, 0.03) * F(g)


@lru_cache(maxsize=8)
def wood(f=900):
    t = tt(0.09)
    return fade(sine(f, t) * np.exp(-55 * t) + 0.4 * sine(f * 2.3, t) * np.exp(-80 * t), 0.001, 0.01)


def taiko(g=1.0):
    t = tt(0.7)
    return fade(sweep(90 * (0.7 + 0.3 * np.exp(-14 * t))) * np.exp(-6 * t) + noise(0.7, 80, 900) * np.exp(-30 * t) * 0.5, 0.002, 0.1) * F(g)


# ---------------------------------------------------------------- moods: each writes `sec` seconds into buffer m
def beat_grid(sec, bpm):
    b = 60 / bpm
    return b, int(sec / b) + 1


def m_light(m, sec):
    """relaxed and sunny: ukulele, bass, shaker, a small marimba tune"""
    b, n = beat_grid(sec, 92)
    chords = [(60, 64, 67, 72), (57, 60, 64, 69), (53, 57, 60, 65), (55, 59, 62, 67)]
    tune = [76, None, 79, 76, 74, None, 72, None, 72, None, 76, 74, 72, None, 69, None]
    for i in range(n):
        c = chords[(i // 4) % 4]
        for k, o in ((0, 0), (0.5, 2), (0.75, 1)):
            add(m, (i + k) * b, pluck(c[(o + i) % 4]), 0.34)
        if i % 2 == 0:
            add(m, i * b, bass(c[0] - 24 if i % 4 == 0 else c[2] - 24), 0.5)
        add(m, (i + 0.5) * b, shaker(), 0.09)
        note = tune[i % len(tune)]
        if note and (i // 16) % 2 == 1:
            add(m, i * b, marimba(note), 0.3)


def m_comedy(m, sec):
    """cheeky: tiptoeing bass, wood block, short marimba answers"""
    b, n = beat_grid(sec, 104)
    walk = [41, 45, 48, 50, 51, 50, 48, 45]
    reply = {6: 77, 6.5: 81, 7: 84, 14: 82, 14.5: 79, 15: 76}
    for i in range(n):
        add(m, i * b, pluck(walk[i % 8], 0.5), 0.75)
        add(m, (i + 0.5) * b, wood(1100 if i % 2 else 820), 0.12)
        if i % 4 == 2:
            for note in (65, 69, 72):
                add(m, i * b, pluck(note, 0.4), 0.2)
    for i in range(n):
        for off, note in reply.items():
            if i % 16 == int(off):
                add(m, (i + off % 1) * b, marimba(note), 0.35)


def m_mystery(m, sec):
    """music box over a low minor pad"""
    for i, at in enumerate(np.arange(0, sec, 8.0)):
        add(m, at, pad([(45, 52, 60), (41, 48, 57), (38, 45, 53), (40, 47, 56)][i % 4], 9.0), 0.4)
    tune = [76, 72, 71, 69, 72, 71, 68, 64, 76, 77, 76, 72, 74, 71, 69, None]
    for i, at in enumerate(np.arange(0.6, sec - 0.5, 1.05)):
        note = tune[i % len(tune)]
        if note:
            add(m, at, bell(note), 0.2)


def m_sneak(m, sec):
    """walking the dark floors: pizzicato steps, ticking, held dread underneath"""
    b, n = beat_grid(sec, 78)
    line = [38, None, 41, None, 44, 43, None, None, 38, None, 41, None, 46, 45, 44, None]
    for i in range(n * 2):
        note = line[i % 16]
        if note:
            add(m, i * b / 2, pluck(note + 12, 0.5), 0.5)
            add(m, i * b / 2, bass(note), 0.3)
        if i % 4 == 2:
            add(m, i * b / 2, wood(1500), 0.07)
    for at in np.arange(0, sec, 9.2):
        add(m, at, pad((50, 53, 56), 10.0), 0.24)
    for at in np.arange(6.0, sec - 2, 12.3):
        add(m, at, bell(80), 0.08)
        add(m, at + 0.5, bell(79), 0.06)


def m_tension(m, sec):
    """something is wrong: heartbeat low, tremolo strings that keep climbing"""
    t = tt(sec)
    drone = (sine(36.7, t) + 0.6 * sine(55.4, t) + 0.25 * sine(73.9, t)) * (0.75 + 0.25 * sine(0.17, t))
    add(m, 0, fade(drone, 1.0, 1.0), 0.17)
    step = 6.0
    for i, at in enumerate(np.arange(0, sec, step)):
        up = min(i, 6)
        add(m, at, strings((62 + up, 63 + up, 68 + up), min(step + 0.8, sec - at + 0.3)), 0.075 + 0.012 * min(i, 4))
    pace, at = 1.2, 0.3
    while at < sec - 0.4:
        add(m, at, kick(1.0, 48), 0.4)
        add(m, at + 0.22, kick(0.7, 44), 0.35)
        at += pace
        pace = max(0.68, pace * 0.975)
    for at in np.arange(3.7, sec - 2, 5.9):
        add(m, at, piano(34), 0.35)
        add(m, at, piano(35), 0.25)


def m_chase(m, sec):
    """run: driving ostinato, drums, string stabs"""
    b, n = beat_grid(sec, 138)
    ost = [36, 36, 48, 36, 39, 36, 42, 41]
    for i in range(n * 2):
        shift = 1 if (i // 32) % 2 else 0
        add(m, i * b / 2, bass(ost[i % 8] + shift, 0.3), 0.55)
        add(m, i * b / 2, pluck(ost[i % 8] + 24 + shift, 0.3), 0.3)
        add(m, i * b / 2, shaker(), 0.07 if i % 2 else 0.13)
    for i in range(n):
        if i % 4 in (0, 2):
            add(m, i * b, taiko(), 0.42)
        if i % 8 == 7:
            add(m, (i + 0.5) * b, taiko(), 0.32)
        if i % 8 == 0:
            shift = 1 if (i // 16) % 2 else 0
            add(m, i * b, fade(strings((60 + shift, 63 + shift, 66 + shift), 0.7, 14, False), 0.01, 0.4), 0.26)
    for at in np.arange(0, sec, b * 16):
        add(m, at, strings((72, 75), min(b * 16, sec - at + 0.2), 9), 0.06)


def m_sad(m, sec):
    """quiet piano for unease and goodbyes"""
    chords = [(45, 57, 60, 64), (41, 53, 57, 60), (36, 55, 60, 64), (40, 52, 56, 59)]
    for i, at in enumerate(np.arange(0, sec, 4.8)):
        c = chords[i % 4]
        for k, note in enumerate((c[0], c[1], c[2], c[3], c[2])):
            if at + k * 0.8 < sec - 0.3:
                add(m, at + k * 0.8, piano(note), 0.3 if k else 0.4)
        add(m, at, pad(c[1:], 5.6), 0.16)
        if i % 2:
            add(m, at + 3.2, piano(c[3] + 12), 0.18)


def m_hush(m, sec):
    """almost silence: one low note and a far bell, scarier than noise"""
    t = tt(sec)
    add(m, 0, fade((sine(41.2, t) + 0.4 * sine(61.9, t)) * (0.7 + 0.3 * sine(0.11, t)), 2.0, 1.5), 0.12)
    add(m, 0, strings((88, 89), sec, 3.0), 0.016)
    for at in np.arange(2.5, sec - 2, 7.5):
        add(m, at, bell(64), 0.09)


MOODS = {'light': m_light, 'comedy': m_comedy, 'mystery': m_mystery, 'sneak': m_sneak,
         'tension': m_tension, 'chase': m_chase, 'sad': m_sad, 'hush': m_hush}
LEVEL = {'light': 0.8, 'comedy': 0.8, 'mystery': 1.0, 'sneak': 0.9, 'tension': 1.0, 'chase': 0.62, 'sad': 0.9, 'hush': 1.0}

# (first line, mood, fade-in seconds). A tiny fade-in = the mood switches on a beat.
CUES = [
    (0, 'mystery', 0.8), (12, 'tension', 1.5), (17, 'light', 0.05), (27, 'comedy', 0.3), (36, 'mystery', 1.5),
    (52, 'sneak', 1.5), (58, 'tension', 0.5), (62, 'comedy', 0.05), (63, 'tension', 0.05), (68, 'chase', 0.05),
    (71, 'mystery', 0.4), (76, 'tension', 0.3), (80, 'sneak', 1.5), (84, 'tension', 0.8), (101, 'chase', 0.2),
    (102, 'mystery', 0.4), (106, 'comedy', 0.3), (110, 'sneak', 1.0), (114, 'tension', 0.5), (124, 'comedy', 0.05),
    (129, 'mystery', 0.8), (131, 'light', 0.3), (137, 'hush', 1.0), (141, 'tension', 0.3), (155, 'sad', 1.0),
    (159, 'mystery', 0.8), (160, 'sneak', 1.0), (165, 'light', 0.8), (170, 'tension', 0.3), (185, 'chase', 0.3),
    (189, 'tension', 0.3), (194, 'chase', 0.4), (208, 'sneak', 0.4), (211, 'tension', 0.05), (214, 'chase', 0.05),
    (216, 'tension', 0.3), (222, 'sad', 1.0), (227, 'light', 0.8), (232, 'comedy', 0.6), (238, 'sneak', 1.0),
    (244, 'comedy', 0.5), (247, 'tension', 0.8), (265, 'hush', 0.3), (269, 'mystery', 1.0), (277, 'hush', 2.0),
    (282, 'mystery', 1.5), (286, 'sneak', 0.5), (289, 'hush', 0.5), (294, 'tension', 0.05), (297, 'comedy', 0.05),
    (300, 'light', 1.0), (302, 'mystery', 0.6), (308, 'sad', 1.5), (312, 'light', 1.0), (318, 'hush', 0.2),
    (324, 'mystery', 1.5), (332, 'tension', 1.0), (336, 'light', 0.05), (340, 'hush', 0.2), (344, 'tension', 0.6),
    (352, 'sad', 2.0),
]


def build_music():
    mus = np.zeros(N, dtype=F)
    for k, (line, mood, fin) in enumerate(CUES):
        start = max(0.0, T(line) - (0.25 if k else T(line)))
        nxt = CUES[k + 1] if k + 1 < len(CUES) else None
        end = T(nxt[0]) - 0.25 if nxt else DUR - 0.2
        fout = 0.12 if nxt and nxt[2] < 0.1 else min(1.6, (nxt[2] if nxt else 2.5) + 0.6)
        sec = end - start + (fout * 0.7 if nxt else 0)
        buf = np.zeros(int(sec * SR), dtype=F)
        MOODS[mood](buf, sec)
        add(mus, start, fade(buf, fin, fout), LEVEL[mood])
    return mus


# ---------------------------------------------------------------- effects
def knock(g=1.0):
    t = tt(0.3)
    return fade(sweep(190 * (0.7 + 0.3 * np.exp(-40 * t))) * np.exp(-24 * t) + noise(0.3, 200, 2200) * np.exp(-70 * t) * 0.6, 0.001, 0.03) * F(g)


def thud():
    return taiko(0.9)


def hit():
    t = tt(2.8)
    x = sweep(52 * (0.7 + 0.5 * np.exp(-9 * t))) * np.exp(-1.7 * t) + noise(2.8, 50, 2000) * np.exp(-4 * t) * 0.5
    x += strings((50, 51, 57, 58), 2.8, 11, False) * np.exp(-1.8 * t) * 0.6
    return fade(x, 0.003, 0.4)


def click(f=2600, g=1.0):
    x = noise(0.05, f * 0.6, f * 1.8) * np.exp(-130 * tt(0.05))
    return fade(x, 0.001, 0.01) * F(g)


def latch():
    x = np.zeros(int(0.45 * SR), dtype=F)
    add(x, 0, click(1800))
    add(x, 0.11, click(3400), 0.9)
    add(x, 0.11, bell(96, 0.3), 0.35)
    return x


def creak(sec=1.1):
    t = tt(sec)
    f = 210 + 130 * t / sec + 40 * sine(7.3, t) + rng.uniform(-20, 20)
    ph = np.cumsum(f, dtype=np.float64) / SR
    grain = (np.sin(2 * np.pi * np.cumsum(23 + 14 * np.sin(2 * np.pi * 1.7 * t)) / SR) ** 8).astype(F)
    x = sum(np.sin(2 * np.pi * k * ph).astype(F) / k for k in (1, 2, 3, 5))
    return fade(x * (0.25 + grain), 0.1, 0.3) * F(0.35)


def scrape(sec=1.4):
    """chair legs dragged across the floor"""
    t = tt(sec)
    stutter = 0.35 + 0.65 * (np.sin(2 * np.pi * np.cumsum(31 + 12 * np.sin(2 * np.pi * 2.1 * t)) / SR) ** 4).astype(F)
    return fade((noise(sec, 180, 1500) + 0.35 * sweep(300 + 60 * sine(3.1, t))) * stutter, 0.08, 0.25) * F(0.7)


def paper():
    x = noise(0.5, 1600, 7000) * (0.4 + 0.6 * np.abs(noise(0.5, 8, 30)))
    return fade(x, 0.03, 0.25) * F(0.6)


def keys(sec=0.9):
    x = np.zeros(int((sec + 0.4) * SR), dtype=F)
    for at in np.sort(rng.uniform(0, sec, int(sec * 18) + 4)):
        add(x, at, bell(int(rng.choice([98, 101, 103, 106, 108])), 0.28), rng.uniform(0.2, 0.6))
    return x


def drawer():
    x = np.zeros(int(0.9 * SR), dtype=F)
    add(x, 0, fade(noise(0.55, 150, 900), 0.1, 0.1), 0.5)
    add(x, 0.55, knock(0.7))
    return x


def ding():
    t = tt(2.2)
    return fade((sine(1318.5, t) + 0.5 * sine(2637, t) + 0.3 * sine(1975, t)) * np.exp(-2.4 * t), 0.002, 0.2) * F(0.5)


def liftdoor(sec=1.9):
    t = tt(sec)
    x = noise(sec, 90, 700) * 0.8 + 0.25 * sweep(118 + 8 * sine(6, t))
    x = fade(x, 0.25, 0.2)
    add(x, sec - 0.22, knock(0.8))
    return x * F(0.55)


def fan(sec, stop=0.9):
    """ceiling fan: a whoosh per blade, winding down at the end"""
    t = tt(sec)
    speed = np.minimum(1, t / 1.2) * np.clip((sec - t) / stop, 0, 1)
    blade = (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(5.2 * speed) / SR)).astype(F) ** 2
    x = noise(sec, 120, 900) * (0.25 + 0.75 * blade) + 0.2 * sine(94, t)
    return fade(x * speed ** 0.7, 0.05, 0.05) * F(0.5)


def footsteps(sec, pace=0.44, f=2000):
    x = np.zeros(int((sec + 0.3) * SR), dtype=F)
    for at in np.arange(0, sec, pace):
        g = rng.uniform(0.7, 1.0)
        add(x, at, kick(0.55 * g, rng.uniform(75, 95)))
        add(x, at + 0.012, click(f * rng.uniform(0.8, 1.2)), 0.45 * g)
    return x


def ticks(sec):
    x = np.zeros(int((sec + 0.2) * SR), dtype=F)
    for i, at in enumerate(np.arange(0, sec, 0.5)):
        add(x, at, wood(2400 if i % 2 else 1900), 0.8)
    return x


def vibrate(sec):
    x = np.zeros(int((sec + 0.4) * SR), dtype=F)
    for at in np.arange(0, sec, 0.9):
        t = tt(0.55)
        add(x, at, fade(np.tanh(4 * sine(158, t)) * (0.7 + 0.3 * sine(31, t)) + noise(0.55, 800, 2500) * 0.25, 0.02, 0.07), 0.4)
    return x


def msg():
    x = np.zeros(int(0.8 * SR), dtype=F)
    add(x, 0, bell(88, 0.5))
    add(x, 0.12, bell(95, 0.6))
    return x


def pop():
    t = tt(0.12)
    return fade(sweep(900 - 400 * t / 0.12) * np.exp(-34 * t), 0.002, 0.01) * F(0.5)


def riser(sec=1.8):
    ramp = np.linspace(0, 1, int(sec * SR), dtype=F)
    x = noise(sec, 400, 3500)[:len(ramp)] * ramp ** 3
    x += 0.35 * sweep(180 + 900 * ramp ** 2) * ramp ** 2
    return fade(x, 0.01, 0.02) * F(0.5)


def whoosh(sec=0.7):
    t = tt(sec)
    return fade(noise(sec, 300, 2600) * np.sin(np.pi * t / sec) ** 3, 0.01, 0.05) * F(0.8)


def whisper(sec=1.4):
    x = noise(sec, 1500, 6000) * (0.2 + np.abs(noise(sec, 3, 9)))
    return fade(x, 0.25, 0.4) * F(0.35)


def copier(sec=1.3):
    t = tt(sec)
    x = np.tanh(2 * sine(118, t)) * 0.25 + noise(sec, 500, 3000) * (0.3 + 0.3 * sine(11, t))
    x = fade(x, 0.1, 0.1) * F(0.55)
    add(x, sec * 0.45, knock(0.9))
    add(x, sec * 0.5, paper(), 0.7)
    return x


def powerdown():
    t = tt(1.3)
    return fade(sweep(420 * np.exp(-2.6 * t) + 35) * np.exp(-1.4 * t), 0.005, 0.2) * F(0.45)


def glassbang():
    x = np.zeros(int(0.9 * SR), dtype=F)
    add(x, 0, knock(1.0))
    add(x, 0, fade(noise(0.4, 2500, 8000) * np.exp(-14 * tt(0.4)), 0.001, 0.05), 0.4)
    add(x, 0.01, bell(91, 0.6), 0.25)
    return x


def moto(sec=3.5):
    """small motorbike rolls up and idles"""
    t = tt(sec)
    rate = 24 + 26 * np.clip(1 - t / 2.2, 0, 1)
    ph = np.cumsum(rate, dtype=np.float64) / SR
    pulse = np.exp(-6 * (ph % 1)).astype(F)
    x = pulse * (noise(sec, 70, 900) * 0.7 + sine(95, t) * 0.5)
    return fade(x, 0.8, 1.0) * F(0.8)


def crickets(sec):
    t = tt(sec)
    x = np.zeros_like(t)
    for f, rate, off in ((4300, 2.1, 0.0), (4900, 1.55, 0.37)):
        gate = (((t * rate + off) % 1) < 0.28).astype(F) * (0.5 + 0.5 * sine(34, t))
        x += sine(f, t) * gate
    return fade(x, 1.0, 1.0) * F(0.012)


def birds(sec):
    x = np.zeros(int(sec * SR), dtype=F)
    at = 0.4
    while at < sec - 1:
        base = rng.uniform(2600, 3800)
        for k in range(int(rng.integers(2, 5))):
            t = tt(0.11)
            add(x, at + k * 0.15, fade(sweep(base + 900 * t / 0.11) * np.sin(np.pi * t / 0.11), 0.005, 0.01), 0.035)
        at += rng.uniform(1.4, 3.2)
    return x


def chatter(sec):
    """a canteen / classroom murmur"""
    x = noise(sec, 200, 900) * (0.55 + 0.45 * np.abs(noise(sec, 1, 5))) + noise(sec, 900, 2200) * np.abs(noise(sec, 3, 7)) * 0.4
    return fade(x, 0.8, 0.8) * F(0.035)


def build_effects():
    sfx = np.zeros(N, dtype=F)
    amb = noise(DUR, 60, 450)[:N] * F(0.022)
    amb = np.pad(amb, (0, N - len(amb)))

    def at(i, sound, off=0.0, g=1.0):
        add(sfx, T(i) + off, sound, g)

    def span(a, b, maker, g=1.0, track=None):
        add(sfx if track is None else track, T(a), maker(E(b) - T(a)), g)

    # openers and scares
    for i in (0, 3, 17, 52, 80, 107, 132, 160, 227, 238, 277, 312, 352):
        at(i, thud(), 0, 0.55)
    for i in (14, 194):
        at(i, hit(), 0, 0.7)
    for i in (117, 144, 178, 213, 256, 302, 351):
        at(i, riser(), -1.8, 0.35)
        at(i, hit(), 0, 0.6)
    # the hook and the prophecy book
    for i in (9, 13, 77, 79, 105, 130, 159, 203, 274, 284, 346):
        at(i, paper(), -0.15, 0.4)
    # university life
    span(26, 35, chatter, 1.0, amb)
    span(227, 228, chatter, 0.6, amb)
    span(232, 237, chatter, 0.8, amb)
    # the phone call, the booth, the rules
    at(36, vibrate(0.9), -0.2, 0.7)
    at(40, drawer(), 0.1, 0.7)
    at(41, keys(0.6), 0.2, 0.6)
    at(42, paper(), 0, 0.5)
    for i in range(43, 50):
        at(i, pop(), 0, 0.55)
    at(50, paper(), 0, 0.4)
    # night 1: lights, fan, lock, chair
    for i in (54, 168, 280):
        at(i, click(1400), 0.35, 0.8)
        at(i, click(1100), 0.8, 0.6)
    at(54, latch(), 1.5, 0.55)
    at(55, latch(), 0.5, 0.8)
    at(56, fan(T(57) - T(56) + 0.4, 0.8), 0, 0.55)
    at(57, latch(), 0.7, 0.7)
    at(58, latch(), 0.0, 0.8)
    at(59, fan(T(63) - T(59) + 0.7), 0, 0.55)
    at(63, thud(), -0.1, 0.5)
    at(65, scrape(1.5), 0, 0.7)
    at(66, scrape(1.2), 1.1, 0.45)
    span(68, 69, lambda s: footsteps(s, 0.3), 0.55)
    at(70, footsteps(1.6), 0, 0.5)
    # night 2: the toilet
    at(81, click(900), 0.2, 0.5)
    at(82, footsteps(1.8), 0, 0.45)
    for i in (84, 93, 216):
        for k in range(3):
            at(i, knock(), 0.1 + k * 0.45, 0.75)
    at(96, knock(), 0, 0.85)
    at(98, latch(), 0.15, 0.9)
    at(99, whisper(), 0.2, 0.9)
    at(100, whisper(), 0, 0.7)
    at(102, footsteps(1.6, 0.3), 0, 0.55)
    at(103, paper(), 0, 0.4)
    # night 3: room 402
    at(108, msg(), 0, 0.5)
    span(112, 113, chatter, 0.7, amb)
    at(118, creak(1.4), 0, 0.8)
    at(121, footsteps(0.5), 0, 0.6)
    at(127, knock(1.0), 0, 0.9)
    at(127, thud(), 0.02, 0.5)
    # night 4: the lift
    at(138, ding(), 0, 0.75)
    at(139, liftdoor(), 0.25, 0.8)
    at(151, liftdoor(2.4), 0, 0.8)
    at(153, whisper(0.9), 0, 0.5)
    at(155, vibrate(1.8), 0, 0.5)
    # night 5: the other Boy
    at(161, footsteps(2.4), 0, 0.45)
    at(164, footsteps(2.6, 0.27), 0, 0.6)
    at(170, vibrate(2.4), 0, 0.8)
    at(172, click(2000), 0.1, 0.7)
    at(178, creak(0.9), 0.1, 0.4)
    span(186, 188, lambda s: footsteps(s, 0.36), 0.5)
    at(189, keys(0.4), 0.6, 0.35)
    at(192, keys(1.0), 0.4, 0.7)
    at(193, whoosh(), 0.1, 0.7)
    at(193, keys(0.5), 0.75, 0.5)
    # midnight
    at(194, latch(), 0.8, 0.8)
    at(196, ticks(4), 0, 0.35)
    at(198, ding(), 0.1, 0.5)
    at(199, liftdoor(1.4), 0.4, 0.4)
    at(200, footsteps(1.8, 0.28), 0, 0.6)
    at(202, paper(), 0, 0.35)
    at(206, paper(), 0, 0.4)
    at(207, whoosh(), 0.6, 0.6)
    at(209, ticks(3), 0, 0.35)
    at(210, keys(0.7), 0.1, 0.75)
    span(214, 215, lambda s: footsteps(s, 0.28), 0.55)
    at(215, whoosh(1.2), 0, 0.5)
    at(215, latch(), E(215) - T(215), 0.9)
    at(220, paper(), 0.4, 0.5)
    at(221, whisper(0.7), 0, 0.35)
    at(225, creak(0.8), 0, 0.7)
    at(225, thud(), 1.6, 0.6)
    at(226, ticks(3), 0, 0.35)
    # night 6: fan obeys, tissue, copier
    at(239, paper(), 0.2, 0.35)
    at(240, latch(), 0.9, 0.6)
    at(240, fan(E(242) - T(240) + 0.2), 1.0, 0.5)
    at(243, paper(), 0.5, 0.35)
    at(246, click(1200), 0.4, 0.8)
    for i in (248, 249, 255, 256, 258, 259):
        at(i, copier(1.2), 0, 0.65)
    at(250, paper(), 0, 0.6)
    at(251, paper(), 0.2, 0.45)
    at(262, whisper(), 0.2, 0.9)
    at(263, whisper(), 0, 0.7)
    at(264, powerdown(), 1.2, 0.8)
    at(264, click(1500), 1.15, 1.0)
    at(266, copier(1.6), 0.4, 0.45)
    at(268, hit(), 0, 0.4)
    at(269, vibrate(0.9), 0.3, 0.35)
    # night 7
    at(278, msg(), 0, 0.6)
    at(279, footsteps(E(280) - T(279), 0.52), 0, 0.35)
    at(285, paper(), 0, 0.45)
    at(285, footsteps(1.4), 0.9, 0.4)
    at(295, footsteps(1.6, 0.3), 0, 0.55)
    at(300, latch(), 0.8, 0.9)
    at(300, keys(0.5), 0.3, 0.5)
    for k in range(3):
        at(305, glassbang(), 0.15 + k * 0.36, 0.7)
    at(308, footsteps(E(309) - T(308), 0.55), 0, 0.35)
    # pay day and the twist
    at(313, keys(0.7), 0.2, 0.6)
    at(314, paper(), 0, 0.55)
    at(314, paper(), 0.45, 0.45)
    at(322, paper(), 0.2, 0.55)
    at(323, paper(), 0.4, 0.55)
    at(325, hit(), 0, 0.45)
    at(335, moto(4.2), -0.3, 0.55)
    at(338, keys(1.8), 0.2, 0.45)
    at(340, vibrate(2.2), 0.2, 0.8)
    at(343, msg(), 0, 0.8)
    at(348, creak(1.6), 0.6, 0.45)
    at(349, creak(1.4), 0, 0.35)

    # room tone: crickets at night outside, birds by day, tube hum in the corridors
    for a, b in ((17, 21), (132, 136), (225, 226), (300, 311), (335, 355)):
        span(a, b, crickets, 1.0, amb)
    for a, b in ((227, 237), (312, 316)):
        span(a, b, birds, 1.0, amb)
    cfg = json.loads((V / 'sound.json').read_text(encoding='utf-8'))
    for s, e in cfg.get('fluor', []):
        t = tt(e - s)
        add(amb, s, fade(sine(100, t) + 0.35 * sine(200, t), 0.3, 0.3), 0.006)
    return sfx, amb


# ---------------------------------------------------------------- mix
def room(x, sec=1.6, wet=0.18, seed=3):
    """cheap reverb: convolve with decaying noise, in blocks to stay small in memory"""
    g = np.random.default_rng(seed)
    ir = (g.standard_normal(int(sec * SR)) * np.exp(-np.arange(int(sec * SR)) / SR * 4.2)).astype(F)
    ir = np.convolve(ir, np.ones(6, dtype=F) / 6, mode='same').astype(F)
    ir[:int(0.012 * SR)] = 0
    ir /= np.sqrt(np.sum(ir ** 2))
    block = 1 << 18
    size = 1 << int(np.ceil(np.log2(block + len(ir))))
    H = np.fft.rfft(ir, size)
    out = x * F(1 - wet * 0.5)
    for s in range(0, len(x), block):
        y = np.fft.irfft(np.fft.rfft(x[s:s + block], size) * H, size).astype(F)
        n = min(size, len(x) - s)
        out[s:s + n] += y[:n] * F(wet)
    return out


def voice():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(V / 'vo.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=F)[:N]
    return np.pad(x, (0, N - len(x)))


def talking(v):
    """0..1 curve: how much the narrator is speaking, with a gentle attack and release"""
    hop = SR // 100
    n = len(v) // hop
    rms = np.sqrt(np.mean(v[:n * hop].reshape(n, hop) ** 2, axis=1))
    on = np.clip(rms / 0.05, 0, 1)
    out = np.empty_like(on)
    level = 0.0
    for i, o in enumerate(on):
        level += (o - level) * (0.35 if o > level else 0.04)
        out[i] = level
    return np.interp(np.arange(len(v)), np.arange(n) * hop + hop / 2, out).astype(F)


def save(path, left, right=None):
    ch = 1 if right is None else 2
    with wave.open(str(path), 'wb') as f:
        f.setnchannels(ch)
        f.setsampwidth(2)
        f.setframerate(SR)
        for s in range(0, len(left), SR * 10):
            a = left[s:s + SR * 10]
            data = a if right is None else np.stack([a, right[s:s + SR * 10]], axis=1).ravel()
            f.writeframes((np.clip(data, -1, 1) * 32767).astype('<i2').tobytes())


def loudness(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True)
    tail = r.stderr[r.stderr.rindex('Summary:'):]
    val = lambda key: float(next(l for l in tail.splitlines() if l.strip().startswith(key)).split()[1])
    return val('I:'), val('Peak:')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    ending = np.ones(N, dtype=F)
    ending[-int(1.5 * SR):] = np.linspace(1, 0, int(1.5 * SR), dtype=F)

    v = voice()
    duck = F(1) - F(0.45) * talking(v)
    mus = build_music()
    mus *= duck * ending
    mus *= F(0.62)
    musL, musR = room(mus, 1.8, 0.24, 3), room(mus, 1.8, 0.24, 4)
    del mus
    save(OUT / 'music.wav', musL, musR)

    sfx, amb = build_effects()
    sfx *= (F(1) - F(0.25) * talking(v)) * ending * F(0.55)
    amb *= ending
    sfxL, sfxR = room(sfx, 1.2, 0.14, 5), room(sfx, 1.2, 0.14, 6)
    del sfx
    save(OUT / 'sfx.wav', sfxL, sfxR)
    save(OUT / 'amb.wav', amb)

    base = v + amb
    for kind in ('music', 'nomusic'):
        left, right = base + sfxL, base + sfxR
        if kind == 'music':
            left, right = left + musL, right + musR
        peak = max(np.abs(left).max(), np.abs(right).max())
        k = F(min(1.0, 0.98 / peak))
        mix = OUT / f'mix_{kind}.wav'
        save(mix, left * k, right * k)
        gain = -14.0 - loudness(mix)[0]
        for _ in range(3):   # the limiter takes a little loudness back: correct for it
            out = OUT / f'loud_{kind}.m4a'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(mix), '-af',
                            f'volume={gain:.2f}dB,alimiter=limit=0.66:level=false:attack=3:release=60',
                            '-ar', str(SR), '-c:a', 'aac', '-b:a', '192k', str(out)], check=True)
            I, P = loudness(out)
            if abs(I + 14) < 0.4:
                break
            gain += -14 - I
        print(f'{kind}: {I:.1f} LUFS, true peak {P:.1f} dBFS')

    # how far the music sits under the voice, mood by mood
    speaking = talking(v) > 0.6
    vr = np.sqrt(np.mean(v[speaking] ** 2))
    rows = {}
    for k, (line, mood, _) in enumerate(CUES):
        a, b = int(T(line) * SR), int((T(CUES[k + 1][0]) if k + 1 < len(CUES) else DUR) * SR)
        sel = speaking[a:b]
        if sel.any():
            rows.setdefault(mood, []).append(20 * np.log10(np.sqrt(np.mean(musL[a:b][sel] ** 2)) / vr + 1e-9))
    print('music below voice (dB):', {m: round(float(np.mean(x)), 1) for m, x in rows.items()})


if __name__ == '__main__':
    main()
