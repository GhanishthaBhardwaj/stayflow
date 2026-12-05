import { Link, useSearchParams } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { providerBookings } from '../../api/bookings';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import ProviderBookingTable from '../../components/ProviderBookingTable';
import Pagination from '../../components/Pagination';
import { SkeletonRows, EmptyState, ErrorState } from '../../components/ListState';
import { capitalise } from '../../utils/format';

const filters = ['', 'pending', 'confirmed', 'completed', 'cancelled', 'rejected'];

export default function BookingRequests() {
  useTitle('Booking requests');
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const page = Number(params.get('page')) || 1;
  const { data, loading, error, reload } = useFetch(() => providerBookings({ status: status || undefined, page, limit: 8 }), [status, page]);
  const bookings = data?.bookings || [];
  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: '', ...changes }).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next);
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
      {!loading && !error && bookings.length > 0 && <ProviderBookingTable bookings={bookings} onChanged={reload} />}
      <Pagination pagination={data?.pagination} onChange={(p) => update({ page: p > 1 ? String(p) : '' })} />

    </div>
  );
}
