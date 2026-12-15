"use client";

import { useActionState, useEffect } from "react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateProfile, type ProfileFormState } from "./actions";

type ProfileFormProps = {
  user: {
    name: string | null;
    email: string;
    theme: string;
    address: {
      line1: string;
      line2: string | null;
      city: string;
      postalCode: string;
      country: string;
    } | null;
  };
};

const initialState: ProfileFormState = { success: false, message: "" };

type FieldProps = React.ComponentProps<typeof Input> & {
  name: string;
  label: string;
  error?: string[];
};

function Field({ name, label, error, ...props }: FieldProps) {
  const errorId = `${name}-error`;
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...props}
      />
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error[0]}
        </p>
      )}
    </div>
  );
}

export function ProfileForm({ user }: ProfileFormProps) {
  const [state, formAction, isPending] = useActionState(updateProfile, initialState);
  const { setTheme } = useTheme();

  // Apply the saved theme right away
  useEffect(() => {
    if (state.success && state.values?.theme) {
      setTheme(state.values.theme);
    }
  }, [state, setTheme]);

  // After a failed submit, keep what the user typed
  const v = state.values;
  const defaults = {
    name: v?.name ?? user.name ?? "",
    email: v?.email ?? user.email,
    theme: v?.theme ?? user.theme,
    line1: v?.line1 ?? user.address?.line1 ?? "",
    line2: v?.line2 ?? user.address?.line2 ?? "",
    city: v?.city ?? user.address?.city ?? "",
    postalCode: v?.postalCode ?? user.address?.postalCode ?? "",
    country: v?.country ?? user.address?.country ?? "",
  };
  const errors = state.errors ?? {};

  return (
    <form action={formAction} className="space-y-8" noValidate>
      <fieldset className="space-y-4 rounded-lg border p-6">
        <legend className="px-2 text-lg font-semibold">Personal info</legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="name" label="Full name" defaultValue={defaults.name} error={errors.name} autoComplete="name" />
          <Field name="email" label="Contact email" type="email" defaultValue={defaults.email} error={errors.email} autoComplete="email" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="theme">Theme</Label>
          <select
            id="theme"
            name="theme"
            defaultValue={defaults.theme}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-base shadow-xs max-md:h-11 md:text-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:w-1/2"
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </div>
      </fieldset>

      <fieldset className="space-y-4 rounded-lg border p-6">
        <legend className="px-2 text-lg font-semibold">Shipping address</legend>

        <Field name="line1" label="Address line 1" defaultValue={defaults.line1} error={errors.line1} autoComplete="address-line1" />
        <Field name="line2" label="Address line 2 (optional)" defaultValue={defaults.line2} error={errors.line2} autoComplete="address-line2" />

        <div className="grid gap-4 sm:grid-cols-3">
          <Field name="city" label="City" defaultValue={defaults.city} error={errors.city} autoComplete="address-level2" />
          <Field name="postalCode" label="Postal code" defaultValue={defaults.postalCode} error={errors.postalCode} autoComplete="postal-code" />
          <Field name="country" label="Country" defaultValue={defaults.country} error={errors.country} autoComplete="country-name" />
        </div>
      </fieldset>

      <div className="flex items-center gap-4">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : "Save changes"}
        </Button>
        <p
          role="status"
          aria-live="polite"
          className={state.success ? "text-sm text-green-600 dark:text-green-400" : "text-sm text-destructive"}
        >
          {state.message}
        </p>
      </div>
    </form>
  );
}