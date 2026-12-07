// Episode 1, full length. Times come from build/lines.js (one entry per script line: start, end, text, speaker, section).
// A "cue" starts at a script line and says where we are; it is cut into shots at line breaks, cycling camera angles.
import { CAST } from './cast.js';
import L from './build/lines.js';

const T = (i) => L[i][0];
const DUR = Math.ceil(L[L.length - 1][1] + 3.5);
const KINDS = ['classroom', 'booth', 'exterior', 'corridor', 'fanroom', 'library', 'toilet', 'room402', 'lift', 'stairs', 'copyroom', 'dorm', 'hospital'];

// ---------- camera angles: [camFrom, camTo, lookFrom, lookTo, aperture] ----------
const V = (c, l, a = 0.001, push = 0.1, dx = 0) => [c, [c[0] + (l[0] - c[0]) * push + dx, c[1] + (l[1] - c[1]) * push, c[2] + (l[2] - c[2]) * push], l, [l[0] + dx * 0.5, l[1], l[2]], a];
const CAM = {
  classroom: { wide: V([0.4, 2.7, 9], [-0.4, 1.5, -1.6], 0.0006), two: V([-1.4, 2.0, 4.6], [-1.45, 1.55, 0], 0.0018), teacher: V([0.6, 2.2, 3.4], [1.8, 1.8, -2.4], 0.0016), side: V([-3.6, 2.4, 5.4], [-0.2, 1.5, -1.2], 0.0008, 0.05, 0.6), boy: V([-0.2, 1.9, 3.1], [-0.7, 1.75, 0.1], 0.003), ton: V([-3.0, 1.9, 3.0], [-2.3, 1.7, 0.1], 0.003) },
  gate: { wide: V([0, 2.6, 10.5], [0, 2.7, -4], 0.0004), mid: V([-1, 2.1, 5.6], [0, 1.9, -1], 0.0012), side: V([-5.4, 2.4, 6], [0.4, 2.1, -3], 0.0006, 0.05, 0.7), face: V([0.2, 2.1, 2.7], [-0.4, 1.9, -0.4], 0.0026) },
  road: { wide: V([0, 2.7, 9.5], [0, 1.9, -2], 0.0006), walk: V([-2.2, 2.0, 5.4], [0, 1.6, -0.5], 0.0012, 0.04, 1.2), low: V([2.8, 0.9, 4.4], [-0.2, 1.9, -1.2], 0.001), face: V([0.3, 2.1, 2.5], [-0.2, 1.95, -0.2], 0.0028) },
  mookata: { wide: V([0.3, 2.8, 6.6], [0, 1.5, -1], 0.0009), pot: V([0.2, 2.6, 2.3], [0, 1.15, 0.35], 0.002), two: V([0, 2.2, 4.0], [0, 1.55, 0], 0.0016) },
  canteen: { wide: V([0.4, 2.8, 8.2], [0, 1.7, -2], 0.0006), two: V([0, 2.2, 4.2], [0, 1.5, 0], 0.0018), left: V([-2.6, 2.2, 3.4], [0, 1.6, 0], 0.0022), one: V([-0.2, 1.9, 2.4], [-0.55, 1.7, 0.1], 0.003), other: V([0.2, 1.9, 2.4], [0.55, 1.75, 0.1], 0.003), boyTwo: V([0.3, 2.2, 4.4], [-0.35, 1.5, 0], 0.0018), boyOne: V([0.2, 1.9, 2.5], [0.05, 1.75, 0.1], 0.003), tonOne: V([-0.1, 1.9, 2.4], [-0.1, 1.7, 0.1], 0.003) },
  dormhall: { wide: V([0.3, 2.2, 6.4], [0, 1.7, -2], 0.0008), door: V([0, 2.1, 1.6], [-1.2, 2.0, -2.6], 0.0018), side: V([-4.8, 2.2, 3.2], [0, 1.7, -2], 0.001, 0.05, 0.6) },
  boyroom: { wide: V([0.3, 2.3, 5.0], [-0.2, 1.4, -0.7], 0.001), face: V([0.3, 1.9, 2.1], [0, 1.72, 0.05], 0.003), side: V([-2.4, 2.1, 3.0], [0, 1.4, -0.4], 0.0016), wall: V([0.4, 2.3, 1.6], [1.2, 1.95, -3], 0.0016) },
  momroom: { wide: V([-0.2, 2.2, 5.0], [0, 1.4, -0.7], 0.001), face: V([-0.4, 1.9, 2.1], [-0.2, 1.7, 0.05], 0.003) },
  lobby: { wide: V([0.2, 2.5, 8.2], [0, 2.0, -3], 0.0006), door: V([0, 2.0, 2.6], [0, 1.75, -3.9], 0.0012, 0.14), clock: V([0.7, 2.3, 0.8], [0, 3.7, -3.9], 0.0016), side: V([-5.0, 2.3, 4.0], [0.4, 1.8, -3], 0.0008, 0.05, 0.7), chain: V([0.5, 1.75, -1.4], [0, 1.4, -3.8], 0.002), face: V([0.2, 2.05, 2.4], [-0.4, 1.9, -0.5], 0.0028) },
  hallLockers: { wide: V([0, 2.1, 7.0], [0, 1.7, -2], 0.001), side: V([-4.8, 2.3, 3.8], [0, 1.6, -1.8], 0.001, 0.06, 0.8), back: V([2.4, 2.4, 4.6], [-0.8, 1.6, -1.4], 0.001, 0.05, -0.6), mid: V([-0.4, 2.0, 4.0], [-0.3, 1.65, -0.8], 0.0018), face: V([0.2, 2.05, 2.3], [-0.5, 1.95, -0.5], 0.003), lockers: V([-1.6, 1.9, 1.4], [-4, 1.5, -2.8], 0.0016) },
  hallWindows: { wide: V([0, 2.1, 7.0], [0, 1.75, -2], 0.001), side: V([4.8, 2.3, 3.8], [0, 1.6, -1.8], 0.001, 0.06, -0.8), mid: V([0.4, 2.0, 4.0], [0, 1.7, -0.8], 0.0018), face: V([-0.2, 2.05, 2.3], [0.4, 1.95, -0.5], 0.003), window: V([-1.0, 2.2, 1.6], [-2.2, 2.5, -3], 0.0014) },
  sinks: { wide: V([0.2, 2.3, 5.6], [0, 1.7, -2.4], 0.0008), basin: V([-1.2, 2.4, 0.4], [0.1, 1.2, -2.6], 0.002), side: V([-3.6, 2.2, 2.6], [0.4, 1.6, -2], 0.0012, 0.05, 0.5), face: V([0.4, 2.05, 2.2], [-0.2, 1.9, -0.6], 0.003) },
  aisle: { deep: V([0, 2.1, 5.2], [0, 1.9, -6], 0.0008, 0.16), low: V([0.9, 0.8, 3.2], [-0.2, 2.1, -4], 0.001), mid: V([-0.5, 2.1, 3.0], [0.1, 1.7, -2], 0.002) },
  libdoor: { wide: V([0.2, 2.1, 6.2], [0, 1.8, -3], 0.0008), peek: V([0.4, 2.0, 0.8], [0, 1.25, -3.6], 0.0014, 0.14), side: V([-3.8, 2.2, 3.4], [0, 1.7, -2.8], 0.001, 0.05, 0.6), sign: V([0.9, 2.2, 1.4], [0, 3.1, -2.8], 0.0016) },
  landing: { wide: V([0.2, 2.4, 6.2], [0, 1.9, -3], 0.0008), low: V([0.3, 0.8, 3.4], [0, 2.2, -3], 0.001), mid: V([-0.5, 2.1, 3.4], [0.2, 1.8, -1.2], 0.0018), rail: V([-2.8, 2.5, 1.8], [0.5, 1.0, -2.8], 0.0016) },
  behind: { wide: V([0.5, 2.8, 11], [-0.6, 3.4, -4], 0.0004), window: V([0.4, 2.4, 2.6], [-1.6, 5.5, -4.6], 0.001), ladder: V([3.0, 2.0, 2.8], [0, 2.6, -4.6], 0.0012), ground: V([1.4, 1.0, 4.2], [0, 1.3, -2], 0.0016) },
  office: { wide: V([0.2, 2.5, 6.2], [0, 1.5, -2], 0.0008), copier: V([0.2, 2.3, 0.8], [1.7, 1.0, -3], 0.0018), side: V([-4.4, 2.3, 3.2], [0.6, 1.4, -2.4], 0.001, 0.05, 0.6) },
  hospital: { wide: V([0.2, 2.2, 5.4], [-0.3, 1.3, -1], 0.001), mid: V([0.6, 1.9, 3.1], [-0.3, 1.5, -0.2], 0.0024), face: V([-0.1, 1.9, 2.2], [-0.3, 1.75, 0], 0.003) },
  booth: { wide: V([0.3, 2.35, 5.0], [0.2, 1.5, -0.8], 0.0009), desk: V([0.1, 2.5, 1.6], [0, 1.05, -0.55], 0.0022, 0.08), paper: V([0.12, 2.15, 0.35], [0.12, 1.07, -0.45], 0.002, 0.08), keys: V([-0.4, 1.9, 1.0], [-0.4, 1.1, -0.5], 0.003, 0.08), person: V([1.2, 2.0, 3.2], [1.6, 1.65, 0.1], 0.0022), two: V([0, 2.3, 4.6], [0, 1.6, 0], 0.0012) },
  exterior: { far: V([0, 3.2, 17.5], [0, 4.7, -6], 0.0003, 0.14), mid: V([-2.5, 2.4, 9.5], [0, 3.0, -6], 0.0005, 0.08, 0.8), door: V([0.8, 2.0, 6.2], [0, 1.7, -3], 0.001), window: V([-1.5, 4.4, 1.2], [-1.7, 5.45, -6], 0.0006, 0.18), windowNear: V([-1.65, 4.8, -1.7], [-1.7, 5.4, -6], 0.0005, 0.1), lit: V([-1.0, 3.6, 7.5], [-1.5, 5.2, -6], 0.0005, 0.12), pair: V([0.6, 1.9, 6.2], [0.9, 1.5, -2], 0.0014), face: V([1.9, 2.1, 2.6], [2.3, 2.0, -1.15], 0.0025, 0.12), ton: V([-0.6, 2.1, 2.9], [-0.45, 1.8, -0.3], 0.0025, 0.1) },
  corridor: { wide: V([0, 2.1, 7.0], [0, 1.7, -2], 0.001), mid: V([-0.6, 2.0, 4.2], [-0.6, 1.65, -1], 0.0018), face: V([0.1, 2.05, 2.4], [-0.7, 1.95, -0.6], 0.003), left: V([-4.2, 2.3, 4.4], [-0.5, 1.6, -1.6], 0.0012, 0.06, 0.7), switch: V([-0.1, 1.9, 0.2], [-0.55, 1.65, -2.9], 0.003), sign: V([0.7, 2.2, 1.4], [1.0, 2.55, -3], 0.002) },
  fanroom: { wide: V([-0.6, 2.2, 6.4], [0.4, 1.8, -1.4], 0.0008), fan: V([-1.2, 1.9, 2.4], [0, 3.55, -1.2], 0.0012), chair: V([-0.8, 2.2, 3.2], [1.5, 0.9, -1.0], 0.0018, 0.16), far: V([3.4, 2.6, 5.2], [0, 1.6, -1.5], 0.0008, 0.05, -0.6) },
  library: { wide: V([0.1, 2.7, 5.0], [-0.1, 1.5, -1], 0.001), book: V([0, 2.35, 0.9], [0, 1.12, -0.7], 0.0022, 0.14), page: V([0.31, 1.95, 0.0], [0.31, 1.12, -0.72], 0.0025, 0.1), lamp: V([-1.2, 1.8, 1.6], [0.7, 1.5, -0.9], 0.003), person: V([-0.4, 2.2, 2.4], [-1.5, 1.75, -0.35], 0.0022), shelf: V([-3.4, 2.4, 3.4], [-0.6, 1.6, -2], 0.0012, 0.06, 0.7) },
  toilet: { wide: V([0.2, 1.9, 5.2], [0.5, 1.4, -2.4], 0.001), door: V([1.0, 1.7, 2.6], [2.3, 1.5, -2.4], 0.0016, 0.14), gap: V([1.0, 0.85, 0.9], [2.2, 0.2, -2.3], 0.002, 0.1), lamp: V([-1.4, 1.5, 2.6], [0.4, 2.7, -1.5], 0.0016), face: V([0.3, 2.0, 1.7], [-0.75, 1.85, -0.7], 0.0028) },
  room402: { back: V([1.6, 3.0, 5.4], [0, 1.4, -2.8], 0.0006), glass: V([-3.4, 2.3, 3.6], [0, 1.4, -2.8], 0.001, 0.06, 0.7), teacher: V([-1.2, 2.3, 0.4], [-2.3, 1.9, -4.2], 0.0016, 0.14), heads: V([0.6, 2.0, 2.4], [-0.2, 1.35, -2.0], 0.0016, 0.12), seat: V([1.2, 2.3, 0.9], [0, 1.0, -2.8], 0.0018, 0.14) },
  lift: { mirror: V([0.15, 1.9, 1.0], [0.02, 1.7, -4.4], 0.001, 0.14), wide: V([0, 2.1, 6.4], [0, 1.7, -3], 0.0008), inside: V([0, 1.9, 2.4], [0, 1.55, -4.4], 0.0012, 0.16), side: V([-3.0, 2.1, 3.6], [0.2, 1.6, -2.6], 0.001, 0.06, 0.5), button: V([1.2, 1.7, 0.2], [1.95, 1.55, -2.7], 0.002), two: V([0.2, 2.0, 3.8], [0, 1.7, -0.8], 0.002), face: V([-0.9, 2.05, 1.7], [-1.85, 1.9, -0.7], 0.0028), sign: V([-1.0, 2.2, 1.0], [-2.4, 2.1, -2.8], 0.002) },
  stairs: { wide: V([-0.3, 2.1, 5.6], [0.4, 1.7, -2], 0.001), mid: V([-0.3, 1.9, 3.6], [0.35, 1.4, -1.2], 0.0016), face: V([0.35, 1.8, 1.7], [0.4, 1.55, -0.75], 0.0028, 0.14), standing: V([0.35, 2.2, 2.6], [0.4, 1.8, -0.75], 0.002), up: V([2.2, 0.9, 2.2], [-0.2, 2.6, -3.5], 0.0012) },
  copyroom: { wide: V([0.1, 2.5, 5.4], [0.1, 1.4, -1.6], 0.001), machine: V([-1.6, 2.5, 1.2], [0.2, 1.4, -2.0], 0.0018), floor: V([0.2, 2.6, 1.6], [0.2, 0.0, -1.0], 0.0016, 0.14), sheet: V([0.1, 2.1, 3.3], [0.1, 1.85, 0.2], 0.0014, 0.1), person: V([0.8, 2.1, 3.4], [-1.2, 1.7, -0.6], 0.002) },
  dorm: { wide: V([0.2, 2.2, 5.2], [0, 1.35, -0.8], 0.0012), mid: V([0.4, 1.9, 3.2], [0.1, 1.45, 0], 0.0022), face: V([-0.1, 1.9, 2.1], [-0.3, 1.75, 0.1], 0.003), cup: V([0.9, 2.0, 1.7], [0.75, 1.3, 0.12], 0.003), bills: V([0.2, 2.1, 0.6], [0.2, 2.3, -3.2], 0.002) },
};

