import { useEffect, useState } from 'react';
import { CustomerPicker } from '@/components/customers/CustomerPicker';
import type { CustomerSummary } from '@/hooks/useCustomers';
import { format, addDays, isSameDay } from 'date-fns';
import { ar } from 'date-fns/locale';
import { CalendarDays, Plus, Phone, User, Clock, Monitor, Gamepad2, X, Check, Play, ChevronRight, ChevronLeft } from 'lucide-react';
import { t } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useReservationsQuery, useReservationMutations, useReservationRealtime, type Reservation } from '@/hooks/useReservations';
import { useDevicesQuery, useActiveSessionsQuery, useRatePlansQuery, useSessionRealtime } from '@/hooks/useSessions';
import { useSessionWorkflow } from '@/hooks/useSessionWorkflow';
import { useOpenMaintenanceQuery } from '@/hooks/useMaintenance';
import { canStartFromReservation, reservationMinutes, getReservationPhase, RESERVATION_PHASE_LABELS, RESERVATION_PHASE_CLASSES } from '@/lib/reservations';
import { cn } from '@/lib/utils';

const statusLabels: Record<string, string> = {
  pending: 'قيد الانتظار',
  confirmed: 'مؤكد',
  cancelled: 'ملغي',
  completed: 'مكتمل',
};

