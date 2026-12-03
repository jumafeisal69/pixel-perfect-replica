import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AuthFrame } from "@/routes/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/seo";
import { useAuth } from "@/hooks/use-auth";
export const Route = createFileRoute("/reset-password")({
  head: () =>
    pageHead(
      "Choose a new password — BiasharaPro",
      "Complete your secure BiasharaPro password recovery.",
    ),
  component: ResetPassword,
});
function ResetPassword() {
  const { recovery } = useAuth();
  const [valid, setValid] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    setValid(window.location.hash.includes("type=recovery"));
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);
    const password = String(values.get("password"));
    if (password !== String(values.get("confirm"))) {
      toast.error("Passwords do not match.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated. You can now sign in.");
    await supabase.auth.signOut();
    await navigate({ to: "/auth" });
  }
  return (
    <AuthFrame>
      <h1 className="font-display text-3xl font-extrabold tracking-tight">Choose a new password</h1>
      {valid || recovery ? (
        <form onSubmit={submit} className="mt-7 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="password">New password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              minLength={8}
              required
              autoComplete="new-password"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm">Confirm new password</Label>
            <Input
              id="confirm"
              name="confirm"
              type="password"
              minLength={8}
              required
              autoComplete="new-password"
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Updating…" : "Update password"}
          </Button>
        </form>
      ) : (
        <div className="mt-5">
          <p className="text-sm leading-6 text-muted-foreground">
            This reset link is invalid or has expired. Request a new one to continue.
          </p>
          <Button className="mt-6" asChild>
            <Link to="/forgot-password">Request a new link</Link>
          </Button>
        </div>
      )}
    </AuthFrame>
  );
}