// object close-ups share these angles
const MACRO = { top: V([0.1, 2.9, 1.7], [0, 1.02, 0], 0.0016, 0.12), low: V([-1.3, 1.95, 2.0], [0, 1.08, 0], 0.003, 0.08, 0.25) };
const UPRIGHT = { front: V([0.1, 1.6, 2.5], [0, 1.35, -0.4], 0.0016, 0.12), low: V([-1.2, 0.9, 2.1], [0, 1.3, -0.4], 0.0022), angle: V([1.5, 1.8, 1.8], [0, 1.35, -0.4], 0.0022, 0.1) };
for (const k of ['i_keys', 'i_keys2', 'i_inhaler', 'i_rules', 'i_back', 'i_money', 'i_money1', 'i_call', 'i_photo', 'i_boss', 'i_buddy', 'i_t2200', 'i_t2330', 'i_t2000', 'i_dial', 'i_lock', 'i_switch', 'i_ear', 'i_tissue', 'i_amulet', 'i_plug', 'i_noodle', 'i_cal0', 'i_cal7', 'i_roll', 'i_torch', 'i_name', 'i_n2', 'i_nblank', 'i_n7', 'i_n8', 'i_nopen']) CAM[k] = ['i_lock', 'i_switch', 'i_plug'].includes(k) ? UPRIGHT : MACRO;

