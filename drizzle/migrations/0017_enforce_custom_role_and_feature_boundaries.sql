CREATE TRIGGER validate_role_template_tenant BEFORE UPDATE ON public.role_templates FOR EACH ROW EXECUTE FUNCTION public.validate_tenant_reference();
CREATE TRIGGER validate_role_template_inputs BEFORE INSERT OR UPDATE ON public.role_templates FOR EACH ROW EXECUTE FUNCTION public.validate_operational_input();
CREATE OR REPLACE FUNCTION public.post_manual_journal(_business_id uuid,_branch_id uuid,_memo text,_lines jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NOT public.plan_allows(_business_id,'accounting') OR NOT public.has_business_role(_business_id,ARRAY['owner','manager','accountant']::public.app_role[]) THEN RAISE EXCEPTION 'Accounting permission and an enabled plan are required';END IF;
 IF length(trim(_memo))<3 OR length(_memo)>1000 THEN RAISE EXCEPTION 'Description must be 3 to 1000 characters';END IF;
 RETURN public.post_journal(_business_id,_branch_id,'manual',NULL,trim(_memo),_lines);END; $$;
REVOKE ALL ON FUNCTION public.post_manual_journal(uuid,uuid,text,jsonb) FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION public.post_manual_journal(uuid,uuid,text,jsonb) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.financial_summary(_business_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb; BEGIN IF NOT public.has_business_role(_business_id,ARRAY['owner','manager','accountant']::public.app_role[]) THEN RAISE EXCEPTION 'Financial reporting permission required';END IF;
 IF NOT EXISTS(SELECT 1 FROM public.subscriptions s JOIN public.subscription_plans p ON p.id=s.plan_id WHERE s.business_id=_business_id AND coalesce((p.capabilities->>'accounting')::boolean,false) ORDER BY s.created_at DESC LIMIT 1) THEN RAISE EXCEPTION 'Accounting is not included in this plan';END IF;
 SELECT coalesce(jsonb_agg(row_to_json(t)),'[]') INTO result FROM(SELECT a.code,a.name,a.type,coalesce(sum(l.debit),0) AS debit,coalesce(sum(l.credit),0) AS credit FROM public.accounts a LEFT JOIN public.journal_lines l ON l.account_id=a.id WHERE a.business_id=_business_id GROUP BY a.id ORDER BY a.code)t;
 RETURN result; END; $$;
REVOKE ALL ON FUNCTION public.financial_summary(uuid) FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION public.financial_summary(uuid) TO authenticated,service_role;
