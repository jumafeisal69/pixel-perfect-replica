CREATE TABLE public.role_templates(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,name text NOT NULL,permissions public.app_role[] NOT NULL DEFAULT '{}'::public.app_role[],created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(business_id,name),CHECK(permissions <@ ARRAY['cashier','salesperson','storekeeper','accountant']::public.app_role[]));
GRANT SELECT,INSERT,UPDATE,DELETE ON public.role_templates TO authenticated;GRANT ALL ON public.role_templates TO service_role;ALTER TABLE public.role_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read custom role names" ON public.role_templates FOR SELECT TO authenticated USING(public.is_business_member(business_id));
CREATE POLICY "Owners create custom roles" ON public.role_templates FOR INSERT TO authenticated WITH CHECK(public.business_has_access(business_id) AND public.has_business_role(business_id,ARRAY['owner']::public.app_role[]));
CREATE POLICY "Owners update custom roles" ON public.role_templates FOR UPDATE TO authenticated USING(public.business_has_access(business_id) AND public.has_business_role(business_id,ARRAY['owner']::public.app_role[]));
CREATE POLICY "Owners delete custom roles" ON public.role_templates FOR DELETE TO authenticated USING(public.business_has_access(business_id) AND public.has_business_role(business_id,ARRAY['owner']::public.app_role[]));
ALTER TABLE public.user_roles ADD COLUMN custom_role_id uuid REFERENCES public.role_templates(id) ON DELETE RESTRICT;
GRANT UPDATE(custom_role_id) ON public.user_roles TO authenticated;
CREATE OR REPLACE FUNCTION public.has_business_role(_business_id uuid,_roles public.app_role[]) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
SELECT public.is_super_admin() OR EXISTS(SELECT 1 FROM public.user_roles r LEFT JOIN public.role_templates t ON t.id=r.custom_role_id AND t.business_id=r.business_id WHERE r.user_id=auth.uid() AND r.business_id=_business_id AND ((r.custom_role_id IS NULL AND r.role=ANY(_roles)) OR (r.custom_role_id IS NOT NULL AND t.permissions && _roles))) $$;
REVOKE ALL ON FUNCTION public.has_business_role(uuid,public.app_role[]) FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION public.has_business_role(uuid,public.app_role[]) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.validate_custom_role() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NEW.custom_role_id IS NOT NULL THEN
  IF NEW.role IN ('owner','manager','super_admin') THEN RAISE EXCEPTION 'Privileged roles cannot use custom templates';END IF;
  IF NOT EXISTS(SELECT 1 FROM public.role_templates WHERE id=NEW.custom_role_id AND business_id=NEW.business_id) THEN RAISE EXCEPTION 'Custom role belongs to another business';END IF;
 END IF;RETURN NEW;END; $$;
REVOKE ALL ON FUNCTION public.validate_custom_role() FROM PUBLIC,anon,authenticated;GRANT EXECUTE ON FUNCTION public.validate_custom_role() TO service_role;
CREATE TRIGGER validate_custom_role BEFORE INSERT OR UPDATE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.validate_custom_role();
