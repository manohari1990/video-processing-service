## Video Streaming Problem statement:

Imagine someone watching your video:
- With a fast internet connection, the player can use 720p.
- With a slow internet connection, the player can switch to 480p.
This is called Adaptive Bitrate Streaming (ABR).


What is HLS (HTTP live streaming)
    
    - HLS divides the video into smaller pieces instead of delivering large video file at once
    - HLS creates two important types of files:
        .ts	    Contains a small piece of video and audio
        .m3u8	Playlist that tells the player which video segments to load

        480p/                         720p/
          index.m3u8                    index.m3u8
          segment_000.ts                segment_000.ts
          segment_001.ts                segment_001.ts
    
    - Each quality has its own playlist and video segments.

What is master.m3u8
    
    - Lets assume, we have two different quality playlists:
        - 720p/index.m3u8
        - 480p/index.m3u8
    - But how does the video player know that these two qualities are available? That's the job of master.m3u8.
    - The React video player reads the master playlist and can choose between the available qualities.

What does our Node.js service do
    ![alt text](image.png)



