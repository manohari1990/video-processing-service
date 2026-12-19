import { SQSClient, ReceiveMessageCommand, DeleteMessageCommand } from '@aws-sdk/client-sqs';
import { processUploadedVideo } from '../services/videoProcessingService.js'

// Initialize SQS client
const sqsClient = new SQSClient({
    region: 'ap-south-1'
})

// SQS queue URL
const QUEUE_URL = "https://sqs.ap-south-1.amazonaws.com/870329291306/video-processing-queue"

// Receive messages
export const receiveMessages = async () => {
    try {
        const command = new ReceiveMessageCommand({
            QueueUrl: QUEUE_URL,
            MaxNumberOfMessages: 5,
            WaitTimeSeconds: 20,
            VisibilityTimeout: 60,
            AttributeNames: ["ApproximateReceiveCount"]
        });

        const response = await sqsClient.send(command);
        if (!response.Messages || response.Messages.length === 0) {
            console.log("No messages available!")
            return;
        }

        for (const msg of response.Messages) {
            try {
                const event = JSON.parse(msg.Body)
                // Ignore S3 Test event
                if (event.Event === "s3:TestEvent") {
                    console.log("S3 test event received. Skipped...")
                    continue;
                }

                // Extract S3 event records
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

                    console.log("Message ID: ", msg.MessageId)
                    console.log("Event: ", eventName)
                    console.log("Bucket: ", bucketName)
                    console.log("Object Key: ", objectKey)
                    // Generate video renditions
                    await processUploadedVideo(bucketName, objectKey)
                }

                await sqsClient.send(
                    new DeleteMessageCommand({
                        QueueUrl: QUEUE_URL,
                        ReceiptHandle: msg.ReceiptHandle
                    })
                )

                console.info("SQS message processed and deleted: ", msg.MessageId)

            } catch (error) {
                console.log("Video Processing failed: ", error)
                // Do not delete the message.
                // SQS can retry it after the visibility timeout.
            }
        }
    } catch (e) {
        console.error("SQS Error: ", e)
    }
}

receiveMessages();