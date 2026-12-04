import { formatILS } from '@/lib/i18n';
import type { ShiftReconciliation } from '@/lib/shiftReconciliation';

export function ShiftReconciliationSummary({ summary }: { summary: ShiftReconciliation }) {
  const rows: Array<[string, number]> = [
    ['نقد البداية', summary.opening_cash_ils],
    ['المبيعات النقدية', summary.cash_sales_ils],
    ['مبيعات البطاقة', summary.card_sales_ils],
    ['مدفوعات غير مصنفة', summary.unclassified_ils],
    ['المبالغ النقدية المستردة', summary.cash_refunds_ils],
    ['النقد المعاد عند الإلغاء', summary.cash_voids_ils],
    ['المصروفات', summary.expenses_ils],
    ['النقد المتوقع', summary.expected_cash_ils],
  ];
  if (summary.closing_cash_ils !== null) rows.push(['النقد الفعلي', summary.closing_cash_ils]);
  if (summary.difference_ils !== null) rows.push(['فرق الصندوق', summary.difference_ils]);
  return (
    <div className="space-y-4" dir="rtl">
      <dl className="space-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-4 border-b py-2">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="shrink-0 font-semibold" dir="ltr">{formatILS(value)}</dd>
          </div>
        ))}
      </dl>
      {summary.unclassified_ils !== 0 && <p role="alert" className="text-sm text-destructive">مدفوعات غير مصنفة خارج إجمالي الصندوق: {formatILS(summary.unclassified_ils)}</p>}
      <p className={summary.matches_records ? 'text-sm text-success' : 'text-sm text-destructive'}>
        {summary.matches_records ? 'الإجمالي مطابق للسجلات' : `اختلاف عن السجلات الحالية — النقد المتوقع الآن: ${formatILS(summary.recomputed_expected_ils)}`}
      </p>
      {summary.corrections.length > 0 && (
        <section className="space-y-2 border-t pt-3">
          <h3 className="font-semibold">تصحيحات المدير</h3>
          {summary.corrections.map((correction, index) => (
            <div key={`${correction.created_at}-${index}`} className="border-b pb-2 text-sm">
              <div className="flex justify-between gap-3"><span>{correction.actor || 'غير معروف'}</span><span dir="ltr">{formatILS(correction.amount_ils)}</span></div>
              <p className="break-words">{correction.reason}</p>
              <time className="text-muted-foreground">{new Date(correction.created_at).toLocaleString('ar')}</time>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}