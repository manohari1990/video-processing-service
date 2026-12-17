## COMMANDS: 
> winget install Gyan.FFmpeg
> ffmpeg -version
> docker exec video-processor ffprobe -v error -show_entries format=duration:stream=codec_type,codec_name,width,height,bit_rate -of json /app/videos/test1.mp4


- It inspect each uploaded video dynamically and decide which renditions to generate.

    ## For example:
    Original video	         Possible renditions
  -----------------------------------------------------------
    1920 × 1080	                1080p, 720p, 480p
    1280 × 720	                720p, 480p
    888 × 1920	                720p, 480p
    640 × 480	                480p
    320 × 240	                240p (or keep original quality)

- ffprobe is a tool that comes with FFmpeg. It examines a video and returns information about it.
    {
        "streams": [
            {
            "codec_name": "hevc",
            "codec_type": "video",
            "width": 888,
            "height": 1920
            },
            {
            "codec_name": "aac",
            "codec_type": "audio"
            }
        ],
        "format": {
            "duration": "77.84"
        }
    }