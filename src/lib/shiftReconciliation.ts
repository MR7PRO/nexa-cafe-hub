import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';

const money = z.number().finite();
const reconciliationSchema = z.object({
  shift_id: z.string(), is_closed: z.boolean(),
  opening_cash_ils: money, cash_sales_ils: money, card_sales_ils: money,
  unclassified_ils: money, cash_refunds_ils: money, cash_voids_ils: money,
  expenses_ils: money, expected_cash_ils: money,
  closing_cash_ils: money.nullable(), difference_ils: money.nullable(),
  recomputed_expected_ils: money, matches_records: z.boolean(),
  corrections: z.array(z.object({
    amount_ils: money, reason: z.string(), actor: z.string().nullable(), created_at: z.string(),
  })),
});

export type ShiftReconciliation = z.infer<typeof reconciliationSchema>;

export async function getShiftReconciliation(shiftId: string): Promise<ShiftReconciliation> {
  const { data, error } = await supabase.rpc('get_shift_reconciliation', { p_shift_id: shiftId });
  if (error) throw error;
  return reconciliationSchema.parse(data);
}

export async function closeShift(shiftId: string, countedCash: number) {
  if (!Number.isFinite(countedCash) || countedCash < 0) throw new Error('مبلغ الإغلاق غير صالح');
  // Only counted cash is supplied; the trigger owns timing, expected cash and discrepancy.
  const { data, error } = await supabase.from('shifts')
    .update({ close_time: new Date().toISOString(), closing_cash_ils: countedCash })
    .eq('id', shiftId).is('close_time', null).select('id').single();
  if (error) throw error;
  if (!data) throw new Error('الوردية مغلقة أو غير متاحة');
}

export async function recordShiftCorrection(shiftId: string, amount: number, reason: string) {
  if (!Number.isFinite(amount) || amount === 0 || !reason.trim()) {
    throw new Error('مبلغ التصحيح والسبب مطلوبان');
  }
  const { error } = await supabase.rpc('record_shift_correction', {
    p_shift_id: shiftId, p_amount_ils: amount, p_reason: reason.trim(),
  });
  if (error) throw error;
}