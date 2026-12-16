import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { formatDate } from "@/lib/dates";
import { getCurrentUser } from "@/lib/user";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = {
  title: "My profile",
};

export default async function ProfilePage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/auth/login");
  }

  return (
    <section className="mx-auto max-w-2xl space-y-8">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">My Profile</h1>
        <p className="text-muted-foreground">
          Member since {formatDate(user.createdAt)} · Role: {user.role}
        </p>
      </div>

      <ProfileForm
        user={{
          name: user.name,
          email: user.email,
          theme: user.theme,
          address: user.address,
        }}
      />
    </section>
  );
}