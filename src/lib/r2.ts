import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const B2 = new S3Client({
  region: "us-east-005",
  endpoint: `https://s3.us-east-005.backblazeb2.com`,
  credentials: {
    accessKeyId: process.env.B2_KEY_ID!,
    secretAccessKey: process.env.B2_APP_KEY!,
  },
  forcePathStyle: true,
});

const BUCKET = process.env.B2_BUCKET_NAME || "stash-media";

export async function uploadToB2(
  key: string,
  body: Buffer | Blob | ArrayBuffer | ReadableStream,
  contentType: string
): Promise<string> {
  const bodyData =
    body instanceof ArrayBuffer ? new Uint8Array(body) : body;

  await B2.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: bodyData as any,
      ContentType: contentType,
    })
  );

  return key;
}

export async function getB2SignedUrl(
  key: string,
  expiresIn: number = 3600
): Promise<string> {
  const command = new GetObjectCommand({ Bucket: BUCKET, Key: key });
  return getSignedUrl(B2, command, { expiresIn });
}

export async function deleteFromB2(key: string): Promise<void> {
  await B2.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}

export async function b2ObjectExists(key: string): Promise<boolean> {
  try {
    await B2.send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }));
    return true;
  } catch {
    return false;
  }
}

export async function getB2FileSize(key: string): Promise<number> {
  const response = await B2.send(
    new HeadObjectCommand({ Bucket: BUCKET, Key: key })
  );
  return response.ContentLength || 0;
}

export function generateMediaKey(mediaId: string, filename: string): string {
  const ext = filename.split(".").pop();
  return `media/${mediaId}.${ext}`;
}

export function generateCoverKey(mediaId: string): string {
  return `covers/${mediaId}`;
}
