import { supabase } from '@/integrations/supabase/client';

export interface DashboardMetrics {
  canViewRevenue: boolean;
  todayRevenue: number;
  yesterdayRevenue: number;
  weekly: { day: string; sessions: number; products: number; total: number }[];
  topProducts: { name: string; quantity: number; revenue: number }[];
  openTickets: number;
  lowStock: { id: string; name: string; stock_qty: number; threshold: number }[];
  currentShift: { id: string; open_time: string; opening_cash_ils: number } | null;
}

export const dashboardKeys = { metrics: ['dashboard-metrics'] as const };

export function localDayStart(now = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function mapDashboardMetrics(raw: any, todayStart: Date): DashboardMetrics {
  const fin = raw?.financial ?? null;
  const weekly = ((fin?.weekly ?? []) as any[]).map((w) => {
    const d = new Date(todayStart);
    d.setDate(d.getDate() + Number(w.day_offset));
    return {
      day: d.toLocaleDateString('ar-EG', { weekday: 'short', day: 'numeric' }),
      sessions: Number(w.sessions) || 0,
      products: Number(w.products) || 0,
      total: Number(w.total) || 0,
    };
  });
  return {
    canViewRevenue: !!raw?.can_view_revenue,
    todayRevenue: Number(fin?.today_revenue_ils) || 0,
    yesterdayRevenue: Number(fin?.yesterday_revenue_ils) || 0,
    weekly,
    topProducts: ((fin?.top_products ?? []) as any[]).map((p) => ({
      name: p.name, quantity: Number(p.quantity) || 0, revenue: Number(p.revenue) || 0,
    })),
    openTickets: Number(raw?.open_tickets) || 0,
    lowStock: (raw?.low_stock ?? []) as DashboardMetrics['lowStock'],
    currentShift: raw?.current_shift ?? null,
  };
}

export async function fetchDashboardMetrics(): Promise<DashboardMetrics> {
  const start = localDayStart();
  const { data, error } = await supabase.rpc('get_dashboard_metrics', { p_today_start: start.toISOString() });
  if (error) throw error;
  return mapDashboardMetrics(data, start);
}

/** Minutes left on a timer session, or null for meter sessions. */
export function timerMinutesLeft(
  s: { session_mode?: string | null; timer_minutes?: number | null; start_time: string; paused_seconds?: number | null; pause_started_at?: string | null },
  now = Date.now(),
): number | null {
  if (s.session_mode !== 'timer' || !s.timer_minutes) return null;
  const pausedNow = s.pause_started_at ? (now - new Date(s.pause_started_at).getTime()) / 1000 : 0;
  const elapsedMin = ((now - new Date(s.start_time).getTime()) / 1000 - (s.paused_seconds || 0) - pausedNow) / 60;
  return Math.ceil(s.timer_minutes - elapsedMin);
}
