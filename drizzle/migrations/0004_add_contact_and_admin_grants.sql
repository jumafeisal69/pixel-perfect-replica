CREATE TABLE public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, email text NOT NULL, phone text, message text NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_progress','resolved')), created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.contact_messages TO authenticated; GRANT ALL ON public.contact_messages TO service_role;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read contact messages" ON public.contact_messages FOR SELECT TO authenticated USING (public.is_super_admin());
CREATE POLICY "Admins update contact messages" ON public.contact_messages FOR UPDATE TO authenticated USING (public.is_super_admin());
GRANT INSERT, UPDATE, DELETE ON public.subscription_plans TO authenticated;
GRANT INSERT, UPDATE ON public.announcements TO authenticated;
CREATE POLICY "Admins create announcements" ON public.announcements FOR INSERT TO authenticated WITH CHECK (public.is_super_admin());
CREATE POLICY "Admins update announcements" ON public.announcements FOR UPDATE TO authenticated USING (public.is_super_admin());
GRANT UPDATE ON public.platform_settings TO authenticated;
CREATE POLICY "Admins update platform settings" ON public.platform_settings FOR UPDATE TO authenticated USING (public.is_super_admin());