export default function Reservations() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [dialogOpen, setDialogOpen] = useState(false);
  
  // Form state
  const [formDeviceId, setFormDeviceId] = useState('');
  const [formCustomer, setFormCustomer] = useState<CustomerSummary | null>(null);
  const [formCustomerName, setFormCustomerName] = useState('');
  const [formCustomerPhone, setFormCustomerPhone] = useState('');
  const [formStartTime, setFormStartTime] = useState('14:00');
  const [formEndTime, setFormEndTime] = useState('16:00');
  const [formNotes, setFormNotes] = useState('');
  const [cancelReservation, setCancelReservation] = useState<Reservation | null>(null);
  const [now, setNow] = useState(new Date());
  const { toast } = useToast();
  const dateStr = format(selectedDate, 'yyyy-MM-dd');
  const { data: devices = [], isLoading: devicesLoading, error: devicesError } = useDevicesQuery();
  const { data: reservations = [], isLoading: bookingsLoading, error: bookingsError } = useReservationsQuery(dateStr);
  const { data: sessions = {}, isLoading: sessionsLoading, error: sessionsError } = useActiveSessionsQuery();
  const { data: ratePlans = [], isLoading: plansLoading, error: plansError } = useRatePlansQuery();
  const { data: maintenance = {}, isLoading: maintenanceLoading, error: maintenanceError } = useOpenMaintenanceQuery();
  const { createReservation, updateStatus } = useReservationMutations();
  const workflow = useSessionWorkflow({ devices, sessions, ratePlans });
  useReservationRealtime(dateStr);
  useSessionRealtime();
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(interval);
  }, []);
  const loading = devicesLoading || bookingsLoading;
  const contextUnavailable = sessionsLoading || plansLoading || maintenanceLoading || !!sessionsError || !!plansError || !!maintenanceError;
  const formSubmitting = createReservation.isPending;
  const approaching = reservations.filter(r => canStartFromReservation(r, now));
  const deviceContext = (id: string) => maintenance[id] ? 'صيانة' : sessions[id] ? (sessions[id].status === 'paused' ? 'متوقف مؤقتاً' : 'مشغول') : 'متاح';
  const startBooking = (reservation: Reservation) => workflow.openStart(reservation.device_id, {
    reservationId: reservation.id,
    reservationLabel: `${reservation.customer_name} — ${reservation.start_time.slice(0, 5)}`,
    customerId: reservation.customer_id,
    customerName: reservation.customer_name,
    customerPhone: reservation.customer_phone,
    timerMinutes: reservationMinutes(reservation),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formDeviceId || !formCustomerName.trim() || !formStartTime || !formEndTime || formEndTime <= formStartTime) {
      toast({ title: t('error'), description: 'أكمل الحقول وحدد وقت نهاية بعد البداية', variant: 'destructive' });
      return;
    }
    if (formSubmitting) return;
    try {
      await createReservation.mutateAsync({
        device_id: formDeviceId, customer_id: formCustomer?.id ?? null,
        customer_name: formCustomerName.trim(), customer_phone: formCustomerPhone || null,
        reserved_date: dateStr, start_time: formStartTime, end_time: formEndTime, notes: formNotes || null,
      });
      setDialogOpen(false);
      resetForm();
    } catch { /* shared mutation displays the error */ }
  };

  const resetForm = () => {
    setFormDeviceId('');
    setFormCustomer(null);
    setFormCustomerName('');
    setFormCustomerPhone('');
    setFormStartTime('14:00');
    setFormEndTime('16:00');
    setFormNotes('');
  };

  // Generate week days
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i - 1));

  const getDeviceReservations = (deviceId: string) => {
    return reservations.filter(r => r.device_id === deviceId);
  };

  if (devicesError || bookingsError) {
    return <p role="alert" className="text-destructive">تعذر تحميل الحجوزات. يرجى إعادة المحاولة.</p>;
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {workflow.dialogs}
      <ConfirmDialog
        open={!!cancelReservation}
        onOpenChange={(open) => { if (!open) setCancelReservation(null); }}
        title="إلغاء الحجز"
        description={`إلغاء حجز ${cancelReservation?.customer_name || ''}؟`}
        confirmText="إلغاء الحجز" variant="destructive" isLoading={updateStatus.isPending}
        onConfirm={() => {
          if (cancelReservation) updateStatus.mutate({ id: cancelReservation.id, status: 'cancelled' });
        }}
      />
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <CalendarDays className="h-7 w-7 text-primary" />
            الحجوزات
          </h1>
          <p className="text-muted-foreground">إدارة حجوزات الأجهزة مسبقاً</p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-5 w-5" />
              حجز جديد
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>حجز جهاز جديد</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>الجهاز *</Label>
                <Select value={formDeviceId} onValueChange={setFormDeviceId}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر الجهاز" />
                  </SelectTrigger>
                  <SelectContent>
                    {devices.map((device) => (
                      <SelectItem key={device.id} value={device.id}>
                        <span className="flex items-center gap-2">
                          {device.type === 'playstation' ? (
                            <Gamepad2 className="h-4 w-4" />
                          ) : (
                            <Monitor className="h-4 w-4" />
                          )}
                          {device.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <CustomerPicker
                label="زبون مسجل (اختياري)"
                value={formCustomer}
                onChange={(c) => {
                  setFormCustomer(c);
                  if (c) {
                    setFormCustomerName(c.name);
                    setFormCustomerPhone(c.phone || '');
                  }
                }}
              />
              <div className="space-y-2">
                <Label>اسم الزبون *</Label>
                <div className="relative">
                  <User className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={formCustomerName}
                    onChange={(e) => setFormCustomerName(e.target.value)}
                    placeholder="أدخل اسم الزبون"
                    className="pr-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>رقم الهاتف</Label>
                <div className="relative">
                  <Phone className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={formCustomerPhone}
                    onChange={(e) => setFormCustomerPhone(e.target.value)}
                    placeholder="05X XXX XXXX"
                    className="pr-10"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>من الساعة *</Label>
                  <Input
                    type="time"
                    value={formStartTime}
                    onChange={(e) => setFormStartTime(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>إلى الساعة *</Label>
                  <Input
                    type="time"
                    value={formEndTime}
                    onChange={(e) => setFormEndTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>ملاحظات</Label>
                <Textarea
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="أي ملاحظات إضافية..."
                  rows={2}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <Button type="submit" className="flex-1" disabled={formSubmitting}>
                  {formSubmitting ? 'جاري الحفظ...' : 'تأكيد الحجز'}
                </Button>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  إلغاء
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Date Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setSelectedDate(addDays(selectedDate, -1))}
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
        
        {weekDays.map((date) => {
          const isSelected = isSameDay(date, selectedDate);
          const isToday = isSameDay(date, new Date());
          
          return (
            <Button
              variant="ghost"
              key={date.toISOString()}
              onClick={() => setSelectedDate(date)}
              className={cn(
                'flex h-auto flex-col items-center rounded-lg px-4 py-2 min-w-[70px] transition-all',
                isSelected
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card hover:bg-muted',
                isToday && !isSelected && 'border-2 border-primary'
              )}
            >
              <span className="text-xs opacity-70">
                {format(date, 'EEEE', { locale: ar })}
              </span>
              <span className="text-lg font-bold">
                {format(date, 'd')}
              </span>
              <span className="text-xs opacity-70">
                {format(date, 'MMM', { locale: ar })}
              </span>
            </Button>
          );
        })}

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setSelectedDate(addDays(selectedDate, 1))}
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Label htmlFor="reservation-date">التاريخ</Label>
        <Input id="reservation-date" type="date" value={dateStr} className="w-auto"
          onChange={(event) => { if (event.target.value) setSelectedDate(new Date(`${event.target.value}T12:00:00`)); }} />
      </div>
      {approaching.length > 0 && (
        <section className="space-y-2" aria-label="الحجوزات القريبة">
          <h2 className="text-lg font-semibold text-primary">الحجوزات القريبة · {approaching.length}</h2>
          {approaching.map(r => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3">
              <span className="text-sm">{r.start_time.slice(0, 5)} · {r.customer_name} · {devices.find(d => d.id === r.device_id)?.name || 'جهاز'} · {deviceContext(r.device_id)}</span>
              <Button className="gap-2" disabled={contextUnavailable || !!sessions[r.device_id] || !!maintenance[r.device_id] || !ratePlans.length}
                onClick={() => startBooking(r)}><Play className="h-4 w-4" />بدء من الحجز</Button>
            </div>
          ))}
        </section>
      )}
      {contextUnavailable && <p role="status" className="text-warning">حالة الأجهزة غير متاحة الآن؛ بدء الجلسات متوقف حتى تحديث الحالة.</p>}
      {/* Timeline View */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Clock className="h-5 w-5 text-primary" />
          حجوزات يوم {format(selectedDate, 'EEEE d MMMM', { locale: ar })}
        </h2>

        {devices.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <p className="text-muted-foreground">لا توجد أجهزة متاحة</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {devices.map((device) => {
              const deviceReservations = getDeviceReservations(device.id);
              
              return (
                <div
                  key={device.id}
                  className="rounded-xl border border-border bg-card overflow-hidden"
                >
                  {/* Device Header */}
                  <div className="flex items-center gap-3 border-b border-border bg-muted/30 px-4 py-3">
                    <div className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-xl',
                      device.type === 'playstation' 
                        ? 'bg-primary/20 text-primary' 
                        : 'bg-success/20 text-success'
                    )}>
                      {device.type === 'playstation' ? (
                        <Gamepad2 className="h-5 w-5" />
                      ) : (
                        <Monitor className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{device.name}</h3>
                      <p className="text-xs text-muted-foreground">{deviceContext(device.id)}</p>
                      {device.location && (
                        <p className="text-xs text-muted-foreground">{device.location}</p>
                      )}
                    </div>
                  </div>

                  {/* Reservations List */}
                  <div className="p-3 space-y-2 min-h-[120px]">
                    {deviceReservations.length === 0 ? (
                      <div className="flex items-center justify-center h-[100px] text-sm text-muted-foreground">
                        لا توجد حجوزات
                      </div>
                    ) : (
                      deviceReservations.map((reservation) => (
                        <div
                          key={reservation.id}
                          className="rounded-lg bg-muted/50 p-3 space-y-2"
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-medium text-foreground">{reservation.customer_name}</p>
                              <p className="text-sm text-primary font-mono">
                                {reservation.start_time.slice(0, 5)} - {reservation.end_time.slice(0, 5)}
                              </p>
                            </div>
                            <Badge className={cn('text-xs', RESERVATION_PHASE_CLASSES[getReservationPhase(reservation, now)])}>
                              {statusLabels[reservation.status]} · {RESERVATION_PHASE_LABELS[getReservationPhase(reservation, now)]}
                            </Badge>
                          </div>
                          
                          {reservation.customer_phone && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {reservation.customer_phone}
                            </p>
                          )}
                          
                          {reservation.notes && (
                            <p className="text-xs text-muted-foreground">{reservation.notes}</p>
                          )}

                          {reservation.hasConflict && <p className="text-xs text-destructive">تعارض مع حجز آخر</p>}
                          {reservation.session_id && <p className="text-xs text-success">مرتبط بجلسة</p>}
                          <div className="flex flex-wrap gap-2 pt-1">
                            {reservation.status === 'pending' && (
                              <Button variant="outline" size="sm" disabled={updateStatus.isPending}
                                onClick={() => updateStatus.mutate({ id: reservation.id, status: 'confirmed' })}>
                                <Check className="h-4 w-4" />تأكيد
                              </Button>
                            )}
                            {(reservation.status === 'pending' || reservation.status === 'confirmed') && (
                              <>
                                <Button size="sm" className="gap-2" disabled={contextUnavailable || !canStartFromReservation(reservation, now) || !!sessions[device.id] || !!maintenance[device.id] || !ratePlans.length}
                                  onClick={() => startBooking(reservation)}>
                                  <Play className="h-4 w-4" />بدء من الحجز
                                </Button>
                                <Button variant="ghost" size="sm" className="gap-2 text-destructive" disabled={updateStatus.isPending}
                                  onClick={() => setCancelReservation(reservation)}>
                                  <X className="h-4 w-4" />إلغاء
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
