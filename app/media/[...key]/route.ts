import { getMedia } from "@/lib/storage";

const INLINE_TYPES = ["image/png", "image/jpeg"];

// Serves uploaded images out of the private bucket. Keys are never reused
// (each upload gets a fresh name), so responses can be cached indefinitely.
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  try {
    const object = await getMedia(key);
    if (!object.Body) return new Response("Not found", { status: 404 });
    const inline = INLINE_TYPES.includes(object.ContentType ?? "");
    const headers = new Headers({
      "Content-Type": inline ? object.ContentType! : "application/octet-stream",
      "Content-Disposition": inline ? "inline" : "attachment",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, immutable",
    });
    if (object.ContentLength != null) headers.set("Content-Length", String(object.ContentLength));
    if (object.ETag) headers.set("ETag", object.ETag);
    return new Response(object.Body.transformToWebStream(), { headers });
  } catch (error: any) {
    if (error?.name === "NoSuchKey" || error?.$metadata?.httpStatusCode === 404) {
      return new Response("Not found", { status: 404 });
    }
    console.error(error);
    return new Response("Error loading image", { status: 500 });
  }
}
