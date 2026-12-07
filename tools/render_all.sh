#!/usr/bin/env bash
# render_all.sh PROJECT [workers=3]  -> PROJECT/build/video_silent.mp4
set -euo pipefail; P=$(cd "$1"; pwd); N=${2:-3}; T=$(cd "$(dirname "$0")"; pwd)
F=$(node "$T/render.js" "$P" frames); echo "frames: $F"
mkdir -p "$P/build/parts"; rm -f "$P/build/parts/"*.mp4
pids=()
for i in $(seq 0 $((N-1))); do node "$T/render.js" "$P" video "$P/build/parts/p$i.mp4" $((i*F/N)) $(((i+1)*F/N)) & pids+=($!); done
for p in "${pids[@]}"; do wait "$p"; done
: > "$P/build/parts.txt"; for i in $(seq 0 $((N-1))); do echo "file 'parts/p$i.mp4'" >> "$P/build/parts.txt"; done
ffmpeg -v error -y -f concat -safe 0 -i "$P/build/parts.txt" -c copy "$P/build/video_silent.mp4"; echo "ok $P/build/video_silent.mp4"
