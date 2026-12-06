import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { getBooking } from '../../api/bookings';
import { createOrder, getPaymentMode, verifyPayment } from '../../api/payments';
import { getErrorMessage } from '../../api/client';
import { loadRazorpay } from '../../utils/razorpay';
import BookingSummary from '../../components/BookingSummary';
import PriceRows from '../../components/PriceRows';
import Button from '../../components/ui/Button';
import Heading from '../../components/ui/Heading';
import Spinner from '../../components/ui/Spinner';
import { ErrorState } from '../../components/ListState';
import { dateSpan, formatPrice, nightsBetween } from '../../utils/format';

const methods = [
  { value: 'upi', label: 'UPI', hint: 'Use success@razorpay in test mode' },
  { value: 'card', label: 'Card', hint: 'Card details go to Razorpay, never to StayFlow' },
];

export default function Payment() {
  useTitle('Confirm and pay');
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(() => getBooking(id), [id]);
  const { data: modeData } = useFetch(() => getPaymentMode(), []);
  const [paying, setPaying] = useState(false);
  const [method, setMethod] = useState('upi');

  if ((loading && !data) || !modeData) return <div className="wrap py-20"><Spinner /></div>;
  if (error && !data) return <div className="wrap py-20"><ErrorState message={error} onRetry={reload} /></div>;

  const booking = data.booking;
  if (booking.paymentStatus === 'paid') return <Navigate to={`/bookings/${id}/confirmed`} replace />;
  if (booking.status !== 'pending') return <Navigate to={`/traveller/bookings/${id}`} replace />;

  const mock = modeData.mode === 'mock';
  const pkg = booking.package;
  const isStay = pkg.type === 'stay';
  const units = isStay ? nightsBetween(booking.startDate, booking.endDate) : booking.guests;
  const unitLabel = `${formatPrice(booking.unitPrice)} × ${units} ${isStay ? (units === 1 ? 'night' : 'nights') : units === 1 ? 'guest' : 'guests'}`;

  const markFailed = async () => {
    try {
      await verifyPayment({ bookingId: booking._id, failed: true });
    } catch (err) {
      return;
    }
  };

  const payMock = async () => {
    await createOrder(booking._id);
    await verifyPayment({ bookingId: booking._id, mock: true });
    toast.success('Payment received');
    navigate(`/bookings/${booking._id}/confirmed`, { replace: true });
  };

  const failMock = async () => {
    setPaying(true);
    await markFailed();
    toast.error('Payment failed. You can try again');
    setPaying(false);
    reload();
  };

  const payRazorpay = async () => {
    const res = await createOrder(booking._id);
    const order = res.data.data.order;
    if (!(await loadRazorpay())) {
      toast.error('Could not load Razorpay. Check your connection and try again');
      return;
    }
    await new Promise((resolve) => {
      let finished = false;
      const done = () => {
        finished = true;
        resolve();
      };
      const checkout = new window.Razorpay({
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: 'StayFlow',
        description: pkg.title,
        prefill: { name: user.name, email: user.email, contact: user.phone || '' },
        theme: { color: '#0F1B2D' },
        handler: async (response) => {
          try {
            await verifyPayment({ bookingId: booking._id, ...response });
            toast.success('Payment received');
            navigate(`/bookings/${booking._id}/confirmed`, { replace: true });
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
          done();
        },
        modal: {
          ondismiss: async () => {
            if (finished) return;
            await markFailed();
            toast.error('Payment was not completed. You can try again');
            done();
          },
        },
      });
      checkout.on('payment.failed', async () => {
        await markFailed();
        toast.error('Payment failed. You can try again');
      });
      checkout.open();
    });
  };

  const pay = async () => {
    setPaying(true);
    try {
      await (mock ? payMock() : payRazorpay());
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPaying(false);
      reload();
    }
  };

  return (
    <div className="max-w-[1120px] mx-auto px-6 pt-10 pb-24 flex flex-wrap gap-8 items-start">
      <div className="flex-[999_1_520px] min-w-0 grid gap-6">
        <Heading as="h1" title="Confirm and pay" second={`Booking ${booking.bookingRef}`} className="[&_h1]:!text-[32px] min-[901px]:[&_h1]:!text-[44px]" />

        <div className="card p-7 grid gap-3 text-[15px]">
          <b className="text-lg">Your details</b>
          <div className="flex justify-between gap-4"><span className="text-mut">Name</span><span>{booking.traveller.name}</span></div>
          <div className="flex justify-between gap-4"><span className="text-mut">Email</span><span className="break-all text-right">{booking.traveller.email}</span></div>
          {booking.specialRequests && <div className="flex justify-between gap-4"><span className="text-mut">Special requests</span><span className="text-right">{booking.specialRequests}</span></div>}
        </div>

        <div className="card p-7 grid gap-[18px]">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <b className="text-lg">Payment</b>
            <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-wab text-wa">
              {mock ? 'Test mode, no real money' : 'Razorpay test mode, no real money'}
            </span>
          </div>
          {methods.map((m) => (
            <label key={m.value} className={`flex gap-3.5 items-center p-4 rounded-[14px] text-[15px] cursor-pointer ${method === m.value ? 'border-[1.5px] border-ink' : 'border border-line'}`}>
              <input type="radio" name="method" checked={method === m.value} onChange={() => setMethod(m.value)} className="w-[18px] h-[18px] accent-ink" />
              <span className="flex-1"><b>{m.label}</b><br /><span className="text-[13px] text-mut">{m.hint}</span></span>
            </label>
          ))}
          {booking.paymentStatus === 'failed' && (
            <p role="alert" className="px-4 py-3 rounded-xl bg-nob text-no text-sm font-medium">The last payment attempt did not go through. You can try again.</p>
          )}
          <Button className="w-full min-h-[54px] text-base" onClick={pay} loading={paying}>
            {booking.paymentStatus === 'failed' ? 'Try again' : `Pay ${formatPrice(booking.totalAmount)}`}
          </Button>
          {mock && (
            <button type="button" onClick={failMock} disabled={paying} className="bg-transparent border-0 text-[13px] text-mut underline py-2">Simulate a failed payment</button>
          )}
        </div>
      </div>

      <aside className="flex-[1_1_340px] max-w-[380px] w-full">
        <BookingSummary
          image={pkg.imageUrls[0]}
          title={pkg.title}
          subtitle={`${pkg.destination.name}, ${pkg.destination.state}`}
          dates={dateSpan(booking.startDate, booking.endDate)}
          guests={booking.guests}
        >
          <PriceRows label={unitLabel} q={{ ...booking, baseAmount: booking.baseAmount ?? booking.totalAmount, gstPercent: 0 }} />
        </BookingSummary>
      </aside>
    </div>
  );
}
