import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { CreditCard } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { getBooking } from '../../api/bookings';
import { createOrder, verifyPayment } from '../../api/payments';
import { getErrorMessage } from '../../api/client';
import { loadRazorpay } from '../../utils/razorpay';
import BookingSummary from '../../components/BookingSummary';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import { ErrorState } from '../../components/ListState';
import { dateSpan, formatPrice, nightsBetween } from '../../utils/format';

export default function Payment() {
  useTitle('Confirm and pay');
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(() => getBooking(id), [id]);
  const [paying, setPaying] = useState(false);

  if (loading && !data) return <div className="wrap py-20"><Spinner /></div>;
  if (error && !data) return <div className="wrap py-20"><ErrorState message={error} onRetry={reload} /></div>;

  const booking = data.booking;
  if (booking.paymentStatus === 'paid') return <Navigate to={`/bookings/${id}/confirmed`} replace />;
  if (booking.status !== 'pending') return <Navigate to={`/traveller/bookings/${id}`} replace />;

  const pkg = booking.package;
  const isStay = pkg.type === 'stay';
  const nights = nightsBetween(booking.startDate, booking.endDate);
  const unitLabel = isStay
    ? `${formatPrice(booking.unitPrice)} × ${nights} ${nights === 1 ? 'night' : 'nights'}`
    : `${formatPrice(booking.unitPrice)} × ${booking.guests} ${booking.guests === 1 ? 'guest' : 'guests'}`;

  const markFailed = async () => {
    try {
      await verifyPayment({ bookingId: booking._id, failed: true });
    } catch (err) {
      return;
    }
  };

  const pay = async () => {
    setPaying(true);
    try {
      if (!(await loadRazorpay())) {
        toast.error('Could not load Razorpay. Check your connection and try again');
        return;
      }
      const res = await createOrder(booking._id);
      const order = res.data.data.order;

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
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPaying(false);
      reload();
    }
  };

  return (
    <div className="wrap pt-11 pb-24 flex flex-wrap gap-14">
      <div className="flex-[1_1_540px] min-w-0">
        <Link to={`/packages/${pkg._id}`} className="tap text-[13px] text-mut">← Back to {isStay ? 'stay' : 'package'}</Link>
        <h1 className="serif text-[clamp(32px,4vw,40px)] leading-[1.08] mt-3.5 mb-8">Confirm and pay</h1>

        <h2 className="serif text-[22px] mb-4">Your booking</h2>
        <div className="card p-5 grid gap-3 text-sm">
          <div className="flex justify-between gap-4"><span className="text-mut">Name</span><span>{booking.traveller.name}</span></div>
          <div className="flex justify-between gap-4"><span className="text-mut">Email</span><span className="break-all text-right">{booking.traveller.email}</span></div>
          <div className="flex justify-between gap-4"><span className="text-mut">Booking reference</span><b className="tracking-[.04em]">{booking.bookingRef}</b></div>
          {booking.specialRequests && <div className="flex justify-between gap-4"><span className="text-mut">Special requests</span><span className="text-right">{booking.specialRequests}</span></div>}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mt-10 mb-4">
          <h2 className="serif text-[22px]">Payment</h2>
          <Badge tone="warn">Razorpay test mode · no real money</Badge>
        </div>
        <div className="card p-[22px]">
          <div className="flex gap-3.5">
            <CreditCard size={26} strokeWidth={1.7} className="shrink-0" />
            <div>
              <b>Pay securely with Razorpay</b>
              <p className="text-[13px] text-mut">
                UPI, cards and netbanking. Test payments use success@razorpay or a Razorpay test card. StayFlow never sees your card details.
              </p>
            </div>
          </div>
        </div>
        {booking.paymentStatus === 'failed' && (
          <p role="alert" className="mt-4 px-4 py-3 rounded-lg bg-nob text-no text-sm font-medium">The last payment attempt did not go through. You can try again.</p>
        )}
        <Button className="w-full mt-5 min-h-[54px] text-[15px]" onClick={pay} loading={paying}>
          {booking.paymentStatus === 'failed' ? 'Try again' : `Pay ${formatPrice(booking.totalAmount)} with Razorpay`}
        </Button>
      </div>

      <aside className="flex-[0_1_400px] self-start w-full">
        <BookingSummary
          image={pkg.imageUrls[0]}
          title={pkg.title}
          subtitle={`${pkg.destination.name}, ${pkg.destination.state}`}
          rows={[
            ['Dates', dateSpan(booking.startDate, booking.endDate)],
            ['Guests', booking.guests],
            [unitLabel, formatPrice(booking.totalAmount)],
          ]}
          total={formatPrice(booking.totalAmount)}
          note="You can cancel before the start date. The host confirms your booking after payment."
        />
      </aside>
    </div>
  );
}
