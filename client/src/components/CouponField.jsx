import { useState } from 'react';
import Button from './ui/Button';

export default function CouponField({ applied, error, onApply, onRemove }) {
  const [code, setCode] = useState('');

  if (applied) {
    return (
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-semibold text-ok">{applied} applied</span>
        <button type="button" onClick={onRemove} className="bg-transparent border-0 text-mut underline py-2">Remove</button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex gap-2">
        <input
          aria-label="Coupon code"
          placeholder="Coupon code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          className="flex-1 min-w-0 border border-line rounded-xl px-3.5 py-3 text-sm bg-field focus:outline-2 focus:outline-ink"
        />
        <Button type="button" variant="outline" small className="!rounded-xl !px-4" disabled={!code.trim()} onClick={() => onApply(code.trim())}>Apply</Button>
      </div>
      {error && <p role="alert" className="text-[13px] text-no mt-1.5">{error}</p>}
    </div>
  );
}
