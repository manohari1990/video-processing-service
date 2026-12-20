import {S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import fs from 'fs';
import path from 'path';

const s3Client = new S3Client({
    region: 'ap-south-1'
})

const getAllFiles = (localPath, arrayOfFiles = []) => {
    console.log(localPath,"=============localPath")
    const files = fs.readdirSync(localPath)
    // console.log(files,"============= files")
    // console.log(files.length,"=================file count")

    if(files.length == 0) return;
    files.forEach((file)=>{                         // Gets all files recursively
        const fullPath = path.join(localPath, file)
        if(fs.statSync(fullPath).isDirectory()){
            // Recursively explore subdirectories
            getAllFiles(fullPath, arrayOfFiles)
        }else{
            // Collect individual files
            arrayOfFiles.push(fullPath)
        }
    })
    return arrayOfFiles;
}

export const uploadRenditions = async (localPath, videoId, bucketName, s3Prefix ='processed') => {  
    try{
        const files = getAllFiles(localPath)
        const uploadPromises = files.map((filePath)=>{
            // Get relative path to preserve folder structure
            const relativePath = path.relative(localPath, filePath)

            // Convert Windows backslashes (\) to S3 forward slashes (/)
            const normalizedPath = relativePath.split(path.sep).join("/")

            // Construct the final S3 key
            const s3Key = s3Prefix ? `${s3Prefix}/${videoId}/${normalizedPath}` : normalizedPath
            const fileStream = fs.createReadStream(filePath)

            const command = new PutObjectCommand({
                Bucket: bucketName,
                Key: s3Key,
                Body: fileStream
            })

            return s3Client.send(command).then(()=>{
                console.log(`Uploaded: ${s3Key}`)
            })
        })

        await Promise.all(uploadPromises)
        console.log("All files uploaded successfully!")
    }catch(error){
        console.error(error)
        throw new Error("Upload playlist error:", error)
    } 


}
