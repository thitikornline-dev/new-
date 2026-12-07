import glob,re,subprocess,os,sys
cols,rows,w=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3])
for f in glob.glob('build/sheetv*'): os.remove(f)
f=sorted(glob.glob('build/st/*.jpg'),key=lambda p: float(re.search(r'still_([0-9.]+)\.jpg',p).group(1)))
n=cols*rows
for i in range(0,len(f),n):
    open('build/l.txt','w').write(''.join(f"file '{os.path.relpath(x,'build')}'\nduration 1\n" for x in f[i:i+n]))
    subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i','build/l.txt','-vf',f'scale={w}:-1,tile={cols}x{rows}:padding=4:color=white','-frames:v','1','-q:v','4',f'build/sheetv{i//n:02d}.jpg'],check=True)
print(len(f),'stills',(len(f)+n-1)//n,'sheets')
