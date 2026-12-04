CREATE OR REPLACE FUNCTION public.validate_shift_open()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
 IF NEW.tenant_id IS NULL THEN RAISE EXCEPTION 'لا يوجد مقهى مرتبط بالحساب'; END IF;
 IF NEW.opening_cash_ils IS NULL OR NEW.opening_cash_ils < 0 OR NEW.opening_cash_ils::text IN ('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'مبلغ البداية غير صالح'; END IF;
 IF NEW.close_time IS NOT NULL OR NEW.closing_cash_ils IS NOT NULL OR NEW.expected_cash_ils IS NOT NULL OR NEW.difference_ils IS NOT NULL THEN RAISE EXCEPTION 'يجب فتح الوردية قبل إغلاقها'; END IF;
 NEW.open_time := now();
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.validate_shift_open() FROM public, anon, authenticated;
CREATE TRIGGER validate_shift_open BEFORE INSERT ON public.shifts FOR EACH ROW EXECUTE FUNCTION public.validate_shift_open();
CREATE OR REPLACE FUNCTION public.compute_shift_close()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE b jsonb;
BEGIN
 IF OLD.close_time IS NOT NULL THEN RAISE EXCEPTION 'لا يمكن تعديل وردية مغلقة'; END IF;
 NEW.open_time := OLD.open_time; NEW.opening_cash_ils := OLD.opening_cash_ils;
 NEW.employee_id := OLD.employee_id; NEW.tenant_id := OLD.tenant_id;
 IF NEW.close_time IS NULL THEN
   NEW.closing_cash_ils := NULL; NEW.expected_cash_ils := NULL; NEW.difference_ils := NULL;
   RETURN NEW;
 END IF;
 IF NEW.closing_cash_ils IS NULL OR NEW.closing_cash_ils < 0 OR NEW.closing_cash_ils::text IN ('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'مبلغ الإغلاق غير صالح'; END IF;
 NEW.close_time := now();
 b := public.shift_cash_breakdown(OLD.tenant_id, OLD.open_time, NEW.close_time);
 NEW.expected_cash_ils := public.shift_expected_cash(OLD.opening_cash_ils,b);
 NEW.difference_ils := NEW.closing_cash_ils - NEW.expected_cash_ils;
 RETURN NEW;
END $$;