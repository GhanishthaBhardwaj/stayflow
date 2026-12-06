import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { getBooking, cancelBooking } from '../../api/bookings';
import { getErrorMessage } from '../../api/client';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import { ErrorState } from '../../components/ListState';
import { canCancel, canReview, needsPayment } from '../../components/BookingActions';
import { capitalise, dateSpan, formatPrice, nightsBetween, paymentTone, statusTone } from '../../utils/format';

export default function BookingDetail() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(() => getBooking(id), [id]);
  const booking = data?.booking;
  useTitle(booking ? `Booking ${booking.bookingRef}` : 'Booking');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  if (loading && !booking) return <Spinner />;
  if (error && !booking) return <ErrorState message={error} onRetry={reload} />;

  const pkg = booking.package;
  const nights = nightsBetween(booking.startDate, booking.endDate);
  const rows = [
    ['Stay or experience', <Link key="p" to={`/packages/${pkg._id}`} className="link">{pkg.title}</Link>],
    ['Destination', `${pkg.destination.name}, ${pkg.destination.state}`],
    ['Host', booking.provider.name],
    ['Dates', dateSpan(booking.startDate, booking.endDate)],
    ['Guests', booking.guests],
    [pkg.type === 'stay' ? `${formatPrice(booking.unitPrice)} × ${nights} ${nights === 1 ? 'night' : 'nights'}` : `${formatPrice(booking.unitPrice)} × ${booking.guests} ${booking.guests === 1 ? 'guest' : 'guests'}`, formatPrice(booking.totalAmount)],
    ['Payment', <Badge key="pay" tone={paymentTone[booking.paymentStatus]}>{capitalise(booking.paymentStatus)}</Badge>],
    ...(booking.specialRequests ? [['Special requests', booking.specialRequests]] : []),
    ...(booking.razorpayPaymentId ? [['Payment id', booking.razorpayPaymentId]] : []),
    ...(booking.cancelReason ? [[booking.status === 'rejected' ? 'Reason from host' : 'Cancel reason', booking.cancelReason]] : []),
  ];

  const confirmCancel = async () => {
    setBusy(true);
    try {
      await cancelBooking(booking._id);
      toast.success(booking.paymentStatus === 'paid' && booking.package.freeCancellation ? 'Booking cancelled. Your payment will be refunded' : 'Booking cancelled');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setConfirming(false);
      setBusy(false);
    }
  };

  return (
    <div>
      <Link to="/traveller/bookings" className="tap text-[13px] text-mut">← Back to my bookings</Link>
      <div className="flex flex-wrap items-end justify-between gap-4 mt-3.5">
        <div>
          <p className="eyebrow">Booking</p>
          <h1 className="serif text-[34px] leading-[1.15] mt-1.5 tracking-[.01em]">{booking.bookingRef}</h1>
        </div>
        <Badge tone={statusTone[booking.status]}>{capitalise(booking.status)}</Badge>
      </div>

      <div className="flex flex-wrap gap-6 mt-8">
        <div className="flex-[1_1_480px] grid gap-6 content-start min-w-0">
          <div className="card p-6">
            <h2 className="serif text-[22px] mb-4">Details</h2>
            <div className="grid gap-3 text-sm">
              {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4"><span className="text-mut">{label}</span><span className="text-right">{value}</span></div>
              ))}
            </div>
          </div>
          <div className="card p-6">
            <h2 className="serif text-[22px] mb-4">Status history</h2>
            <ol className="grid gap-3 text-sm">
              {booking.statusHistory.map((h) => (
                <li key={h._id} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-3"><Badge tone={statusTone[h.status]}>{capitalise(h.status)}</Badge><span className="text-mut">by {h.bySystem ? 'system' : h.by?.name || 'StayFlow'}</span></span>
                  <span className="text-mut">{format(new Date(h.at), 'd MMM yyyy, h:mm a')}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <aside className="flex-[0_1_320px] w-full self-start grid gap-3">
          {needsPayment(booking) && (
            <Link to={`/bookings/${booking._id}/pay`}><Button className="w-full">{booking.paymentStatus === 'failed' ? 'Try payment again' : 'Pay now'}</Button></Link>
          )}
          {canReview(booking) && <Link to={`/traveller/bookings/${booking._id}/review`}><Button variant="dark" className="w-full">Write a review</Button></Link>}
          {canCancel(booking) && <Button variant="outline" onClick={() => setConfirming(true)}>Cancel booking</Button>}
          <Link to={`/packages/${pkg._id}`}><Button variant="outline" className="w-full">View {pkg.type === 'stay' ? 'stay' : 'package'}</Button></Link>
        </aside>
      </div>

      <Modal
        open={confirming}
        title="Cancel this booking?"
        message={`${booking.bookingRef} will be cancelled.${booking.paymentStatus === 'paid' ? (booking.package.freeCancellation ? ' Your test payment is marked as refunded.' : ' This package has no free cancellation, so there is no refund.') : ''} This cannot be undone.`}
        confirmText="Cancel booking"
        loading={busy}
        onConfirm={confirmCancel}
        onClose={() => setConfirming(false)}
      />
    </div>
  );
}
