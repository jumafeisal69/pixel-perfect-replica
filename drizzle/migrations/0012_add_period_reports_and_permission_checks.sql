CREATE OR REPLACE FUNCTION public.period_reports(_business_id uuid,_from date,_to date) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb; BEGIN
 IF NOT public.has_business_role(_business_id,ARRAY['owner','manager','accountant']::public.app_role[]) THEN RAISE EXCEPTION 'Reporting permission required';END IF;
 IF _to<_from OR _to-_from>3660 THEN RAISE EXCEPTION 'Invalid reporting period';END IF;
 SELECT jsonb_build_object('sales',coalesce((SELECT jsonb_agg(row_to_json(t)) FROM(SELECT (sold_at AT TIME ZONE b.timezone)::date AS date,count(*) AS transactions,sum(total) AS amount FROM public.sales s JOIN public.businesses b ON b.id=s.business_id WHERE s.business_id=_business_id AND (s.sold_at AT TIME ZONE b.timezone)::date BETWEEN _from AND _to GROUP BY 1 ORDER BY 1)t),'[]'),
 'expenses',coalesce((SELECT jsonb_agg(row_to_json(t)) FROM(SELECT category,sum(amount) AS amount FROM public.expenses WHERE business_id=_business_id AND expense_date BETWEEN _from AND _to GROUP BY category)t),'[]'),
 'branches',coalesce((SELECT jsonb_agg(row_to_json(t)) FROM(SELECT br.name,count(s.id) AS transactions,coalesce(sum(s.total),0) AS amount FROM public.branches br LEFT JOIN public.sales s ON s.branch_id=br.id AND s.sold_at::date BETWEEN _from AND _to WHERE br.business_id=_business_id GROUP BY br.id)t),'[]'),
 'employees',coalesce((SELECT jsonb_agg(row_to_json(t)) FROM(SELECT p.full_name AS name,count(*) AS transactions,sum(s.total) AS amount FROM public.sales s JOIN public.profiles p ON p.id=s.sold_by WHERE s.business_id=_business_id AND s.sold_at::date BETWEEN _from AND _to GROUP BY p.id)t),'[]'),
 'inventory_value',coalesce((SELECT sum(st.quantity*p.purchase_price) FROM public.product_stock st JOIN public.products p ON p.id=st.product_id WHERE st.business_id=_business_id),0)) INTO result;
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.period_reports(uuid,date,date) FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION public.period_reports(uuid,date,date) TO authenticated,service_role;
