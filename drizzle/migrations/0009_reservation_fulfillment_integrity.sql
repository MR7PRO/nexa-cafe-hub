CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA public;
ALTER TABLE public.reservations ADD CONSTRAINT reservations_no_active_overlap EXCLUDE USING gist (device_id WITH =, tsrange(reserved_date + start_time, reserved_date + end_time, '[)') WITH &&) WHERE (status IN ('pending','confirmed'));

CREATE OR REPLACE FUNCTION public.validate_reservation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $function$
BEGIN
  IF NEW.end_time <= NEW.start_time THEN RAISE EXCEPTION 'وقت النهاية يجب أن يكون بعد وقت البداية'; END IF;
  IF NEW.tenant_id IS NULL OR NOT EXISTS (SELECT 1 FROM public.devices d WHERE d.id=NEW.device_id AND d.tenant_id=NEW.tenant_id) THEN
    RAISE EXCEPTION 'الجهاز لا ينتمي إلى مقهى الحجز'; END IF;
  IF NEW.customer_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.customers c WHERE c.id=NEW.customer_id AND c.tenant_id=NEW.tenant_id) THEN
    RAISE EXCEPTION 'الزبون لا ينتمي إلى مقهى الحجز'; END IF;
  IF TG_OP='UPDATE' THEN
    IF NEW.tenant_id IS DISTINCT FROM OLD.tenant_id THEN RAISE EXCEPTION 'لا يمكن تغيير مقهى الحجز'; END IF;
    IF (OLD.status IN ('cancelled','completed') OR OLD.session_id IS NOT NULL) AND
       ROW(NEW.device_id,NEW.customer_id,NEW.customer_name,NEW.customer_phone,NEW.reserved_date,NEW.start_time,NEW.end_time,NEW.notes,NEW.status,NEW.session_id,NEW.fulfilled_at)
       IS DISTINCT FROM ROW(OLD.device_id,OLD.customer_id,OLD.customer_name,OLD.customer_phone,OLD.reserved_date,OLD.start_time,OLD.end_time,OLD.notes,OLD.status,OLD.session_id,OLD.fulfilled_at) THEN
      RAISE EXCEPTION 'الحجز المغلق لا يمكن تغييره'; END IF;
  END IF;
  IF NEW.session_id IS NOT NULL THEN
    IF NEW.status <> 'completed' OR NEW.fulfilled_at IS NULL OR NOT EXISTS (
      SELECT 1 FROM public.sessions s WHERE s.id=NEW.session_id AND s.reservation_id=NEW.id
        AND s.device_id=NEW.device_id AND s.tenant_id=NEW.tenant_id AND s.customer_id IS NOT DISTINCT FROM NEW.customer_id
    ) THEN RAISE EXCEPTION 'يجب إكمال الحجز من جلسة مطابقة'; END IF;
  ELSIF NEW.fulfilled_at IS NOT NULL OR (NEW.status='completed' AND (TG_OP='INSERT' OR OLD.status IS DISTINCT FROM 'completed')) THEN
    RAISE EXCEPTION 'يجب بدء جلسة لإكمال الحجز';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext(NEW.device_id::text || NEW.reserved_date::text));
  IF NEW.status IN ('pending','confirmed') AND EXISTS (
    SELECT 1 FROM public.reservations r WHERE r.device_id=NEW.device_id AND r.reserved_date=NEW.reserved_date
      AND r.tenant_id=NEW.tenant_id AND r.id<>NEW.id AND r.status IN ('pending','confirmed')
      AND NEW.start_time<r.end_time AND NEW.end_time>r.start_time
  ) THEN RAISE EXCEPTION 'يتعارض هذا الحجز مع حجز آخر على نفس الجهاز في نفس الوقت'; END IF;
  RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public.validate_reservation() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.start_session(p_device_id uuid, p_rate_plan_id uuid, p_session_mode text DEFAULT 'meter', p_timer_minutes integer DEFAULT NULL, p_controller_count integer DEFAULT 1, p_customer_balance_id uuid DEFAULT NULL, p_deduct_minutes integer DEFAULT NULL, p_customer_id uuid DEFAULT NULL, p_reservation_id uuid DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $function$
DECLARE
  _uid uuid := auth.uid(); _tenant uuid; _device_tenant uuid; _device_active boolean; _plan record;
  _remaining integer; _bal_tenant uuid; _bal_customer uuid; _mode text; _controllers integer; _timer integer;
  _prepaid boolean := false; _session_id uuid; _res record; _customer uuid := p_customer_id;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'غير مصرح'; END IF;
  SELECT tenant_id INTO _tenant FROM public.profiles WHERE id = _uid;
  IF _tenant IS NULL THEN RAISE EXCEPTION 'لا يوجد مقهى مرتبط بالحساب'; END IF;
  SELECT tenant_id, is_active INTO _device_tenant, _device_active FROM public.devices WHERE id = p_device_id FOR UPDATE;
  IF _device_tenant IS NULL OR _device_tenant <> _tenant THEN RAISE EXCEPTION 'الجهاز غير موجود'; END IF;
  IF NOT _device_active THEN RAISE EXCEPTION 'الجهاز غير مفعّل'; END IF;
  IF EXISTS (SELECT 1 FROM public.sessions WHERE device_id = p_device_id AND status IN ('running','paused')) THEN RAISE EXCEPTION 'يوجد جلسة نشطة على هذا الجهاز'; END IF;
  SELECT * INTO _plan FROM public.rate_plans WHERE id = p_rate_plan_id AND is_active;
  IF _plan.id IS NULL OR _plan.tenant_id <> _tenant THEN RAISE EXCEPTION 'خطة التسعير غير صحيحة'; END IF;
  IF _customer IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.customers WHERE id = _customer AND tenant_id = _tenant) THEN RAISE EXCEPTION 'الزبون غير موجود'; END IF;
  IF p_reservation_id IS NOT NULL THEN
    SELECT * INTO _res FROM public.reservations WHERE id = p_reservation_id FOR UPDATE;
    IF _res.id IS NULL OR _res.tenant_id <> _tenant THEN RAISE EXCEPTION 'الحجز غير موجود'; END IF;
    IF _res.status NOT IN ('pending','confirmed') OR _res.session_id IS NOT NULL THEN RAISE EXCEPTION 'الحجز ملغي أو مستخدم مسبقاً'; END IF;
    IF _res.device_id <> p_device_id THEN RAISE EXCEPTION 'الجهاز لا يطابق جهاز الحجز'; END IF;
    IF _res.customer_id IS NOT NULL AND _customer IS NOT NULL AND _res.customer_id<>_customer THEN RAISE EXCEPTION 'الزبون لا يطابق زبون الحجز'; END IF;
    _customer := COALESCE(_res.customer_id, _customer);
  END IF;
  _mode := CASE WHEN p_session_mode = 'timer' THEN 'timer' ELSE 'meter' END;
  _controllers := LEAST(GREATEST(COALESCE(p_controller_count, 1), 1), 4);
  _timer := CASE WHEN _mode = 'timer' THEN GREATEST(COALESCE(p_timer_minutes, 0), 1) ELSE NULL END;
  IF p_customer_balance_id IS NOT NULL THEN
    IF COALESCE(p_deduct_minutes, 0) <= 0 THEN RAISE EXCEPTION 'عدد الدقائق غير صحيح'; END IF;
    SELECT tenant_id, remaining_minutes, customer_id INTO _bal_tenant, _remaining, _bal_customer FROM public.customer_balances WHERE id = p_customer_balance_id FOR UPDATE;
    IF _bal_tenant IS NULL OR _bal_tenant <> _tenant THEN RAISE EXCEPTION 'رصيد الزبون غير موجود'; END IF;
    IF _customer IS NOT NULL AND _customer<>_bal_customer THEN RAISE EXCEPTION 'الرصيد لا يخص زبون الجلسة'; END IF;
    IF _remaining < p_deduct_minutes THEN RAISE EXCEPTION 'الرصيد غير كافٍ'; END IF;
    UPDATE public.customer_balances SET remaining_minutes = remaining_minutes - p_deduct_minutes WHERE id = p_customer_balance_id;
    _mode := 'timer'; _timer := p_deduct_minutes; _prepaid := true;
    _customer := COALESCE(_customer, _bal_customer);
  END IF;
  INSERT INTO public.sessions (device_id, rate_plan_id, tenant_id, created_by, session_mode, timer_minutes, controller_count, status, start_time,
    rate_price_per_hour_snapshot, rate_rounding_minutes_snapshot, rate_min_charge_snapshot, paid_from_balance, payment_status, customer_id, reservation_id)
  VALUES (p_device_id, p_rate_plan_id, _tenant, _uid, _mode, _timer, _controllers, 'running', now(),
    _plan.price_per_hour_ils, COALESCE(_plan.rounding_minutes, 1), COALESCE(_plan.min_charge_ils, 0), _prepaid, CASE WHEN _prepaid THEN 'prepaid' ELSE 'unpaid' END, _customer, p_reservation_id)
  RETURNING id INTO _session_id;
  IF _prepaid THEN
    INSERT INTO public.customer_balance_movements (tenant_id, customer_id, balance_id, change_minutes, balance_before, balance_after, movement_type, reference_type, reference_id, performed_by)
    VALUES (_tenant, _bal_customer, p_customer_balance_id, -p_deduct_minutes, _remaining, _remaining - p_deduct_minutes, 'session_use', 'session', _session_id, _uid);
  END IF;
  IF p_reservation_id IS NOT NULL THEN
    UPDATE public.reservations SET status = 'completed', fulfilled_at = now(), session_id = _session_id, customer_id = _customer WHERE id = p_reservation_id;
  END IF;
  RETURN _session_id;
END $function$;
REVOKE ALL ON FUNCTION public.start_session(uuid,uuid,text,integer,integer,uuid,integer,uuid,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_session(uuid,uuid,text,integer,integer,uuid,integer,uuid,uuid) TO authenticated, service_role;