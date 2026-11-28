export const MAX_IMAGES = 5;
export const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2 MB per image
export const MAX_TOTAL_SIZE = 3.5 * 1024 * 1024; // keep the request under the 4 MB Server Action limit
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Removes the empty File the browser sends when no file is selected. */
export function getSelectedFiles(files: FormDataEntryValue[]): File[] {
  return files.filter((file): file is File => file instanceof File && file.size > 0);
}

/**
 * Checks new image files. Returns an error message or null.
 * `existingCount` is the number of images the product already has (edit page).
 */
export function validateImages(files: File[], existingCount = 0): string | null {
  const total = existingCount + files.length;

  if (total === 0) return "Please add at least one image.";
  if (total > MAX_IMAGES) return `A product can have at most ${MAX_IMAGES} images.`;

  for (const file of files) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return `"${file.name}" is not a JPEG, PNG or WebP image.`;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      return `"${file.name}" is larger than 2 MB.`;
    }
  }

  const totalSize = files.reduce((sum, file) => sum + file.size, 0);
  if (totalSize > MAX_TOTAL_SIZE) {
    return "The selected images are too large in total (max 3.5 MB per upload).";
  }

  return null;
}