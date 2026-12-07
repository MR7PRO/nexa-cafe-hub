import { useCallback, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Wrench, CalendarClock, Timer, Clock } from 'lucide-react';
import { useOpenMaintenanceQuery } from '@/hooks/useMaintenance';
import { useUpcomingReservationsQuery } from '@/hooks/useReservations';
import { dashboardKeys, fetchDashboardMetrics, timerMinutesLeft } from '@/lib/dashboardMetrics';
import { DollarSign, Monitor, Receipt, AlertTriangle, Plus, ShoppingCart, TrendingUp, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { t, formatILS } from '@/lib/i18n';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { DeviceCard } from '@/components/devices/DeviceCard';
import {
  useDevicesQuery,
  useActiveSessionsQuery,
  useRatePlansQuery,
  useSessionRealtime,
} from '@/hooks/useSessions';
import { useSessionWorkflow } from '@/hooks/useSessionWorkflow';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  Legend,
} from 'recharts';

interface TopProduct {
  name: string;
  quantity: number;
  revenue: number;
}

interface WeeklyRevenue {
  day: string;
  sessions: number;
  products: number;
  total: number;
}

export default function Dashboard() {
  const queryClient = useQueryClient();
  const { data: metrics, isLoading: statsLoading } = useQuery({
    queryKey: dashboardKeys.metrics,
    queryFn: fetchDashboardMetrics,
    staleTime: 30_000,
  });
  const todayRevenue = metrics?.todayRevenue ?? 0;
  const yesterdayRevenue = metrics?.yesterdayRevenue ?? 0;
  const openTicketCount = metrics?.openTickets ?? 0;
  const lowStock = metrics?.lowStock ?? [];
  const lowStockCount = lowStock.length;
  const topProducts: TopProduct[] = metrics?.topProducts ?? [];
  const weeklyRevenue: WeeklyRevenue[] = metrics?.weekly ?? [];
  const canViewRevenue = metrics?.canViewRevenue ?? false;

  // Shared session data layer (same source of truth as /devices)
  const { data: devices = [], isLoading: devicesLoading } = useDevicesQuery();
  const { data: sessions = {}, isLoading: sessionsLoading } = useActiveSessionsQuery();
  const { data: ratePlans = [] } = useRatePlansQuery();
  const { data: maintenance = {} } = useOpenMaintenanceQuery();
  const { data: upcoming = [] } = useUpcomingReservationsQuery();

  const workflow = useSessionWorkflow({ devices, sessions, ratePlans });

  const activeSessionCount = Object.keys(sessions).length;
  const loading = statsLoading || devicesLoading || sessionsLoading;

  // Ticket changes refresh only the server-aggregated metrics
  const refreshTicketData = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: dashboardKeys.metrics });
  }, [queryClient]);
  useSessionRealtime({ onTickets: refreshTicketData });

  // Lightweight clock for timer/reservation warnings (no network)
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const deviceName = (id: string) => devices.find((d) => d.id === id)?.name ?? '—';
  const maintenanceList = Object.values(maintenance);
  const timerWarnings = Object.values(sessions)
    .map((s: any) => ({ s, left: timerMinutesLeft(s, now) }))
    .filter((x) => x.left !== null && x.left <= 10)
    .sort((a, b) => (a.left as number) - (b.left as number));
  const soonReservations = upcoming.filter((r: any) => {
    const start = new Date(`${r.reserved_date}T${r.start_time}`).getTime();
    return start >= now - 15 * 60_000 && start <= now + 60 * 60_000;
  });
  const shift = metrics?.currentShift ?? null;

  const revenueTrend = yesterdayRevenue > 0
    ? Math.round(((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100)
    : 0;

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">{t('dashboard')}</h1>
          <p className="mt-1 text-muted-foreground">مرحباً بك في نظام إدارة المقهى</p>
        </div>
        <div className="flex gap-3">
          <Button asChild variant="outline" className="gap-2">
            <Link to="/pos"><ShoppingCart className="h-4 w-4" />{t('pos')}</Link>
          </Button>
          <Button asChild className="gap-2">
            <Link to="/devices"><Plus className="h-4 w-4" />جلسة جديدة</Link>
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {canViewRevenue && <StatCard
          title={t('todayRevenue')}
          value={formatILS(todayRevenue)}
          icon={<DollarSign className="h-6 w-6" />}
          variant="primary"
          trend={revenueTrend !== 0 ? { value: Math.abs(revenueTrend), isPositive: revenueTrend > 0 } : undefined}
        />}
        <StatCard
          title={t('activeSessions')}
          value={activeSessionCount}
          icon={<Monitor className="h-6 w-6" />}
          variant="success"
        />
        <StatCard
          title={t('openTickets')}
          value={openTicketCount}
          icon={<Receipt className="h-6 w-6" />}
          variant="warning"
        />
        <StatCard
          title={t('lowStock')}
          value={lowStockCount}
          icon={<AlertTriangle className="h-6 w-6" />}
          variant={lowStockCount > 0 ? 'warning' : 'default'}
        />
      </div>

      {/* Operational status */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <OpsCard icon={<Clock className="h-5 w-5" />} title="ورديتي" to="/shifts">
          {shift ? (
            <p>مفتوحة منذ {new Date(shift.open_time).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })} · افتتاح {formatILS(Number(shift.opening_cash_ils))}</p>
          ) : <p className="text-muted-foreground">لا توجد وردية مفتوحة</p>}
        </OpsCard>
        <OpsCard icon={<Timer className="h-5 w-5" />} title="مؤقتات تنتهي قريباً" warn={timerWarnings.length > 0} to="/devices">
          {timerWarnings.length === 0 ? <p className="text-muted-foreground">لا يوجد</p> : timerWarnings.slice(0, 4).map(({ s, left }) => (
            <p key={s.id}>{deviceName(s.device_id)} · {(left as number) <= 0 ? 'انتهى الوقت' : `${left} د`}</p>
          ))}
        </OpsCard>
        <OpsCard icon={<CalendarClock className="h-5 w-5" />} title="حجوزات خلال ساعة" warn={soonReservations.length > 0} to="/reservations">
          {soonReservations.length === 0 ? <p className="text-muted-foreground">لا يوجد</p> : soonReservations.slice(0, 4).map((r: any) => (
            <p key={r.id}>{r.start_time.slice(0, 5)} · {r.customer_name} · {deviceName(r.device_id)}</p>
          ))}
        </OpsCard>
        <OpsCard icon={<Wrench className="h-5 w-5" />} title="تحت الصيانة" warn={maintenanceList.length > 0} to="/devices">
          {maintenanceList.length === 0 ? <p className="text-muted-foreground">لا يوجد</p> : maintenanceList.slice(0, 4).map((m: any) => (
            <p key={m.id}>{deviceName(m.device_id)}</p>
          ))}
        </OpsCard>
        <OpsCard icon={<AlertTriangle className="h-5 w-5" />} title="مخزون منخفض" warn={lowStockCount > 0} to="/products">
          {lowStockCount === 0 ? <p className="text-muted-foreground">لا يوجد</p> : lowStock.slice(0, 4).map((p) => (
            <p key={p.id}>{p.name} · {p.stock_qty}</p>
          ))}
        </OpsCard>
      </div>

      {/* Devices Grid */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-foreground">{t('deviceGrid')}</h2>
          <Link to="/devices" className="text-sm text-primary hover:underline">عرض الكل</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {devices.slice(0, 8).map((device) => (
            <DeviceCard
              key={device.id}
              device={device}
              session={sessions[device.id] || null}
              onStart={() => workflow.openStart(device.id)}
              onPause={() => workflow.pause(device.id)}
              onResume={() => workflow.resume(device.id)}
              onEnd={() => workflow.openEnd(device.id)}
              onTransfer={() => workflow.openTransfer(device.id)}
              onExtendTimer={() => workflow.openExtendTimer(device.id)}
            />

          ))}
        </div>
      </div>

      {/* Charts Row */}
      {canViewRevenue && <div className="grid gap-6 lg:grid-cols-3">
        {/* Weekly Revenue Chart */}
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-foreground">إيرادات آخر 7 أيام</h3>
            <TrendingUp className="h-5 w-5 text-primary" />
          </div>
          {weeklyRevenue.length === 0 ? (
            <div className="flex h-[250px] items-center justify-center text-muted-foreground">لا توجد بيانات</div>
          ) : (
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyRevenue}>
                  <defs>
                    <linearGradient id="sessionsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(160, 84%, 39%)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(160, 84%, 39%)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="productsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(38, 92%, 50%)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(38, 92%, 50%)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="day" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} axisLine={{ stroke: 'hsl(var(--border))' }} />
                  <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} axisLine={{ stroke: 'hsl(var(--border))' }} tickFormatter={(v) => `${v}₪`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', direction: 'rtl' }}
                    formatter={(value: number) => [`${value.toFixed(2)} ₪`, '']}
                  />
                  <Legend wrapperStyle={{ direction: 'rtl' }} />
                  <Area type="monotone" dataKey="sessions" name="الجلسات" stroke="hsl(160, 84%, 39%)" strokeWidth={2} fill="url(#sessionsGrad)" />
                  <Area type="monotone" dataKey="products" name="المنتجات" stroke="hsl(38, 92%, 50%)" strokeWidth={2} fill="url(#productsGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Top Products Today */}
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-foreground">الأكثر مبيعاً اليوم</h3>
            <ShoppingBag className="h-5 w-5 text-primary" />
          </div>
          {topProducts.length === 0 ? (
            <div className="flex h-[250px] items-center justify-center text-muted-foreground text-sm">لا توجد مبيعات اليوم</div>
          ) : (
            <div className="space-y-3">
              {topProducts.map((product, index) => (
                <div key={product.name} className="flex items-center justify-between rounded-lg border border-border/50 bg-muted/30 p-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-foreground">{product.name}</p>
                      <p className="text-xs text-muted-foreground">{product.quantity} وحدة</p>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold text-primary ils-amount">{formatILS(product.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>}

      {/* Shared session dialogs (start / end / transfer / extend) */}
      {workflow.dialogs}
    </div>

  );
}

function OpsCard({ icon, title, to, warn, children }: { icon: React.ReactNode; title: string; to: string; warn?: boolean; children: React.ReactNode }) {
  return (
    <Link to={to} className={`block rounded-xl border bg-card p-4 text-sm transition-colors hover:bg-muted/40 ${warn ? 'border-warning/60' : 'border-border'}`}>
      <div className={`mb-2 flex items-center gap-2 font-semibold ${warn ? 'text-warning' : 'text-foreground'}`}>{icon}{title}</div>
      <div className="space-y-1">{children}</div>
    </Link>
  );
}
