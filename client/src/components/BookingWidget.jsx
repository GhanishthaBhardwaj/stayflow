import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { checkAvailability } from '../api/packages';
import Button from './ui/Button';
import { Select } from './ui/Input';
import { addDays, endDateFor, formatPrice, priceBreakdown, toInputDate } from '../utils/format';

const fieldClass = 'block w-full mt-1.5 border border-line rounded-md px-3.5 py-3 text-[15px] font-medium text-ink bg-white focus:outline-2 focus:outline-pine focus:outline-offset-1';

export default function BookingWidget({ pkg }) {
  const navigate = useNavigate();
  const today = toInputDate(new Date());
  const isStay = pkg.type === 'stay';
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [guests, setGuests] = useState(Math.min(2, pkg.capacity));

  const endDate = isStay ? end : start ? endDateFor(pkg, start) : '';
  const ready = start && endDate && endDate > (isStay ? start : '');
  const breakdown = start && endDate && (!isStay || endDate > start) ? priceBreakdown(pkg, start, endDate, guests) : null;

  const [availability, setAvailability] = useState(null);

  useEffect(() => {
    setAvailability(null);
    if (!breakdown) return undefined;
    let cancelled = false;
    checkAvailability(pkg._id, { startDate: start, endDate, guests })
      .then((res) => !cancelled && setAvailability(res.data.data))
      .catch(() => !cancelled && setAvailability(null));
    return () => {
      cancelled = true;
    };
  }, [pkg._id, start, endDate, guests, Boolean(breakdown)]);

  const blocked = availability?.available === false;

  const changeStart = (value) => {
    setStart(value);
    if (isStay && end && end <= value) setEnd('');
  };

  const request = () => {
    if (!start || (isStay && !end)) {
      toast.error(isStay ? 'Pick your check in and check out dates' : 'Pick a date');
      return;
    }
    navigate(`/packages/${pkg._id}/book?start=${start}&end=${endDate}&guests=${guests}`);
  };

  return (
    <div className="card p-7 shadow-[0_20px_50px_rgba(15,27,45,.08)]">
      <p><span className="serif text-4xl">{formatPrice(pkg.price)}</span> <span className="text-mut">/ {pkg.priceUnit.replace('per ', '')}</span></p>
      <div className="grid grid-cols-2 gap-2.5 mt-5">
        <label className={`block text-xs font-semibold text-mut ${isStay ? '' : 'col-span-2'}`}>
          {isStay ? 'Check in' : 'Date'}
          <input type="date" min={today} value={start} onChange={(e) => changeStart(e.target.value)} className={fieldClass} />
        </label>
        {isStay && (
          <label className="block text-xs font-semibold text-mut">
            Check out
            <input type="date" min={start ? addDays(start, 1) : addDays(today, 1)} value={end} onChange={(e) => setEnd(e.target.value)} className={fieldClass} />
          </label>
        )}
        <Select label="Guests" className="col-span-2" value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
          {Array.from({ length: pkg.capacity }, (_, i) => <option key={i} value={i + 1}>{i + 1} {i === 0 ? 'guest' : 'guests'}</option>)}
        </Select>
      </div>
      {breakdown && (
        <div className="grid gap-2.5 mt-[22px] text-sm">
          <div className="flex justify-between"><span className="text-mut">{breakdown.label}</span><span>{formatPrice(breakdown.total)}</span></div>
          {!isStay && pkg.durationDays > 1 && <div className="flex justify-between"><span className="text-mut">Duration</span><span>{pkg.durationDays} days</span></div>}
          <div className="flex justify-between border-t border-line pt-3 text-base"><b>Total</b><b>{formatPrice(breakdown.total)}</b></div>
        </div>
      )}
      {availability && (
        <p role="status" className={`mt-4 text-sm font-medium ${availability.available ? 'text-ok' : 'text-no'}`}>{availability.message}</p>
      )}
      <Button className="w-full mt-5 min-h-[52px]" onClick={request} disabled={(Boolean(start) && !ready) || blocked}>Request to book</Button>
    </div>
  );
}
