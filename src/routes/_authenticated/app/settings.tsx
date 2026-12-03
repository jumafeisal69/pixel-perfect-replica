import { createFileRoute } from "@tanstack/react-router";
import { useBusiness } from "@/lib/business-context";
import { supabase } from "@/integrations/supabase/client";
import { type FormEvent } from "react";
import { Field } from "@/components/workspace/records";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import { toast } from "sonner";
export const Route = createFileRoute("/_authenticated/app/settings")({
  head: () =>
    pageHead(
      "Account and business settings — BiasharaPro",
      "Manage your profile, business name and tax settings.",
    ),
  component: Settings,
});
function Settings() {
  const { workspace, business, refetch } = useBusiness();
  async function profile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: String(f.get("name")), phone: String(f.get("phone")) })
      .eq("id", workspace?.userId ?? "");
    if (error) {
      toast.error(error.message);
      return;
    }
    await refetch();
    toast.success("Profile updated");
  }
  async function businessSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await supabase
      .from("businesses")
      .update({ name: String(f.get("name")), tax_rate: Number(f.get("tax")) })
      .eq("id", business?.id ?? "");
    if (error) {
      toast.error(error.message);
      return;
    }
    await refetch();
    toast.success("Business updated");
  }
  async function password(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await supabase.auth.updateUser({
      password: String(f.get("password")),
      current_password: String(f.get("current")),
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password changed");
  }
  return (
    <>
      <h1 className="text-3xl font-extrabold">Settings</h1>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <form className="space-y-4 rounded-lg border bg-card p-5" onSubmit={profile}>
          <h2 className="font-bold">Your profile</h2>
          <Field name="name" label="Full name" value={workspace?.profile?.full_name ?? ""} />
          <Field
            name="phone"
            label="Phone"
            required={false}
            value={workspace?.profile?.phone ?? ""}
          />
          <Button type="submit">Save profile</Button>
        </form>
        <form className="space-y-4 rounded-lg border bg-card p-5" onSubmit={businessSave}>
          <h2 className="font-bold">Business details</h2>
          <Field name="name" label="Business name" value={business?.name ?? ""} />
          <Field name="tax" label="Sales tax (%)" type="number" value={business?.tax_rate ?? 0} />
          <Button type="submit">Save business</Button>
        </form>
        <form className="space-y-4 rounded-lg border bg-card p-5" onSubmit={password}>
          <h2 className="font-bold">Change password</h2>
          <Field name="current" label="Current password" type="password" />
          <Field name="password" label="New password" type="password" />
          <Button type="submit">Change password</Button>
        </form>
      </div>
    </>
  );
}
