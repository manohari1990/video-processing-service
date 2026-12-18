## COMMANDS: 

    winget install Gyan.FFmpeg
    ffmpeg -version
    
    ffmpeg -i ".\videos\movie1.mp4" -vf "scale=-2:1080" -c:v libx264 -preset veryfast -b:v 5000k -c:a aac -b:a 128k -force_key_frames "expr:gte(t,n_forced*4)" -f hls -hls_time 4 -hls_playlist_type vod -hls_segment_filename ".\output\1080p\segment_%03d.ts" ".\output\1080p\index.m3u8"


## ** What this command does **
- -i:                       Reads your existing MP4 video.
- scale=-2:1080:            Resizes the video to 1080p while preserving its aspect ratio.
- -c:v libx264:             Encodes the video using H.264.
- -b:v 5000k:               Targets a video bitrate of 5 Mbps.
- -force_key_frames:        Forces keyframes at approximately 4-second intervals.
- -hls_time 4:              Creates HLS segments of approximately 4 seconds.
- -hls_playlist_type vod:   Creates a VOD playlist.
- -hls_segment_filename:    Names the generated .ts segments.
- index.m3u8:               The playlist that references those segments.


## ** Expected output structure: **

output/
  1080p/
    index.m3u8
    segment_000.ts
    segment_001.ts
    segment_002.ts
    ...