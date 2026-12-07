import { describe, it, expect } from 'vitest';
import { mapDashboardMetrics, timerMinutesLeft } from './dashboardMetrics';

describe('dashboard metrics', () => {
  it('hides revenue when the server withholds it', () => {
    const m = mapDashboardMetrics({ can_view_revenue: false, financial: null, open_tickets: 2, low_stock: [] }, new Date(2026, 0, 10));
    expect(m.canViewRevenue).toBe(false);
    expect(m.todayRevenue).toBe(0);
    expect(m.weekly).toEqual([]);
    expect(m.openTickets).toBe(2);
  });
  it('uses server totals as-is', () => {
    const m = mapDashboardMetrics({ can_view_revenue: true, financial: { today_revenue_ils: '12.50', weekly: [{ day_offset: -1, total: 5, sessions: 3, products: 2 }] } }, new Date(2026, 0, 10));
    expect(m.todayRevenue).toBe(12.5);
    expect(m.weekly[0].total).toBe(5);
  });
  it('computes timer minutes left excluding pauses', () => {
    const now = new Date('2026-01-10T11:00:00Z').getTime();
    const s = { session_mode: 'timer', timer_minutes: 60, start_time: '2026-01-10T10:00:00Z', paused_seconds: 600 };
    expect(timerMinutesLeft(s, now)).toBe(10);
    expect(timerMinutesLeft({ ...s, session_mode: 'meter' }, now)).toBeNull();
  });
});
