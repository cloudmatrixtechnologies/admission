
import { S3Client } from "@aws-sdk/client-s3";
import "./env.mjs";
const awsRegion = process.env.AWS_REGION;
const awsBucketName = process.env.AWS_S3_BUCKET_NAME;

if (!awsRegion || !awsRegion.trim()) {
    throw new Error("AWS_REGION is missing from environment variables");
}

if (!awsBucketName || !awsBucketName.trim()) {
    throw new Error("AWS_S3_BUCKET_NAME is missing from environment variables");
}

// AWS SDK uses its default credential provider chain.
// Locally, it can read AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY.
// In production, an attached IAM role is preferred.
const s3Client = new S3Client({
    region: awsRegion,
});

export { s3Client, awsRegion, awsBucketName };
