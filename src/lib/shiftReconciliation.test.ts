import { beforeEach, describe, expect, it, vi } from 'vitest';
import { closeShift, getShiftReconciliation, recordShiftCorrection } from './shiftReconciliation';

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), update: vi.fn(), eq: vi.fn(), is: vi.fn(), single: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  rpc: mocks.rpc,
  from: () => ({ update: mocks.update }),
} }));
beforeEach(() => {
  vi.clearAllMocks();
  mocks.update.mockReturnValue({ eq: mocks.eq });
  mocks.eq.mockReturnValue({ is: mocks.is });
  mocks.is.mockReturnValue({ select: () => ({ single: mocks.single }) });
  mocks.single.mockResolvedValue({ data: { id: 'shift-a' }, error: null });
});

const summary = {
  shift_id: 'shift-a', is_closed: true, opening_cash_ils: 100,
  cash_sales_ils: 200, card_sales_ils: 90, unclassified_ils: 0,
  cash_refunds_ils: 30, cash_voids_ils: 20, expenses_ils: 40,
  expected_cash_ils: 210, closing_cash_ils: 205, difference_ils: -5,
  recomputed_expected_ils: 210, matches_records: true, corrections: [],
};
describe('shift reconciliation boundary', () => {
  it('uses server cash breakdown, keeping card sales outside drawer cash', async () => {
    mocks.rpc.mockResolvedValue({ data: summary, error: null });
    const result = await getShiftReconciliation('shift-a');
    expect(mocks.rpc).toHaveBeenCalledWith('get_shift_reconciliation', { p_shift_id: 'shift-a' });
    expect(result.expected_cash_ils).toBe(210);
    expect(result.card_sales_ils).toBe(90);
    expect(result.cash_voids_ils).toBe(20);
  });
  it('does not silently substitute zero totals when server reconciliation fails', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: new Error('Offline') });
    await expect(getShiftReconciliation('shift-a')).rejects.toThrow('Offline');
  });
  it('rejects incomplete financial summaries instead of showing misleading cash totals', async () => {
    mocks.rpc.mockResolvedValue({ data: { shift_id: 'shift-a' }, error: null });
    await expect(getShiftReconciliation('shift-a')).rejects.toThrow();
  });
  it('submits counted cash only and restricts closing to an open shift', async () => {
    await closeShift('shift-a', 205);
    expect(mocks.update).toHaveBeenCalledWith({ close_time: expect.any(String), closing_cash_ils: 205 });
    expect(mocks.eq).toHaveBeenCalledWith('id', 'shift-a');
    expect(mocks.is).toHaveBeenCalledWith('close_time', null);
  });
  it('rejects negative or non-finite counted cash without a write', async () => {
    for (const amount of [-1, Infinity, NaN]) await expect(closeShift('shift-a', amount)).rejects.toThrow();
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it('does not report success when a concurrently closed shift cannot be updated', async () => {
    mocks.single.mockResolvedValue({ data: null, error: new Error('No open row') });
    await expect(closeShift('shift-a', 205)).rejects.toThrow('No open row');
  });
  it('requires a nonzero correction and reason', async () => {
    for (const [amount, reason] of [[0, 'count'], [5, ' '], [Infinity, 'count']] as const) {
      await expect(recordShiftCorrection('shift-a', amount, reason)).rejects.toThrow();
    }
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('records a signed manager correction through the audit action, never editing the shift', async () => {
    mocks.rpc.mockResolvedValue({ error: null });
    await recordShiftCorrection('shift-a', -5, ' count correction ');
    expect(mocks.rpc).toHaveBeenCalledWith('record_shift_correction', {
      p_shift_id: 'shift-a', p_amount_ils: -5, p_reason: 'count correction',
    });
    expect(mocks.update).not.toHaveBeenCalled();
  });
});