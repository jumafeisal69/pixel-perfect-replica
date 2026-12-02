CREATE OR REPLACE FUNCTION public.is_super_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND business_id IS NULL AND role='super_admin') $$;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO anon;
REVOKE UPDATE ON public.businesses FROM authenticated;
GRANT UPDATE(name,business_type,currency,timezone,tax_rate) ON public.businesses TO authenticated;
REVOKE UPDATE ON public.product_stock FROM authenticated;
GRANT UPDATE(reorder_level) ON public.product_stock TO authenticated;
REVOKE UPDATE ON public.notifications FROM authenticated;
GRANT UPDATE(read_at) ON public.notifications TO authenticated;
REVOKE UPDATE ON public.user_roles FROM authenticated;
GRANT UPDATE(role) ON public.user_roles TO authenticated;
REVOKE UPDATE ON public.employee_invitations FROM authenticated;
GRANT UPDATE(status) ON public.employee_invitations TO authenticated;
REVOKE UPDATE ON public.payment_submissions FROM authenticated;

CREATE OR REPLACE FUNCTION public.validate_tenant_reference() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE j jsonb:=to_jsonb(NEW); col text; target text; ref uuid; bid uuid:=(j->>'business_id')::uuid;
BEGIN
  IF bid IS NULL THEN RETURN NEW; END IF;
  IF TG_OP='UPDATE' AND to_jsonb(OLD)->>'business_id' IS DISTINCT FROM j->>'business_id' THEN RAISE EXCEPTION 'Business identity cannot change'; END IF;
  FOR col,target IN SELECT * FROM (VALUES ('branch_id','branches'),('product_id','products'),('category_id','categories'),('customer_id','customers'),('supplier_id','suppliers'),('sale_id','sales'),('purchase_id','purchase_orders'),('entry_id','journal_entries'),('account_id','accounts'),('sale_item_id','sale_items')) AS refs(c,t) LOOP
    ref:=(j->>col)::uuid;
    IF ref IS NOT NULL THEN
      EXECUTE format('SELECT EXISTS(SELECT 1 FROM public.%I WHERE id=$1 AND business_id=$2)',target) INTO STRICT target USING ref,bid;
      IF target<>'true' THEN RAISE EXCEPTION 'Referenced record belongs to another business'; END IF;
    END IF;
  END LOOP;
  RETURN NEW;
END; $$;
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['products','product_stock','stock_movements','branch_memberships','employee_invitations','sales','sale_items','sale_returns','purchase_orders','purchase_items','customer_payments','supplier_payments','journal_entries','journal_lines','expenses'] LOOP EXECUTE format('CREATE TRIGGER validate_tenant_reference BEFORE INSERT OR UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.validate_tenant_reference()',t); END LOOP; END $$;

CREATE OR REPLACE FUNCTION public.validate_role_assignment() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE lim integer; count_members integer;
BEGIN
 IF NEW.role='super_admin' AND NEW.business_id IS NOT NULL THEN RAISE EXCEPTION 'Platform role must be unscoped'; END IF;
 IF NEW.role<>'super_admin' AND NEW.business_id IS NULL THEN RAISE EXCEPTION 'Business role requires a business'; END IF;
 IF TG_OP='UPDATE' AND OLD.role='owner' AND OLD.user_id=(SELECT owner_id FROM public.businesses WHERE id=OLD.business_id) THEN RAISE EXCEPTION 'Primary owner role cannot change'; END IF;
 IF TG_OP='INSERT' AND NEW.business_id IS NOT NULL AND NEW.role<>'owner' THEN
  IF NOT public.business_has_access(NEW.business_id) THEN RAISE EXCEPTION 'Subscription inactive'; END IF;
  SELECT p.employee_limit INTO lim FROM public.subscriptions s JOIN public.subscription_plans p ON p.id=s.plan_id WHERE s.business_id=NEW.business_id AND s.status IN ('trialing','active') ORDER BY s.created_at DESC LIMIT 1;
  SELECT count(*) INTO count_members FROM public.user_roles WHERE business_id=NEW.business_id;
  IF count_members>=COALESCE(lim,1) THEN RAISE EXCEPTION 'Employee limit reached'; END IF;
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER validate_role_assignment BEFORE INSERT OR UPDATE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.validate_role_assignment();
CREATE OR REPLACE FUNCTION public.validate_branch_limit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE lim integer; BEGIN
 IF NEW.is_main THEN RETURN NEW; END IF;
 IF NOT public.business_has_access(NEW.business_id) THEN RAISE EXCEPTION 'Subscription inactive'; END IF;
 SELECT p.branch_limit INTO lim FROM public.subscriptions s JOIN public.subscription_plans p ON p.id=s.plan_id WHERE s.business_id=NEW.business_id AND s.status IN ('trialing','active') ORDER BY s.created_at DESC LIMIT 1;
 IF (SELECT count(*) FROM public.branches WHERE business_id=NEW.business_id)>=COALESCE(lim,1) THEN RAISE EXCEPTION 'Branch limit reached'; END IF;
 RETURN NEW; END; $$;
