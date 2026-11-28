"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth0 } from "@/lib/auth0";
import { prisma } from "@/lib/prisma";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(50, "Name is too long"),
  email: z.email("Please enter a valid email address"),
  theme: z.enum(["light", "dark", "system"]),
  line1: z.string().trim().min(3, "Address line 1 is required"),
  line2: z.string().trim().max(100, "Address line 2 is too long"),
  city: z.string().trim().min(2, "City is required"),
  postalCode: z.string().trim().min(3, "Postal code is required").max(10, "Postal code is too long"),
  country: z.string().trim().min(2, "Country is required"),
});

const fields = ["name", "email", "theme", "line1", "line2", "city", "postalCode", "country"] as const;

type FieldName = (typeof fields)[number];

export type ProfileFormState = {
  success: boolean;
  message: string;
  errors?: Partial<Record<FieldName, string[]>>;
  values?: Record<FieldName, string>;
};

export async function updateProfile(
  _prevState: ProfileFormState,
  formData: FormData
): Promise<ProfileFormState> {
  const session = await auth0.getSession();
  if (!session) {
    return { success: false, message: "You must be logged in." };
  }

  const values = Object.fromEntries(
    fields.map((field) => [field, String(formData.get(field) ?? "")])
  ) as Record<FieldName, string>;

  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the errors below.",
      errors: z.flattenError(parsed.error).fieldErrors,
      values,
    };
  }

  const { name, email, theme, line1, line2, city, postalCode, country } = parsed.data;

  await prisma.user.update({
    where: { auth0Id: session.user.sub },
    data: {
      name,
      email,
      theme,
      address: { set: { line1, line2: line2 || null, city, postalCode, country } },
    },
  });

  revalidatePath("/profile");
  return { success: true, message: "Profile updated successfully.", values };
}