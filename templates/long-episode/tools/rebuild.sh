#!/usr/bin/env bash
# rebuild.sh -> renders all frames, then final/*.mp4 using the finished audio in build/loud_*.m4a
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.."; pwd); P="$ROOT/video"; N=${EP_NAME:-episode}
bash "$ROOT/tools/render_chunks.sh" 3
for k in music nomusic; do
  ffmpeg -v error -y -i "$P/build/video_silent.mp4" -i "$P/build/loud_$k.m4a" -map 0:v -map 1:a -c copy -shortest -movflags +faststart "$P/final/${N}_16x9_$k.mp4"
  ffmpeg -v error -y -i "$P/final/${N}_16x9_$k.mp4" -vf "scale=1080:608,pad=1080:1920:0:656:black,format=yuv420p" -c:v libx264 -crf 20 -c:a copy -movflags +faststart "$P/final/${N}_9x16_$k.mp4"
done
for f in "$P"/final/*.mp4; do echo "$(basename "$f") $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f") $(du -h "$f" | cut -f1)"; done
