import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSessionMutations } from './useSessions';

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), toast: vi.fn() }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mocks.toast }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: mocks.rpc } }));
const cleanups: Array<() => void> = [];
beforeEach(() => { vi.clearAllMocks(); Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true }); });
afterEach(() => cleanups.splice(0).forEach(cleanup => cleanup()));
function setup() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const root = createRoot(document.createElement('div'));
  let current: ReturnType<typeof useSessionMutations> | undefined;
  function Harness() { current = useSessionMutations(); return null; }
  act(() => root.render(<QueryClientProvider client={client}><Harness /></QueryClientProvider>));
  cleanups.push(() => { act(() => root.unmount()); client.clear(); });
  return { result: { get current() {
    if (!current) throw new Error('Session hook not mounted');
    return current;
  } }, invalidate };
}
const input = { deviceId: 'device-a', options: {
  ratePlanId: 'rate-a', sessionMode: 'timer' as const, timerMinutes: 60,
  controllerCount: 1, customerId: 'customer-a', reservationId: 'reservation-a',
} };
describe('reservation fulfillment through session start', () => {
  it('sends linked device/customer/timer once through the existing RPC and refreshes bookings on success', async () => {
    mocks.rpc.mockResolvedValue({ data: 'session-a', error: null });
    const { result, invalidate } = setup();
    await act(async () => { await result.current.startSession.mutateAsync(input); });
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    expect(mocks.rpc).toHaveBeenCalledWith('start_session', {
      p_device_id: 'device-a', p_rate_plan_id: 'rate-a', p_session_mode: 'timer',
      p_timer_minutes: 60, p_controller_count: 1, p_customer_balance_id: null,
      p_deduct_minutes: null, p_customer_id: 'customer-a', p_reservation_id: 'reservation-a',
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['reservations'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['reservations-upcoming'] });
  });
  it('never performs a completion mutation when session creation fails', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: new Error('Device unavailable') });
    const { result, invalidate } = setup();
    await act(async () => {
      await expect(result.current.startSession.mutateAsync(input)).rejects.toThrow('Device unavailable');
    });
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: ['reservations'] });
    expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ variant: 'destructive' }));
  });
});
