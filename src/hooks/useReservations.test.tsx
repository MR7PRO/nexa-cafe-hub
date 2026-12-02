import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useReservationMutations } from './useReservations';

const mocks = vi.hoisted(() => ({ single: vi.fn(), update: vi.fn(), in: vi.fn(), toast: vi.fn() }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mocks.toast }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => {
  const query = { update: mocks.update, eq: () => query, in: mocks.in, select: () => query, single: mocks.single };
  mocks.update.mockReturnValue(query); mocks.in.mockReturnValue(query);
  return query;
} } }));

const cleanups: Array<() => void> = [];
beforeEach(() => { vi.clearAllMocks(); Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true }); });
afterEach(() => cleanups.splice(0).forEach(cleanup => cleanup()));
function setup() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const root = createRoot(document.createElement('div'));
  let current: ReturnType<typeof useReservationMutations> | undefined;
  function Harness() { current = useReservationMutations(); return null; }
  act(() => root.render(<QueryClientProvider client={client}><Harness /></QueryClientProvider>));
  cleanups.push(() => { act(() => root.unmount()); client.clear(); });
  return { result: { get current() {
    if (!current) throw new Error('Reservation hook not mounted');
    return current;
  } }, invalidate };
}
describe('reservation state changes', () => {
  it('confirms pending bookings only, without a completion mutation', async () => {
    mocks.single.mockResolvedValue({ data: { id: 'booking' }, error: null });
    const { result } = setup();
    await act(async () => { await result.current.updateStatus.mutateAsync({ id: 'booking', status: 'confirmed' }); });
    expect(mocks.update).toHaveBeenCalledWith({ status: 'confirmed' });
    expect(mocks.in).toHaveBeenCalledWith('status', ['pending']);
  });
  it('cancels only unused bookings and surfaces a concurrent state change', async () => {
    mocks.single.mockResolvedValue({ data: null, error: new Error('Booking was already fulfilled') });
    const { result, invalidate } = setup();
    await act(async () => {
      await expect(result.current.updateStatus.mutateAsync({ id: 'booking', status: 'cancelled' })).rejects.toThrow('already fulfilled');
    });
    expect(mocks.in).toHaveBeenCalledWith('status', ['pending', 'confirmed']);
    expect(invalidate).not.toHaveBeenCalled();
    expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ variant: 'destructive' }));
  });
});
