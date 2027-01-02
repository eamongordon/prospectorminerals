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

const MAX_MEDIA_BYTES = 50 * 1024 * 1024;

// The type is read from the file's own first bytes, since the one sent with it can be anything.
const IMAGE_SIGNATURES = [
  { type: "image/png", extension: "png", bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { type: "image/jpeg", extension: "jpeg", bytes: [0xff, 0xd8, 0xff] },
];

/** Stores a PNG or JPEG as "<name>.<extension>" and returns the site-relative URL it is served from. */
export async function putMedia(name: string, file: Blob) {
  if (file.size > MAX_MEDIA_BYTES) throw new Error("File size too big (max 50MB)");
  const body = Buffer.from(await file.arrayBuffer());
  const image = IMAGE_SIGNATURES.find(({ bytes }) => bytes.every((byte, i) => body[i] === byte));
  if (!image) throw new Error("Invalid file type (must be .png, .jpg, or .jpeg)");
  const key = `${name}.${image.extension}`;
  await getClient().send(new PutObjectCommand({
    Bucket: process.env.S3_BUCKET,
    Key: key,
    Body: body,
    ContentType: image.type,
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
