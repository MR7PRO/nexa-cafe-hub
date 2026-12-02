-- Run alone. The final PASS exception rolls back ALL fixtures and staff changes.
-- No production booking, session, customer, or balance is retained or modified.
DO $$
DECLARE
 u uuid; ta uuid; tb uuid; da uuid; da2 uuid; db uuid; plan uuid;
 ca uuid; ca2 uuid; cb uuid; pkg uuid; bal uuid; sale jsonb;
 booking uuid; next_booking uuid; maintenance_booking uuid; sid uuid; blocked boolean; n integer;
BEGIN
 u := (SELECT id FROM public.profiles ORDER BY created_at LIMIT 1);
 IF u IS NULL THEN RAISE EXCEPTION 'FAIL staff fixture missing'; END IF;
 INSERT INTO public.tenants(name) VALUES ('ROLLBACK ONLY reservations A') RETURNING id INTO ta;
 INSERT INTO public.tenants(name) VALUES ('ROLLBACK ONLY reservations B') RETURNING id INTO tb;
 UPDATE public.profiles SET tenant_id=ta WHERE id=u;
 DELETE FROM public.user_roles WHERE user_id=u;
 INSERT INTO public.user_roles(user_id,role) VALUES (u,'super_admin');
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated')::text,true);
 INSERT INTO public.rate_plans(name,price_per_hour_ils,tenant_id) VALUES ('test rate',20,ta) RETURNING id INTO plan;
 INSERT INTO public.devices(name,type,tenant_id,default_rate_plan_id) VALUES ('test A','pc',ta,plan) RETURNING id INTO da;
 INSERT INTO public.devices(name,type,tenant_id,default_rate_plan_id) VALUES ('test A2','pc',ta,plan) RETURNING id INTO da2;
 INSERT INTO public.devices(name,type,tenant_id) VALUES ('test B','pc',tb) RETURNING id INTO db;
 INSERT INTO public.customers(name,tenant_id) VALUES ('test A',ta) RETURNING id INTO ca;
 INSERT INTO public.customers(name,tenant_id) VALUES ('test A2',ta) RETURNING id INTO ca2;
 INSERT INTO public.customers(name,tenant_id) VALUES ('test B',tb) RETURNING id INTO cb;
 INSERT INTO public.reservations(device_id,customer_id,customer_name,reserved_date,start_time,end_time,status,tenant_id)
 VALUES (db,cb,'test B','2035-01-02','14:00','15:00','confirmed',tb) RETURNING id INTO next_booking;
 -- Now exercise the same permissions as a real cashier, including RLS.
 UPDATE public.user_roles SET role='cashier' WHERE user_id=u;
 EXECUTE 'SET LOCAL ROLE authenticated';
 INSERT INTO public.reservations(device_id,customer_id,customer_name,reserved_date,start_time,end_time,status)
 VALUES (da,ca,'test A','2035-01-02','14:00','15:00','pending') RETURNING id INTO booking;
 IF (SELECT tenant_id FROM public.reservations WHERE id=booking) <> ta THEN RAISE EXCEPTION 'FAIL server tenant'; END IF;
 UPDATE public.reservations SET status='confirmed' WHERE id=booking;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION 'FAIL cashier confirmation'; END IF;
 blocked:=false;
 BEGIN INSERT INTO public.reservations(device_id,customer_name,reserved_date,start_time,end_time,status)
 VALUES (da,'overlap','2035-01-02','14:30','15:30','confirmed'); EXCEPTION WHEN OTHERS THEN blocked:=true; END;
 IF NOT blocked THEN RAISE EXCEPTION 'FAIL overlap allowed'; END IF;
 INSERT INTO public.reservations(device_id,customer_name,reserved_date,start_time,end_time,status)
 VALUES (da,'adjacent','2035-01-02','15:00','16:00','confirmed') RETURNING id INTO maintenance_booking;
 UPDATE public.reservations SET status='cancelled' WHERE id=maintenance_booking;
 blocked:=false;
 BEGIN UPDATE public.reservations SET status='confirmed' WHERE id=maintenance_booking; EXCEPTION WHEN OTHERS THEN blocked:=true; END;
 IF NOT blocked THEN RAISE EXCEPTION 'FAIL cancelled reuse'; END IF;
 blocked:=false;
 BEGIN UPDATE public.reservations SET status='completed' WHERE id=booking; EXCEPTION WHEN OTHERS THEN blocked:=true; END;
 IF NOT blocked THEN RAISE EXCEPTION 'FAIL fake fulfillment'; END IF;
 IF EXISTS(SELECT 1 FROM public.reservations WHERE id=next_booking) THEN RAISE EXCEPTION 'FAIL other tenant visible'; END IF;
 UPDATE public.reservations SET status='cancelled' WHERE id=next_booking;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>0 THEN RAISE EXCEPTION 'FAIL other tenant writable'; END IF;
 blocked:=false;
 BEGIN INSERT INTO public.reservations(device_id,customer_name,reserved_date,start_time,end_time,status)
 VALUES (db,'wrong device','2035-01-03','14:00','15:00','confirmed'); EXCEPTION WHEN OTHERS THEN blocked:=true; END;
 IF NOT blocked THEN RAISE EXCEPTION 'FAIL foreign device linked'; END IF;
 blocked:=false;
 BEGIN INSERT INTO public.reservations(device_id,customer_id,customer_name,reserved_date,start_time,end_time,status)
 VALUES (da,cb,'wrong customer','2035-01-03','14:00','15:00','confirmed'); EXCEPTION WHEN OTHERS THEN blocked:=true; END;
 IF NOT blocked THEN RAISE EXCEPTION 'FAIL foreign customer linked'; END IF;
 blocked:=false;
 BEGIN PERFORM public.start_session(da2,plan,'timer',60,1,NULL,NULL,ca,booking); EXCEPTION WHEN OTHERS THEN blocked:=true; END;
 IF NOT blocked THEN RAISE EXCEPTION 'FAIL wrong booked device'; END IF;
 blocked:=false;
 BEGIN PERFORM public.start_session(da,plan,'timer',60,1,NULL,NULL,ca2,booking); EXCEPTION WHEN OTHERS THEN blocked:=true; END;
 IF NOT blocked THEN RAISE EXCEPTION 'FAIL wrong booked customer'; END IF;
 blocked:=false;
 BEGIN PERFORM public.start_session(da,plan,'timer',60,1,NULL,NULL,NULL,next_booking); EXCEPTION WHEN OTHERS THEN blocked:=true; END;
 IF NOT blocked THEN RAISE EXCEPTION 'FAIL foreign booking fulfillment'; END IF;
 IF (SELECT status FROM public.reservations WHERE id=booking)<>'confirmed' OR EXISTS(SELECT 1 FROM public.sessions WHERE tenant_id=ta) THEN RAISE EXCEPTION 'FAIL failed start mutated booking'; END IF;
 sid := public.start_session(da,plan,'timer',60,1,NULL,NULL,NULL,booking);
 IF NOT EXISTS(SELECT 1 FROM public.sessions WHERE id=sid AND reservation_id=booking AND customer_id=ca AND device_id=da AND timer_minutes=60 AND tenant_id=ta) THEN RAISE EXCEPTION 'FAIL session prefill linkage'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.reservations WHERE id=booking AND status='completed' AND session_id=sid AND fulfilled_at IS NOT NULL) THEN RAISE EXCEPTION 'FAIL atomic completion'; END IF;
 blocked:=false;
 BEGIN PERFORM public.start_session(da,plan,'timer',60,1,NULL,NULL,NULL,booking); EXCEPTION WHEN OTHERS THEN blocked:=true; END;
 IF NOT blocked OR (SELECT count(*) FROM public.sessions WHERE reservation_id=booking)<>1 THEN RAISE EXCEPTION 'FAIL duplicate fulfillment'; END IF;
 blocked:=false;
 BEGIN UPDATE public.reservations SET status='cancelled' WHERE id=booking; EXCEPTION WHEN OTHERS THEN blocked:=true; END;
 IF NOT blocked THEN RAISE EXCEPTION 'FAIL completed history mutable'; END IF;
 -- Maintenance fails AFTER prepaid deduction: the entire transaction must undo it.
 EXECUTE 'RESET ROLE';
 INSERT INTO public.loyalty_packages(name,hours_included,bonus_hours,price_ils) VALUES ('test package',2,0,50) RETURNING id INTO pkg;
 EXECUTE 'SET LOCAL ROLE authenticated';
 sale:=public.sell_loyalty_package(ca,pkg,'[{"method":"cash","amount":50}]',gen_random_uuid());
 bal:=(sale->>'balance_id')::uuid;
 INSERT INTO public.reservations(device_id,customer_id,customer_name,reserved_date,start_time,end_time,status)
 VALUES (da2,ca,'maintenance test','2035-01-02','14:00','15:00','confirmed') RETURNING id INTO maintenance_booking;
 PERFORM public.report_device_issue(da2,'hardware','rollback test');
 blocked:=false;
 BEGIN PERFORM public.start_session(da2,plan,'timer',60,1,bal,60,ca,maintenance_booking); EXCEPTION WHEN OTHERS THEN blocked:=true; END;
 IF NOT blocked THEN RAISE EXCEPTION 'FAIL maintenance allowed'; END IF;
 IF (SELECT remaining_minutes FROM public.customer_balances WHERE id=bal)<>120 THEN RAISE EXCEPTION 'FAIL balance not rolled back'; END IF;
 IF EXISTS(SELECT 1 FROM public.customer_balance_movements WHERE balance_id=bal AND movement_type='session_use') THEN RAISE EXCEPTION 'FAIL ledger not rolled back'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.reservations WHERE id=maintenance_booking AND status='confirmed' AND session_id IS NULL AND fulfilled_at IS NULL) THEN RAISE EXCEPTION 'FAIL maintenance marked fulfilled'; END IF;
 IF EXISTS(SELECT 1 FROM public.sessions WHERE device_id=da2) THEN RAISE EXCEPTION 'FAIL failed session persisted'; END IF;
 EXECUTE 'RESET ROLE';
 IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.reservations'::regclass AND conname='reservations_no_active_overlap' AND contype='x') THEN RAISE EXCEPTION 'FAIL concurrency exclusion missing'; END IF;
 RAISE EXCEPTION 'PASS reservation_integrity: overlap, adjacent slots, cashier transitions, tenant RLS, foreign links, atomic fulfillment, duplicate prevention, terminal history, maintenance/balance rollback';
END $$;
