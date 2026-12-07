// render stills for every shot: node build/shots.mjs mid|ends
import fs from 'fs';
import { execFileSync } from 'child_process';
const ep = (await import('./ep_m.mjs')).default;
const mode = process.argv[2] || 'mid';
const times = mode === 'mid' ? ep.shots.map((s) => (s.s + s.e) / 2) : ep.shots.flatMap((s) => [s.s + 0.05, s.e - 0.1]);
fs.rmSync('build/st', { recursive: true, force: true });
execFileSync('node', [process.env.HOME + '/.claude/skills/story3d-cartoon/tools/render.js', '.', 'stills', 'build/st', times.map((t) => t.toFixed(2)).join(',')], { stdio: 'inherit', maxBuffer: 1e9 });
