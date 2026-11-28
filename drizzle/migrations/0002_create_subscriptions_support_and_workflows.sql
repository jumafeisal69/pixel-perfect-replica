CREATE TABLE public.employee_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  email text NOT NULL, role public.app_role NOT NULL CHECK (role <> 'super_admin'), branch_id uuid REFERENCES public.branches(id),
  invited_by uuid NOT NULL REFERENCES public.profiles(id), status text NOT NULL DEFAULT 'invited' CHECK (status IN ('invited','accepted','revoked')),
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(business_id,email)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.employee_invitations TO authenticated; GRANT ALL ON public.employee_invitations TO service_role;
ALTER TABLE public.employee_invitations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Managers read invitations" ON public.employee_invitations FOR SELECT TO authenticated USING (public.has_business_role(business_id,ARRAY['owner','manager']::public.app_role[]));
CREATE POLICY "Managers create invitations" ON public.employee_invitations FOR INSERT TO authenticated WITH CHECK (public.business_has_access(business_id) AND public.has_business_role(business_id,ARRAY['owner','manager']::public.app_role[]));
CREATE POLICY "Managers update invitations" ON public.employee_invitations FOR UPDATE TO authenticated USING (public.business_has_access(business_id) AND public.has_business_role(business_id,ARRAY['owner','manager']::public.app_role[]));
CREATE POLICY "Managers revoke invitations" ON public.employee_invitations FOR DELETE TO authenticated USING (public.business_has_access(business_id) AND public.has_business_role(business_id,ARRAY['owner','manager']::public.app_role[]));

CREATE TABLE public.payment_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.subscription_plans(id), amount numeric(16,2) NOT NULL CHECK (amount>0), reference text NOT NULL,
  payment_method text NOT NULL CHECK (payment_method IN ('mpesa','airtel_money','mixx_by_yas','bank','other')), proof_path text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')), review_note text,
  submitted_by uuid NOT NULL REFERENCES public.profiles(id), reviewed_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(), reviewed_at timestamptz, UNIQUE(business_id,reference)
);
GRANT SELECT, INSERT ON public.payment_submissions TO authenticated; GRANT ALL ON public.payment_submissions TO service_role;
ALTER TABLE public.payment_submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read payment submissions" ON public.payment_submissions FOR SELECT TO authenticated USING (public.is_business_member(business_id));
CREATE POLICY "Owners submit payments" ON public.payment_submissions FOR INSERT TO authenticated WITH CHECK (submitted_by=auth.uid() AND public.has_business_role(business_id,ARRAY['owner']::public.app_role[]) AND EXISTS (SELECT 1 FROM public.subscription_plans p WHERE p.id=plan_id AND p.active AND p.price=amount));

CREATE TABLE public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid REFERENCES public.businesses(id) ON DELETE CASCADE,
  subject text NOT NULL, status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','waiting','resolved','closed')), priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high')),
  created_by uuid NOT NULL REFERENCES public.profiles(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.support_tickets TO authenticated; GRANT ALL ON public.support_tickets TO service_role;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read support tickets" ON public.support_tickets FOR SELECT TO authenticated USING (public.is_super_admin() OR created_by=auth.uid() OR public.is_business_member(business_id));
CREATE POLICY "Users create support tickets" ON public.support_tickets FOR INSERT TO authenticated WITH CHECK (created_by=auth.uid() AND (business_id IS NULL OR public.is_business_member(business_id)));
CREATE POLICY "Admins and owners update tickets" ON public.support_tickets FOR UPDATE TO authenticated USING (public.is_super_admin() OR public.has_business_role(business_id,ARRAY['owner','manager']::public.app_role[]));

CREATE TABLE public.support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id), message text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.support_messages TO authenticated; GRANT ALL ON public.support_messages TO service_role;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Ticket participants read messages" ON public.support_messages FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.support_tickets t WHERE t.id=ticket_id AND (public.is_super_admin() OR t.created_by=auth.uid() OR public.is_business_member(t.business_id))));
CREATE POLICY "Ticket participants reply" ON public.support_messages FOR INSERT TO authenticated WITH CHECK (sender_id=auth.uid() AND EXISTS (SELECT 1 FROM public.support_tickets t WHERE t.id=ticket_id AND (public.is_super_admin() OR t.created_by=auth.uid() OR public.is_business_member(t.business_id))));

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE, title text NOT NULL, message text NOT NULL,
  type text NOT NULL DEFAULT 'activity', read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.notifications TO authenticated; GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read targeted notifications" ON public.notifications FOR SELECT TO authenticated USING (user_id=auth.uid() OR (user_id IS NULL AND public.is_business_member(business_id)));
