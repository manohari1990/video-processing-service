/*
    Non-API operation handling
*/

import path from "path";
import { downloadVideo } from "./s3Service.js";
import { processVideo } from "./videoService.js";

export const processUploadedVideo = async (bucketName, objectKey) => {

    // 1. Download original video from S3
    const { tempVideoPath, tempFileName }  = await downloadVideo(bucketName, objectKey);

    // 2. Extract original filename
    const filename = path.basename(tempFileName);
    // console.log("TempFilePath: ", filename)
    // console.log("tempVideoPath: ", tempVideoPath)
    // 3. Generate video renditions
    const result = await processVideo(tempVideoPath, filename);

    console.log("Video processing completed:", result);

    return result;
};