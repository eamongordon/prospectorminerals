import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// Uploaded images live in a private S3-compatible bucket and are served to
// browsers by the /media/[...key] route, so the database stores "/media/<key>".
export const MEDIA_PREFIX = "/media/";

let client: S3Client | undefined;

function getClient() {
  if (!process.env.S3_BUCKET || !process.env.S3_ACCESS_KEY_ID || !process.env.S3_SECRET_ACCESS_KEY) {
    throw new Error("Missing S3_BUCKET, S3_ACCESS_KEY_ID or S3_SECRET_ACCESS_KEY");
  }
  client ??= new S3Client({
    endpoint: process.env.S3_ENDPOINT,
    region: process.env.S3_REGION ?? "auto",
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
    },
  });
  return client;
}

export const isMediaUrl = (url: string | null | undefined): url is string =>
  !!url && url.startsWith(MEDIA_PREFIX);

const keyFromUrl = (url: string) => decodeURIComponent(url.slice(MEDIA_PREFIX.length));

/** Stores a file in the bucket and returns the site-relative URL it is served from. */
export async function putMedia(key: string, file: Blob) {
  await getClient().send(new PutObjectCommand({
    Bucket: process.env.S3_BUCKET,
    Key: key,
    Body: Buffer.from(await file.arrayBuffer()),
    ContentType: file.type || undefined,
  }));
  return `${MEDIA_PREFIX}${encodeURIComponent(key)}`;
}

export async function deleteMedia(url: string) {
  await getClient().send(new DeleteObjectCommand({
    Bucket: process.env.S3_BUCKET,
    Key: keyFromUrl(url),
  }));
}

export async function getMedia(key: string) {
  return getClient().send(new GetObjectCommand({
    Bucket: process.env.S3_BUCKET,
    Key: key,
  }));
}
