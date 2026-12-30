#!/usr/bin/env bash
# ./pack.sh ship plane ... -> public/world/*.mesh
cd "$(dirname "$0")"; for m in "$@"; do "/c/Program Files/Blender Foundation/Blender 4.5/blender.exe" -b --factory-startup --python-exit-code 1 --python pack.py -- $m 2>&1 | grep "BAKED\|PACK\|TURNED\|Error\|error\|File \|Traceback"; done
