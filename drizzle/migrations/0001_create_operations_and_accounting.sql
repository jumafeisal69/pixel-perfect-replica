CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  name text NOT NULL, kind text NOT NULL DEFAULT 'product' CHECK (kind IN ('product','service')), created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(business_id, name)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated; GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read categories" ON public.categories FOR SELECT TO authenticated USING (public.is_business_member(business_id));
CREATE POLICY "Stock managers create categories" ON public.categories FOR INSERT TO authenticated WITH CHECK (public.business_has_access(business_id) AND public.has_business_role(business_id, ARRAY['owner','manager','storekeeper']::public.app_role[]));
CREATE POLICY "Stock managers update categories" ON public.categories FOR UPDATE TO authenticated USING (public.business_has_access(business_id) AND public.has_business_role(business_id, ARRAY['owner','manager','storekeeper']::public.app_role[]));
CREATE POLICY "Stock managers delete categories" ON public.categories FOR DELETE TO authenticated USING (public.business_has_access(business_id) AND public.has_business_role(business_id, ARRAY['owner','manager']::public.app_role[]));

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL, name text NOT NULL, kind text NOT NULL DEFAULT 'product' CHECK (kind IN ('product','service')),
  sku text, barcode text, description text, image_url text, purchase_price numeric(14,2) NOT NULL DEFAULT 0 CHECK (purchase_price >= 0),
  selling_price numeric(14,2) NOT NULL CHECK (selling_price >= 0), taxable boolean NOT NULL DEFAULT true, active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(business_id, sku), UNIQUE(business_id, barcode)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated; GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read products" ON public.products FOR SELECT TO authenticated USING (public.is_business_member(business_id));
CREATE POLICY "Stock managers create products" ON public.products FOR INSERT TO authenticated WITH CHECK (public.business_has_access(business_id) AND public.has_business_role(business_id, ARRAY['owner','manager','storekeeper']::public.app_role[]));
CREATE POLICY "Stock managers update products" ON public.products FOR UPDATE TO authenticated USING (public.business_has_access(business_id) AND public.has_business_role(business_id, ARRAY['owner','manager','storekeeper']::public.app_role[]));
CREATE POLICY "Managers delete products" ON public.products FOR DELETE TO authenticated USING (public.business_has_access(business_id) AND public.has_business_role(business_id, ARRAY['owner','manager']::public.app_role[]));

