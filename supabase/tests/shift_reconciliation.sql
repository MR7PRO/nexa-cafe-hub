-- Read-only regression: fixtures are CTEs, never persisted; assertions fail with division by zero.
WITH fixtures(name, opening, cash, card, refunds, voids, expenses, expected) AS (
  VALUES ('cash_card_mixed',100::numeric,200::numeric,90::numeric,0::numeric,0::numeric,40::numeric,260::numeric),
    ('cash_refund',100,200,90,30,0,40,230),
    ('full_cancel_returns_all_cash',100,200,90,0,200,40,60),
    ('earlier_shift_refund',100,0,0,30,0,0,70),
    ('card_only',100,0,90,0,0,0,100)
), results AS (
  SELECT name, public.shift_expected_cash(opening, jsonb_build_object(
    'cash_sales_ils',cash,'card_sales_ils',card,'cash_refunds_ils',refunds,
    'cash_voids_ils',voids,'expenses_ils',expenses)) AS actual, expected FROM fixtures
)
SELECT name, actual, expected, 1 / CASE WHEN actual = expected THEN 1 ELSE 0 END AS passed FROM results;