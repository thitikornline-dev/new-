// Character looks for episode 1.
const man = { male: true, hairStyle: 'short', clip: null, hair: '#231c22', hairHi: '#4c4048' };
const pale = { skin: '#b9c6c4', skinSh: '#93a5a8', lip: '#6d7f8a' };
const ton = { ...man, skin: '#e8b08a', skinSh: '#cc906e', height: 0.99 };
const boy = { ...man, skin: '#dca07a', skinSh: '#bf8260', hair: '#1c1618', width: 1.28, height: 1.03 };

export const CAST = {
  ton: { ...ton, outfit: 'hoodie', top: '#3f7f86', topSh: '#2d626a', pants: '#2f3b55', pantsSh: '#222c42' },     // night job
  tonU: { ...ton, outfit: 'shirt', top: '#eef0ee', topSh: '#c6cdd3', pants: '#2b2f3d', pantsSh: '#1e222e', shoe: '#2b2a2e', sole: '#555' },
  boy: { ...boy, outfit: 'tee', top: '#d8642f', topSh: '#b04c1f', pants: '#4a4a56', pantsSh: '#363641' },
  boyU: { ...boy, outfit: 'shirt', top: '#eef0ee', topSh: '#c6cdd3', pants: '#2b2f3d', pantsSh: '#1e222e', shoe: '#2b2a2e', sole: '#555' },
  lung: { ...man, old: true, skin: '#c98f68', skinSh: '#a87150', hair: '#6d6870', hairHi: '#a39da6', cap: '#2e3d57', outfit: 'shirt', top: '#8ea3bd', topSh: '#6c83a0', pants: '#27324a', pantsSh: '#1c2538', badge: '#e0b94c', shoe: '#222', sole: '#444', height: 0.97 },
  ajarn: { ...man, glasses: true, hair: '#3a3238', outfit: 'jacket', top: '#6b5846', topSh: '#4f4034', pants: '#2c2a30', pantsSh: '#201f24', shoe: '#2b221e', sole: '#444', height: 1.02 },
  ghostT: { ...man, ...pale, glasses: true, outfit: 'jacket', top: '#2a2c38', topSh: '#1b1d27', tie: '#54101a', pants: '#1c1d26', pantsSh: '#14151c', shoe: '#111', sole: '#222', height: 1.08 },
  mom: { hairStyle: 'bun', clip: null, outfit: 'shirt', top: '#8a6fa8', topSh: '#6c5588', pants: '#453a52', pantsSh: '#332b3f' },
  shade: { ...man, skin: '#1a1d24', skinSh: '#101217', hair: '#0a0a0d', hairHi: '#14151a', lip: '#101217', outfit: 'shirt', top: '#14161d', topSh: '#0d0f14', pants: '#101218', pantsSh: '#0b0c10', shoe: '#0b0c10', sole: '#111' },
};

export const STUDENTS = [0, 1, 2, 3].map((i) => ({
  ...(i % 2 ? { hairStyle: ['long', 'bob'][(i >> 1) % 2], clip: null, skirt: true } : man),
  ...pale, hair: '#14121a', hairHi: '#33303e', outfit: 'shirt', top: '#cfd8dc', topSh: '#9fadb8', pants: '#20232f', pantsSh: '#171a23',
}));
