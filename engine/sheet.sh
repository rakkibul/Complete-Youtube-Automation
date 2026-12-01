#!/bin/sh
# usage: sheet.sh <stills_dir> <out.jpg> [cols]
cols=${3:-4}; n=$(ls "$1"/s_*.jpg | wc -l); rows=$(( (n + cols - 1) / cols ))
ffmpeg -y -v error -i "$1/s_%02d.jpg" -vf "scale=320:-1,tile=${cols}x${rows}:padding=4" -frames:v 1 "$2"
