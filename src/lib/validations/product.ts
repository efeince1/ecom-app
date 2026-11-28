import { z } from "zod";
import { CATEGORIES, CURRENCIES } from "@/lib/products";
import type { ProductFormValues } from "@/types/product";

export const productSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(2000, "Description must be at most 2000 characters"),
  // User types "19.99" (or "19,99"); we store 1999 in priceCents
  price: z
    .string()
    .trim()
    .regex(/^\d+([.,]\d{1,2})?$/, "Enter a valid price, e.g. 19.99")
    .transform((value) => Math.round(Number(value.replace(",", ".")) * 100))
    .refine((cents) => cents > 0, "Price must be greater than 0"),
  currency: z.enum(CURRENCIES, "Please choose a currency"),
  category: z.enum(CATEGORIES, "Please choose a category"),
  stock: z
    .string()
    .trim()
    .regex(/^\d+$/, "Stock must be a whole number (0 or more)")
    .transform(Number),
  isActive: z.boolean(),
});

export type ProductInput = z.output<typeof productSchema>;
/** Reads only the fields we allow from the submitted form. */
export function readProductForm(formData: FormData): ProductFormValues {
  const text = (key: string) => String(formData.get(key) ?? "");

  return {
    name: text("name"),
    description: text("description"),
    price: text("price"),
    currency: text("currency"),
    category: text("category"),
    stock: text("stock"),
    isActive: formData.get("isActive") === "on",
  };
}
