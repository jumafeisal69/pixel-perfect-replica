CREATE OR REPLACE FUNCTION public.validate_operational_input() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE j jsonb:=to_jsonb(NEW); key text; val text;bid uuid;branch uuid;
BEGIN
 bid:=(j->>'business_id')::uuid;branch:=(j->>'branch_id')::uuid;
 FOREACH key IN ARRAY ARRAY['name','subject','title'] LOOP val:=j->>key; IF val IS NOT NULL AND (length(trim(val))<2 OR length(val)>200) THEN RAISE EXCEPTION 'Name or title must be 2 to 200 characters';END IF;END LOOP;
 FOREACH key IN ARRAY ARRAY['notes','description','message','memo','review_note'] LOOP val:=j->>key;IF val IS NOT NULL AND length(val)>4000 THEN RAISE EXCEPTION 'Text exceeds maximum length';END IF;END LOOP;
 val:=j->>'email';IF val IS NOT NULL AND val<>'' AND (length(val)>255 OR val!~'^[^\s@]+@[^\s@]+\.[^\s@]+$') THEN RAISE EXCEPTION 'Invalid email';END IF;
 IF TG_TABLE_NAME='payment_submissions' AND TG_OP='INSERT' AND (j->>'status'<>'pending' OR j->>'reviewed_by' IS NOT NULL OR j->>'reviewed_at' IS NOT NULL) THEN RAISE EXCEPTION 'New payment submissions must await review';END IF;
 IF TG_TABLE_NAME IN ('sales','purchase_orders','expenses','stock_movements') AND TG_OP='INSERT' AND auth.uid() IS NOT NULL THEN
  IF NOT public.business_has_access(bid) THEN RAISE EXCEPTION 'Subscription inactive';END IF;
  IF branch IS NOT NULL AND NOT public.can_read_branch(bid,branch) THEN RAISE EXCEPTION 'Branch access required';END IF;
 END IF;
 IF TG_TABLE_NAME='branch_memberships' AND NOT EXISTS(SELECT 1 FROM public.user_roles WHERE business_id=bid AND user_id=(j->>'user_id')::uuid) THEN RAISE EXCEPTION 'Assign a business role before branch access';END IF;
 IF TG_TABLE_NAME='contact_messages' AND TG_OP='INSERT' AND (SELECT count(*) FROM public.contact_messages WHERE lower(email)=lower(j->>'email') AND created_at>now()-interval '15 minutes')>=3 THEN RAISE EXCEPTION 'Please wait before sending another message';END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.validate_operational_input() FROM PUBLIC,anon,authenticated;GRANT EXECUTE ON FUNCTION public.validate_operational_input() TO service_role;
