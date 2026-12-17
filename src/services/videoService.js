import { spawn } from 'child_process' // to allow Node.js to start another program
import fs from 'fs'
import path from 'path'

const VIDEO_DIR = '/app/videos'
const OUTPUT_DIR = '/app/output'

const getVideoRendition = (inputPath) => {
    // 1. spawn("ffprobe", args) starts ffprobe.
    // 2. stdout receives the metadata returned by ffprobe.
    // 3. We collect the output in the output variable.
    // 4. JSON.parse(output) converts the JSON string into a JavaScript object.
    // 5. resolve(metadata) returns the metadata to whoever called this function.

    return new Promise((resolve, reject) => {
        const videoMetaArgs = [
            "-v", "error",
            "-show_entries",
            "format=duration:stream=codec_type,codec_name,width,height,bit_rate",
            "-of",
            "json",
            inputPath
        ]

        const ffprobe = spawn('ffprobe', videoMetaArgs)
        let output = ""
        let errorOutput = ""

        ffprobe.stdout.on("data", (data) => {
            output += data.toString()
        })

        ffprobe.stderr.on("error", (e) => {
            errorOutput += e.toString()
        })

        ffprobe.on("error", reject)

        ffprobe.on("close", (code) => {
            if (code !== 0) {
                return reject(
                    new Error(errorOutput || "Unable to process video.")
                )
            }

            try {
                const metadata = JSON.parse(output)
                resolve(metadata)
            } catch (error) {
                reject(error)
            }
        })

    })

}

const getSupportedRendition = (originalHeight) => {
    console.log(originalHeight)
    const availableRenditions = [
        { name: "1080p", height: 1080 },
        { name: "720p", height: 720 },
        { name: "480p", height: 480 },
        { name: "360p", height: 360 },
        { name: "240p", height: 240 }
    ];
    return availableRenditions.filter(rendition => rendition.height <= originalHeight)
}

const findOriginalVideo = async (filename) => {               // Finds the original video
    const inputPath = path.join(VIDEO_DIR, filename)
    const videoMeta = await getVideoRendition(inputPath)
    const videoStream = videoMeta.streams.find(stream => stream.codec_type === 'video')
    const renditions = getSupportedRendition(videoStream.height)
    console.log(renditions,"================Height")
    return { inputPath, renditions }
}

export const processVideo = async (filename) => {

    const {inputPath, renditions} = await findOriginalVideo(filename)
    const videoName = path.parse(filename).name
    const videoOutputDir = path.join(OUTPUT_DIR, videoName)

    const platList = await Promise.all(
        renditions.map(rendition => {

            const outputFolder = path.join(videoOutputDir,rendition.name)
            console.info(outputFolder,"=============outputFolder")
            const ffmpeg = generateStreamFiles(inputPath, outputFolder)
            return new Promise((resolve, reject) => {
                ffmpeg.stdout.on("data", (data)=>{
                    console.log(data.toString())
                })

                ffmpeg.stderr.on("error", reject)

                ffmpeg.on("close", (code)=>{
                    if(code === 0)
                        resolve({
                            playlist: `${videoName}/${rendition.name}/index.m3u8`
                        });
                    else
                        reject(
                            new Error(`FFmpeg exited with code ${code} for ${rendition.name}`)
                        )
                })
            })
        })
    )

    return {
        message: "Video Processing Successfully!",
        platList
    }
}


const generateStreamFiles = (inputPath, outputFolder) => {

    fs.mkdirSync(outputFolder, { recursive: true })       // create output directories programatically
    const args = [
        "-i", inputPath,
        "-vf", "scale=-2:1080",
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-b:v", "5000k",
        "-c:a", "aac",
        "-b:a", "128k",
        "-force_key_frames", "expr:gte(t,n_forced*4)",
        "-f", "hls",
        "-hls_time", "4",
        "-hls_playlist_type", "vod",
        "-hls_segment_filename",
        path.join(outputFolder, "segment_%03d.ts"),
        path.join(outputFolder, "index.m3u8")
    ];

    const ffmpeg = spawn("ffmpeg", args)    // Node.js, start FFmpeg and execute these video-processing instructions

    return ffmpeg
}

