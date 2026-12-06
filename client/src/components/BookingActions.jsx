import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { cancelBooking } from '../api/bookings';
import { getErrorMessage } from '../api/client';
import Button from './ui/Button';
import Modal from './ui/Modal';
import { hasStarted } from '../utils/format';

export const canCancel = (booking) => ['pending', 'confirmed'].includes(booking.status) && !hasStarted(booking.startDate);
export const needsPayment = (booking) => booking.status === 'pending' && ['unpaid', 'failed'].includes(booking.paymentStatus);
export const canReview = (booking) => booking.status === 'completed' && !booking.reviewed;

export default function BookingActions({ booking, onChanged }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const confirmCancel = async () => {
    setBusy(true);
    try {
      await cancelBooking(booking._id);
      toast.success(booking.paymentStatus === 'paid' && booking.package.freeCancellation ? 'Booking cancelled. Your payment will be refunded' : 'Booking cancelled');
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setConfirming(false);
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flex gap-2">
        {needsPayment(booking) && <Link to={`/bookings/${booking._id}/pay`}><Button small>Pay now</Button></Link>}
        {canReview(booking) && <Link to={`/traveller/bookings/${booking._id}/review`}><Button variant="dark" small>Write a review</Button></Link>}
        {canCancel(booking) && <Button variant="outline" small onClick={() => setConfirming(true)}>Cancel</Button>}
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
    </>
  );
}
