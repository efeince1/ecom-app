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
import { isValidObjectId } from "@/lib/products";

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
export type DeleteProductResult = { success: boolean; message: string };

export async function deleteProduct(productId: string): Promise<DeleteProductResult> {
  // 1. Only admins
  const session = await getAdminSession();
  if (!session) {
    return { success: false, message: "You are not allowed to do this." };
  }

  // 2. Find the product (we need its image URLs)
  if (!isValidObjectId(productId)) {
    return { success: false, message: "Product not found." };
  }
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { imageUrls: true },
  });
  if (!product) {
    return { success: false, message: "Product not found." };
  }

  // 3. Delete images from Vercel Blob first
  try {
    await deleteImages(product.imageUrls);
  } catch {
    return { success: false, message: "Could not delete the product images. Please try again." };
  }

  // 4. Then delete the product from MongoDB
  try {
    await prisma.product.delete({ where: { id: productId } });
  } catch {
    return { success: false, message: "Images were deleted, but the product could not be removed. Please try again." };
  }

  revalidatePath("/admin/products");
  return { success: true, message: "Product deleted." };
}
export async function updateProduct(
  productId: string,
  _prevState: ProductFormState,
  formData: FormData
): Promise<ProductFormState> {
  // 1. Only admins
  const session = await getAdminSession();
  if (!session) {
    return { success: false, message: "You are not allowed to do this." };
  }

  // 2. The product must exist
  if (!isValidObjectId(productId)) {
    return { success: false, message: "Product not found." };
  }
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { imageUrls: true },
  });
  if (!product) {
    return { success: false, message: "Product not found." };
  }

  // 3. Validate fields and images
  const values = readProductForm(formData);
  const parsed = productSchema.safeParse(values);

  // Only accept URLs that really belong to this product
  const keptImageUrls = formData
    .getAll("keepImageUrls")
    .map(String)
    .filter((url) => product.imageUrls.includes(url));
  const newFiles = getSelectedFiles(formData.getAll("images"));
  const imageError = validateImages(newFiles, keptImageUrls.length);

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

  // 4. Upload new images (if any)
  let newImageUrls: string[] = [];
  if (newFiles.length > 0) {
    try {
      newImageUrls = await uploadProductImages(newFiles);
    } catch {
      return { success: false, message: "Image upload failed. Please try again.", values };
    }
  }

  // 5. Update the product (only the allowed fields)
  const { price, ...data } = parsed.data;
  try {
    await prisma.product.update({
      where: { id: productId },
      data: {
        ...data,
        priceCents: price,
        imageUrls: [...keptImageUrls, ...newImageUrls],
      },
    });
  } catch {
    await deleteImages(newImageUrls).catch(() => {});
    return { success: false, message: "Could not save the product. Please try again.", values };
  }

  // 6. Delete images the admin removed (after the DB update succeeded)
  const removedImageUrls = product.imageUrls.filter((url) => !keptImageUrls.includes(url));
  try {
    await deleteImages(removedImageUrls);
  } catch (error) {
    // The product is already saved; log it instead of failing the whole update
    console.error("Could not delete removed images", error);
  }

  revalidatePath("/admin/products");
  redirect("/admin/products");
}