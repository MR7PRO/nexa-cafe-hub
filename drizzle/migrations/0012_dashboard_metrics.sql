CREATE OR REPLACE FUNCTION public.get_dashboard_metrics(p_today_start timestamptz)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  _uid uuid := auth.uid();
  _tenant uuid;
  _mgmt boolean;
  _shift record;
  _fin jsonb := NULL;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'غير مصرح'; END IF;
  SELECT tenant_id INTO _tenant FROM profiles WHERE id = _uid;
  IF _tenant IS NULL THEN RAISE EXCEPTION 'لا يوجد مقهى مرتبط بالحساب'; END IF;
  _mgmt := EXISTS (SELECT 1 FROM user_roles WHERE user_id = _uid AND role IN ('admin','manager','super_admin'));

  IF _mgmt THEN
    SELECT jsonb_build_object(
      'today_revenue_ils', (SELECT COALESCE(sum(total_ils),0) FROM tickets WHERE tenant_id=_tenant AND status='paid' AND created_at >= p_today_start AND created_at < p_today_start + interval '1 day'),
      'yesterday_revenue_ils', (SELECT COALESCE(sum(total_ils),0) FROM tickets WHERE tenant_id=_tenant AND status='paid' AND created_at >= p_today_start - interval '1 day' AND created_at < p_today_start),
      'weekly', COALESCE((
        SELECT jsonb_agg(jsonb_build_object('day_offset', d, 'total', tot, 'sessions', ses, 'products', prd) ORDER BY d)
        FROM (
          SELECT floor(extract(epoch FROM (t.created_at - p_today_start)) / 86400)::int AS d,
                 sum(t.total_ils) AS tot,
                 COALESCE(sum((SELECT sum(i.total_ils) FROM ticket_items i WHERE i.ticket_id=t.id AND i.item_type='session')),0) AS ses,
                 COALESCE(sum((SELECT sum(i.total_ils) FROM ticket_items i WHERE i.ticket_id=t.id AND i.item_type<>'session')),0) AS prd
          FROM tickets t
          WHERE t.tenant_id=_tenant AND t.status='paid' AND t.created_at >= p_today_start - interval '6 days' AND t.created_at < p_today_start + interval '1 day'
          GROUP BY 1
        ) w), '[]'::jsonb),
      'top_products', COALESCE((
        SELECT jsonb_agg(x ORDER BY (x->>'revenue')::numeric DESC) FROM (
          SELECT jsonb_build_object('name', i.name, 'quantity', sum(i.qty), 'revenue', sum(i.total_ils)) x
          FROM ticket_items i JOIN tickets t ON t.id=i.ticket_id
          WHERE t.tenant_id=_tenant AND t.status='paid' AND i.item_type='product' AND t.created_at >= p_today_start AND t.created_at < p_today_start + interval '1 day'
          GROUP BY i.name ORDER BY sum(i.total_ils) DESC LIMIT 5) s), '[]'::jsonb)
    ) INTO _fin;
  END IF;

  SELECT id, open_time, opening_cash_ils INTO _shift FROM shifts
   WHERE tenant_id=_tenant AND employee_id=_uid AND close_time IS NULL LIMIT 1;

  RETURN jsonb_build_object(
    'can_view_revenue', _mgmt,
    'financial', _fin,
    'open_tickets', (SELECT count(*) FROM tickets WHERE tenant_id=_tenant AND status='open'),
    'low_stock', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', id, 'name', name, 'stock_qty', stock_qty, 'threshold', COALESCE(low_stock_threshold,5)) ORDER BY stock_qty)
        FROM products WHERE tenant_id=_tenant AND is_active AND stock_qty IS NOT NULL AND stock_qty <= COALESCE(low_stock_threshold,5)), '[]'::jsonb),
    'current_shift', CASE WHEN _shift.id IS NULL THEN NULL ELSE jsonb_build_object('id', _shift.id, 'open_time', _shift.open_time, 'opening_cash_ils', _shift.opening_cash_ils) END
  );
END $$;
REVOKE EXECUTE ON FUNCTION public.get_dashboard_metrics(timestamptz) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_dashboard_metrics(timestamptz) TO authenticated, service_role;