

Step 1: Download a video file from S3 bucket using following command:
  aws s3 cp "s3://netflix-videos-870329291306-ap-south-1-an/clips/ScreenRecording_12-06-2026 00-42-59_1.mp4" "./videos/movie1.mp4"

Step 2: Create different video quality directories
  ffmpeg -i ".\videos\movie1.mp4" -vf "scale=-2:1080" -c:v libx264 -preset veryfast -b:v 5000k -c:a aac -b:a 128k -force_key_frames "expr:gte(t,n_forced*4)" -f hls -hls_time 4 -hls_playlist_type vod -hls_segment_filename ".\output\1080p\segment_%03d.ts" ".\output\1080p\index.m3u8"

Step 3: Make folder structure
    video-processing-service/
      ├── src/
      ├── videos/
      └── output/

Step 4: Finalize the deployment architecture to: Node.js + FFmpeg + Docker + ECS Fargate
  - Node.js video-processing microservice
  - Dockerize Node.js + FFmpeg
  - Test the container locally
  - Push Docker image to Amazon ECR
  - Deploy worker using ECS Fargate
  - Create Lambda to trigger ECS tasks
  - Integrate S3 download and upload
  - Connect CloudFront and React player


  React.js application / API request
      (Request video processing)
              |
      API Gateway + Lambda
  (Validate request and start an ECS task)
              |
      ECS Fargate video worker
    (Node.js + FFmpeg inside Docker)
              |
        S3 — HLS output
  (master.m3u8 + playlists + segments)
              |
        CloudFront CDN
    (Deliver video to React player)

Step 5: Create a Node.js video-processing project. Following is the folder structure:

    video-processing-service/
      ├── src/
      ├── videos/
      │   └── movie1.mp4
      ├── output/
      ├── Dockerfile
      └── package.json

Step 6: Write Docker file with following:
[
      FROM node:24-bookworm-slim
      # Install FFmpeg
      RUN apt-get update && \
          apt-get install -y ffmpeg && \
          rm -rf /var/lib/apt/lists/*
      WORKDIR /app
      # Copy dependency definitions
      COPY package*.json ./
      # Install production dependencies
      RUN npm install --omit=dev
      # Copy application source
      COPY src ./src
      EXPOSE 3000
      CMD ["node", "src/server.js"]
]

Step 7: Build the Docker image:
    docker build -t video-processing-service .

Step 8: Verify FFmpeg inside Docker
    docker run --rm video-processing-service ffmpeg -version

Step 9: Start the container with volumes for Video or input and Output
      docker run -d --name video-processor -p 3000:3000 -v "${PWD}/src:/app/src" -v "${PWD}/videos:/app/videos" -v "${PWD}/output:/app/output" video-processing-service
    This maps:
    Windows folder |  Container folder
    ----------------------------------
    ./videos	     |    /app/videos
    ./output	     |    /app/output
    ----------------------------------

    Verify container has started or not:
      docker ps
    
  Note: Debug app through docker:-
    1. docker stop <containern_name> : docker stop video-processor
    2. docker rm  <containern_name> : docker rm video-processor
    3. docker run -d --name video-processor -p 3000:3000 -v "${PWD}/src:/app/src" -v "${PWD}/videos:/app/videos" -v "${PWD}/output:/app/output" video-processing-service

