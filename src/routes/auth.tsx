import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Check, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/hooks/use-auth";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/seo";
import { normalizeAccountPhone, passwordCredentials } from "@/lib/phone-auth";

export const Route = createFileRoute("/auth")({
  head: () =>
    pageHead(
      "Sign in or create your account — BiasharaPro",
      "Access your BiasharaPro business workspace or start a 14-day business trial.",
    ),
  component: AuthPage,
});

function GoogleIcon() {
  return (
    <svg aria-hidden="true" className="size-[18px]" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function AuthPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [method, setMethod] = useState<"phone" | "email">("phone");
  const [confirmationPhone, setConfirmationPhone] = useState("");
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (user && !authLoading) void navigate({ to: "/app/dashboard" });
  }, [user, authLoading, navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setLoading(true);
    const identifier = String(values.get("identifier"));
    const password = String(values.get("password"));
    try {
      if (mode === "signup") {
        const fullName = String(values.get("fullName"));
        const phone = normalizeAccountPhone(identifier);
        const { data, error } = await supabase.auth.signUp({
          phone,
          password,
          options: { data: { full_name: fullName }, channel: "sms" },
        });
        if (error) throw error;
        if (data.session) {
          await supabase.auth.signOut();
          throw new Error(
            "SMS confirmation must be enabled before phone registration can continue.",
          );
        }
        setConfirmationPhone(phone);
      } else {
        const { error } = await supabase.auth.signInWithPassword(
          passwordCredentials(identifier, password, method),
        );
        if (error) throw error;
        await navigate({ to: "/app/dashboard" });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }
  async function social(provider: "google" | "lovable") {
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (result.error) toast.error(result.error.message);
    else if (!result.redirected) await navigate({ to: "/app/dashboard" });
    setLoading(false);
  }
  async function verifyPhone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    try {
      const token = String(new FormData(event.currentTarget).get("code")).trim();
      const { data, error } = await supabase.auth.verifyOtp({
        phone: confirmationPhone,
        token,
        type: "sms",
      });
      if (error) throw error;
      if (!data.session) throw new Error("Phone verification did not complete. Please try again.");
      await navigate({ to: "/app/dashboard" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Verification failed.");
    } finally {
      setLoading(false);
    }
  }
  async function resendCode() {
    setLoading(true);
    try {
      const { error } = await supabase.auth.resend({ type: "sms", phone: confirmationPhone });
      if (error) throw error;
      toast.success("A new confirmation code has been sent.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Code could not be sent.");
    } finally {
      setLoading(false);
    }
  }
  if (confirmationPhone)
    return (
      <AuthFrame>
        <div className="text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-lg bg-success text-success-foreground">
            <Check className="size-7" />
          </span>
          <h1 className="mt-6 font-display text-3xl font-extrabold">Confirm your phone number</h1>
          <p className="mt-4 leading-7 text-muted-foreground">
            Enter the SMS code sent to{" "}
            <strong className="text-foreground">{confirmationPhone}</strong>.
          </p>
        </div>
        <form onSubmit={verifyPhone} className="mt-6 space-y-4">
          <Label htmlFor="code">Confirmation code</Label>
          <Input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{4,8}"
            minLength={4}
            maxLength={8}
            required
          />
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Verifying…" : "Confirm phone number"}
          </Button>
        </form>
        <div className="mt-4 flex flex-wrap justify-between gap-2">
          <Button variant="link" disabled={loading} onClick={resendCode}>
            Resend code
          </Button>
          <Button variant="link" disabled={loading} onClick={() => setConfirmationPhone("")}>
            Change phone number
          </Button>
        </div>
      </AuthFrame>
    );
  return (
    <AuthFrame>
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-primary">
          {mode === "signin" ? "Welcome back" : "Start your free trial"}
        </p>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.04em]">
          {mode === "signin" ? "Sign in to your workspace" : "Create your BiasharaPro account"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {mode === "signin"
            ? "Your business, right where you left it."
            : "14 days to explore. No card required."}
        </p>
      </div>
      <div className="mt-6 grid grid-cols-2 rounded-xl bg-muted p-1">
        <Button
          variant="ghost"
          disabled={loading}
          onClick={() => setMode("signin")}
          className={`rounded-lg py-2.5 text-sm font-bold ${mode === "signin" ? "bg-card shadow-sm" : "text-muted-foreground"}`}
        >
          Sign in
        </Button>
        <Button
          variant="ghost"
          disabled={loading}
          onClick={() => {
            setMode("signup");
            setMethod("phone");
          }}
          className={`rounded-lg py-2.5 text-sm font-bold ${mode === "signup" ? "bg-card shadow-sm" : "text-muted-foreground"}`}
        >
          Create account
        </Button>
      </div>
      <div className="mt-6 grid gap-3">
        <Button
          type="button"
          variant="outline"
          className="bg-card"
          disabled={loading}
          onClick={() => social("google")}
        >
          <GoogleIcon />
          Continue with Google
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={loading}
          onClick={() => social("lovable")}
        >
          <LovableMark />
          Continue with Lovable
        </Button>
      </div>
      <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        OR USE YOUR PHONE
        <span className="h-px flex-1 bg-border" />
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "signup" && (
          <div className="space-y-2">
            <Label htmlFor="fullName">Full name</Label>
            <Input
              id="fullName"
              name="fullName"
              required
              minLength={2}
              maxLength={100}
              autoComplete="name"
              placeholder="Your full name"
            />
          </div>
        )}
        <div className="space-y-2">
          {mode === "signin" && (
            <div className="mb-4 grid grid-cols-2 gap-2" role="group" aria-label="Sign-in method">
              <Button
                type="button"
                variant={method === "phone" ? "secondary" : "ghost"}
                disabled={loading}
                onClick={() => setMethod("phone")}
              >
                Phone number
              </Button>
              <Button
                type="button"
                variant={method === "email" ? "secondary" : "ghost"}
                disabled={loading}
                onClick={() => setMethod("email")}
              >
                Existing email account
              </Button>
            </div>
          )}
          <Label htmlFor="identifier">
            {method === "phone" ? "Phone number" : "Email address"}
          </Label>
          <Input
            key={method}
            id="identifier"
            name="identifier"
            type={method === "phone" ? "tel" : "email"}
            required
            autoComplete={method === "phone" ? "tel" : "email"}
            placeholder={method === "phone" ? "+255 712 345 678" : "you@business.com"}
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            {mode === "signin" && method === "email" && (
              <Link to="/forgot-password" className="text-xs font-semibold text-primary">
                Forgot password?
              </Link>
            )}
          </div>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              className="pr-11"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-1 top-0 size-9 text-muted-foreground"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </Button>
          </div>
          {mode === "signup" && (
            <p className="text-xs text-muted-foreground">
              At least 8 characters. Compromised passwords are blocked.
            </p>
          )}
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
          <ArrowRight />
        </Button>
      </form>
      {mode === "signup" && (
        <p className="mt-5 text-center text-xs leading-5 text-muted-foreground">
          By creating an account, you agree to our{" "}
          <Link to="/terms" className="text-primary underline">
            Terms
          </Link>{" "}
          and{" "}
          <Link to="/privacy" className="text-primary underline">
            Privacy Policy
          </Link>
          .
        </p>
      )}
    </AuthFrame>
  );
}

export function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[0.9fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-ink-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 texture-grid opacity-10" />
        <Brand inverse className="relative" />
        <div className="relative">
          <LockKeyhole className="size-10 text-highlight" />
          <h2 className="mt-7 max-w-md text-balance font-display text-5xl font-extrabold leading-tight tracking-[-0.05em]">
            Your business deserves more than guesswork.
          </h2>
          <p className="mt-5 max-w-md leading-7 text-sidebar-foreground/70">
            One secure workspace for your records, your team and your next decision.
          </p>
        </div>
        <div className="relative flex gap-6 text-xs text-sidebar-foreground/60">
          <span>Private by design</span>
          <span>Built in Tanzania</span>
          <span>Made to grow</span>
        </div>
      </aside>
      <main className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-lg">
          <Brand className="mb-10 lg:hidden" />
          <div className="rounded-3xl border bg-card p-6 shadow-soft sm:p-8">{children}</div>
          <p className="mt-6 text-center text-xs text-muted-foreground">
            <Link to="/" className="hover:text-primary">
              ← Back to BiasharaPro
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
