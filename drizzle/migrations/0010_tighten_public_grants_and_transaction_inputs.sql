DO $$ DECLARE t record; BEGIN FOR t IN SELECT c.oid::regclass AS relation FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r' LOOP EXECUTE format('REVOKE ALL ON TABLE %s FROM anon',t.relation); END LOOP; END $$;
GRANT SELECT ON public.subscription_plans TO anon;
CREATE OR REPLACE FUNCTION public.validate_operational_input() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE j jsonb:=to_jsonb(NEW); key text; val text;bid uuid;branch uuid;
BEGIN
 bid:=(j->>'business_id')::uuid;branch:=(j->>'branch_id')::uuid;
 FOREACH key IN ARRAY ARRAY['name','subject','title'] LOOP val:=j->>key; IF val IS NOT NULL AND (length(trim(val))<2 OR length(val)>200) THEN RAISE EXCEPTION 'Name or title must be 2 to 200 characters';END IF;END LOOP;
 FOREACH key IN ARRAY ARRAY['notes','description','message','memo','review_note'] LOOP val:=j->>key;IF val IS NOT NULL AND length(val)>4000 THEN RAISE EXCEPTION 'Text exceeds maximum length';END IF;END LOOP;
 val:=j->>'email';IF val IS NOT NULL AND val<>'' AND (length(val)>255 OR val!~'^[^\s@]+@[^\s@]+\.[^\s@]+$') THEN RAISE EXCEPTION 'Invalid email';END IF;
 IF TG_TABLE_NAME='payment_submissions' AND (NEW.status<>'pending' OR NEW.reviewed_by IS NOT NULL OR NEW.reviewed_at IS NOT NULL) AND TG_OP='INSERT' THEN RAISE EXCEPTION 'New payment submissions must await review';END IF;
 IF TG_TABLE_NAME IN ('sales','purchase_orders','expenses','stock_movements') AND TG_OP='INSERT' AND auth.uid() IS NOT NULL THEN
  IF NOT public.business_has_access(bid) THEN RAISE EXCEPTION 'Subscription inactive';END IF;
  IF branch IS NOT NULL AND NOT public.can_read_branch(bid,branch) THEN RAISE EXCEPTION 'Branch access required';END IF;
 END IF;
 IF TG_TABLE_NAME='branch_memberships' AND NOT EXISTS(SELECT 1 FROM public.user_roles WHERE business_id=bid AND user_id=(j->>'user_id')::uuid) THEN RAISE EXCEPTION 'Assign a business role before branch access';END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.validate_operational_input() FROM PUBLIC,anon,authenticated;GRANT EXECUTE ON FUNCTION public.validate_operational_input() TO service_role;
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['businesses','products','categories','customers','suppliers','branches','branch_memberships','employee_invitations','payment_submissions','support_tickets','support_messages','announcements','sales','purchase_orders','expenses','stock_movements','contact_messages'] LOOP EXECUTE format('CREATE TRIGGER validate_operational_input BEFORE INSERT OR UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.validate_operational_input()',t);END LOOP;END $$;
