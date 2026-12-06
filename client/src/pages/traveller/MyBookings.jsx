import { Link, useSearchParams } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { myBookings } from '../../api/bookings';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import BookingActions, { needsPayment } from '../../components/BookingActions';
import Pagination from '../../components/Pagination';
import { SkeletonRows, EmptyState, ErrorState } from '../../components/ListState';
import { capitalise, dateSpan, formatPrice, statusTone } from '../../utils/format';

const filters = ['', 'pending', 'confirmed', 'completed', 'cancelled', 'rejected'];

export default function MyBookings() {
  useTitle('My bookings');
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const page = Number(params.get('page')) || 1;
  const { data, loading, error, reload } = useFetch(() => myBookings({ status: status || undefined, page, limit: 8 }), [status, page]);
  const bookings = data?.bookings || [];
  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: '', ...changes }).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Traveller</p>
          <h1 className="serif text-[34px] leading-[1.15] mt-1.5">My bookings</h1>
        </div>
        <Link to="/packages"><Button>Find a stay or experience</Button></Link>
      </div>

      <div className="flex flex-wrap gap-2 mt-8 mb-6">
        {filters.map((f) => <Chip key={f || 'all'} active={status === f} onClick={() => update({ status: f })}>{f ? capitalise(f) : 'All'}</Chip>)}
      </div>

      {loading && <SkeletonRows count={4} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && bookings.length === 0 && (
        <EmptyState
          title={status ? `No ${status} bookings` : 'No bookings yet'}
          text="Pick a stay, tour or activity and request your dates."
          action={<Link to="/packages"><Button small>Browse packages</Button></Link>}
        />
      )}
      {!loading && !error && bookings.length > 0 && (
        <div tabIndex={0} role="region" aria-label="Table" className="card overflow-x-auto mb-8">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="text-left text-[13px] font-medium text-mut">
                {['Reference', 'Stay or experience', 'Dates', 'Amount', 'Status', ''].map((h) => <th key={h} className="px-[18px] py-3.5 border-b border-line font-medium whitespace-nowrap">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b._id} className="border-b border-line last:border-0">
                  <td className="px-[18px] py-4 whitespace-nowrap"><Link to={`/traveller/bookings/${b._id}`} className="tap font-bold">{b.bookingRef}</Link></td>
                  <td className="px-[18px] py-4 min-w-[200px]">{b.package.title}, {b.package.destination?.name}</td>
                  <td className="px-[18px] py-4 whitespace-nowrap">{dateSpan(b.startDate, b.endDate)}</td>
                  <td className="px-[18px] py-4 whitespace-nowrap">{formatPrice(b.totalAmount)}</td>
                  <td className="px-[18px] py-4 whitespace-nowrap">
                    <Badge tone={statusTone[b.status]}>{capitalise(b.status)}</Badge>
                    {needsPayment(b) && <p className="text-xs text-wa mt-1.5">Payment due</p>}
                  </td>
                  <td className="px-[18px] py-4">
                    <BookingActions booking={b} onChanged={reload} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination pagination={data?.pagination} onChange={(p) => update({ page: p > 1 ? String(p) : '' })} />

    </div>
  );
}