CREATE TABLE public.product_stock (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE, product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity numeric(14,3) NOT NULL DEFAULT 0 CHECK (quantity >= 0), reorder_level numeric(14,3) NOT NULL DEFAULT 0 CHECK (reorder_level >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(branch_id, product_id)
);
GRANT SELECT, UPDATE ON public.product_stock TO authenticated; GRANT ALL ON public.product_stock TO service_role;
ALTER TABLE public.product_stock ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read stock" ON public.product_stock FOR SELECT TO authenticated USING (public.is_business_member(business_id));
CREATE POLICY "Stock managers set reorder levels" ON public.product_stock FOR UPDATE TO authenticated USING (public.business_has_access(business_id) AND public.has_business_role(business_id, ARRAY['owner','manager','storekeeper']::public.app_role[])) WITH CHECK (public.business_has_access(business_id) AND public.has_business_role(business_id, ARRAY['owner','manager','storekeeper']::public.app_role[]));

CREATE TABLE public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE, product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  movement_type text NOT NULL CHECK (movement_type IN ('opening','purchase','sale','return','adjustment','transfer_in','transfer_out')),
  quantity numeric(14,3) NOT NULL, balance_after numeric(14,3) NOT NULL, reference_id uuid, notes text,
  created_by uuid NOT NULL REFERENCES public.profiles(id), created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.stock_movements TO authenticated; GRANT ALL ON public.stock_movements TO service_role;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read stock movements" ON public.stock_movements FOR SELECT TO authenticated USING (public.is_business_member(business_id));

CREATE TABLE public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  name text NOT NULL, phone text, email text, address text, notes text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO authenticated; GRANT ALL ON public.customers TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read customers" ON public.customers FOR SELECT TO authenticated USING (public.is_business_member(business_id));
CREATE POLICY "Sales staff create customers" ON public.customers FOR INSERT TO authenticated WITH CHECK (public.business_has_access(business_id) AND public.has_business_role(business_id, ARRAY['owner','manager','cashier','salesperson','accountant']::public.app_role[]));
CREATE POLICY "Sales staff update customers" ON public.customers FOR UPDATE TO authenticated USING (public.business_has_access(business_id) AND public.has_business_role(business_id, ARRAY['owner','manager','cashier','salesperson','accountant']::public.app_role[]));
CREATE POLICY "Managers delete customers" ON public.customers FOR DELETE TO authenticated USING (public.business_has_access(business_id) AND public.has_business_role(business_id, ARRAY['owner','manager']::public.app_role[]));

CREATE TABLE public.suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  name text NOT NULL, phone text, email text, address text, notes text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.suppliers TO authenticated; GRANT ALL ON public.suppliers TO service_role;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read suppliers" ON public.suppliers FOR SELECT TO authenticated USING (public.is_business_member(business_id));
CREATE POLICY "Purchasing staff create suppliers" ON public.suppliers FOR INSERT TO authenticated WITH CHECK (public.business_has_access(business_id) AND public.has_business_role(business_id, ARRAY['owner','manager','storekeeper','accountant']::public.app_role[]));
CREATE POLICY "Purchasing staff update suppliers" ON public.suppliers FOR UPDATE TO authenticated USING (public.business_has_access(business_id) AND public.has_business_role(business_id, ARRAY['owner','manager','storekeeper','accountant']::public.app_role[]));
CREATE POLICY "Managers delete suppliers" ON public.suppliers FOR DELETE TO authenticated USING (public.business_has_access(business_id) AND public.has_business_role(business_id, ARRAY['owner','manager']::public.app_role[]));

CREATE TABLE public.accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  code text NOT NULL, name text NOT NULL, type text NOT NULL CHECK (type IN ('asset','liability','equity','income','expense')),
  active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(business_id, code)
);
GRANT SELECT, INSERT, UPDATE ON public.accounts TO authenticated; GRANT ALL ON public.accounts TO service_role;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read accounts" ON public.accounts FOR SELECT TO authenticated USING (public.is_business_member(business_id));
CREATE POLICY "Accountants create accounts" ON public.accounts FOR INSERT TO authenticated WITH CHECK (public.business_has_access(business_id) AND public.has_business_role(business_id, ARRAY['owner','manager','accountant']::public.app_role[]));
CREATE POLICY "Accountants update accounts" ON public.accounts FOR UPDATE TO authenticated USING (public.business_has_access(business_id) AND public.has_business_role(business_id, ARRAY['owner','manager','accountant']::public.app_role[]));

CREATE TABLE public.journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL, entry_date date NOT NULL DEFAULT current_date,
  memo text NOT NULL, source_type text NOT NULL DEFAULT 'manual', source_id uuid, created_by uuid NOT NULL REFERENCES public.profiles(id), created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.journal_entries TO authenticated; GRANT ALL ON public.journal_entries TO service_role;
ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read journals" ON public.journal_entries FOR SELECT TO authenticated USING (public.is_business_member(business_id));

CREATE TABLE public.journal_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  entry_id uuid NOT NULL REFERENCES public.journal_entries(id) ON DELETE CASCADE, account_id uuid NOT NULL REFERENCES public.accounts(id),
  description text, debit numeric(16,2) NOT NULL DEFAULT 0 CHECK (debit >= 0), credit numeric(16,2) NOT NULL DEFAULT 0 CHECK (credit >= 0),
  CHECK ((debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0))
);
GRANT SELECT ON public.journal_lines TO authenticated; GRANT ALL ON public.journal_lines TO service_role;
ALTER TABLE public.journal_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read journal lines" ON public.journal_lines FOR SELECT TO authenticated USING (public.is_business_member(business_id));

