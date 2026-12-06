import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { getPackage, getQuote } from '../../api/packages';
import { createBooking } from '../../api/bookings';
import { getErrorMessage } from '../../api/client';
import BookingSummary from '../../components/BookingSummary';
import PriceRows from '../../components/PriceRows';
import CouponField from '../../components/CouponField';
import { Textarea } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import Heading from '../../components/ui/Heading';
import { ErrorState } from '../../components/ListState';
import { dateSpan, formatPrice } from '../../utils/format';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export default function Checkout() {
  useTitle('Your booking details');
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(() => getPackage(id), [id]);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [coupon, setCoupon] = useState(params.get('coupon') || '');
  const [couponError, setCouponError] = useState('');
  const [quote, setQuote] = useState(null);

  const start = params.get('start') || '';
  const end = params.get('end') || '';
  const guests = Number(params.get('guests')) || 0;
  const valid = DATE.test(start) && DATE.test(end) && guests >= 1;

  useEffect(() => {
    if (!valid) return undefined;
    let cancelled = false;
    getQuote(id, { startDate: start, endDate: end, guests, coupon: coupon || undefined })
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
  }, [id, start, end, guests, coupon, valid]);

  if (!valid) return <Navigate to={`/packages/${id}`} replace />;
  if (loading) return <div className="wrap py-20"><Spinner /></div>;
  if (error) return <div className="wrap py-20"><ErrorState message={error} onRetry={reload} /></div>;

  const pkg = data.package;
  const isStay = pkg.type === 'stay';
  const unitText = quote ? `${formatPrice(quote.unitPrice)} × ${quote.units} ${isStay ? (quote.units === 1 ? 'night' : 'nights') : quote.units === 1 ? 'guest' : 'guests'}` : '';

  const submit = async () => {
    setSaving(true);
    setProblem('');
    try {
      const res = await createBooking({
        package: pkg._id, startDate: start, endDate: end, guests,
        specialRequests: specialRequests.trim() || undefined,
        couponCode: quote?.couponCode,
      });
      navigate(`/bookings/${res.data.data.booking._id}/pay`, { replace: true });
    } catch (err) {
      const message = getErrorMessage(err);
      setProblem(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[1120px] mx-auto px-6 pt-10 pb-24 flex flex-wrap gap-8 items-start">
      <div className="flex-[999_1_520px] min-w-0 grid gap-6">
        <Heading as="h1" title="Your booking details" second={pkg.title} className="[&_h1]:!text-[32px] min-[901px]:[&_h1]:!text-[44px]" />
        <div className="card p-7 grid gap-3.5 text-[15px]">
          <b className="text-lg">Your trip</b>
          <div className="flex justify-between gap-4"><span className="text-mut">Dates</span><span>{dateSpan(start, end)}</span></div>
          <div className="flex justify-between gap-4"><span className="text-mut">Guests</span><span>{guests}</span></div>
          <Link to={`/packages/${pkg._id}`} className="link self-start">Change dates or guests</Link>
        </div>
        <div className="card p-7 grid gap-3">
          <Textarea
            label="Special requests (optional)"
            rows={3}
            maxLength={300}
            placeholder="Early check-in, airport pickup, a quiet room"
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
          />
          <span className="text-xs text-mut text-right">{specialRequests.length} / 300</span>
        </div>
        {problem && <p role="alert" className="px-4 py-3 rounded-xl bg-nob text-no text-sm font-medium">{problem}</p>}
        <Button className="w-full min-h-[54px] text-base" onClick={submit} loading={saving} disabled={!quote}>Continue to payment</Button>
      </div>

      <aside className="flex-[1_1_340px] max-w-[380px] w-full">
        <BookingSummary
          image={pkg.imageUrls[0]}
          title={pkg.title}
          subtitle={`${pkg.destination.name}${pkg.reviewCount ? ` · ★ ${pkg.avgRating.toFixed(1)}` : ''}`}
          dates={dateSpan(start, end)}
          guests={guests}
        >
          <CouponField applied={quote?.couponCode} error={couponError} onApply={setCoupon} onRemove={() => setCoupon('')} />
          {quote && <PriceRows label={unitText} q={quote} />}
          <p className="text-[13px] text-mut">{pkg.freeCancellation ? 'Free cancellation: you get a refund if you cancel before the start date.' : 'No refund if you cancel. You can still cancel before the start date.'}</p>
        </BookingSummary>
      </aside>
    </div>
  );
}
