import { Link, Navigate, useParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { getBooking } from '../../api/bookings';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import { ErrorState } from '../../components/ListState';
import { capitalise, dateSpan, formatPrice, statusTone } from '../../utils/format';

export default function Confirmed() {
  useTitle('Booking sent');
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(() => getBooking(id), [id]);

  if (loading) return <div className="py-24"><Spinner /></div>;
  if (error) return <div className="wrap py-20"><ErrorState message={error} onRetry={reload} /></div>;

  const booking = data.booking;
  if (booking.paymentStatus !== 'paid') return <Navigate to={`/bookings/${id}/pay`} replace />;

  const pkg = booking.package;
  const rows = [
    ['Booking reference', <b key="ref" className="tracking-[.04em]">{booking.bookingRef}</b>],
    [pkg.type === 'stay' ? 'Stay' : pkg.type === 'tour' ? 'Tour' : 'Activity', `${pkg.title}, ${pkg.destination.name}`],
    ['Dates', `${dateSpan(booking.startDate, booking.endDate)} · ${booking.guests} ${booking.guests === 1 ? 'guest' : 'guests'}`],
    ['Paid', `${formatPrice(booking.totalAmount)} · ${booking.razorpayPaymentId}`],
    ['Status', <Badge key="status" tone={statusTone[booking.status]}>{capitalise(booking.status)}</Badge>],
  ];

  return (
    <div className="flex flex-wrap min-h-screen">
      <div className="flex-[1_1_480px] grid place-items-center px-8 py-16">
        <div className="max-w-[480px] w-full">
          <div className="w-16 h-16 rounded-full border-[1.5px] border-sun grid place-items-center mb-7">
            <Check size={28} strokeWidth={2} />
          </div>
          <p className="eyebrow">Booking request sent</p>
          <h1 className="serif text-[clamp(32px,4.4vw,42px)] leading-[1.08] mt-3 mb-3.5">You&apos;re almost on your way.</h1>
          <p className="text-mut text-base">Payment received (test). {booking.provider.name} will confirm your booking shortly.</p>
          <div className="my-8 border-y border-line py-5 grid gap-3 text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4"><span className="text-mut">{label}</span><span className="text-right">{value}</span></div>
            ))}
          </div>
          <div className="flex flex-wrap gap-4">
            <Link to="/traveller/bookings"><Button>View my bookings</Button></Link>
            <Link to="/traveller/trips"><Button variant="outline">Open trip plan</Button></Link>
          </div>
        </div>
      </div>
      <div className="flex-[1_1_420px] relative min-h-[360px]">
        <div className="ph absolute inset-0 rounded-none"><img src="/images/sunset.jpg" alt="" /></div>
      </div>
    </div>
  );
}
