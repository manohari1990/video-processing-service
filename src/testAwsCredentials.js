import {
    STSClient,
    GetCallerIdentityCommand
} from "@aws-sdk/client-sts";

const client = new STSClient({
    region: "ap-south-1"
});

try {
    const response = await client.send(
        new GetCallerIdentityCommand({})
    );

    console.log("AWS credentials working!");
    console.log(response);

} catch (error) {
    console.error("AWS credential verification failed:", error);
}