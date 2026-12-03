CREATE UNIQUE INDEX IF NOT EXISTS shifts_one_open_per_employee ON public.shifts(tenant_id, employee_id) WHERE close_time IS NULL;

CREATE OR REPLACE FUNCTION public.shift_cash_breakdown(p_tenant uuid, p_from timestamptz, p_to timestamptz)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  WITH pay AS (
    SELECT p.method, p.amount_ils FROM payments p
    WHERE p.tenant_id IS NOT DISTINCT FROM p_tenant AND p.created_at >= p_from AND p.created_at <= p_to
  ), rev AS (
    SELECT t.id, t.void_type, t.total_ils, COALESCE(t.refund_amount_ils,0) AS refund,
      (SELECT COALESCE(sum(amount_ils),0) FROM payments WHERE ticket_id=t.id AND method='cash') AS cash_paid,
      (SELECT COALESCE(sum(amount_ils),0) FROM payments WHERE ticket_id=t.id) AS all_paid
    FROM tickets t
    WHERE t.tenant_id IS NOT DISTINCT FROM p_tenant AND t.status='void'
      AND t.voided_at >= p_from AND t.voided_at <= p_to
  ), rev_cash AS (
    SELECT void_type, CASE
      WHEN all_paid <= 0 THEN 0
      WHEN void_type = 'refund' THEN ROUND(LEAST(refund, all_paid) * cash_paid / all_paid, 2)
      ELSE cash_paid END AS cash_out
    FROM rev
  ), exp AS (
    SELECT COALESCE(sum(amount_ils),0) AS total, count(*) AS n FROM expenses
    WHERE tenant_id IS NOT DISTINCT FROM p_tenant AND voided_at IS NULL AND created_at >= p_from AND created_at <= p_to
  )
  SELECT jsonb_build_object(
    'cash_sales_ils', (SELECT COALESCE(sum(amount_ils),0) FROM pay WHERE method='cash'),
    'card_sales_ils', (SELECT COALESCE(sum(amount_ils),0) FROM pay WHERE method='card'),
    'unclassified_ils', (SELECT COALESCE(sum(amount_ils),0) FROM pay WHERE method NOT IN ('cash','card')),
    'cash_refunds_ils', (SELECT COALESCE(sum(cash_out),0) FROM rev_cash WHERE void_type='refund'),
    'cash_voids_ils', (SELECT COALESCE(sum(cash_out),0) FROM rev_cash WHERE void_type IS DISTINCT FROM 'refund'),
    'refund_count', (SELECT count(*) FROM rev WHERE void_type='refund'),
    'void_count', (SELECT count(*) FROM rev WHERE void_type IS DISTINCT FROM 'refund'),
    'expenses_ils', (SELECT total FROM exp),
    'expense_count', (SELECT n FROM exp)
  );
$$;
REVOKE EXECUTE ON FUNCTION public.shift_cash_breakdown(uuid,timestamptz,timestamptz) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.shift_expected_cash(p_opening numeric, b jsonb)
RETURNS numeric LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $$
  SELECT p_opening + (b->>'cash_sales_ils')::numeric - (b->>'cash_refunds_ils')::numeric
       - (b->>'cash_voids_ils')::numeric - (b->>'expenses_ils')::numeric;
$$;