CREATE TRIGGER validate_branch_limit BEFORE INSERT ON public.branches FOR EACH ROW EXECUTE FUNCTION public.validate_branch_limit();

CREATE OR REPLACE FUNCTION public.create_sale(_business_id uuid,_branch_id uuid,_customer_id uuid,_payment_method text,_discount numeric,_paid_amount numeric,_items jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE sid uuid; i jsonb; p record; subtotal numeric:=0; taxable numeric:=0; tax numeric:=0; total numeric; cogs numeric:=0; balance numeric; lines jsonb:='[]'; rate numeric; net numeric; qty numeric;
BEGIN
 IF NOT public.business_has_access(_business_id) OR NOT public.has_business_role(_business_id,ARRAY['owner','manager','cashier','salesperson']::public.app_role[]) OR NOT public.can_access_branch(_business_id,_branch_id) THEN RAISE EXCEPTION 'Not authorized or subscription inactive'; END IF;
 IF _payment_method NOT IN ('cash','bank','mobile','credit') OR jsonb_array_length(_items)=0 OR jsonb_array_length(_items)>100 OR _discount<0 THEN RAISE EXCEPTION 'Invalid sale'; END IF;
 IF _customer_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.customers WHERE id=_customer_id AND business_id=_business_id) THEN RAISE EXCEPTION 'Customer not found'; END IF;
 SELECT tax_rate INTO rate FROM public.businesses WHERE id=_business_id;
 FOR i IN SELECT value FROM jsonb_array_elements(_items) LOOP
  SELECT * INTO p FROM public.products WHERE id=(i->>'product_id')::uuid AND business_id=_business_id AND active FOR UPDATE;
  qty:=(i->>'quantity')::numeric;
  IF NOT FOUND OR qty<=0 THEN RAISE EXCEPTION 'Invalid sale item'; END IF;
  subtotal:=subtotal+round(p.selling_price*qty,2);
  IF p.taxable THEN taxable:=taxable+round(p.selling_price*qty,2); END IF;
  IF p.kind='product' THEN
   cogs:=cogs+round(p.purchase_price*qty,2);
   UPDATE public.product_stock SET quantity=quantity-qty,updated_at=now() WHERE branch_id=_branch_id AND product_id=p.id RETURNING quantity INTO balance;
   IF balance IS NULL OR balance<0 THEN RAISE EXCEPTION 'Insufficient stock for %',p.name; END IF;
  END IF;
 END LOOP;
 IF subtotal<=0 OR _discount>=subtotal THEN RAISE EXCEPTION 'Sale total must be positive'; END IF;
 net:=round(subtotal-_discount,2); tax:=round(taxable*(1-_discount/subtotal)*rate/100,2);total:=net+tax;
 IF _payment_method='credit' THEN IF _customer_id IS NULL THEN RAISE EXCEPTION 'Credit sale requires a customer'; END IF; ELSE _paid_amount:=total; END IF;
 IF _paid_amount<0 OR _paid_amount>total THEN RAISE EXCEPTION 'Invalid paid amount'; END IF;
 INSERT INTO public.sales(business_id,branch_id,customer_id,sale_number,subtotal,discount,tax,total,paid_amount,payment_method,sold_by) VALUES(_business_id,_branch_id,_customer_id,'BP-'||to_char(clock_timestamp(),'YYMMDDHH24MISS')||'-'||substr(gen_random_uuid()::text,1,4),subtotal,_discount,tax,total,_paid_amount,_payment_method,auth.uid()) RETURNING id INTO sid;
 FOR i IN SELECT value FROM jsonb_array_elements(_items) LOOP
  SELECT * INTO p FROM public.products WHERE id=(i->>'product_id')::uuid; qty:=(i->>'quantity')::numeric;
  INSERT INTO public.sale_items(business_id,sale_id,product_id,quantity,unit_price,purchase_price,line_total) VALUES(_business_id,sid,p.id,qty,p.selling_price,CASE WHEN p.kind='product' THEN p.purchase_price ELSE 0 END,round(p.selling_price*qty,2));
  IF p.kind='product' THEN
   SELECT quantity INTO balance FROM public.product_stock WHERE branch_id=_branch_id AND product_id=p.id;
   INSERT INTO public.stock_movements(business_id,branch_id,product_id,movement_type,quantity,balance_after,reference_id,created_by) VALUES(_business_id,_branch_id,p.id,'sale',-qty,balance,sid,auth.uid());
  END IF;
 END LOOP;
 IF _paid_amount>0 THEN lines:=lines||jsonb_build_array(jsonb_build_object('account_code',CASE _payment_method WHEN 'bank' THEN '1010' WHEN 'mobile' THEN '1020' ELSE '1000' END,'debit',_paid_amount)); END IF;
 IF _paid_amount<total THEN lines:=lines||jsonb_build_array(jsonb_build_object('account_code','1100','debit',total-_paid_amount)); END IF;
 lines:=lines||jsonb_build_array(jsonb_build_object('account_code','4000','credit',net));
 IF tax>0 THEN lines:=lines||jsonb_build_array(jsonb_build_object('account_code','2100','credit',tax)); END IF;
 PERFORM public.post_journal(_business_id,_branch_id,'sale',sid,'POS sale',lines);
 IF cogs>0 THEN PERFORM public.post_journal(_business_id,_branch_id,'cost_of_sale',sid,'Cost of goods sold',jsonb_build_array(jsonb_build_object('account_code','5000','debit',cogs),jsonb_build_object('account_code','1200','credit',cogs))); END IF;
 INSERT INTO public.audit_logs(business_id,user_id,action,entity,entity_id,details) VALUES(_business_id,auth.uid(),'created','sale',sid,jsonb_build_object('total',total));
 INSERT INTO public.notifications(business_id,title,message,type) VALUES(_business_id,'Sale recorded','A new sale has been recorded.','sale');
 RETURN sid;
