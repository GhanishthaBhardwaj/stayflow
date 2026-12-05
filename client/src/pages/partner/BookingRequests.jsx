import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { providerBookings, updateBookingStatus } from '../../api/bookings';
import { getErrorMessage } from '../../api/client';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/Pagination';
import { SkeletonRows, EmptyState, ErrorState } from '../../components/ListState';
import { capitalise, dateSpan, formatPrice, hasEnded, paymentTone, statusTone } from '../../utils/format';

const filters = ['', 'pending', 'confirmed', 'completed', 'cancelled', 'rejected'];

export default function BookingRequests() {
  useTitle('Booking requests');
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const page = Number(params.get('page')) || 1;
  const { data, loading, error, reload } = useFetch(() => providerBookings({ status: status || undefined, page, limit: 8 }), [status, page]);
  const bookings = data?.bookings || [];
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: '', ...changes }).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next);
  };

  const act = async (booking, body, message) => {
    setBusy(true);
    try {
      await updateBookingStatus(booking._id, body);
      toast.success(message);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const reject = async () => {
    await act(rejecting, { status: 'rejected', reason: reason.trim() }, 'Booking rejected');
    setRejecting(null);
    setReason('');
  };

  return (
    <div>
      <div>
        <p className="eyebrow">Partner</p>
        <h1 className="serif text-[34px] leading-[1.15] mt-1.5">Booking requests</h1>
      </div>

      <div className="flex flex-wrap gap-2 mt-8 mb-6">
        {filters.map((f) => <Chip key={f || 'all'} active={status === f} onClick={() => update({ status: f })}>{f ? capitalise(f) : 'All'}</Chip>)}
      </div>

      {loading && <SkeletonRows count={4} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && bookings.length === 0 && (
        <EmptyState
          title={status ? `No ${status} bookings` : 'No booking requests yet'}
          text="Requests for your packages appear here once a traveller books and pays."
          action={<Link to="/partner/packages"><Button small>View my packages</Button></Link>}
        />
      )}
      {!loading && !error && bookings.length > 0 && (
        <div className="card overflow-x-auto mb-8">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="text-left text-[13px] font-medium text-mut">
                {['Reference', 'Guest', 'Package', 'Dates', 'Payment', 'Status', 'Action'].map((h) => <th key={h} className="px-[18px] py-3.5 border-b border-line font-medium whitespace-nowrap">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b._id} className="border-b border-line last:border-0">
                  <td className="px-[18px] py-4 whitespace-nowrap"><b>{b.bookingRef}</b></td>
                  <td className="px-[18px] py-4 whitespace-nowrap">{b.traveller?.name}</td>
                  <td className="px-[18px] py-4 min-w-[160px]">{b.package?.title}</td>
                  <td className="px-[18px] py-4 whitespace-nowrap">{dateSpan(b.startDate, b.endDate)} · {b.guests}</td>
                  <td className="px-[18px] py-4 whitespace-nowrap"><Badge tone={paymentTone[b.paymentStatus]}>{capitalise(b.paymentStatus)}</Badge></td>
                  <td className="px-[18px] py-4 whitespace-nowrap">
                    <Badge tone={statusTone[b.status]}>{capitalise(b.status)}</Badge>
                    {b.status === 'pending' && <span className="block text-xs text-mut mt-1">{formatPrice(b.totalAmount)}</span>}
                  </td>
                  <td className="px-[18px] py-4">
                    <div className="flex gap-1.5">
                      {b.status === 'pending' && (
                        <>
                          <Button variant="dark" small disabled={busy || b.paymentStatus !== 'paid'} title={b.paymentStatus !== 'paid' ? 'Waiting for the traveller to pay' : ''} onClick={() => act(b, { status: 'confirmed' }, 'Booking confirmed')}>Confirm</Button>
                          <Button variant="outline" small disabled={busy} onClick={() => setRejecting(b)}>Reject</Button>
                        </>
                      )}
                      {b.status === 'confirmed' && (
                        <Button variant="outline" small disabled={busy || !hasEnded(b.endDate)} title={!hasEnded(b.endDate) ? 'Available after the end date' : ''} onClick={() => act(b, { status: 'completed' }, 'Booking marked completed')}>Mark completed</Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination pagination={data?.pagination} onChange={(p) => update({ page: p > 1 ? String(p) : '' })} />

      <Modal
        open={Boolean(rejecting)}
        title="Reject this booking?"
        message={rejecting ? `${rejecting.bookingRef} from ${rejecting.traveller?.name}.${rejecting.paymentStatus === 'paid' ? ' The test payment will be marked as refunded.' : ''}` : ''}
        confirmText="Reject booking"
        loading={busy}
        disabled={reason.trim().length < 3}
        onConfirm={reject}
        onClose={() => { setRejecting(null); setReason(''); }}
      >
        <label className="block text-xs font-semibold text-mut mt-4">
          Reason for the traveller
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            className="block w-full mt-1.5 border border-line rounded-md px-3.5 py-3 text-[15px] font-medium text-ink bg-white focus:outline-2 focus:outline-pine"
          />
        </label>
      </Modal>
    </div>
  );
}