CREATE POLICY "Users mark notifications read" ON public.notifications FOR UPDATE TO authenticated USING (user_id=auth.uid() OR (user_id IS NULL AND public.is_business_member(business_id))) WITH CHECK (user_id=auth.uid() OR (user_id IS NULL AND public.is_business_member(business_id)));

CREATE TABLE public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL, message text NOT NULL, active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id), created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.announcements TO authenticated; GRANT ALL ON public.announcements TO service_role;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read active announcements" ON public.announcements FOR SELECT TO authenticated USING (active OR public.is_super_admin());

CREATE TABLE public.platform_settings (
  key text PRIMARY KEY, value jsonb NOT NULL, updated_by uuid REFERENCES public.profiles(id), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.platform_settings TO authenticated; GRANT ALL ON public.platform_settings TO service_role;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read platform settings" ON public.platform_settings FOR SELECT TO authenticated USING (public.is_super_admin());
INSERT INTO public.platform_settings (key,value) VALUES ('payment_instructions',jsonb_build_object('mpesa','Pay using your approved BiasharaPro merchant details and keep the transaction reference.','bank','Contact support for the current business bank details.','notice','Payments are activated only after administrator verification.'));

CREATE OR REPLACE FUNCTION public.receive_purchase(_business_id uuid,_branch_id uuid,_supplier_id uuid,_items jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid; _item jsonb; _product record; _total numeric:=0; _balance numeric;
BEGIN
  IF NOT public.business_has_access(_business_id) OR NOT public.has_business_role(_business_id,ARRAY['owner','manager','storekeeper','accountant']::public.app_role[]) OR NOT public.can_access_branch(_business_id,_branch_id) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF jsonb_array_length(_items)=0 OR NOT EXISTS(SELECT 1 FROM public.suppliers WHERE id=_supplier_id AND business_id=_business_id) THEN RAISE EXCEPTION 'Invalid purchase'; END IF;
  FOR _item IN SELECT value FROM jsonb_array_elements(_items) LOOP
    SELECT * INTO _product FROM public.products WHERE id=(_item->>'product_id')::uuid AND business_id=_business_id AND kind='product';
    IF NOT FOUND OR (_item->>'quantity')::numeric<=0 OR (_item->>'unit_cost')::numeric<0 THEN RAISE EXCEPTION 'Invalid purchase item'; END IF;
    _total:=_total+round((_item->>'quantity')::numeric*(_item->>'unit_cost')::numeric,2);
  END LOOP;
  INSERT INTO public.purchase_orders (business_id,branch_id,supplier_id,order_number,total,ordered_by) VALUES (_business_id,_branch_id,_supplier_id,'PO-'||to_char(clock_timestamp(),'YYMMDDHH24MISS')||'-'||substr(gen_random_uuid()::text,1,4),_total,auth.uid()) RETURNING id INTO _id;
  FOR _item IN SELECT value FROM jsonb_array_elements(_items) LOOP
    SELECT * INTO _product FROM public.products WHERE id=(_item->>'product_id')::uuid;
    INSERT INTO public.purchase_items (business_id,purchase_id,product_id,quantity,unit_cost,line_total) VALUES (_business_id,_id,_product.id,(_item->>'quantity')::numeric,(_item->>'unit_cost')::numeric,round((_item->>'quantity')::numeric*(_item->>'unit_cost')::numeric,2));
    INSERT INTO public.product_stock (business_id,branch_id,product_id,quantity) VALUES (_business_id,_branch_id,_product.id,(_item->>'quantity')::numeric) ON CONFLICT(branch_id,product_id) DO UPDATE SET quantity=public.product_stock.quantity+EXCLUDED.quantity,updated_at=now() RETURNING quantity INTO _balance;
    INSERT INTO public.stock_movements (business_id,branch_id,product_id,movement_type,quantity,balance_after,reference_id,notes,created_by) VALUES (_business_id,_branch_id,_product.id,'purchase',(_item->>'quantity')::numeric,_balance,_id,'Goods received',auth.uid());
  END LOOP;
  PERFORM public.post_journal(_business_id,_branch_id,'purchase',_id,'Goods received',jsonb_build_array(jsonb_build_object('account_code','1200','debit',_total),jsonb_build_object('account_code','2000','credit',_total)));
  RETURN _id;
END;
$$;
REVOKE ALL ON FUNCTION public.receive_purchase(uuid,uuid,uuid,jsonb) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.receive_purchase(uuid,uuid,uuid,jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.receive_customer_payment(_business_id uuid,_sale_id uuid,_amount numeric,_payment_method text,_reference text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _sale record; _id uuid; _code text;
BEGIN
  IF NOT public.business_has_access(_business_id) OR NOT public.has_business_role(_business_id,ARRAY['owner','manager','cashier','accountant']::public.app_role[]) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  SELECT * INTO _sale FROM public.sales WHERE id=_sale_id AND business_id=_business_id FOR UPDATE;
  IF NOT FOUND OR _amount<=0 OR _sale.paid_amount+_amount>_sale.total THEN RAISE EXCEPTION 'Invalid customer payment'; END IF;
  UPDATE public.sales SET paid_amount=paid_amount+_amount WHERE id=_sale_id;
  INSERT INTO public.customer_payments (business_id,customer_id,sale_id,amount,payment_method,reference,received_by) VALUES (_business_id,_sale.customer_id,_sale_id,_amount,_payment_method,_reference,auth.uid()) RETURNING id INTO _id;
  _code:=CASE _payment_method WHEN 'bank' THEN '1010' WHEN 'mobile' THEN '1020' ELSE '1000' END;
  PERFORM public.post_journal(_business_id,_sale.branch_id,'customer_payment',_id,'Customer debt payment',jsonb_build_array(jsonb_build_object('account_code',_code,'debit',_amount),jsonb_build_object('account_code','1100','credit',_amount)));
  RETURN _id;
END;
$$;
REVOKE ALL ON FUNCTION public.receive_customer_payment(uuid,uuid,numeric,text,text) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.receive_customer_payment(uuid,uuid,numeric,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.pay_supplier(_business_id uuid,_purchase_id uuid,_amount numeric,_payment_method text,_reference text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _purchase record; _id uuid; _code text;
BEGIN
  IF NOT public.business_has_access(_business_id) OR NOT public.has_business_role(_business_id,ARRAY['owner','manager','accountant']::public.app_role[]) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  SELECT * INTO _purchase FROM public.purchase_orders WHERE id=_purchase_id AND business_id=_business_id FOR UPDATE;
  IF NOT FOUND OR _amount<=0 OR _purchase.paid_amount+_amount>_purchase.total THEN RAISE EXCEPTION 'Invalid supplier payment'; END IF;
  UPDATE public.purchase_orders SET paid_amount=paid_amount+_amount,status=CASE WHEN paid_amount+_amount=total THEN 'paid' ELSE 'partially_paid' END WHERE id=_purchase_id;
  INSERT INTO public.supplier_payments (business_id,supplier_id,purchase_id,amount,payment_method,reference,paid_by) VALUES (_business_id,_purchase.supplier_id,_purchase_id,_amount,_payment_method,_reference,auth.uid()) RETURNING id INTO _id;
  _code:=CASE _payment_method WHEN 'bank' THEN '1010' WHEN 'mobile' THEN '1020' ELSE '1000' END;
  PERFORM public.post_journal(_business_id,_purchase.branch_id,'supplier_payment',_id,'Supplier payment',jsonb_build_array(jsonb_build_object('account_code','2000','debit',_amount),jsonb_build_object('account_code',_code,'credit',_amount)));
  RETURN _id;
END;
$$;
REVOKE ALL ON FUNCTION public.pay_supplier(uuid,uuid,numeric,text,text) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.pay_supplier(uuid,uuid,numeric,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.transfer_stock(_business_id uuid,_from_branch uuid,_to_branch uuid,_product_id uuid,_quantity numeric,_notes text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _balance numeric;
BEGIN
  IF _from_branch=_to_branch OR _quantity<=0 OR NOT public.business_has_access(_business_id) OR NOT public.has_business_role(_business_id,ARRAY['owner','manager','storekeeper']::public.app_role[]) THEN RAISE EXCEPTION 'Invalid transfer'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.branches WHERE id=_from_branch AND business_id=_business_id) OR NOT EXISTS(SELECT 1 FROM public.branches WHERE id=_to_branch AND business_id=_business_id) THEN RAISE EXCEPTION 'Branch not found'; END IF;
  UPDATE public.product_stock SET quantity=quantity-_quantity,updated_at=now() WHERE branch_id=_from_branch AND product_id=_product_id AND business_id=_business_id RETURNING quantity INTO _balance;
  IF _balance IS NULL OR _balance<0 THEN RAISE EXCEPTION 'Insufficient stock'; END IF;
  INSERT INTO public.stock_movements (business_id,branch_id,product_id,movement_type,quantity,balance_after,notes,created_by) VALUES (_business_id,_from_branch,_product_id,'transfer_out',-_quantity,_balance,_notes,auth.uid());
  INSERT INTO public.product_stock (business_id,branch_id,product_id,quantity) VALUES (_business_id,_to_branch,_product_id,_quantity) ON CONFLICT(branch_id,product_id) DO UPDATE SET quantity=public.product_stock.quantity+EXCLUDED.quantity,updated_at=now() RETURNING quantity INTO _balance;
  INSERT INTO public.stock_movements (business_id,branch_id,product_id,movement_type,quantity,balance_after,notes,created_by) VALUES (_business_id,_to_branch,_product_id,'transfer_in',_quantity,_balance,_notes,auth.uid());
END;
$$;
REVOKE ALL ON FUNCTION public.transfer_stock(uuid,uuid,uuid,uuid,numeric,text) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.transfer_stock(uuid,uuid,uuid,uuid,numeric,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.return_sale_item(_business_id uuid,_sale_item_id uuid,_quantity numeric,_reason text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _item record; _sale record; _product record; _id uuid; _amount numeric; _balance numeric;
BEGIN
  IF NOT public.business_has_access(_business_id) OR NOT public.has_business_role(_business_id,ARRAY['owner','manager','cashier']::public.app_role[]) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  SELECT * INTO _item FROM public.sale_items WHERE id=_sale_item_id AND business_id=_business_id FOR UPDATE;
  IF NOT FOUND OR _quantity<=0 OR _item.returned_quantity+_quantity>_item.quantity THEN RAISE EXCEPTION 'Invalid return quantity'; END IF;
  SELECT * INTO _sale FROM public.sales WHERE id=_item.sale_id; SELECT * INTO _product FROM public.products WHERE id=_item.product_id;
  _amount:=round(_item.unit_price*_quantity,2);
  UPDATE public.sale_items SET returned_quantity=returned_quantity+_quantity WHERE id=_sale_item_id;
  INSERT INTO public.sale_returns (business_id,sale_id,sale_item_id,quantity,amount,reason,processed_by) VALUES (_business_id,_item.sale_id,_sale_item_id,_quantity,_amount,_reason,auth.uid()) RETURNING id INTO _id;
  IF _product.kind='product' THEN
    INSERT INTO public.product_stock (business_id,branch_id,product_id,quantity) VALUES (_business_id,_sale.branch_id,_product.id,_quantity) ON CONFLICT(branch_id,product_id) DO UPDATE SET quantity=public.product_stock.quantity+EXCLUDED.quantity,updated_at=now() RETURNING quantity INTO _balance;
    INSERT INTO public.stock_movements (business_id,branch_id,product_id,movement_type,quantity,balance_after,reference_id,notes,created_by) VALUES (_business_id,_sale.branch_id,_product.id,'return',_quantity,_balance,_id,_reason,auth.uid());
  END IF;
  PERFORM public.post_journal(_business_id,_sale.branch_id,'sale_return',_id,'Sale return',jsonb_build_array(jsonb_build_object('account_code','4000','debit',_amount),jsonb_build_object('account_code','1100','credit',_amount)));
  IF _product.purchase_price>0 THEN PERFORM public.post_journal(_business_id,_sale.branch_id,'return_cost',_id,'Returned inventory cost',jsonb_build_array(jsonb_build_object('account_code','1200','debit',round(_product.purchase_price*_quantity,2)),jsonb_build_object('account_code','5000','credit',round(_product.purchase_price*_quantity,2)))); END IF;
  UPDATE public.sales SET status=CASE WHEN NOT EXISTS(SELECT 1 FROM public.sale_items WHERE sale_id=_item.sale_id AND returned_quantity<quantity) THEN 'refunded' ELSE 'partially_refunded' END WHERE id=_item.sale_id;
  RETURN _id;
END;
$$;
REVOKE ALL ON FUNCTION public.return_sale_item(uuid,uuid,numeric,text) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.return_sale_item(uuid,uuid,numeric,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.review_subscription_payment(_payment_id uuid,_approve boolean,_note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _payment record; _plan record;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin required'; END IF;
  SELECT * INTO _payment FROM public.payment_submissions WHERE id=_payment_id AND status='pending' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pending payment not found'; END IF;
  SELECT * INTO _plan FROM public.subscription_plans WHERE id=_payment.plan_id;
  UPDATE public.payment_submissions SET status=CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,review_note=_note,reviewed_by=auth.uid(),reviewed_at=now() WHERE id=_payment_id;
  IF _approve THEN
    UPDATE public.subscriptions SET status='expired',updated_at=now() WHERE business_id=_payment.business_id AND status IN ('trialing','active');
    INSERT INTO public.subscriptions (business_id,plan_id,starts_at,expires_at,status,payment_status) VALUES (_payment.business_id,_plan.id,now(),now()+make_interval(days=>_plan.duration_days),'active','paid');
    INSERT INTO public.notifications (business_id,title,message,type) VALUES (_payment.business_id,'Subscription activated',format('Your %s subscription is active until %s.',_plan.name,now()+make_interval(days=>_plan.duration_days)),'payment');
  ELSE
    INSERT INTO public.notifications (business_id,title,message,type) VALUES (_payment.business_id,'Payment needs attention',COALESCE(_note,'Your payment submission was rejected. Contact support for help.'),'payment');
  END IF;
  INSERT INTO public.audit_logs (business_id,user_id,action,entity,entity_id,details) VALUES (_payment.business_id,auth.uid(),CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,'subscription_payment',_payment_id,jsonb_build_object('note',_note));
END;
$$;
REVOKE ALL ON FUNCTION public.review_subscription_payment(uuid,boolean,text) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.review_subscription_payment(uuid,boolean,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.set_business_status(_business_id uuid,_status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_super_admin() OR _status NOT IN ('active','suspended') THEN RAISE EXCEPTION 'Not authorized'; END IF;
  UPDATE public.businesses SET status=_status,updated_at=now() WHERE id=_business_id;
  INSERT INTO public.audit_logs (business_id,user_id,action,entity,entity_id) VALUES (_business_id,auth.uid(),_status,'business',_business_id);
END;
$$;
REVOKE ALL ON FUNCTION public.set_business_status(uuid,text) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.set_business_status(uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.extend_subscription(_business_id uuid,_days integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_super_admin() OR _days=0 OR abs(_days)>3660 THEN RAISE EXCEPTION 'Invalid extension'; END IF;
  UPDATE public.subscriptions SET expires_at=GREATEST(expires_at,now())+make_interval(days=>_days),status='active',payment_status='paid',updated_at=now() WHERE business_id=_business_id AND status IN ('trialing','active','expired');
  INSERT INTO public.audit_logs (business_id,user_id,action,entity,entity_id,details) VALUES (_business_id,auth.uid(),'extended','subscription',_business_id,jsonb_build_object('days',_days));
END;
$$;
REVOKE ALL ON FUNCTION public.extend_subscription(uuid,integer) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.extend_subscription(uuid,integer) TO authenticated;

CREATE INDEX idx_payments_status ON public.payment_submissions(status,created_at DESC); CREATE INDEX idx_notifications_user ON public.notifications(user_id,read_at);
CREATE INDEX idx_tickets_business ON public.support_tickets(business_id,updated_at DESC); CREATE INDEX idx_ticket_messages ON public.support_messages(ticket_id,created_at);