END; $$;
CREATE OR REPLACE FUNCTION public.review_subscription_payment(_payment_id uuid,_approve boolean,_note text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p record; plan record; expiry timestamptz; BEGIN
 IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin required'; END IF;
 SELECT * INTO p FROM public.payment_submissions WHERE id=_payment_id AND status='pending' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Pending payment not found'; END IF;
 SELECT * INTO plan FROM public.subscription_plans WHERE id=p.plan_id;
 IF p.amount<plan.price THEN RAISE EXCEPTION 'Payment below required plan price'; END IF;
 UPDATE public.payment_submissions SET status=CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,review_note=_note,reviewed_by=auth.uid(),reviewed_at=now() WHERE id=_payment_id;
 IF _approve THEN
  SELECT greatest(now(),coalesce(max(expires_at) FILTER(WHERE status='active'),now())) INTO expiry FROM public.subscriptions WHERE business_id=p.business_id;
  UPDATE public.subscriptions SET status='expired',updated_at=now() WHERE business_id=p.business_id AND status IN ('trialing','active');
  INSERT INTO public.subscriptions(business_id,plan_id,starts_at,expires_at,status,payment_status) VALUES(p.business_id,plan.id,now(),expiry+make_interval(days=>plan.duration_days),'active','paid');
 END IF;
 INSERT INTO public.notifications(business_id,title,message,type) VALUES(p.business_id,CASE WHEN _approve THEN 'Subscription activated' ELSE 'Payment rejected' END,coalesce(_note,'Your payment was reviewed.'),'payment');
 INSERT INTO public.audit_logs(business_id,user_id,action,entity,entity_id,details) VALUES(p.business_id,auth.uid(),CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,'subscription_payment',_payment_id,jsonb_build_object('note',_note));
END; $$;
CREATE OR REPLACE FUNCTION public.extend_subscription(_business_id uuid,_days integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE sid uuid; BEGIN
 IF NOT public.is_super_admin() OR _days=0 OR abs(_days)>3660 THEN RAISE EXCEPTION 'Invalid extension'; END IF;
 SELECT id INTO sid FROM public.subscriptions WHERE business_id=_business_id ORDER BY created_at DESC LIMIT 1 FOR UPDATE;
 UPDATE public.subscriptions SET expires_at=greatest(expires_at,now())+make_interval(days=>_days),status='active',updated_at=now() WHERE id=sid;
 INSERT INTO public.audit_logs(business_id,user_id,action,entity,entity_id,details) VALUES(_business_id,auth.uid(),'extended','subscription',sid,jsonb_build_object('days',_days)); END; $$;