// ---------- who is on screen ----------
const A = (id, at, o = {}) => ({ id, at, ...o });
const W = (id, from, to, walk, o = {}) => ({ id, from, to, walk, ...o });
const SCARED = { wide: 1, brow: 1 };
const WORRY = { brow: 0.7, wide: 0.4 };
const tonC = (o = {}) => A('ton', [-0.8, -0.5], { turn: 0.75, ...o });
const phoneTon = (o = {}) => tonC({ phone: true, ...o });
const classActors = [A('tonU', [-2.35, 0.1], { mode: 'sit', phone: false, turn: 0.6 }), A('boyU', [-0.65, 0.1], { mode: 'sit', phone: false, flip: true, turn: 0.55 }), A('ajarn', [1.9, -2.4], { flip: true, turn: 0.6 })];
const boothTon = (o = {}) => A('ton', [2.15, 0.2], { flip: true, turn: 0.8, tilt: 0.12, lookY: 0.8, ...o });
const sitDorm = (id, o = {}) => A(id, [-0.35, 0.14], { mode: 'sit', phone: false, turn: 0.55, ...o });
const libTon = (o = {}) => A('ton', [-1.75, -0.35], { turn: 0.85, tilt: 0.14, lookY: 1, ...o });
const bikeBoy = (o = {}) => A('boy', [2.3, -1.15], { turn: 0.45, flip: true, ...o });
const yardTon = (o = {}) => A('ton', [-0.4, -0.3], { turn: 0.8, ...o });
const shade = (o = {}) => A('shade', [0, -4.4], { turn: 0.1, dead: true, lit: 0.05, ...o });
const liftTon = (o = {}) => A('ton', [-1.9, -0.7], { turn: 0.9, ...SCARED, ...o });
const liftBoy = (o = {}) => A('boy', [2.0, -0.7], { flip: true, turn: 0.8, ...SCARED, ...o });
const chaseTon = (o = {}) => W('ton', [-3.6, -0.4], [2.6, -0.4], 2.6, { turn: 0.85, ...SCARED, ...o });

// ---------- cards ----------
const card = (type, from, to, o) => ({ from, to, type, ...o });
const rule = (from, to, n, a, b) => card('rule', from, to, { tag: `กฎข้อ ${n}`, a, b });
const clock = (from, time, place) => card('clock', from, from + 3, { time, place });
const book = (from, to, items, head = 'สมุดเขียนว่า') => card('book', from, to, { head, items, step: 1.0, write: 1.1 });
const call = (from, to) => card('call', from, to, { name: 'บอย' });
const CARDS = [
  card('rule', 0, 3, { tag: 'จ็อบพิเศษ', a: 'คืนละ 500', b: 'แค่เดินปิดตึก' }),
  book(9, 10, ['พรุ่งนี้', 'จะมีคนขอของจากเขา']),
  book(13, 14, ['เขาจะเดินออกจากตึก', 'พร้อมเพื่อนของเขา']),
  card('intro', 17, 20, { who: 'ton', name: 'ต้น', role: 'ปี 2 คณะบริหาร · ค่าหอค้างหนึ่งเดือน' }),
  card('intro', 23, 26, { who: 'boy', name: 'บอย', role: 'เพื่อนสนิท · กลัวทุกอย่าง' }),
  clock(26, 'จันทร์', 'บ่าย · ห้องเรียนรวม'),
  card('list', 34, 35, { head: 'ค่าจ้าง', items: ['คืนละ 500', 'เจ็ดคืน = 3,500'] }),
  card('intro', 37, 40, { who: 'lung', name: 'ลุงชัย', role: 'ยามประจำตึก · ป่วยไข้เลือดออก' }),
  rule(43, 44, 1, 'ปิดไฟ', 'จากชั้น 5 ลงมาชั้น 1'), rule(44, 45, 2, 'ได้ยินใครเรียกชื่อ', 'อย่าขานรับ'),
  rule(45, 46, 3, 'ห้องน้ำชั้น 4 มีคนเคาะ', 'อย่าเคาะตอบ'), rule(46, 47, 4, 'ห้อง 402 มีคนเรียน', 'อย่าเข้าไปนั่ง'),
  rule(47, 48, 5, 'ลิฟต์เสียเปิดเอง', 'อย่าเข้า'), rule(48, 49, 6, 'ออกจากตึก', 'ก่อนเที่ยงคืน'),
  rule(49, 50, 7, 'สมุดเปิดค้าง ปิดได้', 'แต่อย่าอ่าน'),
  clock(52, '22:00', 'ตึกเรียนรวม · คืนที่หนึ่ง'),
  book(77, 79, ['คืนที่หนึ่ง', 'ต้นบอกพัดลมว่าจะไม่จ่ายค่าไฟ']),
  book(79, 80, ['คืนที่สอง', 'มีคนขอของจากเขา']),
  clock(80, '22:00', 'คืนที่สอง'),
  book(105, 106, ['คืนที่สาม', 'จะมีที่นั่งว่างหนึ่งที่ สำหรับเขา']),
  clock(110, '23:12', 'หน้าห้อง 402 · คืนที่สาม'),
  book(130, 131, ['คืนที่สี่', 'เขาจะไม่ได้มาคนเดียว']),
  clock(132, '22:00', 'คืนที่สี่'),
  book(159, 160, ['คืนที่ห้า', 'เพื่อนของเขาจะมาสองคน']),
  clock(163, '22:30', 'ชั้น 4 · คืนที่ห้า'),
  rule(185, 186, 2, 'ได้ยินเรียกชื่อ', 'อย่าขานรับ'),
  clock(196, '23:30', 'ประตูหน้าตึก'),
  book(203, 204, ['คืนที่หก', 'มันจะรู้ความลับของเขา']),
  clock(209, '23:50', 'ชั้น 5'), card('clock', 226, 227, { time: '23:59', place: 'ออกจากตึก' }),
  card('list', 236, 238, { head: 'รหัสลับ', items: ['ถาม: คืนนี้กินอะไร', 'ตอบ: หมูกระทะ'] }),
  clock(238, '20:00', 'คืนที่หก'),
  clock(277, '22:00', 'คืนที่เจ็ด'),
  book(284, 285, ['คืนที่เจ็ด', 'เขาจะเดินออกจากตึก', 'พร้อมเพื่อนของเขา']),
  card('list', 314, 315, { head: 'ค่าจ้าง', items: ['เจ็ดคืน', '3,500 บาท ครบ'] }),
  card('rule', 325, 326, { tag: 'หลังกระดาษ', a: 'ห้ามพาใครเข้าตึก', b: 'ด้วย' }),
  book(346, 347, ['คืนที่แปด', 'ต้นจะกลับมารับเพื่อนตัวจริง']),
  card('title', 356, 999, { text: 'จ็อบปิดตึก', sub: 'เรื่องแต่งเพื่อความบันเทิง' }),
];

