import { formatPrice } from '../utils/format';

export default function PriceRows({ label, q }) {
  return (
    <div className="grid gap-2.5 text-sm text-body">
      <div className="flex justify-between gap-4"><span>{label}</span><span>{formatPrice(q.baseAmount)}</span></div>
      {q.cleaningFee > 0 && <div className="flex justify-between gap-4"><span>Cleaning fee</span><span>{formatPrice(q.cleaningFee)}</span></div>}
      <div className="flex justify-between gap-4"><span>Service fee</span><span>{formatPrice(q.serviceFee)}</span></div>
      <div className="flex justify-between gap-4"><span>GST {q.gstPercent ? `${q.gstPercent}%` : ''}</span><span>{formatPrice(q.gst)}</span></div>
      {q.discount > 0 && <div className="flex justify-between gap-4 text-ok"><span>{q.couponCode}</span><span>− {formatPrice(q.discount)}</span></div>}
      <div className="flex justify-between gap-4 pt-3 border-t border-line text-[17px] text-ink"><b>Total</b><b>{formatPrice(q.totalAmount)}</b></div>
    </div>
  );
}
