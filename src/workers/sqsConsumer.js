import { SQSClient, ReceiveMessageCommand, DeleteMessageCommand } from '@aws-sdk/client-sqs';
import { processUploadedVideo } from '../services/videoProcessingService.js'
import { uploadRenditions } from '../services/s3UploadService.js';
import { saveRecord } from '../database.js'

// Initialize SQS client
const sqsClient = new SQSClient({
    region: 'ap-south-1'
})

// SQS queue URL
const QUEUE_URL = "https://sqs.ap-south-1.amazonaws.com/870329291306/video-processing-queue"//process.env.QUEUE_URL
// console.log(QUEUE_URL,"==============QUEUE_URL")
const S3_BUCKET_URL='https://netflix-videos-870329291306-ap-south-1-an.s3.ap-south-1.amazonaws.com'

// Receive messages
export const receiveMessages = async () => {
    console.log("SQS Worker started. Waiting for messages...");

    while (true) {
        try {
            const response = await handleMessages()
            if (!response.Messages || response.Messages.length === 0) {
                console.log("No messages available!")
                continue;
            }
            let renditionStatus = false
            let conversionInfo = {}

            for (const msg of response.Messages) {
                try {
                    const event = JSON.parse(msg.Body)
                    // Extract S3 event records
                    conversionInfo = await handleRecords(event)
                    conversionInfo = {
                        ...conversionInfo, 
                        MessageId: msg.MessageId
                    }

                    // Delete message after successful processing
                    await sqsClient.send(
                        new DeleteMessageCommand({
                            QueueUrl: QUEUE_URL,
                            ReceiptHandle: msg.ReceiptHandle
                        })
                    )
                    renditionStatus = true
                    console.info("SQS message processed and deleted: ", msg.MessageId)
                } catch (error) {
                    console.error(
                        "Message processing failed:",
                        error
                    );
                    // Do not delete the message.
                    // SQS can retry it after the visibility timeout.
                }
            }
            // console.log(conversionInfo,"===========conversionInfo")
            if(renditionStatus){
                try{
                    await uploadRenditions(conversionInfo.ProcessResult.videoOutputDir, conversionInfo.ProcessResult.videoName, conversionInfo.BucketName)
                    console.log("======================UPLOADED VIDEOS=======================")
                }catch(uploadError){
                    console.error("Upload playlist Error: ", uploadError)
                }
                try{
                    const videoData = preparePayload(conversionInfo)
                    console.log(videoData,"==============DB DATA==================")
                    const savedVideo = await saveRecord(videoData);
                    console.log("Saved video ID:", savedVideo.video_id);
                    console.log("=================================================")
                }catch(e){
                    console.error("DB error: ", e)
                }
            }
        } catch (e) {
            console.error("SQS Error: ", e)
            // Avoid rapid repeated requests if polling encounters an error
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
    }
}

const preparePayload = (videoInfo) => {
    return {
        original_video_url: `${S3_BUCKET_URL}/${videoInfo.ObjectKey}`,
        master_playlist_url: `${S3_BUCKET_URL}/processed/${videoInfo.ProcessResult.masterPlaylist}`,
        thumbnail_url: `${S3_BUCKET_URL}/processed/${videoInfo.ProcessResult.videoThumbnail}`,
        duration: videoInfo.ProcessResult.videoMeta.duration,
        resolution: `${videoInfo.ProcessResult.videoMeta.resolution}`,
        processing_status: 'READY',
        messageId: `${videoInfo.MessageId}`
    }
}

const handleMessages = async() => {
    const command = new ReceiveMessageCommand({
        QueueUrl: QUEUE_URL,
        MaxNumberOfMessages: 1,                     // Receive one video job at a time initially
        WaitTimeSeconds: 20,                        // Wait up to 20 seconds for a message
        VisibilityTimeout: 900,                     // Initial visibility timeout: 15 minutes
        AttributeNames: ["ApproximateReceiveCount"]
    });

    const response = await sqsClient.send(command);
    return response
}

const handleRecords = async(event) => {
    for (const record of event.Records || []) {
        const eventName = record.eventName
        // Process only completed object uploads
        if (!eventName?.startsWith("ObjectCreated:")) {
            continue;
        }

        const bucketName = record.s3.bucket.name
        // S3 object keys are URL encoded
        const objectKey = decodeURIComponent(
            record.s3.object.key.replace(/\+/g, " ")
        )

        // Download and generate renditions
        const result = await processUploadedVideo(bucketName, objectKey)

        return {
            EventName: eventName,
            BucketName: bucketName,
            ObjectKey: objectKey,
            ProcessResult: result
        }
    }
}

receiveMessages().catch(console.error);