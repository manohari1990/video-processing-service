
import { downloadVideo } from './s3Service.js'
import {processVideo} from './videoService.js';

// netflix-videos-870329291306-ap-south-1-an 
// incoming/5d06c22b0fd144a9859f48b27311ab02.mp4

const BUCKET_NAME = 'netflix-videos-870329291306-ap-south-1-an'
const FILE_PREFIX = 'incoming'
const ServeVideo = async(req) => {
    const fileName = req.body['filename']
    try{  
        const {tempVideoPath, tempFileName} = await downloadVideo(BUCKET_NAME, `${FILE_PREFIX}/${fileName}`)
        // console.log(tempVideoPath, tempFileName,"==================== tempVideoPath, tempFileName")
        const generatedStrem = await processVideo(tempVideoPath, tempFileName)
        return {tempVideoPath, generatedStrem}
    }catch(e){
        console.error(e)
        throw e
    }
}

export default ServeVideo;