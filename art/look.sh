#!/usr/bin/env bash
# ./look.sh ship name:eye,target,lens ... -> pictures in the scratch folder
cd "$(dirname "$0")"; export OUT="${OUT:-$(cygpath -m "${TMPDIR:-/tmp}")/nongor-shots}"; mkdir -p "$OUT"
"/c/Program Files/Blender Foundation/Blender 4.5/blender.exe" -b --factory-startup --python-exit-code 1 --python look.py -- "$@" 2>&1 | grep -v "^Fra\|^$\|Saved\|Time\|^Blender\|Read" | tail -${T:-25}
