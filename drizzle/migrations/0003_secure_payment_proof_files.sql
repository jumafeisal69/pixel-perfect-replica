CREATE POLICY "Owners upload payment proofs" ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id='payment-proofs' AND EXISTS (
    SELECT 1 FROM public.businesses b
    WHERE b.id::text=(storage.foldername(name))[1]
      AND public.has_business_role(b.id,ARRAY['owner']::public.app_role[])
  )
);
CREATE POLICY "Members read payment proofs" ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id='payment-proofs' AND (public.is_super_admin() OR EXISTS (
    SELECT 1 FROM public.businesses b
    WHERE b.id::text=(storage.foldername(name))[1] AND public.is_business_member(b.id)
  ))
);
CREATE POLICY "Owners replace payment proofs" ON storage.objects FOR UPDATE TO authenticated USING (
  bucket_id='payment-proofs' AND EXISTS (
    SELECT 1 FROM public.businesses b WHERE b.id::text=(storage.foldername(name))[1]
      AND public.has_business_role(b.id,ARRAY['owner']::public.app_role[])
  )
);
CREATE POLICY "Owners remove payment proofs" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id='payment-proofs' AND EXISTS (
    SELECT 1 FROM public.businesses b WHERE b.id::text=(storage.foldername(name))[1]
      AND public.has_business_role(b.id,ARRAY['owner']::public.app_role[])
  )
);
