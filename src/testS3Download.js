import { downloadVideo } from './services/s3Service.js'
const bucketName = 'netflix-videos-870329291306-ap-south-1-an'
const objectKey = 'incoming/5d06c22b0fd144a9859f48b27311ab02.mp4'


try{
    const localPath = await downloadVideo(bucketName, objectKey)
}catch(e){
    console.log("Download failed: ", e)
}

