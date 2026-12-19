Notes
1. Multipart upload: The server can upload a large video to S3 in multiple parts. S3 combines those parts when the multipart upload is completed. (Not every upload necessarily uses multipart upload.)

2. First SQS message: s3:TestEvent was generated when you configured the S3 event notification. It confirms that S3 can communicate with SQS.

3. Actual S3 event: ObjectCreated:CompleteMultipartUpload was generated after your video upload completed in the incoming/ folder.

4. SQS Receive Count: It increases when a message is received again. If the message isn't deleted and its visibility timeout expires, SQS makes it available for another receive.

5. Deleting messages: Correct! Our Node.js worker should delete a message only after successful processing, including uploading generated files to S3 and saving the required information in PostgreSQL.


SQS is not responsible for processing videos. It is responsible for reliably delivering processing jobs to our Node.js worker.

Sarvam AI API key - sk_dmp04d8z_x1zpd8VRdsJCh3lq4vxXe2S0