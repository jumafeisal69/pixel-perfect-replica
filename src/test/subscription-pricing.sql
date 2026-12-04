-- Read-only pricing regression: division by zero fails if Starter is absent,
-- duplicated or no longer priced at the requested TZS 10,000 monthly.
SELECT 1 / CASE WHEN count(*) = 1
  AND bool_and(price = 10000 AND currency = 'TZS')
  THEN 1 ELSE 0 END AS starter_monthly_price_check
FROM public.subscription_plans
WHERE name = 'Starter';