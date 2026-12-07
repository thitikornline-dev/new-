#!/usr/bin/env bash
# render_chunks.sh [workers=3]  -> video/build/video_silent.mp4. Resumable: finished 30 s chunks are kept.
# Delete build/parts after changing episode.js, sets.js or cast.js.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.."; pwd); P="$ROOT/video"; T="${S3D:-$HOME/.claude/skills/story3d-cartoon}/tools"; N=${1:-3}; C=900
F=$(node "$T/render.js" "$P" frames); mkdir -p "$P/build/parts"
export P T C F
one() {
  local a=$(($1*C)) b=$((($1+1)*C)); [ $b -gt $F ] && b=$F
  local out; out="$P/build/parts/$(printf 'c%03d' "$1").mp4"
  [ -f "$out" ] && return 0
  node "$T/render.js" "$P" video "$out.tmp.mp4" $a $b && mv "$out.tmp.mp4" "$out" && echo "done chunk $1 ($b/$F)"
}
export -f one
n=$(( (F + C - 1) / C ))
seq 0 $((n-1)) | xargs -P "$N" -I{} bash -c 'one {}'
: > "$P/build/parts.txt"; for i in $(seq 0 $((n-1))); do echo "file 'parts/$(printf 'c%03d' "$i").mp4'" >> "$P/build/parts.txt"; done
ffmpeg -v error -y -f concat -safe 0 -i "$P/build/parts.txt" -c copy "$P/build/video_silent.mp4"
echo "ok $P/build/video_silent.mp4 frames $F"
