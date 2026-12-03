CREATE OR REPLACE FUNCTION public.extend_subscription(_business_id uuid,_days integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE sid uuid; BEGIN
 IF NOT public.is_super_admin() OR _days=0 OR abs(_days)>3660 THEN RAISE EXCEPTION 'Invalid extension';END IF;
 SELECT id INTO sid FROM public.subscriptions WHERE business_id=_business_id ORDER BY (status IN ('active','trialing')) DESC,created_at DESC,expires_at DESC LIMIT 1 FOR UPDATE;
 IF sid IS NULL THEN RAISE EXCEPTION 'Subscription not found';END IF;
 UPDATE public.subscriptions SET expires_at=greatest(expires_at,now())+make_interval(days=>_days),status='active',updated_at=now() WHERE id=sid;
 INSERT INTO public.audit_logs(business_id,user_id,action,entity,entity_id,details) VALUES(_business_id,auth.uid(),'extended','subscription',sid,jsonb_build_object('days',_days));END; $$;
REVOKE ALL ON FUNCTION public.extend_subscription(uuid,integer) FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION public.extend_subscription(uuid,integer) TO authenticated,service_role;
