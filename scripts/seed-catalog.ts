// Creates the demo catalog from scripts/catalog-data.ts, the same way the admin form creates a product:
// productSchema → validateImages → uploadProductImages (Vercel Blob) → createStripeProduct
// → prisma.product.create → linkStripeProduct, with the same rollback when a step fails.
//
//   npm run seed:catalog              dry run (default): reads the database, writes nothing
//   npm run seed:catalog -- --apply   creates the missing products
//
// A product whose name already exists is skipped, so the script can run again safely.
// --apply writes to the shared database, the Stripe account and the Blob store of .env.local.

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { productSchema } from "@/lib/validations/product";
import { validateImages } from "@/lib/images";
import { deleteImages, uploadProductImages } from "@/lib/blob";
import { archiveStripeProduct, createStripeProduct, linkStripeProduct } from "@/lib/stripe-products";
import { catalog, catalogSlug, type CatalogItem } from "./catalog-data";

type Status = "new" | "would create" | "skipped" | "failed";
type Result = { name: string; status: Status; detail: string };

const REQUIRED_ENV = ["DATABASE_URL", "STRIPE_SECRET_KEY", "BLOB_READ_WRITE_TOKEN"];

/** Error text without anything that looks like a connection string or a key. */
function safeMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return message
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(-1)[0]
    ?.replace(/[a-z+]+:\/\/\S*@\S*/gi, "<url hidden>")
    .replace(/\b(sk|rk|whsec)_\w+/g, "<key hidden>")
    .slice(0, 160) ?? "Unknown error";
}

/** Downloads the image and wraps it in a File, like the browser sends it from the admin form. */
async function downloadImage(item: CatalogItem): Promise<File> {
  const response = await fetch(item.imageUrl);
  if (!response.ok) throw new Error(`Image download failed (HTTP ${response.status})`);

  const type = response.headers.get("content-type")?.split(";")[0] ?? "";
  const bytes = await response.arrayBuffer();
  return new File([bytes], `${catalogSlug(item.name)}.jpg`, { type });
}

/** Checks the fields and the image. Returns what createProduct would save, or throws. */
async function prepare(item: CatalogItem) {
  const parsed = productSchema.safeParse({
    name: item.name,
    description: item.description,
    price: item.price,
    currency: "EUR",
    category: item.category,
    stock: String(item.stock),
    isActive: true,
  });
  if (!parsed.success) {
    const fields = Object.keys(z.flattenError(parsed.error).fieldErrors).join(", ");
    throw new Error(`Invalid fields: ${fields}`);
  }

  const image = await downloadImage(item);
  const imageError = validateImages([image]);
  if (imageError) throw new Error(imageError);

  return { data: parsed.data, image };
}

/** The admin createProduct steps 3–6, with the same rollback. */
async function create(item: CatalogItem, prepared: Awaited<ReturnType<typeof prepare>>) {
  const imageUrls = await uploadProductImages([prepared.image]);

  const { price, ...data } = prepared.data;
  const productData = { ...data, priceCents: price, imageUrls };

  let stripeIds: { stripeProductId: string; stripePriceId: string };
  try {
    stripeIds = await createStripeProduct(productData, {
      idempotencyKey: `seed-product-${catalogSlug(item.name)}`,
    });
  } catch (error) {
    await cleanup("delete uploaded image", () => deleteImages(imageUrls));
    throw error;
  }

  let productId: string;
  try {
    const created = await prisma.product.create({
      data: { ...productData, ...stripeIds },
      select: { id: true },
    });
    productId = created.id;
  } catch (error) {
    await cleanup("archive Stripe product", () =>
      archiveStripeProduct(stripeIds.stripeProductId, stripeIds.stripePriceId)
    );
    await cleanup("delete uploaded image", () => deleteImages(imageUrls));
    throw error;
  }

  // Nice to have, like in the admin action: the product is saved either way
  await cleanup("link Stripe product", () => linkStripeProduct(stripeIds.stripeProductId, productId));
  return productId;
}

async function cleanup(label: string, step: () => Promise<unknown>) {
  try {
    await step();
  } catch (error) {
    console.error(`  Cleanup failed (${label}): ${safeMessage(error)}`);
  }
}

function printSummary(results: Result[], apply: boolean) {
  const width = Math.max(...results.map((r) => r.name.length), 4);
  console.log(`\n${"Name".padEnd(width)}  ${"Status".padEnd(12)}  Detail`);
  console.log(`${"-".repeat(width)}  ${"-".repeat(12)}  ------`);
  for (const r of results) console.log(`${r.name.padEnd(width)}  ${r.status.padEnd(12)}  ${r.detail}`);

  const count = (status: Status) => results.filter((r) => r.status === status).length;
  const created = apply ? `${count("new")} new` : `${count("would create")} would be created`;
  console.log(`\n${created}, ${count("skipped")} skipped, ${count("failed")} failed.`);
  if (!apply) console.log("Dry run: nothing was written. Run with --apply to create the products.");
}

async function main() {
  const args = process.argv.slice(2);
  const unknown = args.filter((arg) => arg !== "--apply" && arg !== "--dry-run");
  if (unknown.length > 0 || (args.includes("--apply") && args.includes("--dry-run"))) {
    console.error("Usage: npm run seed:catalog [-- --apply]");
    return 1;
  }
  const apply = args.includes("--apply");

  // Only the names are printed, never the values
  const missing = REQUIRED_ENV.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    console.error(`Missing environment variables: ${missing.join(", ")} (set them in .env.local)`);
    return 1;
  }

  console.log(`${apply ? "APPLY" : "DRY RUN"}: ${catalog.length} catalog products`);

  let existing: Set<string>;
  try {
    const rows = await prisma.product.findMany({
      where: { name: { in: catalog.map((item) => item.name) } },
      select: { name: true },
    });
    existing = new Set(rows.map((row) => row.name));
  } catch (error) {
    console.error(`Database not reachable: ${safeMessage(error)}`);
    return 1;
  }

  const results: Result[] = [];
  for (const item of catalog) {
    if (existing.has(item.name)) {
      results.push({ name: item.name, status: "skipped", detail: "a product with this name exists" });
      continue;
    }

    try {
      const prepared = await prepare(item);
      const detail = `${item.category}, €${item.price}, stock ${item.stock}, ${Math.round(prepared.image.size / 1024)} KB image`;

      if (!apply) {
        results.push({ name: item.name, status: "would create", detail });
        continue;
      }

      const id = await create(item, prepared);
      results.push({ name: item.name, status: "new", detail: `id ${id}` });
    } catch (error) {
      results.push({ name: item.name, status: "failed", detail: safeMessage(error) });
    }
  }

  printSummary(results, apply);
  return results.some((r) => r.status === "failed") ? 1 : 0;
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error) => {
    console.error(`Seed stopped: ${safeMessage(error)}`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