CREATE TABLE public.sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id), customer_id uuid REFERENCES public.customers(id), sale_number text NOT NULL,
  subtotal numeric(16,2) NOT NULL, discount numeric(16,2) NOT NULL DEFAULT 0, tax numeric(16,2) NOT NULL DEFAULT 0,
  total numeric(16,2) NOT NULL, paid_amount numeric(16,2) NOT NULL DEFAULT 0, payment_method text NOT NULL CHECK (payment_method IN ('cash','bank','mobile','credit')),
  status text NOT NULL DEFAULT 'completed' CHECK (status IN ('completed','partially_refunded','refunded')),
  sold_by uuid NOT NULL REFERENCES public.profiles(id), sold_at timestamptz NOT NULL DEFAULT now(), UNIQUE(business_id, sale_number)
);
GRANT SELECT ON public.sales TO authenticated; GRANT ALL ON public.sales TO service_role;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read sales" ON public.sales FOR SELECT TO authenticated USING (public.is_business_member(business_id));

CREATE TABLE public.sale_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  sale_id uuid NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE, product_id uuid NOT NULL REFERENCES public.products(id),
  quantity numeric(14,3) NOT NULL CHECK (quantity > 0), returned_quantity numeric(14,3) NOT NULL DEFAULT 0 CHECK (returned_quantity >= 0),
  unit_price numeric(16,2) NOT NULL, purchase_price numeric(16,2) NOT NULL, line_total numeric(16,2) NOT NULL
);
GRANT SELECT ON public.sale_items TO authenticated; GRANT ALL ON public.sale_items TO service_role;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read sale items" ON public.sale_items FOR SELECT TO authenticated USING (public.is_business_member(business_id));

CREATE TABLE public.sale_returns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  sale_id uuid NOT NULL REFERENCES public.sales(id), sale_item_id uuid NOT NULL REFERENCES public.sale_items(id),
  quantity numeric(14,3) NOT NULL CHECK (quantity > 0), amount numeric(16,2) NOT NULL, reason text,
  processed_by uuid NOT NULL REFERENCES public.profiles(id), created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.sale_returns TO authenticated; GRANT ALL ON public.sale_returns TO service_role;
ALTER TABLE public.sale_returns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read returns" ON public.sale_returns FOR SELECT TO authenticated USING (public.is_business_member(business_id));

CREATE TABLE public.purchase_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id), supplier_id uuid NOT NULL REFERENCES public.suppliers(id),
  order_number text NOT NULL, total numeric(16,2) NOT NULL, paid_amount numeric(16,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'received' CHECK (status IN ('received','partially_paid','paid')), ordered_by uuid NOT NULL REFERENCES public.profiles(id),
  received_at timestamptz NOT NULL DEFAULT now(), UNIQUE(business_id, order_number)
);
GRANT SELECT ON public.purchase_orders TO authenticated; GRANT ALL ON public.purchase_orders TO service_role;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read purchases" ON public.purchase_orders FOR SELECT TO authenticated USING (public.is_business_member(business_id));

CREATE TABLE public.purchase_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  purchase_id uuid NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE, product_id uuid NOT NULL REFERENCES public.products(id),
  quantity numeric(14,3) NOT NULL CHECK (quantity > 0), unit_cost numeric(16,2) NOT NULL, line_total numeric(16,2) NOT NULL
);
GRANT SELECT ON public.purchase_items TO authenticated; GRANT ALL ON public.purchase_items TO service_role;
ALTER TABLE public.purchase_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read purchase items" ON public.purchase_items FOR SELECT TO authenticated USING (public.is_business_member(business_id));

CREATE TABLE public.customer_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customers(id), sale_id uuid REFERENCES public.sales(id), amount numeric(16,2) NOT NULL CHECK (amount > 0),
  payment_method text NOT NULL CHECK (payment_method IN ('cash','bank','mobile')), reference text, received_by uuid NOT NULL REFERENCES public.profiles(id), created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.customer_payments TO authenticated; GRANT ALL ON public.customer_payments TO service_role;
ALTER TABLE public.customer_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read customer payments" ON public.customer_payments FOR SELECT TO authenticated USING (public.is_business_member(business_id));