// ---------- cues: [first line, set, angles, actors, fx] ----------
const t = (o = {}) => A('ton', [-0.6, -0.5], { turn: 0.75, ...o });
const b = (o = {}) => A('boy', [0.9, -0.5], { turn: 0.7, flip: true, ...o });
const back = (id, at, o = {}) => A(id, at, { mode: 'back', ...o });
const walkT = (x0, x1, sec, o = {}, z = -0.5) => W('ton', [x0, z], [x1, z], sec, { flip: x1 < x0, ...o });
const walkB = (x0, x1, sec, o = {}, z = -0.8) => W('boy', [x0, z], [x1, z], sec, { flip: x1 < x0, ...o });
const sit = (id, x, o = {}) => A(id, [x, 0.12], { mode: 'sit', phone: false, turn: 0.55, flip: x > 0, ...o });
const bed = (id, o = {}) => A(id, [-0.25, 0.08], { mode: 'sit', turn: 0.5, ...o });
const ghost = (at, o = {}) => A('ghostT', at, { dead: true, turn: 0.35, ...o });
const FAKE = { mode: 'back', headFront: true, turn: 0.1, dead: true };
// attach a gesture timeline to the actors of one cue
const hands = (cue, by) => { cue[3] = cue[3].map((a) => (by[a.id] ? { ...a, g: by[a.id], ...(by[a.id].some((e) => e[1] === 'ear') ? { phone: false } : {}) } : a)); return cue; };
const CUES = [
  // hook
  [0, 'i_money1', 'low', []],
  [1, 'gate', 'wide', [back('ton', [-0.4, 0.6])]],
  [2, 'i_lock', 'front', []],
  [3, 'aisle', 'deep', []],
  [4, 'i_nopen', 'top', []],
  [6, 'library', 'lamp', []],
  [7, 'library', 'person', [libTon(WORRY)]],
  [9, 'library', 'page', []],
  [10, 'toilet', 'gap', [], { hand: true, tissue: true }],
  [11, 'aisle', 'mid', [A('ton', [0, -1.4], { turn: 0.5, ...SCARED })]],
  [12, 'libdoor', 'peek', []],
  [14, 'lobby', 'door', [back('ton', [-0.5, -1.6])], { chain: false }],
  [16, 'exterior', 'window', [], { window3: true, ghost: true }],
  // introduction
  hands([17, 'gate', 'mid', [t({ grin: 0.3 })], { day: true }], { ton: [[17, 'wave', 0.2], [18, null]] }),
  [19, 'canteen', 'tonOne', [sit('tonU', -0.55)]],
  [20, 'dormhall', 'door', []],
  [21, 'i_boss', 'top', []],
  [22, 'i_noodle', ['low', 'top'], []],
  [23, 'canteen', 'boyTwo', [sit('boyU', 0.55, { grin: 0.5 })]],
  [25, 'canteen', 'boyOne', [sit('boyU', 0.55, SCARED)]],
  // the job
  [26, 'classroom', 'wide', classActors],
  hands([27, 'classroom', 'teacher', classActors], { ajarn: [[27, 'explain'], [30, null]] }),
  [28, 'hospital', 'face', [A('lung', [-0.45, 0.14], { mode: 'sit', turn: 0.55, blink: true })]],
  hands([29, 'classroom', 'side', classActors], { ajarn: [[29, 'explain'], [30, null]] }),
  hands([31, 'classroom', 'boy', [classActors[0], { ...classActors[1], ...SCARED }, classActors[2]]], { boyU: [[31, 'whisper', 0.3]] }),
  hands([33, 'classroom', 'ton', [{ ...classActors[0], brow: 0.8, mouth: 0.3 }, { ...classActors[1], ...SCARED }, classActors[2]]], { boyU: [[31, 'whisper']], tonU: [[33, 'raise', 0.1]] }),
  [34, 'i_money', 'top', []],
  [35, 'dormhall', ['wide', 'side'], [t({ ...WORRY, turn: 0.4 })]],
  // the guard calls
  hands([36, 'road', 'face', [phoneTon()]], { ton: [[36, 'ear', 0.5]] }),
  hands([37, 'hospital', ['wide', 'mid'], [A('lung', [-0.45, 0.14], { mode: 'sit', turn: 0.55 })]], { lung: [[37, 'ear']] }),
  hands([40, 'booth', 'wide', [boothTon()]], { ton: [[40, 'reach', 0.3]] }),
  [41, 'i_keys', ['top', 'low'], []],
  [42, 'i_rules', 'top', []],
  [43, 'i_switch', 'front', [], { off: true }],
  [44, 'landing', 'mid', [t(WORRY)]],
  [45, 'sinks', 'wide', []],
  [46, 'room402', 'glass', []],
  [47, 'lift', 'wide', [], { open: 0.3 }],
  [48, 'lobby', 'clock', [], { time: '23:59' }],
  [49, 'libdoor', 'wide', []],
  [50, 'booth', 'desk', []],
  [51, 'i_inhaler', 'low', []],
  // night 1
  [52, 'exterior', 'far', [back('ton', [-0.6, 1.0])], { lit: [2, 5] }],
  [53, 'corridor', 'wide', [], { floor: 5 }],
  [54, 'i_switch', 'angle', [], { off: false }],
  [55, 'corridor', 'switch', [back('ton', [-0.9, -1.4])], { floor: 5, off: [0] }],
  [56, 'fanroom', 'fan', [], { spin: 9 }],
  hands([57, 'corridor', 'face', [tonC({ ...WORRY, look: -1 })], { floor: 5, off: [0, 1] }], { ton: [[57, 'reach', 0.4], [58, null]] }),
  [58, 'i_switch', 'low', [], { off: true }],
  [59, 'fanroom', 'far', [], { spin: 12 }],
  hands([60, 'fanroom', 'wide', [A('ton', [-2.3, 0.6], { turn: 0.8, ...WORRY })], { spin: 11 }], { ton: [[62, 'explain']] }),
  [63, 'fanroom', 'fan', [], { spin: 0 }],
  [64, 'fanroom', ['wide', 'chair'], [], { spin: 0, chairAt: T(66) }],
  [68, 'corridor', 'left', [chaseTon()], { floor: 5, off: [2] }],
  [69, 'stairs', 'up', [W('ton', [-2.6, 0.4], [0.4, -0.4], 2.5, SCARED)]],
  [70, 'hallWindows', 'wide', [walkT(-3.8, 0.6, 3, WORRY)]],
  [71, 'libdoor', 'side', []],
  [72, 'library', 'wide', []],
  [73, 'library', 'book', []],
  hands([74, 'library', 'person', [libTon(WORRY)]], { ton: [[75, 'reach', 0.2], [76, null]] }),
  [76, 'i_name', ['top', 'low'], []],
  [78, 'aisle', 'low', []],
  [79, 'i_n2', 'top', []],
  // night 2
  [80, 'i_t2200', 'low', []],
  [81, 'i_ear', 'top', []],
  [82, 'hallLockers', 'side', [walkT(-3.2, 0.2, 5, {})]],
  [83, 'sinks', 'side', [A('ton', [-0.4, -0.8], { turn: 0.6 })]],
  [84, 'toilet', 'door', []],
  hands([85, 'sinks', 'face', [A('ton', [-0.4, -0.7], { turn: 0.6, ...WORRY })]], { ton: [[85, 'earbud', 0.1], [86, null, 0.4]] }),
  [87, 'toilet', 'lamp', []],
  [89, 'i_tissue', 'low', []],
  hands([90, 'toilet', 'face', [A('ton', [-0.75, -0.7], { turn: 0.7, look: 1, lookY: 0.9, tilt: 0.2, ...WORRY })]], { ton: [[90, 'knees', 0.2]] }),
  [91, 'toilet', 'gap', []],
  [92, 'toilet', 'wide', [A('ton', [-0.75, -0.7], { turn: 0.75, ...SCARED })]],
  [94, 'i_rules', 'low', []],
  hands([95, 'toilet', 'door', [A('ton', [0.9, -1.4], { turn: 0.8, ...SCARED })]], { ton: [[95, 'knock', 0.2], [97, null]] }),
  [97, 'sinks', 'basin', []],
  [98, 'toilet', 'wide', [A('ton', [-0.75, -0.7], { turn: 0.75, ...SCARED })], { open: T(98) }],
  [99, 'toilet', 'face', [A('ton', [-0.75, -0.7], { turn: 0.2, ...SCARED })], { open: T(98) }],
  [101, 'i_n2', 'low', []],
  [102, 'stairs', 'wide', [W('ton', [2.8, 0.2], [-2.6, 0.4], 1.8, { flip: true, ...SCARED })]],
  [103, 'libdoor', 'peek', []],
  [105, 'library', 'lamp', [libTon(WORRY)]],
  hands([106, 'booth', 'person', [boothTon(WORRY)]], { ton: [[106, 'sniff', 0.3]] }),
  // night 3
  [107, 'road', 'walk', [walkT(2.5, -2.5, 9, WORRY)]],
  [108, 'i_boss', 'low', []],
  [109, 'dormhall', 'wide', [t({ phone: true, ...WORRY, turn: 0.35 })]],
  [110, 'hallLockers', 'wide', [walkT(-3.4, -0.4, 3, {})]],
  [112, 'room402', 'glass', []],
  hands([113, 'corridor', 'face', [tonC({ ...WORRY, look: -1, tilt: 0.12 })], { floor: 4 }], { ton: [[113, 'glass', 0.3]] }),
  [114, 'room402', 'back', []],
  [115, 'room402', 'teacher', [back('ghostT', [-2.3, -4.2])]],
  [117, 'room402', 'heads', [ghost([-2.3, -4.2])], { turned: true }],
  [118, 'hallLockers', 'mid', [tonC(SCARED)]],
  [119, 'room402', 'seat', [], { turned: true, seat: true }],
  hands([120, 'room402', 'teacher', [ghost([-2.3, -4.2])], { turned: true }], { ghostT: [[120, 'beckon', 0.2]] }),
  [121, 'hallLockers', 'back', [walkT(-0.8, 0.2, 3, SCARED)]],
  [122, 'i_rules', 'top', []],
  hands([123, 'corridor', 'face', [tonC(SCARED)], { floor: 4, off: [0] }], { ton: [[124, 'shout']] }),
  hands([125, 'room402', 'back', [ghost([-2.3, -4.2])], { turned: true }], { ghostT: [[125, 'nod', 0.2], [126, 'point']] }),
  [127, 'hallLockers', 'lockers', []],
  [128, 'corridor', 'wide', [tonC({ brow: 0.2, grin: 0.4 })], { floor: 4 }],
  [129, 'i_roll', 'low', []],
  [130, 'i_nopen', 'low', []],
  [131, 'aisle', 'mid', [A('ton', [0, -1.4], { turn: 0.5, grin: 0.5 })]],
  // night 4: bring a friend
  [132, 'road', 'wide', [t(WORRY), b({ brow: 0 })]],
  hands([133, 'gate', 'face', [t(), b(WORRY)]], { boy: [[133, 'garlic']] }),
  [134, 'i_amulet', ['top', 'low'], []],
  hands([135, 'exterior', 'pair', [yardTon(), A('boy', [1.2, -0.3], { flip: true, turn: 0.7, ...WORRY })], { lit: [2] }], { ton: [[135, 'explain'], [136, null]], boy: [[135, 'garlic'], [136, 'garlic']] }),
  [137, 'hallWindows', 'side', [walkT(-3.6, -0.8, 4, {}), walkB(-4.9, -2.1, 4, WORRY)]],
  [138, 'lift', 'button', [], { openAt: T(138) + 0.4 }],
  [139, 'lift', 'wide', [], { openAt: T(138) + 0.4 }],
  [140, 'lift', 'face', [liftTon(), liftBoy()], { open: 1 }],
  [141, 'lift', 'inside', [A('ton', [-0.85, -4.2], { turn: 0.2, lit: 0.2 }), A('boy', [0.9, -4.2], { turn: 0.2, flip: true, lit: 0.2 })], { open: 1 }],
  [142, 'lift', 'inside', [shade(), A('ton', [-0.85, -4.2], { turn: 0.2, lit: 0.2 }), A('boy', [0.9, -4.2], { turn: 0.2, flip: true, lit: 0.2 })], { open: 1 }],
  [143, 'lift', 'two', [liftTon({ flip: true }), liftBoy({ flip: false })], { open: 1 }],
  hands([144, 'lift', 'mirror', [shade(), A('ton', [-0.85, -4.2], { turn: 0.2, lit: 0.2 }), A('boy', [0.9, -4.2], { turn: 0.2, flip: true, lit: 0.2 })], { open: 1 }], { shade: [[145, 'beckon']] }),
  [146, 'lift', 'sign', [], { open: 1 }],
  [147, 'momroom', 'face', [bed('mom', { phone: false, blink: true, lit: 0.12, dead: true })]],
  [148, 'lift', 'face', [liftTon({ mouth: 0.45 })], { open: 1 }],
  hands([150, 'lift', 'two', [A('ton', [-0.5, -0.55], { turn: 0.8, ...SCARED, mouth: 0.5 }), A('boy', [0.34, -0.45], { flip: true, turn: 0.8, brow: 1 })], { open: 1 }], { boy: [[150, 'feed', 0.1]] }),
  [151, 'lift', 'wide', [shade(), liftTon(), liftBoy()], { openAt: -1, closeAt: T(151) }],
  [153, 'lift', 'button', [], { open: 0 }],
  hands([155, 'hallWindows', 'face', [A('ton', [0.4, -0.5], { turn: 0.75, phone: true, ...SCARED })]], { ton: [[155, 'ear', 0.2]] }),
  hands([156, 'momroom', ['wide', 'face'], [bed('mom', { tilt: 0.12 })]], { mom: [[156, 'ear']] }),
  [158, 'libdoor', 'wide', [back('ton', [-0.8, -1.2])]],
  [159, 'i_nopen', 'low', []],
  // night 5
  hands([160, 'boyroom', 'side', [bed('boy', { phone: true, ...WORRY })]], { boy: [[160, 'ear']] }),
  [161, 'boyroom', 'wall', []],
  [162, 'corridor', 'wide', [walkT(-3.2, -0.2, 5, {})], { floor: 5 }],
  [163, 'landing', 'mid', [walkT(-2.0, 0.4, 4, {}, -1.0)]],
  [164, 'hallLockers', 'wide', [A('ton', [0.4, -0.5], { turn: 0.75, flip: true, ...WORRY })]],
  hands([165, 'hallLockers', 'mid', [tonC({ flip: true }), walkB(-4.6, -2.0, 2.2, {}, -0.5)]], { boy: [[165, 'knees', 2.1], [166, 'talk']] }),
  hands([167, 'hallWindows', 'wide', [walkT(-1.0, 0.6, 6, {}), walkB(-2.5, -0.9, 6, { brow: 0 })]], { boy: [[167, 'torch']] }),
  [168, 'i_torch', 'low', []],
  hands([169, 'hallWindows', 'mid', [A('ton', [-0.7, -0.5], { turn: 0.7 }), A('boy', [0.9, -0.9], { turn: 0.7, flip: true, grin: 0.3 })]], { boy: [[169, 'torch']] }),
  [170, 'i_call', 'top', []],
  hands([172, 'hallLockers', 'face', [phoneTon(WORRY)]], { ton: [[172, 'ear', 0.4]] }),
  hands([173, 'boyroom', ['face', 'wide'], [bed('boy', { phone: true, ...SCARED })]], { boy: [[173, 'ear']] }),
  [175, 'i_n2', 'top', []],
  hands([176, 'hallLockers', 'mid', [phoneTon(SCARED), back('boy', [1.2, -0.9])]], { ton: [[172, 'ear']] }),
  [177, 'i_torch', 'top', []],
  hands([178, 'hallLockers', 'wide', [phoneTon(SCARED), back('boy', [1.2, -0.9], { headFront: true, turn: 0.1 })]], { ton: [[172, 'ear']] }),
  [180, 'i_call', 'low', []],
  hands([182, 'boyroom', 'face', [bed('boy', { phone: true, ...SCARED, mouth: 0.2 })]], { boy: [[173, 'ear']] }),
  hands([184, 'hallLockers', 'mid', [phoneTon(SCARED), A('boy', [0.9, -0.7], { ...FAKE, grin: 0.8 })]], { ton: [[172, 'ear']] }),
  [186, 'corridor', 'mid', [walkT(1.5, -2.5, 4, SCARED), A('boy', [1.7, -1.4], { ...FAKE, grin: 0.5 })], { floor: 5, off: [1] }],
  [188, 'landing', 'rail', [walkT(2.4, -1.8, 4, SCARED, -0.9)]],
  [190, 'i_keys2', 'low', []],
  hands([191, 'stairs', 'face', [A('ton', [0.4, -0.75], { turn: 0.7, ...SCARED })]], { ton: [[191, 'cover']] }),
  hands([192, 'stairs', 'up', [A('boy', [0.4, -2.3], { y: 0.9, turn: 0.2, grin: 0.8, dead: true, phone: false })]], { boy: [[192, 'keysUp', 0.5]] }),
  hands([193, 'landing', 'low', [A('boy', [0, -1.9], { turn: 0.2, grin: 0.9, dead: true })]], { boy: [[193, 'throw']] }),
  // trapped
  [194, 'lobby', 'chain', []],
  [195, 'lobby', 'door', [back('ton', [-0.5, -2.6])]],
  [196, 'lobby', 'clock', [], { time: '23:30' }],
  [197, 'i_t2330', 'low', []],
  [198, 'lift', 'side', [shade()], { open: 1 }],
  [200, 'hallWindows', 'wide', [walkT(-4, 3.4, 5, SCARED)]],
  [201, 'libdoor', 'side', [walkT(-3.5, 3.5, 4, SCARED, -1.2)]],
  [202, 'i_name', 'top', []],
  hands([204, 'hallLockers', 'wide', [ghost([0, -2.2], { turn: 0.2 })]], { ghostT: [[204, 'sheet']] }),
  [205, 'i_roll', 'top', []],
  hands([206, 'hallLockers', 'face', [A('ghostT', [-0.5, -0.5], { dead: true, turn: 0.4, grin: 0.4 })]], { ghostT: [[206, 'sheet']] }),
  hands([207, 'corridor', 'left', [ghost([0.6, -1.4], { flip: true }), chaseTon({ walk: 3 })], { floor: 4, off: [1] }], { ghostT: [[207, 'block']], ton: [[207, 'knees', 1.2]] }),
  [208, 'corridor', 'sign', [], { floor: 5 }],
  [209, 'i_dial', 'low', []],
  [210, 'i_keys', 'low', []],
  [211, 'landing', 'wide', [A('ghostT', [-0.9, -2.0], { dead: true, turn: 0.2 }), A('boy', [0.9, -2.0], { dead: true, turn: 0.2, flip: true })]],
  [213, 'stairs', 'standing', [A('boy', [0.4, -0.75], { turn: 0.2, grin: 0.9, dead: true })]],
  [214, 'behind', 'window', []],
  hands([215, 'landing', 'rail', [walkT(-1.8, 2.4, 2.2, SCARED, -0.9)]], { ton: [[215, 'reach']] }),
  [216, 'sinks', 'side', [A('ton', [0.3, -0.8], { turn: 0.7, ...SCARED })]],
  [218, 'toilet', 'door', []],
  [219, 'toilet', 'face', [A('ton', [-0.75, -0.7], { turn: 0.7, look: 1, ...WORRY })]],
  [220, 'i_tissue', 'top', []],
  [221, 'toilet', 'gap', [], { tissue: true, hand: true }],
  [222, 'toilet', 'lamp', []],
  [223, 'toilet', 'door', [], { tissue: false }],
  [225, 'behind', 'ladder', []],
  [226, 'behind', 'ground', [walkT(-1.2, 1.0, 4, WORRY, -1.2)]],
  // halfway
  [227, 'canteen', 'wide', [sit('tonU', -0.55)]],
  [229, 'hospital', 'mid', [A('lung', [-0.45, 0.14], { mode: 'sit', turn: 0.55, phone: true })]],
  [230, 'i_money', 'low', []],
  [231, 'canteen', 'left', [sit('tonU', -0.55), sit('boyU', 0.55, WORRY)]],
  [233, 'canteen', 'other', [sit('tonU', -0.55), sit('boyU', 0.55, { brow: 0.8 })]],
  hands([235, 'canteen', 'two', [sit('tonU', -0.55, { brow: 0.4 }), sit('boyU', 0.55, { brow: 0.6 })]], { tonU: [[235, 'explain'], [236, null]] }),
  [236, 'mookata', ['pot', 'wide'], []],
  // night 6
  [238, 'i_t2000', 'top', []],
  hands([239, 'booth', 'two', [t({ brow: 0.2 })]], { ton: [[239, 'tissue', 0.3]] }),
  [240, 'corridor', 'left', [back('ton', [-1.4, -1.5])], { floor: 5, off: [0] }],
  [241, 'fanroom', 'wide', [A('ton', [-2.3, 0.6], { turn: 0.8, grin: 0.3 })], { spin: 10 }],
  [242, 'fanroom', 'far', [], { spin: 0 }],
  hands([243, 'toilet', 'wide', [A('ton', [-0.75, -0.7], { turn: 0.75, look: 1, lookY: 0.9 })]], { ton: [[243, 'low', 0.2]] }),
  [244, 'i_tissue', 'low', []],
  hands([245, 'corridor', 'mid', [tonC({ blink: true, tilt: 0.25 })], { floor: 4 }], { ton: [[245, 'wai', 0.7]] }),
  [246, 'room402', 'glass', []],
  [247, 'hallWindows', 'window', []],
  [248, 'office', 'wide', []],
  [249, 'office', 'copier', []],
  [250, 'copyroom', 'floor', []],
  hands([251, 'copyroom', 'wide', [A('ton', [-1.6, -0.6], { turn: 0.8, tilt: 0.2, lookY: 1, ...WORRY })]], { ton: [[251, 'paper', 0.3]] }),
  [252, 'copyroom', 'sheet', [], { sheet: 1 }],
  [253, 'copyroom', 'sheet', [], { sheet: 2 }],
  [254, 'copyroom', 'sheet', [], { sheet: 3 }],
  [255, 'copyroom', 'machine', []],
  [257, 'copyroom', 'sheet', [], { sheet: 4 }],
  hands([258, 'office', 'side', [A('ton', [0.2, -1.0], { turn: 0.6, ...SCARED })]], { ton: [[258, 'paper']] }),
  [259, 'copyroom', 'sheet', [], { sheet: 5 }],
  [261, 'copyroom', 'person', [A('shade', [-1.8, -1.2], { dead: true, lit: 0.08 }), A('ton', [-1.2, -0.6], { turn: 0.4, ...SCARED })]],
  [264, 'i_plug', 'front', [], { pullAt: T(264) + 1.2 }],
  [265, 'office', 'copier', [A('ton', [0.4, -1.4], { turn: 0.8, ...WORRY })]],
  [266, 'copyroom', 'machine', [], { copying: false }],
  [267, 'copyroom', 'sheet', [], { copying: false, sheet: 6 }],
  hands([269, 'road', 'low', [phoneTon(WORRY)]], { ton: [[269, 'ear', 0.2]] }),
  [270, 'i_buddy', 'low', []],
  hands([271, 'boyroom', 'side', [bed('boy', { phone: true, brow: 0.5 })]], { boy: [[271, 'ear']] }),
  hands([272, 'boyroom', 'face', [bed('boy', { phone: true, ...WORRY })]], { boy: [[271, 'ear']] }),
  [273, 'gate', 'side', [t(SCARED), b(WORRY)]],
  [274, 'libdoor', 'peek', []],
  [275, 'i_nblank', ['top', 'low'], []],
  // night 7
  [277, 'exterior', 'mid', [A('ton', [-0.4, 0.3], { phone: true })], { lit: [3] }],
  [278, 'i_buddy', 'top', []],
  [279, 'landing', 'wide', [walkT(-2.6, 0.8, 4, {}, -1.0)]],
  [280, 'hallWindows', 'side', [walkT(-2.6, 0.6, 7, WORRY)]],
  [281, 'sinks', 'wide', []],
  [282, 'libdoor', 'side', []],
  [283, 'aisle', 'deep', [back('ton', [0, -1.8])]],
  [284, 'i_n7', ['top', 'low'], []],
  hands([285, 'library', 'person', [libTon({ brow: 0, lookY: 0.6 })]], { ton: [[285, 'reach', 0.2]] }),
  hands([286, 'stairs', 'wide', [A('boy', [0.25, -0.72], { mode: 'sit', phone: false, turn: 0.4, tilt: 0.3, blink: true })]], { boy: [[286, 'hug']] }),
  hands([287, 'stairs', 'mid', [A('boy', [0.25, -0.72], { mode: 'sit', phone: false, turn: 0.4, tilt: 0.35, blink: true })]], { boy: [[286, 'hug']] }),
  hands([289, 'stairs', 'face', [A('boy', [0.25, -0.72], { mode: 'sit', phone: false, turn: 0.4 })]], { boy: [[286, 'hug']] }),
  hands([290, 'stairs', 'wide', [A('ton', [-1.9, 0.2], { turn: 0.85, ...WORRY }), A('boy', [0.25, -0.72], { mode: 'sit', phone: false, flip: true, turn: 0.55 })]], { boy: [[286, 'hug']] }),
  [292, 'lobby', 'face', [tonC(WORRY)], { time: '22:30' }],
  [293, 'stairs', 'face', [A('boy', [0.25, -0.72], { mode: 'sit', phone: false, turn: 0.3, grin: 0.35 })]],
  [295, 'lobby', 'side', [walkT(0.8, -3.2, 3, SCARED, -1.0), b({ ...WORRY })], { time: '22:30' }],
  hands([297, 'stairs', 'standing', [A('boy', [0.4, -0.75], { turn: 0.5, flip: true, ...SCARED })]], { boy: [[297, 'stop']] }),
  [298, 'mookata', 'pot', []],
  [299, 'lobby', 'wide', [t({ grin: 0.4 }), b({ brow: 0.6 })], { time: '22:30' }],
  [300, 'i_lock', 'low', []],
  [301, 'exterior', 'lit', [back('ton', [-0.8, 1.2])], { window3: true }],
  [302, 'exterior', 'window', [], { window3: true }],
  [303, 'exterior', 'window', [], { window3: true, ghost: true }],
  [305, 'exterior', 'windowNear', [], { window3: true, ghost: true, acts: [[T(305) - 0.15, 'knock'], [T(305) + 1.5, 'pointDown'], [T(307) - 0.15, 'wave']] }],
  hands([308, 'road', 'walk', [walkT(-1.2, 2.0, 8, WORRY), walkB(-1.9, 1.3, 8, { grin: 0.4 }, -0.62)]], { boy: [[308, 'shoulder', 0.4]] }),
  [311, 'road', 'low', [t(WORRY), b({ grin: 0.25 })]],
  // the twist
  [312, 'i_cal7', ['top', 'low'], []],
  hands([313, 'booth', 'two', [A('ton', [-1.6, 0.4], { turn: 0.8 }), A('lung', [1.7, 0.3], { flip: true, turn: 0.75 })]], { ton: [[313, 'give', 0.4], [314, null]], lung: [[313, 'take', 1.0]] }),
  [314, 'i_money', 'top', []],
  hands([315, 'booth', 'person', [A('ton', [-1.6, 0.4], { turn: 0.8 }), A('lung', [1.7, 0.3], { flip: true, turn: 0.75 })]], { ton: [[315, 'money']] }),
  [317, 'canteen', 'one', [sit('ton', -0.55)]],
  hands([318, 'booth', 'two', [A('ton', [-1.6, 0.4], { turn: 0.8, ...WORRY }), A('lung', [1.7, 0.3], { flip: true, turn: 0.75, brow: 1 })]], { ton: [[321, 'nod']] }),
  [322, 'i_rules', 'low', []],
  [323, 'i_back', ['top', 'low'], []],
  hands([326, 'booth', 'person', [A('ton', [-1.6, 0.4], { turn: 0.8, ...SCARED }), A('lung', [1.7, 0.3], { flip: true, turn: 0.7, brow: 0.8 })]], { lung: [[326, 'paper']] }),
  [327, 'lobby', 'door', [A('shade', [0, -2.8], { dead: true, lit: 0.05, turn: 0.1 })], { chain: false }],
  [328, 'lobby', 'wide', [back('ton', [0.8, -1.4]), back('boy', [-0.6, -1.4])], { chain: false, time: '22:30' }],
  [329, 'booth', 'two', [A('ton', [-1.6, 0.4], { turn: 0.8, ...WORRY }), A('lung', [1.7, 0.3], { flip: true, turn: 0.75, brow: 0.9, blink: true })]],
  [331, 'library', 'book', []],
  [332, 'booth', 'desk', []],
  [333, 'i_nopen', 'top', []],
  [334, 'aisle', 'low', [A('ton', [0, -1.6], { turn: 0.3, dead: true })]],
  [335, 'exterior', 'pair', [yardTon(), bikeBoy({ grin: 0.12 })], { bike: true, lit: [3] }],
  [337, 'mookata', 'two', [sit('ton', -0.55), sit('boy', 0.55, { grin: 0.5 })]],
  [338, 'i_keys2', 'top', []],
  hands([339, 'gate', 'mid', [t(WORRY), b({ grin: 0.6 })]], { boy: [[339, 'twirl']] }),
  [341, 'i_call', 'top', []],
  [343, 'exterior', 'ton', [yardTon({ phone: true, ...WORRY }), bikeBoy({ grin: 0.12 })], { bike: true, lit: [3] }],
  [344, 'i_photo', ['top', 'low'], []],
  [346, 'i_n8', ['top', 'low'], []],
  [347, 'exterior', 'pair', [yardTon(SCARED), bikeBoy({ mode: 'back', flip: false })], { bike: true, lit: [3] }],
  [349, 'exterior', 'face', [yardTon(SCARED), bikeBoy({ mode: 'back', flip: false, headFront: true, turn: 0.1, grin: 1, dead: true })], { bike: true, lit: [3] }],
  // ending
  [352, 'exterior', 'mid', [back('ton', [-0.4, 0.6])], {}],
  [353, 'i_cal0', 'low', []],
  [354, 'exterior', 'door', [back('ton', [-0.4, 0.6])], { window3: true, ghost: true }],
  [355, 'lobby', 'side', [], { chain: false, time: '22:00' }],
  [356, 'exterior', 'far', [], { window3: true }],
];

