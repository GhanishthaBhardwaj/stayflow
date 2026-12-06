import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { checkAvailability, getQuote } from '../api/packages';
import { getErrorMessage } from '../api/client';
import Button from './ui/Button';
import { Select } from './ui/Input';
import PriceRows from './PriceRows';
import CouponField from './CouponField';
import { addDays, endDateFor, formatPrice, toInputDate } from '../utils/format';

const fieldClass = 'block w-full mt-1.5 border border-line rounded-xl px-3.5 py-3 text-[15px] text-ink bg-field focus:outline-2 focus:outline-ink focus:outline-offset-1';

export default function BookingWidget({ pkg, onDates }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const today = toInputDate(new Date());
  const isStay = pkg.type === 'stay';
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [guests, setGuests] = useState(Math.min(2, pkg.capacity));
  const [coupon, setCoupon] = useState('');
  const [couponError, setCouponError] = useState('');
  const [quote, setQuote] = useState(null);
  const [availability, setAvailability] = useState(null);

  const endDate = isStay ? end : start ? endDateFor(pkg, start) : '';
  const ready = Boolean(start && endDate && (!isStay || endDate > start));

  useEffect(() => {
    if (onDates) onDates({ start, end: endDate });
  }, [start, endDate]);

  useEffect(() => {
    setAvailability(null);
    setQuote(null);
    if (!ready) return undefined;
    let cancelled = false;
    checkAvailability(pkg._id, { startDate: start, endDate, guests })
      .then((res) => !cancelled && setAvailability(res.data.data))
      .catch(() => !cancelled && setAvailability(null));
    getQuote(pkg._id, { startDate: start, endDate, guests, coupon: coupon || undefined })
      .then((res) => {
        if (cancelled) return;
        setQuote(res.data.data.quote);
        if (coupon) setCouponError('');
      })
      .catch((err) => {
        if (cancelled) return;
        setCouponError(getErrorMessage(err));
        setCoupon('');
      });
    return () => {
      cancelled = true;
    };
  }, [pkg._id, start, endDate, guests, ready, coupon]);

  const blocked = availability?.available === false;

  const changeStart = (value) => {
    setStart(value);
    if (isStay && end && end <= value) setEnd('');
  };

  const request = () => {
    if (user && user.emailVerified === false) {
      toast.error('Verify your email before booking');
      navigate('/verify-email');
      return;
    }
    if (!start || (isStay && !end)) {
      toast.error(isStay ? 'Pick your check in and check out dates' : 'Pick a date');
      return;
    }
    const extra = coupon ? `&coupon=${coupon}` : '';
    navigate(`/packages/${pkg._id}/book?start=${start}&end=${endDate}&guests=${guests}${extra}`);
  };

  const unitText = quote ? `${formatPrice(quote.unitPrice)} × ${quote.units} ${isStay ? (quote.units === 1 ? 'night' : 'nights') : quote.units === 1 ? 'guest' : 'guests'}` : '';

  return (
    <div className="card p-7 shadow-[0_20px_50px_rgba(15,27,45,.08)] grid gap-[18px]">
      <p className="text-[15px] text-mut"><b className="text-[28px] text-ink tracking-[-0.03em]">{formatPrice(pkg.price)}</b> / {pkg.priceUnit.replace('per ', '')}</p>
      <div className="grid grid-cols-2 gap-2.5">
        <label className={`block text-[13px] font-semibold ${isStay ? '' : 'col-span-2'}`}>
          {isStay ? 'Check in' : 'Date'}
          <input type="date" min={today} value={start} onChange={(e) => changeStart(e.target.value)} className={fieldClass} />
        </label>
        {isStay && (
          <label className="block text-[13px] font-semibold">
            Check out
            <input type="date" min={start ? addDays(start, 1) : addDays(today, 1)} value={end} onChange={(e) => setEnd(e.target.value)} className={fieldClass} />
          </label>
        )}
        <Select label="Guests" className="col-span-2" value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
          {Array.from({ length: pkg.capacity }, (_, i) => <option key={i} value={i + 1}>{i + 1} {i === 0 ? 'guest' : 'guests'}</option>)}
        </Select>
      </div>
      {availability && (
        <p role="status" className={`text-[13px] font-semibold ${availability.available ? 'text-ok' : 'text-no'}`}>● {availability.message}</p>
      )}
      {quote && (
        <>
          <CouponField applied={quote.couponCode} error={couponError} onApply={setCoupon} onRemove={() => setCoupon('')} />
          <PriceRows label={unitText} q={quote} />
        </>
      )}
      {!quote && ready && couponError && <p role="alert" className="text-[13px] text-no">{couponError}</p>}
      <Button className="w-full min-h-[54px] text-base" onClick={request} disabled={(Boolean(start) && !ready) || blocked}>Request to book</Button>
      <p className="text-[13px] text-mut text-center">{pkg.freeCancellation ? 'Free cancellation: you get a refund if you cancel before the start date.' : 'No refund if you cancel. You can still cancel before the start date.'}{pkg.instantBooking ? ' Confirmed as soon as you pay.' : ''}</p>
    </div>
  );
}
