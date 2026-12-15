"use client";

import Image from "next/image";
import { startTransition, useActionState, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGES, validateImages } from "@/lib/images";
import { CATEGORIES, CATEGORY_LABELS, CURRENCIES } from "@/lib/products";
import type { ProductFormState, ProductFormValues } from "@/types/product";

type ProductFormProps = {
  action: (state: ProductFormState, formData: FormData) => Promise<ProductFormState>;
  submitLabel: string;
  initialValues?: Partial<ProductFormValues>;
  existingImages?: string[]; // used on the edit page
};

const initialState: ProductFormState = { success: false, message: "" };

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-base shadow-xs max-md:h-11 md:text-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none";

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={id} className="text-sm text-destructive">
      {errors[0]}
    </p>
  );
}

export function ProductForm({ action, submitLabel, initialValues, existingImages = [] }: ProductFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [keptImages, setKeptImages] = useState<string[]>(existingImages);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [imageError, setImageError] = useState<string | null>(null);

  const errors = state.errors ?? {};
  const imagesErrorText = imageError ?? errors.images?.[0];
  const totalImages = keptImages.length + newFiles.length;

  // Preview URLs for newly selected files (cleaned up when they change)
  const previews = useMemo(
    () => newFiles.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [newFiles]
  );
  useEffect(() => () => previews.forEach((preview) => URL.revokeObjectURL(preview.url)), [previews]);

  function handleFilesChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = ""; // allows choosing the same file again later
    if (selected.length === 0) return;

    const next = [...newFiles, ...selected];
    const error = validateImages(next, keptImages.length);
    if (error) {
      setImageError(error);
      return;
    }
    setImageError(null);
    setNewFiles(next);
  }

  function removeNewFile(index: number) {
    setNewFiles((files) => files.filter((_, i) => i !== index));
    setImageError(null);
  }

  function removeExistingImage(url: string) {
    setKeptImages((urls) => urls.filter((u) => u !== url));
    setImageError(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const error = validateImages(newFiles, keptImages.length);
    if (error) {
      setImageError(error);
      return;
    }

    // Build the form data from our state, because the file input is cleared after each selection
    const formData = new FormData(event.currentTarget);
    formData.delete("images");
    newFiles.forEach((file) => formData.append("images", file));
    keptImages.forEach((url) => formData.append("keepImageUrls", url));

    startTransition(() => formAction(formData));
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} className="space-y-8" noValidate>
      {/* Product details */}
      <fieldset className="space-y-4 rounded-lg border p-6">
        <legend className="px-2 text-lg font-semibold">Details</legend>

        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            name="name"
            defaultValue={initialValues?.name}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "name-error" : undefined}
          />
          <FieldError id="name-error" errors={errors.name} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            name="description"
            rows={5}
            defaultValue={initialValues?.description}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={errors.description ? "description-error" : undefined}
          />
          <FieldError id="description-error" errors={errors.description} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <select
              id="category"
              name="category"
              defaultValue={initialValues?.category ?? ""}
              className={selectClass}
              aria-invalid={errors.category ? true : undefined}
              aria-describedby={errors.category ? "category-error" : undefined}
            >
              <option value="" disabled>
                Choose a category
              </option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {CATEGORY_LABELS[category]}
                </option>
              ))}
            </select>
            <FieldError id="category-error" errors={errors.category} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="stock">Stock</Label>
            <Input
              id="stock"
              name="stock"
              inputMode="numeric"
              defaultValue={initialValues?.stock ?? "0"}
              aria-invalid={errors.stock ? true : undefined}
              aria-describedby={errors.stock ? "stock-error" : undefined}
            />
            <FieldError id="stock-error" errors={errors.stock} />
          </div>
        </div>
      </fieldset>

      {/* Pricing */}
      <fieldset className="space-y-4 rounded-lg border p-6">
        <legend className="px-2 text-lg font-semibold">Pricing</legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="price">Price</Label>
            <Input
              id="price"
              name="price"
              inputMode="decimal"
              placeholder="19.99"
              defaultValue={initialValues?.price}
              aria-invalid={errors.price ? true : undefined}
              aria-describedby={errors.price ? "price-error" : undefined}
            />
            <FieldError id="price-error" errors={errors.price} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="currency">Currency</Label>
            <select
              id="currency"
              name="currency"
              defaultValue={initialValues?.currency ?? "EUR"}
              className={selectClass}
            >
              {CURRENCIES.map((currency) => (
                <option key={currency} value={currency}>
                  {currency}
                </option>
              ))}
            </select>
            <FieldError id="currency-error" errors={errors.currency} />
          </div>
        </div>
      </fieldset>

      {/* Images */}
      <fieldset className="space-y-4 rounded-lg border p-6">
        <legend className="px-2 text-lg font-semibold">Images</legend>
        <p className="text-sm text-muted-foreground">
          JPEG, PNG or WebP, max 2 MB each, up to {MAX_IMAGES} images. The first image is the cover.
        </p>

        {totalImages > 0 && (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {keptImages.map((url, index) => (
              <li key={url} className="relative aspect-square overflow-hidden rounded-md border">
                <Image src={url} alt={`Product image ${index + 1}`} fill sizes="200px" className="object-cover" />
                {index === 0 && (
                  <span className="absolute bottom-1 left-1 rounded bg-background/90 px-1.5 text-xs">Cover</span>
                )}
                <Button
                  type="button"
                  size="icon"
                  variant="destructive"
                  className="absolute top-1 right-1 size-7"
                  onClick={() => removeExistingImage(url)}
                  aria-label={`Remove image ${index + 1}`}
                >
                  <X className="size-4" />
                </Button>
              </li>
            ))}

            {previews.map(({ file, url }, index) => (
              <li key={url} className="relative aspect-square overflow-hidden rounded-md border">
                {/* eslint-disable-next-line @next/next/no-img-element -- blob: preview URLs can't use next/image */}
                <img src={url} alt={`New image: ${file.name}`} className="size-full object-cover" />
                {keptImages.length === 0 && index === 0 && (
                  <span className="absolute bottom-1 left-1 rounded bg-background/90 px-1.5 text-xs">Cover</span>
                )}
                <Button
                  type="button"
                  size="icon"
                  variant="destructive"
                  className="absolute top-1 right-1 size-7"
                  onClick={() => removeNewFile(index)}
                  aria-label={`Remove ${file.name}`}
                >
                  <X className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}

        {totalImages < MAX_IMAGES && (
          <div>
            <Label
              htmlFor="images"
              className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-dashed px-4 py-3 hover:bg-accent"
            >
              <ImagePlus className="size-5" aria-hidden="true" />
              Add images ({totalImages}/{MAX_IMAGES})
            </Label>
            <input
              id="images"
              name="images"
              type="file"
              multiple
              accept={ALLOWED_IMAGE_TYPES.join(",")}
              onChange={handleFilesChange}
              className="sr-only"
              aria-describedby={imagesErrorText ? "images-error" : undefined}
            />
          </div>
        )}

        {imagesErrorText && (
          <p id="images-error" className="text-sm text-destructive">
            {imagesErrorText}
          </p>
        )}
      </fieldset>

      {/* Visibility */}
      <div className="flex items-center gap-2">
        <input
          id="isActive"
          name="isActive"
          type="checkbox"
          defaultChecked={initialValues?.isActive ?? false}
          className="size-4 accent-primary"
        />
        <Label htmlFor="isActive">Active (visible in the store)</Label>
      </div>

      <div className="flex items-center gap-4">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : submitLabel}
        </Button>
        <p role="status" aria-live="polite" className="text-sm text-destructive">
          {!state.success && state.message}
        </p>
      </div>
    </form>
  );
}