CREATE TABLE public.supplier_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  supplier_id uuid NOT NULL REFERENCES public.suppliers(id), purchase_id uuid REFERENCES public.purchase_orders(id), amount numeric(16,2) NOT NULL CHECK (amount > 0),
  payment_method text NOT NULL CHECK (payment_method IN ('cash','bank','mobile')), reference text, paid_by uuid NOT NULL REFERENCES public.profiles(id), created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.supplier_payments TO authenticated; GRANT ALL ON public.supplier_payments TO service_role;
ALTER TABLE public.supplier_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read supplier payments" ON public.supplier_payments FOR SELECT TO authenticated USING (public.is_business_member(business_id));

CREATE TABLE public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES public.branches(id), category text NOT NULL, description text NOT NULL, amount numeric(16,2) NOT NULL CHECK (amount > 0),
  payment_account text NOT NULL DEFAULT 'cash' CHECK (payment_account IN ('cash','bank','mobile')), expense_date date NOT NULL DEFAULT current_date,
  recorded_by uuid NOT NULL REFERENCES public.profiles(id), created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.expenses TO authenticated; GRANT ALL ON public.expenses TO service_role;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read expenses" ON public.expenses FOR SELECT TO authenticated USING (public.is_business_member(business_id));

CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL, action text NOT NULL, entity text NOT NULL, entity_id uuid,
  details jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.audit_logs TO authenticated; GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authorized members read audit logs" ON public.audit_logs FOR SELECT TO authenticated USING (public.is_super_admin() OR public.has_business_role(business_id, ARRAY['owner','manager','accountant']::public.app_role[]));