// ---------- build the shot list ----------
const SAYS = { bo: 'boy', fa: 'boy', cr: 'boy', lu: 'lung', aj: 'ajarn', gh: 'ghostT', mo: 'mom' };
const TON_SAYS = new Set([62, 124, 292]);   // lines the narrator says out loud in the scene
const lineAt = (t) => { let i = 0; while (i + 1 < L.length && L[i + 1][0] <= t) i++; return i; };

function people(specs, cueStart) {
  return (lt, t) => {
    const i = lineAt(t), line = L[i], during = t >= line[0] && t < line[1];
    const speaking = !during ? null : TON_SAYS.has(i) ? 'ton' : SAYS[line[3].slice(0, 2)];
    return specs.map((a) => {
      const o = { ...a, talk: speaking === a.id.replace(/U$/, '') };
      // what the hands are doing: the latest entry of `g` that has started
      for (const [n, name, wait = 0] of o.g || []) {
        const from = T(n) - 0.15 + wait;
        if (t >= from) { o.gesture = name || undefined; o.gt = t - from; }
      }
      // anyone who is speaking uses a hand
      if (o.talk && !o.gesture && o.phone !== true && o.mode !== 'back' && (o.mode !== 'sit' || o.phone === false)) { o.gesture = 'talk'; o.gt = t - line[0]; }
      delete o.g;
      if (o.phone === undefined) delete o.phone;
      if (o.from) {      // walk measured from the start of the cue, so it carries across cuts
        const k = Math.min(1, (t - cueStart) / o.walk);
        o.at = [o.from[0] + (o.to[0] - o.from[0]) * k, o.from[1] + (o.to[1] - o.from[1]) * k];
        o.mode = k < 1 ? 'walk' : o.then || 'stand';
        o.phase = Math.min(t - cueStart, o.walk) * 1.25;
        delete o.from;
      }
      return o;
    });
  };
}

