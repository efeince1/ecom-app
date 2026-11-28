export type ProductFormValues = {
  name: string;
  description: string;
  price: string; // what the user typed, e.g. "19.99"
  currency: string;
  category: string;
  stock: string;
  isActive: boolean;
};

export type ProductFormField = keyof ProductFormValues | "images";

export type ProductFormState = {
  success: boolean;
  message: string;
  errors?: Partial<Record<ProductFormField, string[]>>;
  values?: ProductFormValues;
};