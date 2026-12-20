Notes
1. Multipart upload: The server can upload a large video to S3 in multiple parts. S3 combines those parts when the multipart upload is completed. (Not every upload necessarily uses multipart upload.)

2. First SQS message: s3:TestEvent was generated when you configured the S3 event notification. It confirms that S3 can communicate with SQS.

3. Actual S3 event: ObjectCreated:CompleteMultipartUpload was generated after your video upload completed in the incoming/ folder.

4. SQS Receive Count: It increases when a message is received again. If the message isn't deleted and its visibility timeout expires, SQS makes it available for another receive.

5. Deleting messages: Correct! Our Node.js worker should delete a message only after successful processing, including uploading generated files to S3 and saving the required information in PostgreSQL.

6. Check whether these four settings are enabled:
    - BlockPublicAcls
    - IgnorePublicAcls
    - BlockPublicPolicy
    - RestrictPublicBuckets
    
        aws s3api get-public-access-block --bucket netflix-videos-870329291306-ap-south-1-an

    Update bucket-level public access settings:
        
        aws s3api put-public-access-block --bucket netflix-videos-870329291306-ap-south-1-an  --public-access-block-configuration "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=false,RestrictPublicBuckets=false" 

    Update the bucket policy to: 
    
        {
            "Version": "2012-10-17",
            "Statement": [
                {
                "Sid": "PublicReadProcessedVideos",
                "Effect": "Allow",
                "Principal": "*",
                "Action": "s3:GetObject",
                "Resource": "arn:aws:s3:::netflix-videos-870329291306-ap-south-1-an/processed/*"
                }
            ]
        }

SQS is not responsible for processing videos. It is responsible for reliably delivering processing jobs to our Node.js worker.

Sarvam AI API key - sk_dmp04d8z_x1zpd8VRdsJCh3lq4vxXe2S0