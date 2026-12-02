CREATE OR REPLACE FUNCTION public.create_pos_sale(_business_id uuid,_branch_id uuid,_customer_id text,_payment_method text,_discount numeric,_paid_amount numeric,_items jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN RETURN public.create_sale(_business_id,_branch_id,nullif(_customer_id,'')::uuid,_payment_method,_discount,_paid_amount,_items); END; $$;
REVOKE ALL ON FUNCTION public.create_pos_sale(uuid,uuid,text,text,numeric,numeric,jsonb) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.create_pos_sale(uuid,uuid,text,text,numeric,numeric,jsonb) TO authenticated;
CREATE OR REPLACE FUNCTION public.validate_tenant_reference() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE j jsonb:=to_jsonb(NEW); col text; target_table text; ref uuid; bid uuid:=(j->>'business_id')::uuid; valid boolean;
BEGIN
 IF bid IS NULL THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' AND to_jsonb(OLD)->>'business_id' IS DISTINCT FROM j->>'business_id' THEN RAISE EXCEPTION 'Business identity cannot change'; END IF;
 FOR col,target_table IN SELECT * FROM (VALUES ('branch_id','branches'),('product_id','products'),('category_id','categories'),('customer_id','customers'),('supplier_id','suppliers'),('sale_id','sales'),('purchase_id','purchase_orders'),('entry_id','journal_entries'),('account_id','accounts'),('sale_item_id','sale_items')) AS refs(c,t) LOOP
  ref:=(j->>col)::uuid;
  IF ref IS NOT NULL THEN EXECUTE format('SELECT EXISTS(SELECT 1 FROM public.%I WHERE id=$1 AND business_id=$2)',target_table) INTO valid USING ref,bid; IF NOT valid THEN RAISE EXCEPTION 'Referenced record belongs to another business'; END IF; END IF;
 END LOOP;
 RETURN NEW;
END; $$;
CREATE OR REPLACE FUNCTION public.adjust_stock(_business_id uuid,_branch_id uuid,_product_id uuid,_quantity numeric,_movement_type text,_notes text) RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE balance numeric; cost numeric; amount numeric; BEGIN
 IF NOT public.business_has_access(_business_id) OR NOT public.has_business_role(_business_id,ARRAY['owner','manager','storekeeper']::public.app_role[]) OR NOT public.can_access_branch(_business_id,_branch_id) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF _quantity=0 OR _movement_type NOT IN ('opening','adjustment') OR length(trim(_notes))<2 THEN RAISE EXCEPTION 'Invalid adjustment'; END IF;
 SELECT purchase_price INTO cost FROM public.products WHERE id=_product_id AND business_id=_business_id AND kind='product'; IF NOT FOUND THEN RAISE EXCEPTION 'Product not found'; END IF;
 INSERT INTO public.product_stock(business_id,branch_id,product_id,quantity) VALUES(_business_id,_branch_id,_product_id,0) ON CONFLICT(branch_id,product_id) DO NOTHING;
 UPDATE public.product_stock SET quantity=quantity+_quantity,updated_at=now() WHERE branch_id=_branch_id AND product_id=_product_id RETURNING quantity INTO balance;
 INSERT INTO public.stock_movements(business_id,branch_id,product_id,movement_type,quantity,balance_after,notes,created_by) VALUES(_business_id,_branch_id,_product_id,_movement_type,_quantity,balance,_notes,auth.uid());
 amount:=round(abs(_quantity)*cost,2); IF amount>0 THEN
 PERFORM public.post_journal(_business_id,_branch_id,'stock_adjustment',_product_id,_notes,jsonb_build_array(jsonb_build_object('account_code','1200','debit',CASE WHEN _quantity>0 THEN amount ELSE 0 END,'credit',CASE WHEN _quantity<0 THEN amount ELSE 0 END),jsonb_build_object('account_code',CASE WHEN _quantity>0 THEN '3000' ELSE '6000' END,'debit',CASE WHEN _quantity<0 THEN amount ELSE 0 END,'credit',CASE WHEN _quantity>0 THEN amount ELSE 0 END))); END IF;
 RETURN balance;
END; $$;
CREATE OR REPLACE FUNCTION public.return_sale_item(_business_id uuid,_sale_item_id uuid,_quantity numeric,_reason text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE item record;s record;p record;rid uuid;net numeric;tax numeric;amount numeric;due_credit numeric;cash_refund numeric;balance numeric;lines jsonb;cost numeric;
BEGIN
 IF NOT public.business_has_access(_business_id) OR NOT public.has_business_role(_business_id,ARRAY['owner','manager','cashier']::public.app_role[]) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 SELECT * INTO item FROM public.sale_items WHERE id=_sale_item_id AND business_id=_business_id FOR UPDATE;
 IF NOT FOUND OR _quantity<=0 OR item.returned_quantity+_quantity>item.quantity THEN RAISE EXCEPTION 'Invalid return quantity'; END IF;
 SELECT * INTO s FROM public.sales WHERE id=item.sale_id FOR UPDATE; SELECT * INTO p FROM public.products WHERE id=item.product_id;
 net:=round(item.unit_price*_quantity*(1-s.discount/s.subtotal),2);
 tax:=CASE WHEN p.taxable THEN round(net*CASE WHEN s.subtotal-s.discount>0 THEN s.tax/(SELECT sum(si.line_total)*(1-s.discount/s.subtotal) FROM public.sale_items si JOIN public.products pp ON pp.id=si.product_id WHERE si.sale_id=s.id AND pp.taxable) ELSE 0 END,2) ELSE 0 END;
 amount:=net+coalesce(tax,0);due_credit:=least(amount,greatest(0,s.total-s.paid_amount));cash_refund:=amount-due_credit;
 UPDATE public.sale_items SET returned_quantity=returned_quantity+_quantity WHERE id=item.id;
 INSERT INTO public.sale_returns(business_id,sale_id,sale_item_id,quantity,amount,reason,processed_by) VALUES(_business_id,s.id,item.id,_quantity,amount,_reason,auth.uid()) RETURNING id INTO rid;
 IF p.kind='product' THEN UPDATE public.product_stock SET quantity=quantity+_quantity WHERE branch_id=s.branch_id AND product_id=p.id RETURNING quantity INTO balance; INSERT INTO public.stock_movements(business_id,branch_id,product_id,movement_type,quantity,balance_after,reference_id,notes,created_by) VALUES(_business_id,s.branch_id,p.id,'return',_quantity,balance,rid,_reason,auth.uid()); END IF;
 lines:=jsonb_build_array(jsonb_build_object('account_code','4000','debit',net));IF coalesce(tax,0)>0 THEN lines:=lines||jsonb_build_array(jsonb_build_object('account_code','2100','debit',tax));END IF;
 IF due_credit>0 THEN lines:=lines||jsonb_build_array(jsonb_build_object('account_code','1100','credit',due_credit));END IF;
 IF cash_refund>0 THEN lines:=lines||jsonb_build_array(jsonb_build_object('account_code',CASE s.payment_method WHEN 'bank' THEN '1010' WHEN 'mobile' THEN '1020' ELSE '1000' END,'credit',cash_refund));END IF;
 PERFORM public.post_journal(_business_id,s.branch_id,'sale_return',rid,_reason,lines);
 cost:=round(item.purchase_price*_quantity,2);IF cost>0 THEN PERFORM public.post_journal(_business_id,s.branch_id,'return_cost',rid,'Returned inventory cost',jsonb_build_array(jsonb_build_object('account_code','1200','debit',cost),jsonb_build_object('account_code','5000','credit',cost)));END IF;
 UPDATE public.sales SET total=total-amount,paid_amount=paid_amount-cash_refund,status=CASE WHEN NOT EXISTS(SELECT 1 FROM public.sale_items WHERE sale_id=s.id AND returned_quantity<quantity) THEN 'refunded' ELSE 'partially_refunded' END WHERE id=s.id;
 RETURN rid;
END; $$;
CREATE OR REPLACE FUNCTION public.dashboard_totals(_business_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb; BEGIN
 IF NOT public.is_business_member(_business_id) THEN RAISE EXCEPTION 'Not authorized';END IF;
 SELECT jsonb_build_object('sales',coalesce((SELECT sum(total) FROM public.sales WHERE business_id=_business_id AND sold_at>=now()-interval '30 days'),0),'expenses',coalesce((SELECT sum(amount) FROM public.expenses WHERE business_id=_business_id AND expense_date>=current_date-30),0),'profit',coalesce((SELECT sum(CASE WHEN a.type='income' THEN l.credit-l.debit ELSE l.debit-l.credit END*CASE WHEN a.type='expense' THEN -1 ELSE 1 END) FROM public.journal_lines l JOIN public.accounts a ON a.id=l.account_id JOIN public.journal_entries j ON j.id=l.entry_id WHERE l.business_id=_business_id AND a.type IN ('income','expense') AND j.entry_date>=current_date-30),0),'debts',coalesce((SELECT sum(greatest(0,total-paid_amount)) FROM public.sales WHERE business_id=_business_id),0)) INTO result;
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.dashboard_totals(uuid) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.dashboard_totals(uuid) TO authenticated;
