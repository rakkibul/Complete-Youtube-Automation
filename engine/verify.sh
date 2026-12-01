#!/bin/sh
# usage: verify.sh <video.mp4> <sheet.jpg> [cols]
f="$1"; cols=${3:-6}
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames -of csv=p=0 "$f"
ffprobe -v error -select_streams a:0 -show_entries stream=codec_name,sample_rate -of csv=p=0 "$f"
ffprobe -v error -show_entries format=duration,size -of csv=p=0 "$f"
ffmpeg -y -v error -i "$f" -vf "fps=1/5,scale=240:-1,tile=${cols}x4:padding=3" -frames:v 1 "$2"