const shots = [];
CUES.forEach(([first, set, angles, specs, fx = {}], c) => {
  const last = c + 1 < CUES.length ? CUES[c + 1][0] : L.length;
  const start = first === 0 ? 0 : T(first) - 0.15, end = last === L.length ? DUR : T(last) - 0.15;
  const cardLines = new Set(CARDS.flatMap((k) => [k.from, k.to]));
  const cuts = [start];
  for (let i = first + 1; i < last; i++) {
    const t = T(i) - 0.15;
    if (end - t < 2.2) break;
    if (t - cuts[cuts.length - 1] >= 3.6 || (cardLines.has(i) && t - cuts[cuts.length - 1] >= 1)) cuts.push(t);
  }
  cuts.push(end);
  // never cut to the same picture again: keep at most one shot per listed angle
  cuts.splice([].concat(angles).length, cuts.length - 1 - [].concat(angles).length);
  for (let n = 0; n + 1 < cuts.length; n++) {
    const s = cuts[n], e = cuts[n + 1];
    const list = [].concat(angles), name = list[n % list.length];
    if (!CAM[set]?.[name]) throw new Error(`no camera ${set}.${name}`);
    const [camA, camB, lookA, lookB, aperture] = CAM[set][name];
    // a card is on screen while its lines are being spoken
    const cards = CARDS.filter((k) => T(k.from) - 0.2 < e - 0.05 && (k.to >= L.length ? DUR : T(k.to) - 0.15) > s + 0.05)
      .map(({ from, to, ...k }) => ({ ...k, at: T(from) - s + (k.type === 'title' ? 0.4 : 0) }));
    shots.push({ s, e, set, cam: [camA, camB], look: [lookA, lookB], aperture, actors: people(specs, start), cards, fx });
  }
});