CREATE OR REPLACE FUNCTION public.compute_shift_close()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE b jsonb;
BEGIN
  IF OLD.close_time IS NOT NULL THEN RAISE EXCEPTION 'لا يمكن تعديل وردية مغلقة'; END IF;
  IF NEW.close_time IS NULL THEN
    NEW.closing_cash_ils := NULL; NEW.expected_cash_ils := NULL; NEW.difference_ils := NULL;
    NEW.opening_cash_ils := OLD.opening_cash_ils; NEW.open_time := OLD.open_time;
    RETURN NEW;
  END IF;
  IF NEW.closing_cash_ils IS NULL OR NEW.closing_cash_ils < 0 THEN RAISE EXCEPTION 'مبلغ الإغلاق غير صالح'; END IF;
  NEW.open_time := OLD.open_time; NEW.opening_cash_ils := OLD.opening_cash_ils;
  NEW.employee_id := OLD.employee_id; NEW.tenant_id := OLD.tenant_id;
  NEW.close_time := now();
  b := public.shift_cash_breakdown(OLD.tenant_id, OLD.open_time, NEW.close_time);
  NEW.expected_cash_ils := public.shift_expected_cash(OLD.opening_cash_ils, b);
  NEW.difference_ils := NEW.closing_cash_ils - NEW.expected_cash_ils;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.audit_shift_changes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.log_audit_event('shift_opened', 'shift', NEW.id,
      jsonb_build_object('opening_cash_ils', NEW.opening_cash_ils), NEW.tenant_id, auth.uid());
  ELSIF TG_OP = 'UPDATE' AND OLD.close_time IS NULL AND NEW.close_time IS NOT NULL THEN
    PERFORM public.log_audit_event('shift_closed', 'shift', NEW.id,
      jsonb_build_object('closing_cash_ils', NEW.closing_cash_ils, 'expected_cash_ils', NEW.expected_cash_ils,
        'difference_ils', NEW.difference_ils,
        'breakdown', public.shift_cash_breakdown(NEW.tenant_id, NEW.open_time, NEW.close_time)),
      NEW.tenant_id, auth.uid());
  END IF;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.get_shift_reconciliation(p_shift_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _uid uuid := auth.uid(); _tenant uuid; s record; b jsonb; snap jsonb; live numeric; corr jsonb;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'غير مصرح'; END IF;
  SELECT tenant_id INTO _tenant FROM profiles WHERE id = _uid;
  SELECT * INTO s FROM shifts WHERE id = p_shift_id;
  IF s.id IS NULL OR (s.tenant_id IS DISTINCT FROM _tenant AND NOT public.is_super_admin(_uid)) THEN
    RAISE EXCEPTION 'الوردية غير موجودة';
  END IF;
  IF s.employee_id <> _uid AND NOT (public.has_role(_uid,'admin') OR public.has_role(_uid,'manager') OR public.is_super_admin(_uid)) THEN
    RAISE EXCEPTION 'غير مصرح';
  END IF;
  SELECT details_json->'breakdown' INTO snap FROM audit_logs
   WHERE entity='shift' AND entity_id=s.id AND action='shift_closed' ORDER BY created_at DESC LIMIT 1;
  b := COALESCE(snap, public.shift_cash_breakdown(s.tenant_id, s.open_time, COALESCE(s.close_time, now())));
  live := public.shift_expected_cash(s.opening_cash_ils,
            public.shift_cash_breakdown(s.tenant_id, s.open_time, COALESCE(s.close_time, now())));
  SELECT COALESCE(jsonb_agg(jsonb_build_object('amount_ils', a.details_json->'amount_ils', 'reason', a.details_json->>'reason',
           'actor', p.name, 'created_at', a.created_at) ORDER BY a.created_at), '[]'::jsonb)
    INTO corr FROM audit_logs a LEFT JOIN profiles p ON p.id = a.user_id
   WHERE a.entity='shift' AND a.entity_id=s.id AND a.action='shift_correction';
  RETURN b || jsonb_build_object(
    'shift_id', s.id, 'is_closed', s.close_time IS NOT NULL,
    'opening_cash_ils', s.opening_cash_ils,
    'expected_cash_ils', COALESCE(s.expected_cash_ils, live),
    'closing_cash_ils', s.closing_cash_ils, 'difference_ils', s.difference_ils,
    'recomputed_expected_ils', live,
    'matches_records', s.close_time IS NULL OR s.expected_cash_ils = live,
    'corrections', corr);
END $$;
REVOKE EXECUTE ON FUNCTION public.get_shift_reconciliation(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_shift_reconciliation(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.record_shift_correction(p_shift_id uuid, p_amount_ils numeric, p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _uid uuid := auth.uid(); _tenant uuid; s record; _reason text := NULLIF(btrim(COALESCE(p_reason,'')),'');
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'غير مصرح'; END IF;
  IF NOT (public.has_role(_uid,'admin') OR public.has_role(_uid,'manager') OR public.is_super_admin(_uid)) THEN
    RAISE EXCEPTION 'هذه العملية تتطلب صلاحية مدير';
  END IF;
  IF _reason IS NULL THEN RAISE EXCEPTION 'سبب التصحيح مطلوب'; END IF;
  IF p_amount_ils IS NULL OR p_amount_ils = 0 THEN RAISE EXCEPTION 'مبلغ التصحيح غير صالح'; END IF;
  SELECT tenant_id INTO _tenant FROM profiles WHERE id = _uid;
  SELECT * INTO s FROM shifts WHERE id = p_shift_id FOR UPDATE;
  IF s.id IS NULL OR (s.tenant_id IS DISTINCT FROM _tenant AND NOT public.is_super_admin(_uid)) THEN
    RAISE EXCEPTION 'الوردية غير موجودة';
  END IF;
  IF s.close_time IS NULL THEN RAISE EXCEPTION 'لا يمكن تصحيح وردية مفتوحة'; END IF;
  PERFORM public.log_audit_event('shift_correction', 'shift', s.id,
    jsonb_build_object('amount_ils', p_amount_ils, 'reason', _reason, 'difference_ils', s.difference_ils), s.tenant_id, _uid);
END $$;
REVOKE EXECUTE ON FUNCTION public.record_shift_correction(uuid,numeric,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.record_shift_correction(uuid,numeric,text) TO authenticated, service_role;