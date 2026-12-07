#!/usr/bin/env bash
# finish.sh PROJECT  (after render_all.sh and audio.py) -> final/ 16x9 and 9x16, with and without music, about -14 LUFS
set -euo pipefail; P=$(cd "$1"; pwd); B="$P/build"; mkdir -p "$P/final"
read -r NAME DUR < <(python3 -I -c 'import json,sys;p=sys.argv[1];print(json.load(open(p+"/project.json"))["name"].replace("/","-").replace(" ","_"), json.load(open(p+"/sound.json"))["dur"])' "$P")
for kind in music nomusic; do
  W=0.3; [ $kind = nomusic ] && W=0
  ffmpeg -v error -y -i "$P/vo.mp3" -i "$B/sfx.wav" -i "$B/amb.wav" -i "$B/mus.wav" -filter_complex "[0]aresample=48000,apad=whole_dur=$DUR[v];[v][1][2][3]amix=inputs=4:normalize=0:weights=1 0.8 1 $W,loudnorm=I=-14:TP=-1.5:LRA=11[o]" -map "[o]" -ar 48000 -ac 2 -t "$DUR" "$B/mix_$kind.wav"
  ffmpeg -v error -y -i "$B/video_silent.mp4" -i "$B/mix_$kind.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$P/final/${NAME}_16x9_$kind.mp4"
  ffmpeg -v error -y -i "$P/final/${NAME}_16x9_$kind.mp4" -vf "scale=1080:608,pad=1080:1920:0:656:black,format=yuv420p" -c:v libx264 -crf 20 -c:a copy -movflags +faststart "$P/final/${NAME}_9x16_$kind.mp4"
done
ls -l "$P/final"