CREATE OR REPLACE FUNCTION public.can_access_branch(_business_id uuid, _branch_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_business_role(_business_id, ARRAY['owner','manager']::public.app_role[]) OR EXISTS (
    SELECT 1 FROM public.branch_memberships WHERE business_id = _business_id AND branch_id = _branch_id AND user_id = auth.uid()
  )
$$;
REVOKE ALL ON FUNCTION public.can_access_branch(uuid,uuid) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.can_access_branch(uuid,uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.seed_business_accounts(_business_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.accounts (business_id, code, name, type) VALUES
  (_business_id,'1000','Cash','asset'),(_business_id,'1010','Bank','asset'),(_business_id,'1020','Mobile Money','asset'),
  (_business_id,'1100','Accounts Receivable','asset'),(_business_id,'1200','Inventory','asset'),
  (_business_id,'2000','Accounts Payable','liability'),(_business_id,'2100','Tax Payable','liability'),
  (_business_id,'3000','Owner Equity','equity'),(_business_id,'4000','Sales Revenue','income'),
  (_business_id,'5000','Cost of Sales','expense'),(_business_id,'6000','Operating Expenses','expense')
  ON CONFLICT (business_id, code) DO NOTHING;
END;
$$;
REVOKE ALL ON FUNCTION public.seed_business_accounts(uuid) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.register_business(_name text, _business_type text, _currency text, _timezone text, _tax_rate numeric, _plan_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _business_id uuid; _slug text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF length(trim(_name)) < 2 OR length(_name) > 120 THEN RAISE EXCEPTION 'Business name must be 2 to 120 characters'; END IF;
  IF _currency !~ '^[A-Z]{3}$' THEN RAISE EXCEPTION 'Invalid currency'; END IF;
  IF _tax_rate < 0 OR _tax_rate > 100 THEN RAISE EXCEPTION 'Invalid tax rate'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.subscription_plans WHERE id = _plan_id AND active) THEN RAISE EXCEPTION 'Plan unavailable'; END IF;
  _slug := lower(regexp_replace(trim(_name), '[^a-zA-Z0-9]+', '-', 'g')) || '-' || substr(gen_random_uuid()::text, 1, 8);
  INSERT INTO public.businesses (owner_id,name,slug,business_type,currency,timezone,tax_rate) VALUES (auth.uid(),trim(_name),_slug,_business_type,_currency,_timezone,_tax_rate) RETURNING id INTO _business_id;
  INSERT INTO public.user_roles (user_id,business_id,role) VALUES (auth.uid(),_business_id,'owner');
  INSERT INTO public.branches (business_id,name,is_main) VALUES (_business_id,'Main branch',true);
  INSERT INTO public.subscriptions (business_id,plan_id,expires_at,status,payment_status) SELECT _business_id,id,now()+interval '14 days','trialing','not_required' FROM public.subscription_plans WHERE id=_plan_id;
  PERFORM public.seed_business_accounts(_business_id);
  RETURN _business_id;
END;
$$;
REVOKE ALL ON FUNCTION public.register_business(text,text,text,text,numeric,uuid) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.register_business(text,text,text,text,numeric,uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.post_journal(_business_id uuid, _branch_id uuid, _source_type text, _source_id uuid, _memo text, _lines jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _entry_id uuid; _line jsonb; _debits numeric := 0; _credits numeric := 0;
BEGIN
  IF jsonb_array_length(_lines) < 2 THEN RAISE EXCEPTION 'A journal needs at least two lines'; END IF;
  FOR _line IN SELECT value FROM jsonb_array_elements(_lines) LOOP
    _debits := _debits + COALESCE((_line->>'debit')::numeric,0); _credits := _credits + COALESCE((_line->>'credit')::numeric,0);
  END LOOP;
  IF round(_debits,2) <> round(_credits,2) OR _debits <= 0 THEN RAISE EXCEPTION 'Journal debits and credits must balance'; END IF;
  INSERT INTO public.journal_entries (business_id,branch_id,memo,source_type,source_id,created_by) VALUES (_business_id,_branch_id,_memo,_source_type,_source_id,auth.uid()) RETURNING id INTO _entry_id;
  FOR _line IN SELECT value FROM jsonb_array_elements(_lines) LOOP
    INSERT INTO public.journal_lines (business_id,entry_id,account_id,description,debit,credit)
    SELECT _business_id,_entry_id,id,_line->>'description',COALESCE((_line->>'debit')::numeric,0),COALESCE((_line->>'credit')::numeric,0)
    FROM public.accounts WHERE business_id=_business_id AND code=_line->>'account_code' AND active;
    IF NOT FOUND THEN RAISE EXCEPTION 'Unknown account code %', _line->>'account_code'; END IF;
  END LOOP;
  RETURN _entry_id;
END;
$$;
REVOKE ALL ON FUNCTION public.post_journal(uuid,uuid,text,uuid,text,jsonb) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.adjust_stock(_business_id uuid, _branch_id uuid, _product_id uuid, _quantity numeric, _movement_type text, _notes text)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _balance numeric; _kind text;
BEGIN
  IF NOT public.business_has_access(_business_id) OR NOT public.has_business_role(_business_id,ARRAY['owner','manager','storekeeper']::public.app_role[]) OR NOT public.can_access_branch(_business_id,_branch_id) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF _quantity = 0 OR _movement_type NOT IN ('opening','adjustment') THEN RAISE EXCEPTION 'Invalid stock adjustment'; END IF;
  SELECT kind INTO _kind FROM public.products WHERE id=_product_id AND business_id=_business_id;
  IF _kind IS NULL OR _kind <> 'product' THEN RAISE EXCEPTION 'Product not found'; END IF;
  INSERT INTO public.product_stock (business_id,branch_id,product_id,quantity) VALUES (_business_id,_branch_id,_product_id,0) ON CONFLICT (branch_id,product_id) DO NOTHING;
  UPDATE public.product_stock SET quantity=quantity+_quantity,updated_at=now() WHERE branch_id=_branch_id AND product_id=_product_id RETURNING quantity INTO _balance;
  IF _balance < 0 THEN RAISE EXCEPTION 'Insufficient stock'; END IF;
  INSERT INTO public.stock_movements (business_id,branch_id,product_id,movement_type,quantity,balance_after,notes,created_by) VALUES (_business_id,_branch_id,_product_id,_movement_type,_quantity,_balance,_notes,auth.uid());
  RETURN _balance;
END;
$$;
REVOKE ALL ON FUNCTION public.adjust_stock(uuid,uuid,uuid,numeric,text,text) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.adjust_stock(uuid,uuid,uuid,numeric,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_sale(_business_id uuid, _branch_id uuid, _customer_id uuid, _payment_method text, _discount numeric, _paid_amount numeric, _items jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _sale_id uuid; _item jsonb; _product record; _subtotal numeric:=0; _tax numeric:=0; _total numeric; _cogs numeric:=0; _balance numeric; _lines jsonb:='[]'::jsonb; _taxable_total numeric:=0; _business record;
BEGIN
  IF NOT public.business_has_access(_business_id) OR NOT public.has_business_role(_business_id,ARRAY['owner','manager','cashier','salesperson']::public.app_role[]) OR NOT public.can_access_branch(_business_id,_branch_id) THEN RAISE EXCEPTION 'Not authorized or subscription inactive'; END IF;
  IF _payment_method NOT IN ('cash','bank','mobile','credit') OR jsonb_array_length(_items)=0 OR _discount<0 THEN RAISE EXCEPTION 'Invalid sale'; END IF;
  SELECT * INTO _business FROM public.businesses WHERE id=_business_id;
  IF _customer_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.customers WHERE id=_customer_id AND business_id=_business_id) THEN RAISE EXCEPTION 'Customer not found'; END IF;
  FOR _item IN SELECT value FROM jsonb_array_elements(_items) LOOP
    SELECT * INTO _product FROM public.products WHERE id=(_item->>'product_id')::uuid AND business_id=_business_id AND active FOR UPDATE;
    IF NOT FOUND OR (_item->>'quantity')::numeric<=0 THEN RAISE EXCEPTION 'Product unavailable'; END IF;
    _subtotal:=_subtotal+round(_product.selling_price*(_item->>'quantity')::numeric,2); _cogs:=_cogs+round(_product.purchase_price*(_item->>'quantity')::numeric,2);
    IF _product.taxable THEN _taxable_total:=_taxable_total+round(_product.selling_price*(_item->>'quantity')::numeric,2); END IF;
    IF _product.kind='product' THEN
      UPDATE public.product_stock SET quantity=quantity-(_item->>'quantity')::numeric,updated_at=now() WHERE branch_id=_branch_id AND product_id=_product.id RETURNING quantity INTO _balance;
      IF _balance IS NULL OR _balance<0 THEN RAISE EXCEPTION 'Insufficient stock for %',_product.name; END IF;
    END IF;
  END LOOP;
  IF _discount>_subtotal THEN RAISE EXCEPTION 'Discount exceeds subtotal'; END IF;
  _tax:=round(GREATEST(_taxable_total-_discount,0)*_business.tax_rate/100,2); _total:=round(_subtotal-_discount+_tax,2);
  IF _payment_method='credit' THEN IF _customer_id IS NULL THEN RAISE EXCEPTION 'Credit sale requires a customer'; END IF; _paid_amount:=COALESCE(_paid_amount,0); ELSE _paid_amount:=_total; END IF;
  IF _paid_amount<0 OR _paid_amount>_total THEN RAISE EXCEPTION 'Invalid paid amount'; END IF;
  INSERT INTO public.sales (business_id,branch_id,customer_id,sale_number,subtotal,discount,tax,total,paid_amount,payment_method,sold_by) VALUES (_business_id,_branch_id,_customer_id,'BP-'||to_char(clock_timestamp(),'YYMMDDHH24MISS')||'-'||substr(gen_random_uuid()::text,1,4),_subtotal,_discount,_tax,_total,_paid_amount,_payment_method,auth.uid()) RETURNING id INTO _sale_id;
  FOR _item IN SELECT value FROM jsonb_array_elements(_items) LOOP
    SELECT * INTO _product FROM public.products WHERE id=(_item->>'product_id')::uuid;
    INSERT INTO public.sale_items (business_id,sale_id,product_id,quantity,unit_price,purchase_price,line_total) VALUES (_business_id,_sale_id,_product.id,(_item->>'quantity')::numeric,_product.selling_price,_product.purchase_price,round(_product.selling_price*(_item->>'quantity')::numeric,2));
    IF _product.kind='product' THEN
      SELECT quantity INTO _balance FROM public.product_stock WHERE branch_id=_branch_id AND product_id=_product.id;
      INSERT INTO public.stock_movements (business_id,branch_id,product_id,movement_type,quantity,balance_after,reference_id,notes,created_by) VALUES (_business_id,_branch_id,_product.id,'sale',-(_item->>'quantity')::numeric,_balance,_sale_id,'POS sale',auth.uid());
    END IF;
  END LOOP;
  _lines:=jsonb_build_array(jsonb_build_object('account_code',CASE WHEN _paid_amount<_total THEN '1100' WHEN _payment_method='bank' THEN '1010' WHEN _payment_method='mobile' THEN '1020' ELSE '1000' END,'debit',_total,'description','Sale proceeds'),jsonb_build_object('account_code','4000','credit',_subtotal-_discount,'description','Sales revenue'));
  IF _tax>0 THEN _lines:=_lines||jsonb_build_array(jsonb_build_object('account_code','2100','credit',_tax,'description','Sales tax')); END IF;
  PERFORM public.post_journal(_business_id,_branch_id,'sale',_sale_id,'POS sale',_lines);
  IF _cogs>0 THEN PERFORM public.post_journal(_business_id,_branch_id,'cost_of_sale',_sale_id,'Cost of goods sold',jsonb_build_array(jsonb_build_object('account_code','5000','debit',_cogs),jsonb_build_object('account_code','1200','credit',_cogs))); END IF;
  INSERT INTO public.audit_logs (business_id,user_id,action,entity,entity_id,details) VALUES (_business_id,auth.uid(),'created','sale',_sale_id,jsonb_build_object('total',_total));
  RETURN _sale_id;
END;
$$;
REVOKE ALL ON FUNCTION public.create_sale(uuid,uuid,uuid,text,numeric,numeric,jsonb) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.create_sale(uuid,uuid,uuid,text,numeric,numeric,jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.post_manual_journal(_business_id uuid,_branch_id uuid,_memo text,_lines jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.business_has_access(_business_id) OR NOT public.has_business_role(_business_id,ARRAY['owner','manager','accountant']::public.app_role[]) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF length(trim(_memo))<3 THEN RAISE EXCEPTION 'Description required'; END IF;
  RETURN public.post_journal(_business_id,_branch_id,'manual',NULL,trim(_memo),_lines);
END;
$$;
REVOKE ALL ON FUNCTION public.post_manual_journal(uuid,uuid,text,jsonb) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.post_manual_journal(uuid,uuid,text,jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.record_expense(_business_id uuid,_branch_id uuid,_category text,_description text,_amount numeric,_payment_account text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid; _code text;
BEGIN
  IF NOT public.business_has_access(_business_id) OR NOT public.has_business_role(_business_id,ARRAY['owner','manager','accountant']::public.app_role[]) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF _amount<=0 OR length(trim(_description))<2 THEN RAISE EXCEPTION 'Invalid expense'; END IF;
  _code:=CASE _payment_account WHEN 'bank' THEN '1010' WHEN 'mobile' THEN '1020' ELSE '1000' END;
  INSERT INTO public.expenses (business_id,branch_id,category,description,amount,payment_account,recorded_by) VALUES (_business_id,_branch_id,_category,_description,_amount,_payment_account,auth.uid()) RETURNING id INTO _id;
  PERFORM public.post_journal(_business_id,_branch_id,'expense',_id,_description,jsonb_build_array(jsonb_build_object('account_code','6000','debit',_amount),jsonb_build_object('account_code',_code,'credit',_amount)));
  RETURN _id;
END;
$$;
REVOKE ALL ON FUNCTION public.record_expense(uuid,uuid,text,text,numeric,text) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.record_expense(uuid,uuid,text,text,numeric,text) TO authenticated;

CREATE INDEX idx_products_business ON public.products(business_id,active); CREATE INDEX idx_stock_business ON public.product_stock(business_id,branch_id);
CREATE INDEX idx_sales_business_date ON public.sales(business_id,sold_at DESC); CREATE INDEX idx_sale_items_sale ON public.sale_items(sale_id);
CREATE INDEX idx_journal_business_date ON public.journal_entries(business_id,entry_date DESC); CREATE INDEX idx_journal_lines_entry ON public.journal_lines(entry_id);
CREATE INDEX idx_customers_business ON public.customers(business_id,name); CREATE INDEX idx_suppliers_business ON public.suppliers(business_id,name);
CREATE INDEX idx_audit_business_date ON public.audit_logs(business_id,created_at DESC);
