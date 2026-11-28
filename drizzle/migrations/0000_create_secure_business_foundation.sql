CREATE TYPE public.app_role AS ENUM ('super_admin', 'owner', 'manager', 'accountant', 'cashier', 'salesperson', 'storekeeper');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  phone text,
  avatar_url text,
  preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.businesses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  business_type text NOT NULL,
  currency text NOT NULL DEFAULT 'TZS',
  timezone text NOT NULL DEFAULT 'Africa/Dar_es_Salaam',
  tax_rate numeric(5,2) NOT NULL DEFAULT 0 CHECK (tax_rate >= 0 AND tax_rate <= 100),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.businesses TO authenticated;
GRANT ALL ON public.businesses TO service_role;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  business_id uuid REFERENCES public.businesses(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, business_id, role)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX one_platform_role_per_user ON public.user_roles(user_id, role) WHERE business_id IS NULL;
CREATE UNIQUE INDEX one_business_role_per_user ON public.user_roles(user_id, business_id) WHERE business_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(), 'super_admin')
$$;
REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_business_member(_business_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_super_admin() OR EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND business_id = _business_id
  )
$$;
REVOKE ALL ON FUNCTION public.is_business_member(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_business_member(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.has_business_role(_business_id uuid, _roles public.app_role[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_super_admin() OR EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND business_id = _business_id AND role = ANY(_roles)
  )
$$;
REVOKE ALL ON FUNCTION public.has_business_role(uuid, public.app_role[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_business_role(uuid, public.app_role[]) TO authenticated, service_role;

CREATE POLICY "Users read own and colleague profiles" ON public.profiles FOR SELECT TO authenticated USING (
  id = auth.uid() OR public.is_super_admin() OR EXISTS (
    SELECT 1 FROM public.user_roles mine
    JOIN public.user_roles theirs ON theirs.business_id = mine.business_id
    WHERE mine.user_id = auth.uid() AND theirs.user_id = profiles.id
  )
);
CREATE POLICY "Users create own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY "Members read businesses" ON public.businesses FOR SELECT TO authenticated USING (public.is_business_member(id));
CREATE POLICY "Authenticated users register businesses" ON public.businesses FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Owners and admins update businesses" ON public.businesses FOR UPDATE TO authenticated
  USING (public.has_business_role(id, ARRAY['owner']::public.app_role[]))
  WITH CHECK (public.has_business_role(id, ARRAY['owner']::public.app_role[]));

CREATE POLICY "Members read business roles" ON public.user_roles FOR SELECT TO authenticated USING (
  user_id = auth.uid() OR public.is_super_admin() OR (business_id IS NOT NULL AND public.is_business_member(business_id))
);
CREATE POLICY "Owners manage business roles" ON public.user_roles FOR INSERT TO authenticated WITH CHECK (
  public.is_super_admin() OR (business_id IS NOT NULL AND role <> 'super_admin' AND public.has_business_role(business_id, ARRAY['owner']::public.app_role[]))
);
CREATE POLICY "Owners update business roles" ON public.user_roles FOR UPDATE TO authenticated USING (
  public.is_super_admin() OR (business_id IS NOT NULL AND public.has_business_role(business_id, ARRAY['owner']::public.app_role[]))
) WITH CHECK (role <> 'super_admin');
CREATE POLICY "Owners remove business roles" ON public.user_roles FOR DELETE TO authenticated USING (
  public.is_super_admin() OR (business_id IS NOT NULL AND public.has_business_role(business_id, ARRAY['owner']::public.app_role[]))
);

CREATE TABLE public.branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  name text NOT NULL,
  location text,
  is_main boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, name)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.branches TO authenticated;
GRANT ALL ON public.branches TO service_role;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read branches" ON public.branches FOR SELECT TO authenticated USING (public.is_business_member(business_id));
CREATE POLICY "Managers create branches" ON public.branches FOR INSERT TO authenticated WITH CHECK (public.has_business_role(business_id, ARRAY['owner','manager']::public.app_role[]));
CREATE POLICY "Managers update branches" ON public.branches FOR UPDATE TO authenticated USING (public.has_business_role(business_id, ARRAY['owner','manager']::public.app_role[]));
CREATE POLICY "Managers delete branches" ON public.branches FOR DELETE TO authenticated USING (public.has_business_role(business_id, ARRAY['owner','manager']::public.app_role[]) AND NOT is_main);

CREATE TABLE public.branch_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (branch_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.branch_memberships TO authenticated;
GRANT ALL ON public.branch_memberships TO service_role;
ALTER TABLE public.branch_memberships ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read branch access" ON public.branch_memberships FOR SELECT TO authenticated USING (public.is_business_member(business_id));
CREATE POLICY "Managers grant branch access" ON public.branch_memberships FOR INSERT TO authenticated WITH CHECK (public.has_business_role(business_id, ARRAY['owner','manager']::public.app_role[]));
CREATE POLICY "Managers revoke branch access" ON public.branch_memberships FOR DELETE TO authenticated USING (public.has_business_role(business_id, ARRAY['owner','manager']::public.app_role[]));

CREATE TABLE public.subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text NOT NULL,
  price numeric(14,2) NOT NULL CHECK (price >= 0),
  currency text NOT NULL DEFAULT 'TZS',
  duration_days integer NOT NULL CHECK (duration_days > 0),
  employee_limit integer NOT NULL CHECK (employee_limit > 0),
  branch_limit integer NOT NULL CHECK (branch_limit > 0),
  storage_limit_mb integer NOT NULL CHECK (storage_limit_mb > 0),
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.subscription_plans TO anon, authenticated;
GRANT ALL ON public.subscription_plans TO service_role;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads active plans" ON public.subscription_plans FOR SELECT TO anon, authenticated USING (active OR public.is_super_admin());
CREATE POLICY "Admins create plans" ON public.subscription_plans FOR INSERT TO authenticated WITH CHECK (public.is_super_admin());
CREATE POLICY "Admins update plans" ON public.subscription_plans FOR UPDATE TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY "Admins delete plans" ON public.subscription_plans FOR DELETE TO authenticated USING (public.is_super_admin());
INSERT INTO public.subscription_plans (name, description, price, duration_days, employee_limit, branch_limit, storage_limit_mb, features, sort_order) VALUES
('Starter', 'For new shops and solo operators', 25000, 30, 3, 1, 500, '["POS and receipts","Products and inventory","Customers and suppliers","Daily reports"]', 1),
('Growth', 'For established teams that need fuller control', 65000, 30, 15, 3, 5120, '["Everything in Starter","Double-entry accounting","Advanced reports","Credit and supplier balances"]', 2),
('Business', 'For multi-branch and higher-volume operations', 150000, 30, 60, 10, 20480, '["Everything in Growth","Multi-branch controls","Custom staff permissions","Priority support"]', 3);

CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.subscription_plans(id),
  starts_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'trialing' CHECK (status IN ('trialing','active','expired','suspended')),
  payment_status text NOT NULL DEFAULT 'not_required' CHECK (payment_status IN ('not_required','pending','paid','overdue')),
  grace_days integer NOT NULL DEFAULT 3 CHECK (grace_days >= 0 AND grace_days <= 30),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX one_current_subscription ON public.subscriptions(business_id) WHERE status IN ('trialing','active');
CREATE POLICY "Members read subscriptions" ON public.subscriptions FOR SELECT TO authenticated USING (public.is_business_member(business_id));

CREATE OR REPLACE FUNCTION public.business_has_access(_business_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_business_member(_business_id) AND EXISTS (
    SELECT 1 FROM public.businesses b
    JOIN public.subscriptions s ON s.business_id = b.id
    WHERE b.id = _business_id AND b.status = 'active'
      AND s.status IN ('trialing','active')
      AND s.expires_at + make_interval(days => s.grace_days) > now()
  )
$$;
REVOKE ALL ON FUNCTION public.business_has_access(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.business_has_access(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), split_part(COALESCE(NEW.email, ''), '@', 1)))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.register_business(
  _name text, _business_type text, _currency text, _timezone text, _tax_rate numeric, _plan_id uuid
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _business_id uuid; _slug text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF length(trim(_name)) < 2 OR length(_name) > 120 THEN RAISE EXCEPTION 'Business name must be 2 to 120 characters'; END IF;
  IF _currency !~ '^[A-Z]{3}$' THEN RAISE EXCEPTION 'Invalid currency'; END IF;
  IF _tax_rate < 0 OR _tax_rate > 100 THEN RAISE EXCEPTION 'Invalid tax rate'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.subscription_plans WHERE id = _plan_id AND active) THEN RAISE EXCEPTION 'Plan unavailable'; END IF;
  _slug := lower(regexp_replace(trim(_name), '[^a-zA-Z0-9]+', '-', 'g')) || '-' || substr(gen_random_uuid()::text, 1, 8);
  INSERT INTO public.businesses (owner_id, name, slug, business_type, currency, timezone, tax_rate)
  VALUES (auth.uid(), trim(_name), _slug, _business_type, _currency, _timezone, _tax_rate) RETURNING id INTO _business_id;
  INSERT INTO public.user_roles (user_id, business_id, role) VALUES (auth.uid(), _business_id, 'owner');
  INSERT INTO public.branches (business_id, name, is_main) VALUES (_business_id, 'Main branch', true);
  INSERT INTO public.subscriptions (business_id, plan_id, expires_at, status, payment_status)
  SELECT _business_id, id, now() + interval '14 days', 'trialing', 'not_required' FROM public.subscription_plans WHERE id = _plan_id;
  RETURN _business_id;
END;
$$;
REVOKE ALL ON FUNCTION public.register_business(text,text,text,text,numeric,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_business(text,text,text,text,numeric,uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.provision_super_admin(_email text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth AS $$
DECLARE _user_id uuid;
BEGIN
  SELECT id INTO _user_id FROM auth.users WHERE lower(email) = lower(trim(_email));
  IF _user_id IS NULL THEN RAISE EXCEPTION 'Register this email before provisioning Super Admin'; END IF;
  INSERT INTO public.user_roles (user_id, business_id, role) VALUES (_user_id, NULL, 'super_admin') ON CONFLICT DO NOTHING;
  RETURN _user_id;
END;
$$;
REVOKE ALL ON FUNCTION public.provision_super_admin(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.provision_super_admin(text) TO service_role;

CREATE INDEX idx_user_roles_business ON public.user_roles(business_id, user_id);
CREATE INDEX idx_subscriptions_business ON public.subscriptions(business_id, expires_at);
CREATE INDEX idx_branch_memberships_user ON public.branch_memberships(user_id, business_id);
