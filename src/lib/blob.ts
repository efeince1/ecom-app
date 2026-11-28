import "server-only";
import { del, put } from "@vercel/blob";

function safeFileName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9.]+/g, "-");
}

/**
 * Uploads images to Vercel Blob and returns their public URLs.
 * If any upload fails, the ones that succeeded are deleted again,
 * so we never leave orphan files in the store.
 */
export async function uploadProductImages(files: File[]): Promise<string[]> {
  const results = await Promise.allSettled(
    files.map((file) =>
      put(`products/${safeFileName(file.name)}`, file, {
        access: "public",
        addRandomSuffix: true,
        contentType: file.type,
      })
    )
  );

  const urls = results
    .filter((result) => result.status === "fulfilled")
    .map((result) => result.value.url);

  if (urls.length !== files.length) {
    await deleteImages(urls);
    throw new Error("Image upload failed");
  }

  return urls;
}

/** Deletes images from Vercel Blob. Missing files do not throw. */
export async function deleteImages(urls: string[]) {
  if (urls.length === 0) return;
  await del(urls);
}