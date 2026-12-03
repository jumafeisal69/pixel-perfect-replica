DO $$ DECLARE uid uuid;bid uuid;plan uuid;pid uuid;branch uuid;product uuid;expiry timestamptz;blocked boolean;passed integer:=0; BEGIN
 IF has_function_privilege('anon','public.create_sale(uuid,uuid,uuid,text,numeric,numeric,jsonb)','EXECUTE') THEN RAISE EXCEPTION 'Anonymous sale execution must be denied';END IF;passed:=passed+1;
 IF has_function_privilege('authenticated','public.post_journal(uuid,uuid,text,uuid,text,jsonb)','EXECUTE') THEN RAISE EXCEPTION 'Direct journal helper must be private';END IF;passed:=passed+1;
 IF has_function_privilege('authenticated','public.provision_super_admin(text)','EXECUTE') THEN RAISE EXCEPTION 'Administrator provisioning must be private';END IF;passed:=passed+1;
 SELECT user_id INTO uid FROM public.user_roles WHERE role='super_admin' AND business_id IS NULL LIMIT 1;
 SELECT id INTO plan FROM public.subscription_plans WHERE active ORDER BY sort_order LIMIT 1;
 IF uid IS NULL THEN RAISE EXCEPTION 'Provisioned administrator required for renewal verification';END IF;
 BEGIN
 PERFORM set_config('request.jwt.claim.sub',uid::text,true);
 bid:=public.register_business('Rollback Renewal Verification','Retail','TZS','Africa/Dar_es_Salaam',0,plan);
 SELECT id INTO branch FROM public.branches WHERE business_id=bid;
 INSERT INTO public.products(business_id,name,kind,selling_price) VALUES(bid,'Rollback renewal service','service',1000) RETURNING id INTO product;
 UPDATE public.subscriptions SET status='expired',expires_at=now()-interval '10 days' WHERE business_id=bid;
 INSERT INTO public.payment_submissions(business_id,plan_id,amount,reference,payment_method,submitted_by) SELECT bid,id,price,'ROLLBACK-ONLY-VERIFIED','bank',uid FROM public.subscription_plans WHERE id=plan RETURNING id INTO pid;
 IF public.business_has_access(bid) THEN RAISE EXCEPTION 'Submission must not activate subscription';END IF;passed:=passed+1;
 PERFORM public.review_subscription_payment(pid,true,'Rollback-only provider verification');
 IF NOT public.business_has_access(bid) THEN RAISE EXCEPTION 'Verified payment did not restore access';END IF;passed:=passed+1;
 IF (SELECT status FROM public.payment_submissions WHERE id=pid)<>'approved' THEN RAISE EXCEPTION 'Approval not recorded';END IF;passed:=passed+1;
 IF NOT EXISTS(SELECT 1 FROM public.products WHERE id=product) THEN RAISE EXCEPTION 'Data not preserved';END IF;passed:=passed+1;
 SELECT expires_at INTO expiry FROM public.subscriptions WHERE business_id=bid AND status='active';
 PERFORM public.extend_subscription(bid,5);
 IF (SELECT expires_at FROM public.subscriptions WHERE business_id=bid AND status='active')<>expiry+interval '5 days' THEN RAISE EXCEPTION 'Extension incorrect';END IF;passed:=passed+1;
 blocked:=false;BEGIN PERFORM public.review_subscription_payment(pid,true,'Duplicate approval');EXCEPTION WHEN OTHERS THEN blocked:=true;END;
 IF NOT blocked THEN RAISE EXCEPTION 'Duplicate approval accepted';END IF;passed:=passed+1;
 RAISE EXCEPTION USING ERRCODE='P9999',MESSAGE='rollback renewal checks';
 EXCEPTION WHEN SQLSTATE 'P9999' THEN NULL;END;
 IF passed<>9 THEN RAISE EXCEPTION 'Expected nine checks, passed %',passed;END IF;
 RAISE NOTICE 'Nine renewal and privilege checks passed; test data rolled back';END $$;
