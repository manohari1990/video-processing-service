import { spawn, execFile } from 'child_process'; // to allow Node.js to start another program
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';

const VIDEO_DIR = '/app/videos'
const OUTPUT_DIR = path.resolve("output");
const execFileAsync = promisify(execFile)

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

        ffprobe.stderr.on("data", (data) => {
            errorOutput += data.toString();
        });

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
    // console.log(originalHeight)
    const availableRenditions = [
        { name: "1080p", height: 1080, bandwidth: 5500000 },
        { name: "720p", height: 720, bandwidth: 2800000 },
        { name: "480p", height: 480, bandwidth: 1400000 },
        { name: "360p", height: 360, bandwidth: 800000 },
        { name: "240p", height: 240, bandwidth: 400000 }
    ];
    return availableRenditions.filter(rendition => rendition.height <= originalHeight)
}

const findOriginalVideo = async (tempVideoPath, filename) => {               // Finds the original video
    // const inputPath = path.join(VIDEO_DIR, filename)
    const videoMeta = await getVideoRendition(tempVideoPath)
    const videoStream = videoMeta.streams.find(stream => stream.codec_type === 'video')
    const renditions = getSupportedRendition(videoStream.height)
    // console.log(renditions,"================Height")
    return { renditions }
}

export const processVideo = async (tempVideoPath, filename) => {

    const { renditions } = await findOriginalVideo(tempVideoPath, filename)
    const videoName = path.parse(filename).name
    const videoOutputDir = path.join(OUTPUT_DIR, videoName)
    const videoMeta = await getVideoMetadata(tempVideoPath)

    const platList = await Promise.all(
        renditions.map(rendition => {

            const outputFolder = path.join(videoOutputDir,rendition.name)
            const ffmpeg = generateStreamFiles(tempVideoPath, outputFolder, rendition.height)

            return new Promise((resolve, reject) => {
                ffmpeg.stdout.on("data", (data)=>{
                    console.log(data.toString())
                })

                ffmpeg.stderr.on("error", reject)

                ffmpeg.on("close", (code)=>{
                    if(code === 0)
                        resolve({
                            name: rendition.name,
                            bandwidth: rendition.bandwidth,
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
    generateMasterPlaylist(videoOutputDir, renditions)
    const videoThumbnail = await generateThumbnail(tempVideoPath, `${videoOutputDir}/thumb.jpg`)
    // console.log(videoThumbnail,"=============videoMeta")

    return {
        message: "Video Processing Successfully!",
        masterPlaylist: `${videoName}/master.m3u8`,
        videoName,
        videoOutputDir,
        platList,
        videoMeta,
        videoThumbnail
    }
}

const getVideoMetadata = async(inputPath) => {
    const { stdout } = await execFileAsync('ffprobe',[
        '-v', 'error',
        '-select_streams', 'v:0',
        '-show_entries',
        'stream=width,height,codec_name,bit_rate:format=duration',
        '-of', 'json',
        inputPath
    ]);

    const data = JSON.parse(stdout);
    const videoStream = data.streams?.[0]
    if(!videoStream){
        throw new Error("No video Stream found")
    }
    const duration = Number(data.format?.duration);

    return {
        duration: !Number.isFinite(duration) ? 0 : Number(duration.toFixed(2)),
        width: videoStream.width,
        height: videoStream.height,
        resolution: `${videoStream.width}x${videoStream.height}`,
        codec: videoStream.codec_name,
        bitrate: Number(videoStream.bit_rate || 0)
    };
}

// Generate thumbnail using FFmpeg
const generateThumbnail = async(inputPath, outputDir, timeStamp= '00:00:03') => {
    await execFileAsync('ffmpeg', [
        '-ss', timeStamp,                   // Fast seek before reading input
        '-i', inputPath,                    // Remote video url
        '-frames:v', '1',                   // Extract a single frame
        '-q:v', '2',                        // High JPEG quality (1-31 - lower is better)
        '-y',                               // Overwrite output file if it exists
        outputDir
    ])
    return outputDir
}

const generateMasterPlaylist = (outputFolder, renditions) => {
    // console.log(outputFolder,"========outputFolder")

    let masterContent = "#EXTM3U\n";
    masterContent += "#EXT-X-VERSION:3\n\n";

    renditions.forEach(rendition  => {
        masterContent += `#EXT-X-STREAM-INF:BANDWIDTH=${rendition.bandwidth}\n`
        masterContent += `${rendition.name}/index.m3u8\n\n`
    });
    // console.log(masterContent,"===========masterContent")

    const masterPath = path.join(outputFolder, "master.m3u8")
    fs.writeFileSync(masterPath, masterContent)
    // console.log("Master Playlist created: ", masterPath)
}

const generateStreamFiles = (inputPath, outputFolder, height) => {

    fs.mkdirSync(outputFolder, { recursive: true })       // create output directories programatically
    const args = [
        "-i", inputPath,
        "-vf", `scale=-2:${height}`,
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

