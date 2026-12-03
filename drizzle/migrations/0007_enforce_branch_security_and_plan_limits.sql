CREATE OR REPLACE FUNCTION public.validate_role_assignment() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE lim integer; members integer;
BEGIN
 IF NEW.role='super_admin' AND NEW.business_id IS NOT NULL THEN RAISE EXCEPTION 'Platform role must be unscoped'; END IF;
 IF NEW.role<>'super_admin' AND NEW.business_id IS NULL THEN RAISE EXCEPTION 'Business role requires a business'; END IF;
 IF TG_OP='UPDATE' AND OLD.role='owner' AND OLD.user_id=(SELECT owner_id FROM public.businesses WHERE id=OLD.business_id) THEN RAISE EXCEPTION 'Primary owner role cannot change'; END IF;
 IF NEW.business_id IS NOT NULL AND NEW.role='owner' AND NEW.user_id IS DISTINCT FROM (SELECT owner_id FROM public.businesses WHERE id=NEW.business_id) THEN RAISE EXCEPTION 'Only the registered business owner can hold the owner role'; END IF;
 IF TG_OP='INSERT' AND NEW.business_id IS NOT NULL AND NEW.role<>'owner' THEN
  PERFORM pg_advisory_xact_lock(hashtext(NEW.business_id::text));
  IF NOT public.business_has_access(NEW.business_id) THEN RAISE EXCEPTION 'Subscription inactive'; END IF;
  SELECT p.employee_limit INTO lim FROM public.subscriptions s JOIN public.subscription_plans p ON p.id=s.plan_id WHERE s.business_id=NEW.business_id AND s.status IN ('trialing','active') ORDER BY s.created_at DESC LIMIT 1;
  SELECT count(*) INTO members FROM public.user_roles WHERE business_id=NEW.business_id;
  IF members>=coalesce(lim,1) THEN RAISE EXCEPTION 'Employee limit reached'; END IF;
 END IF; RETURN NEW;
END; $$;
CREATE OR REPLACE FUNCTION public.protect_primary_owner() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF OLD.role='owner' AND EXISTS(SELECT 1 FROM public.businesses WHERE id=OLD.business_id AND owner_id=OLD.user_id) THEN RAISE EXCEPTION 'Primary owner cannot be removed'; END IF; RETURN OLD; END; $$;
CREATE TRIGGER protect_primary_owner BEFORE DELETE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.protect_primary_owner();
CREATE OR REPLACE FUNCTION public.validate_branch_limit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE lim integer; branches_count integer; BEGIN
 PERFORM pg_advisory_xact_lock(hashtext(NEW.business_id::text));
 SELECT count(*) INTO branches_count FROM public.branches WHERE business_id=NEW.business_id;
 IF branches_count=0 AND NEW.is_main THEN RETURN NEW; END IF;
 IF NEW.is_main THEN RAISE EXCEPTION 'Only one main branch is allowed'; END IF;
 IF NOT public.business_has_access(NEW.business_id) THEN RAISE EXCEPTION 'Subscription inactive'; END IF;
 SELECT p.branch_limit INTO lim FROM public.subscriptions s JOIN public.subscription_plans p ON p.id=s.plan_id WHERE s.business_id=NEW.business_id AND s.status IN ('trialing','active') ORDER BY s.created_at DESC LIMIT 1;
 IF branches_count>=coalesce(lim,1) THEN RAISE EXCEPTION 'Branch limit reached'; END IF;
 RETURN NEW;
END; $$;
REVOKE UPDATE ON public.branches FROM authenticated; GRANT UPDATE(name,location) ON public.branches TO authenticated;
CREATE OR REPLACE FUNCTION public.can_read_branch(_business_id uuid,_branch_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT public.has_business_role(_business_id,ARRAY['owner','manager','accountant']::public.app_role[]) OR public.can_access_branch(_business_id,_branch_id) $$;
REVOKE ALL ON FUNCTION public.can_read_branch(uuid,uuid) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.can_read_branch(uuid,uuid) TO authenticated;
ALTER POLICY "Members read sales" ON public.sales USING(public.is_business_member(business_id) AND public.can_read_branch(business_id,branch_id));
ALTER POLICY "Members read stock" ON public.product_stock USING(public.is_business_member(business_id) AND public.can_read_branch(business_id,branch_id));
ALTER POLICY "Members read stock movements" ON public.stock_movements USING(public.is_business_member(business_id) AND public.can_read_branch(business_id,branch_id));
ALTER POLICY "Members read purchases" ON public.purchase_orders USING(public.is_business_member(business_id) AND public.can_read_branch(business_id,branch_id));
ALTER POLICY "Members read sale items" ON public.sale_items USING(EXISTS(SELECT 1 FROM public.sales s WHERE s.id=sale_id));
ALTER POLICY "Members read purchase items" ON public.purchase_items USING(EXISTS(SELECT 1 FROM public.purchase_orders p WHERE p.id=purchase_id));
ALTER POLICY "Members read returns" ON public.sale_returns USING(EXISTS(SELECT 1 FROM public.sales s WHERE s.id=sale_id));
ALTER POLICY "Members read customer payments" ON public.customer_payments USING(EXISTS(SELECT 1 FROM public.sales s WHERE s.id=sale_id));
ALTER POLICY "Members read supplier payments" ON public.supplier_payments USING(EXISTS(SELECT 1 FROM public.purchase_orders p WHERE p.id=purchase_id));
ALTER POLICY "Members read journals" ON public.journal_entries USING(public.has_business_role(business_id,ARRAY['owner','manager','accountant']::public.app_role[]));
ALTER POLICY "Members read journal lines" ON public.journal_lines USING(public.has_business_role(business_id,ARRAY['owner','manager','accountant']::public.app_role[]));
ALTER POLICY "Members read expenses" ON public.expenses USING(public.has_business_role(business_id,ARRAY['owner','manager','accountant']::public.app_role[]));
CREATE OR REPLACE FUNCTION public.payment_instructions() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT value FROM public.platform_settings WHERE key='payment_instructions' $$;
REVOKE ALL ON FUNCTION public.payment_instructions() FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.payment_instructions() TO authenticated;
CREATE OR REPLACE FUNCTION public.financial_summary(_business_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb; BEGIN IF NOT public.has_business_role(_business_id,ARRAY['owner','manager','accountant']::public.app_role[]) THEN RAISE EXCEPTION 'Financial reporting permission required'; END IF;
 SELECT coalesce(jsonb_agg(row_to_json(t)),'[]') INTO result FROM(SELECT a.code,a.name,a.type,coalesce(sum(l.debit),0) AS debit,coalesce(sum(l.credit),0) AS credit FROM public.accounts a LEFT JOIN public.journal_lines l ON l.account_id=a.id WHERE a.business_id=_business_id GROUP BY a.id ORDER BY a.code)t;
 RETURN result; END; $$;
REVOKE ALL ON FUNCTION public.financial_summary(uuid) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.financial_summary(uuid) TO authenticated;
