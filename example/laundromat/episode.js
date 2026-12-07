// One episode. Times are seconds, taken from build/islands.json and build/subs_draft.js.
// World units: people are about 2.5 tall. Camera and look are [start, end] pairs of [x, y, z].
const smooth = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const HEAR = 8.2;   // the machine starts by itself

export default {
  dur: 21.5,
  set: 'laundromat',
  setOptions: { hauntAt: HEAR },
  theme: { panel: '13,24,44', accent: '#f3c64e', soft: '#a9c9dc' },
  cast: { fon: {} },   // {} = the default woman in a yellow hoodie; see SKILL.md for other looks
  subs: [
    [0, 1.97, 'ถ้าเครื่องซักผ้าหมุนเอง'], [2.07, 3.3, 'ตอนตีสอง'], [3.75, 5.0, 'อย่าเปิดฝา'],
    [5.76, 6.92, 'ฉันชื่อฝน'], [7.37, 9.71, 'เฝ้าร้านซักผ้ากะดึกคืนแรก'],
    [10.52, 12.3, 'แต่เครื่องหมายเลขสี่'], [12.66, 14.45, 'ไม่มีใครหยอดเหรียญ'],
    [15.2, 16.37, 'และข้างใน'], [16.83, 19.42, 'ไม่ใช่เสื้อผ้าของลูกค้าเลย'],
  ],
  shots: [
    { s: 0, e: 5.5, cam: [[0.2, 2.35, 10.4], [0.1, 2.15, 9.1]], look: [[0, 1.75, -2], [0, 1.65, -2]], focus: [0, 1.2, -2.7], aperture: 0.0004,
      cards: [{ type: 'rule', a: 'ถ้าเครื่องหมุนเอง', b: 'อย่าเปิดฝา' }] },
    { s: 5.5, e: 10.3, cam: [[-1.7, 1.55, 3.7], [-2.2, 1.52, 2.8]], look: [[-2.7, 1.12, -0.3], [-2.8, 1.22, -0.3]], focus: [-2.85, 1.3, 0.14], aperture: 0.004,
      actors: (lt, t) => { const up = smooth(HEAR, HEAR + 0.45, t); return [{ id: 'fon', at: [-2.95, 0.14], mode: 'sit', talk: t < HEAR, turn: 0.75 - 0.5 * up, tilt: 0.17 * (1 - up) - 0.03 * up, lookY: 1 - up, look: up, wide: up, brow: up, mouth: 0.55 * up }]; },
      cards: [{ type: 'name', name: 'ฝน', role: 'พนักงานกะดึก · คืนแรก' }] },
    { s: 10.3, e: 15.0, cam: [[-1.5, 2.2, 5.6], [-0.6, 1.95, 4.6]], look: [[0, 1.1, -2.2], [0.7, 1.05, -2.6]], focus: [1.1, 1, -2.5],
      actors: [{ id: 'fon', from: [-1.45, -0.2], to: [0.6, -1.6], walk: 2.8, then: 'back', turn: 0.85, brow: 0.5 }],
      cards: [{ type: 'clock', time: '02:07', place: 'ร้านซักผ้า 24 ชั่วโมง', at: 0.25 }] },
    { s: 15.0, e: 19.6, cam: [[0.5, 1.2, 0.3], [1.0, 0.82, -0.95]], look: [[1.16, 0.74, -2.7], [1.16, 0.68, -2.7]], aperture: 0.003, fx: { close: true } },
    { s: 19.6, e: 21.5, cam: [[0.2, 2.3, 10.2], [0.2, 2.35, 10.8]], look: [[0, 1.7, -2]], aperture: 0.006, focus: [0, 2, 6],
      cards: [{ type: 'title', text: 'เครื่องที่สี่', sub: 'เรื่องแต่งเพื่อความบันเทิง', at: 0.1 }] },
  ],
};