// when a place comes back, look at it from somewhere else: swing round the subject and move in
const used = new Map();
for (const sh of shots) {
  const key = sh.set + sh.cam[0].join();
  const n = used.get(key) || 0; used.set(key, n + 1);
  if (!n || sh.set.startsWith('i_') || sh.set === 'copyroom') continue;
  const turn = sh.set === 'hospital' ? 0 : [0, 0.2, -0.2, 0.33, -0.33, 0.12][n % 6], near = [1, 0.8, 0.9, 0.72, 1.12, 0.86][n % 6];
  const c = Math.cos(turn), q = Math.sin(turn), [lx, , lz] = sh.look[0], ly = sh.look[0][1];
  sh.cam = sh.cam.map(([x, y, z]) => [lx + ((x - lx) * c + (z - lz) * q) * near, ly + (y - ly) * near, lz + (-(x - lx) * q + (z - lz) * c) * near]);
}

// nobody half out of the picture: slide the camera over, and step back if two people do not fit
const TALL = Math.tan(17 * Math.PI / 180) * 16 / 9;
for (const sh of shots) {
  if (sh.set.startsWith('i_')) continue;
  const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  for (let pass = 0; pass < 3; pass++) {
    const cam = mid(...sh.cam), look = mid(...sh.look);
    const d = look.map((v, i) => v - cam[i]), len = Math.hypot(...d), f = d.map((v) => v / len), rl = Math.hypot(f[0], f[2]), r = [-f[2] / rl, 0, f[0] / rl];
    const seen = sh.actors((sh.e - sh.s) / 2, (sh.s + sh.e) / 2).map((a) => {
      const p = [a.at[0] - cam[0], (a.y || 0) + 1.8 - cam[1], a.at[1] - cam[2]], z = p.reduce((v, q, i) => v + q * f[i], 0);
      return { z, x: p.reduce((v, q, i) => v + q * r[i], 0) / (z * TALL) };
    }).filter((a) => a.z > 0.3 && Math.abs(a.x) < 1.35);
    if (!seen.some((a) => Math.abs(a.x) > 0.72)) break;
    const lo = Math.min(...seen.map((a) => a.x)), hi = Math.max(...seen.map((a) => a.x));
    const slide = (lo + hi) / 2 * TALL * len, back = Math.min(1.35, Math.max(1, (hi - lo) / 1.4));
    const move = (p) => p.map((v, i) => v + r[i] * slide);
    sh.look = sh.look.map(move);
    sh.cam = sh.cam.map((c) => move(c).map((v, i) => look[i] + r[i] * slide + (v - look[i] - r[i] * slide) * back));
  }
}

