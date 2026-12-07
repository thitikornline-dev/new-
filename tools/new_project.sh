#!/usr/bin/env bash
# new_project.sh DIR  -> copy the example episode as a starting point; then add vo.mp3 and rewrite script.txt
set -euo pipefail; S=$(cd "$(dirname "$0")/.."; pwd)
[ -e "$1/episode.js" ] && { echo "$1 already has an episode"; exit 1; }
mkdir -p "$1"; cp "$S/example/laundromat/"{episode.js,project.json,sound.json,script.txt} "$1/"
echo "created $1 — add vo.mp3, edit script.txt, then: python3 tools/timing.py $1 --asr"
