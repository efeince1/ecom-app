"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAdminSession } from "@/lib/admin";
import { deleteImages, uploadProductImages } from "@/lib/blob";
import { getSelectedFiles, validateImages } from "@/lib/images";
import { prisma } from "@/lib/prisma";
import { productSchema, readProductForm } from "@/lib/validations/product";
import type { ProductFormState } from "@/types/product";

export async function createProduct(
  _prevState: ProductFormState,
  formData: FormData
): Promise<ProductFormState> {
  // 1. Only admins
  const session = await getAdminSession();
  if (!session) {
    return { success: false, message: "You are not allowed to do this." };
  }

  // 2. Validate fields and images
  const values = readProductForm(formData);
  const parsed = productSchema.safeParse(values);
  const files = getSelectedFiles(formData.getAll("images"));
  const imageError = validateImages(files);

  if (!parsed.success || imageError) {
    return {
      success: false,
      message: "Please fix the errors below.",
      errors: {
        ...(parsed.success ? {} : z.flattenError(parsed.error).fieldErrors),
        ...(imageError ? { images: [imageError] } : {}),
      },
      values,
    };
  }

  // 3. Upload images to Vercel Blob
  let imageUrls: string[];
  try {
    imageUrls = await uploadProductImages(files);
  } catch {
    return { success: false, message: "Image upload failed. Please try again.", values };
  }

  // 4. Save the product; if it fails, remove the uploaded images again
  const { price, ...data } = parsed.data;
  try {
    await prisma.product.create({
      data: { ...data, priceCents: price, imageUrls },
    });
  } catch {
    await deleteImages(imageUrls);
    return { success: false, message: "Could not save the product. Please try again.", values };
  }

  revalidatePath("/admin/products");
  redirect("/admin/products");
}