/**
 * Understand why we use pipeline()
    Imagine your original video is 500 MB.

    Instead of loading all 500 MB into Node.js memory:
    - S3 sends video data in chunks.
    - Node.js reads those chunks as a stream.
    - pipeline() writes them to the local file.
    - Node.js memory usage stays much lower.
 */

import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import fs from 'fs';
import path from 'path';
import {pipeline} from 'stream/promises';



export const downloadVideo = async (BucketName, objectKey) => {
    // console.log(BucketName, objectKey)
    const command = new GetObjectCommand({
        Bucket: BucketName,
        Key: objectKey
    });
    const s3client = new S3Client({
        region: 'ap-south-1'
    })

    const response = await s3client.send(command)
    const tempDir = path.resolve("temp");
    fs.mkdirSync(tempDir, { recursive: true })

    // Generate a unique local tempFileName
    const tempFileName = `${Date.now()}-${path.basename(objectKey)}`;
    const tempVideoPath = path.join(tempDir,tempFileName)

    // Stream s3 response directly into the file
    await pipeline(
        response.Body,
        fs.createWriteStream(tempVideoPath)
    )

    // console.log("Video Download: ", tempVideoPath);
    return {tempVideoPath, tempFileName}
}


