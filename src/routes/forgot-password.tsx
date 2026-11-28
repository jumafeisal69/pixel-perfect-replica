import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AuthFrame } from "@/routes/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/forgot-password")({ head: () => pageHead("Reset your password — BiasharaPro", "Request a secure BiasharaPro password reset link."), component: ForgotPassword });
function ForgotPassword(){const [sent,setSent]=useState(false);const [loading,setLoading]=useState(false);async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setLoading(true);const email=String(new FormData(e.currentTarget).get("email"));const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:`${window.location.origin}/reset-password`});setLoading(false);if(error){toast.error(error.message);return;}setSent(true);}return <AuthFrame><h1 className="font-display text-3xl font-extrabold tracking-tight">Reset your password</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Enter your account email. We’ll send a secure reset link if the account exists.</p>{sent?<div className="mt-7 rounded-xl bg-success p-4 text-sm leading-6 text-success-foreground">Check your email for the reset link. You can close this page after it arrives.</div>:<form onSubmit={submit} className="mt-7 space-y-4"><div className="space-y-2"><Label htmlFor="email">Email address</Label><Input id="email" name="email" type="email" required autoComplete="email" /></div><Button type="submit" className="w-full" disabled={loading}>{loading?"Sending…":"Send reset link"}</Button></form>}<Button variant="link" className="mt-6 px-0" asChild><Link to="/auth">Back to sign in</Link></Button></AuthFrame>}
