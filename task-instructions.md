
## Generate Adaptive bitrate streaming using FFmpeg CLI commands:

Step 1: Download a video file from S3 bucket using following command:
   
    aws s3 cp "s3://netflix-videos-870329291306-ap-south-1-an/clips/ScreenRecording_12-06-2026 00-42-59_1.mp4" "./videos/movie1.mp4"

Step 2: Create different video quality directories - Here I generated for 1080p quality

      ffmpeg -i ".\videos\movie1.mp4" -vf "scale=-2:1080" -c:v libx264 -preset veryfast -b:v 5000k -c:a aac -b:a 128k -force_key_frames "expr:gte(t,n_forced*4)" -f hls -hls_time 4 -hls_playlist_type vod -hls_segment_filename ".\output\1080p\segment_%03d.ts" ".\output\1080p\index.m3u8"

## Automate ABS generation for different renditions:

** Allows users to watch videos on lower bandwidth without interuption. **

# Planning:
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

# Implementation:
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
         
    > docker build -t video-processing-service .

Step 8: Verify FFmpeg inside Docker
    
    > docker run --rm video-processing-service ffmpeg -version

Step 9: Start the container with volumes for Video or input and Output
      
       > docker run -d --name video-processor -p 3000:3000 -v "${PWD}/src:/app/src" -v "${PWD}/videos:/app/videos" -v "${PWD}/output:/app/output" video-processing-service
   This maps:
    Windows folder |  Container folder
    ----------------------------------
    ./videos	     |    /app/videos
    ./output	     |    /app/output
    ----------------------------------

    Verify container has started or not:
      docker ps
    
  Note: Debug app through docker:

    1. docker stop <containern_name> : docker stop video-processor
    2. docker rm  <containern_name> : docker rm video-processor
    3. docker run -d --name video-processor -p 3000:3000 -v "${PWD}/src:/app/src" -v "${PWD}/videos:/app/videos" -v "${PWD}/output:/app/output" video-processing-service

Step 10: One HLS playlist per rendition
  - Take video file name as input
  - As the video files are stored in /videos folder, check and locate the file and get the complete file path.
  - Get video metadata (codec_type, codec_name, width, height, bit_rate) from the selected video, using 
   
        spawn("ffprobe", video_meta_args)     // arguments are in ffprobe-instructions.md
  - Filter the video stream properties based on codec_type = video and get the height of it.
  - Then filter supported renditions based on stream height.
      
        const availableRenditions = [
          { name: "1080p", height: 1080, bandwidth: 5500000 },
          { name: "720p", height: 720, bandwidth: 2800000 },
          { name: "480p", height: 480, bandwidth: 1400000 },
          { name: "360p", height: 360, bandwidth: 800000 },
          { name: "240p", height: 240, bandwidth: 400000 }
      ]
    if the video stream height is 480 then filter results are all properties(name, height, bandwidth) which are from 480, 360, 280.
  - Now dynamically generate the stream files those will load based on network latency.
  - In order to generate the stream files for filtered renditions, I iterate through each rendition then make directoy for each rendition.
      
        fs.mkdirSync(outputFolder, { recursive: true })

  - Then FFmpeg start process to create segments using inputpath, height and save them into the output folder along with rendition playlist (.ts) file:
     
        const ffmpeg = spawn("ffmpeg", args) // arguments are in ffmpeg-instructions.md

  - Track through all streaming convertions using Promise and resolve each one with FFmpeg code status.
  - Right now, if any stream generation fails it rejects that process and continue the process which is already initialized. But sends the response immediatly if any process rejected. Meaning even the response got failed but still process will be going on. - PENDING TO COLLECT ALL RESPONSE AND RETURN RESPONSE AFTER EVERYTHING IS DONE.
  - Next step is to create a Master playlist. The master playlist is important because it tells the video player which quality levels are available.
  - Generate master.m3u8 using the completed rendition information.
  - Return the master playlist path along with all renditions path in the API response.


** React App to test the implemetation **

Step 11: In order to test the streaming, I created new react app with HLS support:
  - Create new react app with react template
      > npm create vite@latest video-hls-demo -- --template react
      > cd video-hls-demo && npm install
  - Install hls.js dependency - HLS.js is a JavaScript library that implements an HTTP Live Streaming client. HLS.js streams media into a standard HTML `<video>` element, which handles decoding, rendering, playback, and seeking. Control playback through the [`HTMLMediaElement`] API, and use HLS.js to load assets, choose quality levels and tracks, and listen for streaming events.
      > npm install hls.js
  - In order to initialize instance of HLS stream
    
        hls = new Hls({ startLevel: -1  })

  - hls.loadSource("<src_url>:String"), to load the master playlist
  - hls.attachMedia(<video>:Object), reference of the video tag.
  - We can read different events from HLS to track the stream if any interuption:
        > Hls.Events.MANIFEST_PARSED  // play the stream here
        > Hls.Events.LEVEL_SWITCHED
        > Hls.Events.FRAG_BUFFERED
  - hls.destroy(), To destroy the instance after stream is completes

Step 12: As the video files are saved in S3 bucket, I need to get the file locally(in temp folder) then generate renditions.


## Prod Steps:
Step 13: Create another service to download the video from s3 bucket and save it into temp folder.
step 14: Then get the input path of downloaded file and pass it to process video service which will generate reditions and other metadata from the video.
Step 15: Connect docker to AWS services

    docker run -d `
    --name video-processor `
    -p 3000:3000 `
    -v "${PWD}/src:/app/src" `
    -v "${PWD}/videos:/app/videos" `
    -v "${PWD}/output:/app/output" `
    -v "${PWD}/temp:/app/temp" `
    -v "${env:USERPROFILE}/.aws:/root/.aws:ro" `
    -e AWS_PROFILE=new-aws `
    -e AWS_REGION=ap-south-1 `
    video-processing-service

    Configuration	                    Purpose
    -v .../.aws:/root/.aws:ro	    Makes your Windows AWS configuration files available inside Docker, read-only.
    -e AWS_PROFILE=new-aws	        Tells the AWS SDK which profile to use.

Step 16: Verify AWS credentials in docker:

        > docker exec -it video-processor aws sts get-caller-identity

Step 17: Create a SQS event which triggers when a actual video file is uploaded into target folder in S3, in order to initiate the video process task. The above operations to be generated as soon as the video uploaded into S3 bucket specific to a targetted folder(incoming/).

step 18: Create a worker in Node.JS to keep receiving the SQS messages. Provide QUEUE_URL inside ReceiveMessageCommand of AWS SDK method, identify the event type that is created for ObjectCreated event in S3.

Step 19: As soon as the video is uploaded to target folder in S3 the event triggers and the worker start receiving the messages.

Step 20: Loop through each message from the SQS and read each record of the event of message.

Step 21: Get the bucket name & object key(uploaded file name) from the record and pass them to processUploadVideo() service.

step 22: As we already done with download the video into docker /temp folder from S3 by its object key and pass through generate renditions. Save the renditions into docker /output/objectKey folder.

Step 23: Delete the messages from SQS after successfully complete the process.

Step 24: After successfully generate the renditions, now time to upload the whole folder into /processed folder in S3.

Step 25: Connect the s3client and use PuObjectCommand from AWS SDK to uplaad the files & folders with Video-ID.

Step 26: To run locally: node .\src\workers\sqsConsumer.js - It keep subscribing the SQS messages and run complete flow.

Step 27: Make sure to provide public access to S3 and enough permissions to access the proccessed/ folder so that anyone with the object http URL can access it.


![alt text](image-3.png)
