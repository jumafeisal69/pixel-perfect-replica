import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Mail, MapPin, MessageSquareText } from "lucide-react";
import { toast } from "sonner";
import { PageIntro, PublicLayout } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { submitContact } from "@/lib/public.functions";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/contact")({ head: () => pageHead("Contact BiasharaPro", "Talk to the BiasharaPro team about your business, subscription, setup or support needs."), component: ContactPage });
function ContactPage() {
  const send = useServerFn(submitContact);
  const [sending, setSending] = useState(false);
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const values = new FormData(form); setSending(true);
    try { await send({ data: { name: String(values.get("name")), email: String(values.get("email")), phone: String(values.get("phone")), message: String(values.get("message")) } }); form.reset(); toast.success("Message sent. Our team will follow up."); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Message could not be sent."); }
    finally { setSending(false); }
  }
  return <PublicLayout><PageIntro eyebrow="Let’s talk" title="Tell us what your business needs." description="Whether you’re getting started, choosing a plan or need help with your account, send us a clear message." /><section className="mx-auto grid max-w-7xl gap-12 px-5 py-20 lg:grid-cols-[0.75fr_1.25fr] lg:px-8"><div className="space-y-6">{[{icon:MessageSquareText,title:"Product & setup",text:"Tell us about your business and what you want to organise."},{icon:Mail,title:"Account & billing",text:"Include the email linked to your account so we can help efficiently."},{icon:MapPin,title:"Based in Tanzania",text:"Built with local business needs and regional growth in mind."}].map(({icon:Icon,title,text}) => <div key={title} className="flex gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground"><Icon /></span><div><h2 className="font-display font-bold">{title}</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">{text}</p></div></div>)}</div><form onSubmit={handleSubmit} className="rounded-3xl border bg-card p-6 shadow-soft sm:p-8"><div className="grid gap-5 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="name">Your name</Label><Input id="name" name="name" required minLength={2} maxLength={100} autoComplete="name" /></div><div className="space-y-2"><Label htmlFor="email">Email address</Label><Input id="email" name="email" type="email" required maxLength={255} autoComplete="email" /></div></div><div className="mt-5 space-y-2"><Label htmlFor="phone">Phone number (optional)</Label><Input id="phone" name="phone" maxLength={30} autoComplete="tel" /></div><div className="mt-5 space-y-2"><Label htmlFor="message">How can we help?</Label><Textarea id="message" name="message" required minLength={10} maxLength={1500} rows={6} /></div><Button type="submit" className="mt-6" disabled={sending}>{sending ? "Sending…" : "Send message"}</Button></form></section></PublicLayout>;
}