export default {
  dur: DUR,
  grain: 0.03,
  sets: {
    ...Object.fromEntries(KINDS.map((k) => [k, { file: './sets.js', options: { kind: k } }])),
    gate: { file: './sets2.js', options: { kind: 'gate' } },
    road: { file: './sets2.js', options: { kind: 'road' } },
    mookata: { file: './sets2.js', options: { kind: 'mookata' } },
    canteen: { file: './sets2.js', options: { kind: 'canteen' } },
    dormhall: { file: './sets2.js', options: { kind: 'dormhall' } },
    boyroom: { file: './sets2.js', options: { kind: 'boyroom' } },
    momroom: { file: './sets2.js', options: { kind: 'momroom' } },
    lobby: { file: './sets2.js', options: { kind: 'lobby' } },
    hallLockers: { file: './sets2.js', options: { kind: 'hallLockers' } },
    hallWindows: { file: './sets2.js', options: { kind: 'hallWindows' } },
    sinks: { file: './sets2.js', options: { kind: 'sinks' } },
    aisle: { file: './sets2.js', options: { kind: 'aisle' } },
    libdoor: { file: './sets2.js', options: { kind: 'libdoor' } },
    landing: { file: './sets2.js', options: { kind: 'landing' } },
    behind: { file: './sets2.js', options: { kind: 'behind' } },
    office: { file: './sets2.js', options: { kind: 'office' } },
    i_keys: { file: './sets2.js', options: { kind: 'insert', item: 'keys' } },
    i_keys2: { file: './sets2.js', options: { kind: 'insert', item: 'keys', wall: '#201a2c' } },
    i_inhaler: { file: './sets2.js', options: { kind: 'insert', item: 'inhaler' } },
    i_rules: { file: './sets2.js', options: { kind: 'insert', item: 'rules' } },
    i_back: { file: './sets2.js', options: { kind: 'insert', item: 'rulesBack' } },
    i_money: { file: './sets2.js', options: { kind: 'insert', item: 'money' } },
    i_money1: { file: './sets2.js', options: { kind: 'insert', item: 'money', count: 1 } },
    i_call: { file: './sets2.js', options: { kind: 'insert', item: 'phoneCall' } },
    i_photo: { file: './sets2.js', options: { kind: 'insert', item: 'phonePhoto' } },
    i_boss: { file: './sets2.js', options: { kind: 'insert', item: 'phoneBoss' } },
    i_buddy: { file: './sets2.js', options: { kind: 'insert', item: 'phoneBuddy' } },
    i_t2200: { file: './sets2.js', options: { kind: 'insert', item: 'phoneClock', time: '22:00', sub: 'คืนที่สอง' } },
    i_t2330: { file: './sets2.js', options: { kind: 'insert', item: 'phoneClock', time: '23:30', sub: 'ออกก่อนเที่ยงคืน' } },
    i_t2000: { file: './sets2.js', options: { kind: 'insert', item: 'phoneClock', time: '20:00', sub: 'คืนที่หก' } },
    i_dial: { file: './sets2.js', options: { kind: 'insert', item: 'clockDial' } },
    i_lock: { file: './sets2.js', options: { kind: 'insert', item: 'lock' } },
    i_switch: { file: './sets2.js', options: { kind: 'insert', item: 'switches' } },
    i_ear: { file: './sets2.js', options: { kind: 'insert', item: 'earphones' } },
    i_tissue: { file: './sets2.js', options: { kind: 'insert', item: 'tissues' } },
    i_amulet: { file: './sets2.js', options: { kind: 'insert', item: 'amulets' } },
    i_plug: { file: './sets2.js', options: { kind: 'insert', item: 'plug' } },
    i_noodle: { file: './sets2.js', options: { kind: 'insert', item: 'noodle' } },
    i_cal0: { file: './sets2.js', options: { kind: 'insert', item: 'calendar', done: 0 } },
    i_cal7: { file: './sets2.js', options: { kind: 'insert', item: 'calendar', done: 7 } },
    i_roll: { file: './sets2.js', options: { kind: 'insert', item: 'rollsheet' } },
    i_torch: { file: './sets2.js', options: { kind: 'insert', item: 'flashlight' } },
    i_name: { file: './sets2.js', options: { kind: 'insert', item: 'notebook', words: ['คืนที่…', 'ต้น'] } },
    i_n2: { file: './sets2.js', options: { kind: 'insert', item: 'notebook', words: ['คืนที่สอง', 'มีคนขอของ', 'จากเขา'] } },
    i_nblank: { file: './sets2.js', options: { kind: 'insert', item: 'notebook', blank: true, words: [] } },
    i_n7: { file: './sets2.js', options: { kind: 'insert', item: 'notebook', words: ['คืนที่เจ็ด', 'เขาจะเดินออก', 'จากตึก'] } },
    i_n8: { file: './sets2.js', options: { kind: 'insert', item: 'notebook', words: ['คืนที่แปด'] } },
    i_nopen: { file: './sets2.js', options: { kind: 'insert', item: 'notebook', words: ['พรุ่งนี้…'] } },
  },
  theme: { panel: '13,24,44', accent: '#f3c64e', soft: '#a9c9dc' },
  cast: CAST,
  subs: L.map(([a, b, text]) => [a, b, text.replace(/\s{2,}/g, ' ')]),
  shots,
};
