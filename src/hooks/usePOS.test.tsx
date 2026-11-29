import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePOS } from './usePOS';

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), toast: vi.fn() }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'staff-a' } }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mocks.toast }) }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: mocks.rpc,
    from: () => {
      const query = {
        select: () => query, eq: () => query, in: () => query,
        lte: () => query, or: () => query,
        order: () => Promise.resolve({ data: [], error: null }),
      };
      return query;
    },
  },
}));

const cleanups: Array<() => void> = [];
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement('div');
  const root = createRoot(container);
  let current: ReturnType<typeof usePOS> | undefined;
  function Harness() { current = usePOS(); return null; }
  act(() => root.render(<QueryClientProvider client={client}><Harness /></QueryClientProvider>));
  cleanups.push(() => { act(() => root.unmount()); client.clear(); });
  return { result: { get current() {
    if (!current) throw new Error('POS hook not mounted');
    return current;
  } } };
}
const product = { id: 'product-a', name: 'Product', sell_price_ils: 10, stock_qty: 10, category_id: null };
const success = { data: { ticket_id: 'ticket-a', ticket_no: '001', total_ils: 10 }, error: null };

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  sessionStorage.clear(); vi.clearAllMocks();
});
afterEach(() => { cleanups.splice(0).forEach(cleanup => cleanup()); });

describe('POS checkout request lifecycle', () => {
  it('retains cart and request identity after an ambiguous failure, then starts a new purchase after success', async () => {
    mocks.rpc.mockResolvedValueOnce({ data: null, error: new Error('Connection lost') })
      .mockResolvedValue(success);
    const { result } = setup();
    await act(async () => result.current.addToCart(product));
    await act(async () => { await result.current.pay('cash'); });
    expect(result.current.cart).toHaveLength(1);
    const first = mocks.rpc.mock.calls[0][1];
    expect(first.p_items).toEqual([{ product_id: 'product-a', qty: 1 }]);
    expect(first.p_payments).toEqual([{ method: 'cash', amount: 10 }]);
    await act(async () => { await result.current.pay('cash'); });
    expect(mocks.rpc.mock.calls[1][1].p_request_id).toBe(first.p_request_id);
    expect(result.current.cart).toHaveLength(0);
    await act(async () => result.current.addToCart(product));
    await act(async () => { await result.current.pay('cash'); });
    expect(mocks.rpc.mock.calls[2][1].p_request_id).not.toBe(first.p_request_id);
  });

  it('sends only one checkout while an earlier payment is still pending', async () => {
    let finish: ((value: typeof success) => void) | undefined;
    mocks.rpc.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    const { result } = setup();
    await act(async () => result.current.addToCart(product));
    let pending: Promise<void> | undefined;
    await act(async () => { pending = result.current.pay('cash'); });
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    await act(async () => { await result.current.pay('cash'); });
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    await act(async () => {
      if (!finish) throw new Error('Checkout did not begin');
      finish(success);
      await pending;
    });
    expect(result.current.cart).toHaveLength(0);
  });
});