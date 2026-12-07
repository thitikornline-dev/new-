# score each shot by pixels that jump and jump back between neighbouring frames (camera motion mostly cancels)
import json, numpy as np, subprocess
from concurrent.futures import ThreadPoolExecutor
def load(p, w=960, h=540):
    raw = subprocess.run(['ffmpeg','-v','error','-i',p,'-vf',f'scale={w}:{h}','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(h, w, 3).astype(np.int16)
idx = json.load(open('build/fk/index.json'))
def one(s):
    best, heat = 0, np.zeros((540,960), np.float32)
    for j in range(3):
        a,b,c = [load(f"build/fk/{s['i']}_{j}_{k}.jpg") for k in range(3)]
        d = np.abs(2*b - a - c).max(axis=2)
        heat = np.maximum(heat, d)
    # a pixel counts when it jumps hard
    m = heat > 36
    # block count: 24px blocks with many jumping pixels
    blk = m[:528,:960].reshape(22,24,40,24).sum(axis=(1,3))
    return dict(s, px=int(m.sum()), blocks=int((blk>25).sum()), top=int(blk.max())), m
with ThreadPoolExecutor(8) as ex: res = list(ex.map(one, idx))
for r,m in res: np.save(f"build/fk/m{r['i']}.npy", m)
json.dump([r for r,_ in res], open('build/fk/score.json','w'))
for r,_ in sorted(res, key=lambda x:-x[0]['px'])[:60]:
    print(r['i'], r['set'], round(r['s'],2), 'px', r['px'], 'blocks', r['blocks'], 'top', r['top'])
