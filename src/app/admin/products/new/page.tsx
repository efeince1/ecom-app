import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProductForm } from "@/components/admin/product-form";
import { createProduct } from "../actions";

// Protected by proxy.ts and the admin layout, like every page in this folder
export const metadata: Metadata = {
  title: "New product",
};

export default function NewProductPage() {
  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/admin/products"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground max-md:min-h-11"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to products
      </Link>

      <h1 className="text-3xl font-bold tracking-tight">Add new product</h1>

      <ProductForm action={createProduct} submitLabel="Create product" />
    </section>
  );
}