"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAdminSession } from "@/lib/admin";
import { deleteImages, uploadProductImages } from "@/lib/blob";
import { getSelectedFiles, validateImages } from "@/lib/images";
import { prisma } from "@/lib/prisma";
import { isValidObjectId } from "@/lib/products";
import {
  archiveStripePrice,
  archiveStripeProduct,
  createStripeProduct,
  linkStripeProduct,
  rollbackStripePrice,
  updateStripeProduct,
} from "@/lib/stripe-products";
import { productSchema, readProductForm } from "@/lib/validations/product";
import type { ProductFormState } from "@/types/product";

/** Runs a cleanup step; if it fails we log it instead of hiding the original error. */
async function tryCleanup(label: string, step: () => Promise<unknown>) {
  try {
    await step();
  } catch (error) {
    console.error(`Cleanup failed: ${label}`, error);
  }
}

// ─── Create ──────────────────────────────────────────────────────────────────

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

  const { price, ...data } = parsed.data;
  const productData = { ...data, priceCents: price, imageUrls };

  // 4. Create the Stripe product + price
  let stripeIds: { stripeProductId: string; stripePriceId: string };
  try {
    stripeIds = await createStripeProduct(productData);
  } catch (error) {
    console.error("Stripe product creation failed", error);
    await tryCleanup("delete uploaded images", () => deleteImages(imageUrls));
    return { success: false, message: "Could not create the product in Stripe. Please try again.", values };
  }

  // 5. Save to MongoDB; if it fails, undo Stripe and Blob
  let productId: string;
  try {
    const created = await prisma.product.create({
      data: { ...productData, ...stripeIds },
      select: { id: true },
    });
    productId = created.id;
  } catch (error) {
    console.error("Saving product failed", error);
    await tryCleanup("archive Stripe product", () =>
      archiveStripeProduct(stripeIds.stripeProductId, stripeIds.stripePriceId)
    );
    await tryCleanup("delete uploaded images", () => deleteImages(imageUrls));
    return { success: false, message: "Could not save the product. Please try again.", values };
  }

  // 6. Nice to have: store our id on the Stripe product
  await tryCleanup("link Stripe product", () => linkStripeProduct(stripeIds.stripeProductId, productId));

  revalidatePath("/admin/products");
  redirect("/admin/products");
}

// ─── Update ──────────────────────────────────────────────────────────────────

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
    select: {
      imageUrls: true,
      priceCents: true,
      currency: true,
      stripeProductId: true,
      stripePriceId: true,
    },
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

  const { price, ...data } = parsed.data;
  const productData = { ...data, priceCents: price, imageUrls: [...keptImageUrls, ...newImageUrls] };
  const priceChanged = price !== product.priceCents || data.currency !== product.currency;

  // 5. Update Stripe first: a price change gives us a new price id for the DB
  let stripeResult: { stripePriceId: string; replacedPriceId: string | null };
  try {
    stripeResult = await updateStripeProduct(
      product.stripeProductId,
      product.stripePriceId,
      productData,
      priceChanged
    );
  } catch (error) {
    console.error("Stripe product update failed", error);
    await tryCleanup("delete uploaded images", () => deleteImages(newImageUrls));
    return { success: false, message: "Could not update the product in Stripe. Please try again.", values };
  }

  // 6. Update MongoDB (only the allowed fields + the current price id)
  try {
    await prisma.product.update({
      where: { id: productId },
      data: { ...productData, stripePriceId: stripeResult.stripePriceId },
    });
  } catch (error) {
    console.error("Saving product failed", error);
    const { replacedPriceId } = stripeResult;
    if (replacedPriceId) {
      await tryCleanup("roll back Stripe price", () =>
        rollbackStripePrice(product.stripeProductId, replacedPriceId, stripeResult.stripePriceId)
      );
    }
    await tryCleanup("delete uploaded images", () => deleteImages(newImageUrls));
    return { success: false, message: "Could not save the product. Please try again.", values };
  }

  // 7. The DB now points to the new price, so the old one can be archived
  const { replacedPriceId } = stripeResult;
  if (replacedPriceId) {
    await tryCleanup("archive old Stripe price", () => archiveStripePrice(replacedPriceId));
  }

  // 8. Delete images the admin removed
  const removedImageUrls = product.imageUrls.filter((url) => !keptImageUrls.includes(url));
  await tryCleanup("delete removed images", () => deleteImages(removedImageUrls));

  revalidatePath("/admin/products");
  redirect("/admin/products");
}

// ─── Delete ──────────────────────────────────────────────────────────────────

export type DeleteProductResult = { success: boolean; message: string };

export async function deleteProduct(productId: string): Promise<DeleteProductResult> {
  // 1. Only admins
  const session = await getAdminSession();
  if (!session) {
    return { success: false, message: "You are not allowed to do this." };
  }

  // 2. Find the product
  if (!isValidObjectId(productId)) {
    return { success: false, message: "Product not found." };
  }
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { imageUrls: true, stripeProductId: true, stripePriceId: true },
  });
  if (!product) {
    return { success: false, message: "Product not found." };
  }

  // 3. Archive in Stripe first: if this fails, nothing is deleted
  try {
    await archiveStripeProduct(product.stripeProductId, product.stripePriceId);
  } catch (error) {
    console.error("Archiving Stripe product failed", error);
    return { success: false, message: "Could not archive the product in Stripe. Please try again." };
  }

  // 4. Delete images from Vercel Blob
  try {
    await deleteImages(product.imageUrls);
  } catch {
    return { success: false, message: "Could not delete the product images. Please try again." };
  }

  // 5. Delete the product from MongoDB
  try {
    await prisma.product.delete({ where: { id: productId } });
  } catch {
    return { success: false, message: "Images were deleted, but the product could not be removed. Please try again." };
  }

  revalidatePath("/admin/products");
  return { success: true, message: "Product deleted." };
}