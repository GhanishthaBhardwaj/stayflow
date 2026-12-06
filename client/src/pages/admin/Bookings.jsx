import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { listAllBookings } from '../../api/admin';
import Badge from '../../components/ui/Badge';
import Chip from '../../components/ui/Chip';
import Pagination from '../../components/Pagination';
import { SkeletonRows, EmptyState, ErrorState } from '../../components/ListState';
import { capitalise, dateSpan, formatPrice, paymentTone, statusTone } from '../../utils/format';

const filters = ['', 'pending', 'confirmed', 'completed', 'cancelled', 'rejected'];

export default function Bookings() {
  useTitle('All bookings');
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const page = Number(params.get('page')) || 1;
  const [search, setSearch] = useState('');
  const { data, loading, error, reload } = useFetch(() => listAllBookings({ status: status || undefined, search: search || undefined, page, limit: 10 }), [status, page, search]);
  const bookings = data?.bookings || [];

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: '', ...changes }).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next);
  };

  return (
    <div>
      <p className="eyebrow">Admin</p>
      <h1 className="serif text-[34px] leading-[1.15] mt-1.5">All bookings</h1>

      <div className="flex flex-wrap items-center justify-between gap-4 mt-8 mb-6">
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => <Chip key={f || 'all'} active={status === f} onClick={() => update({ status: f })}>{f ? capitalise(f) : 'All'}</Chip>)}
        </div>
        <input
          type="search"
          aria-label="Search bookings"
          placeholder="Search reference, guest or package"
          value={search}
          onChange={(e) => { setSearch(e.target.value); update({}); }}
          className="w-full sm:w-[300px] border border-line rounded-[20px] px-4 py-2.5 text-sm bg-white focus:outline-2 focus:outline-pine"
        />
      </div>

      {loading && <SkeletonRows count={4} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && bookings.length === 0 && <EmptyState title="No bookings found" text="Change the filter or the search to see more." />}
      {!loading && !error && bookings.length > 0 && (
        <div tabIndex={0} role="region" aria-label="Table" className="card overflow-x-auto mb-8">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="text-left text-[13px] font-medium text-mut">
                {['Reference', 'Guest', 'Package', 'Partner', 'Dates', 'Amount', 'Payment', 'Status'].map((h) => <th key={h} className="px-[18px] py-3.5 border-b border-line font-medium whitespace-nowrap">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b._id} className="border-b border-line last:border-0">
                  <td className="px-[18px] py-4 whitespace-nowrap"><Link to={`/traveller/bookings/${b._id}`} className="tap font-bold">{b.bookingRef}</Link></td>
                  <td className="px-[18px] py-4 whitespace-nowrap">{b.traveller?.name}</td>
                  <td className="px-[18px] py-4 min-w-[160px]">{b.package?.title}</td>
                  <td className="px-[18px] py-4 whitespace-nowrap">{b.provider?.name}</td>
                  <td className="px-[18px] py-4 whitespace-nowrap">{dateSpan(b.startDate, b.endDate)}</td>
                  <td className="px-[18px] py-4 whitespace-nowrap">{formatPrice(b.totalAmount)}</td>
                  <td className="px-[18px] py-4"><Badge tone={paymentTone[b.paymentStatus]}>{capitalise(b.paymentStatus)}</Badge></td>
                  <td className="px-[18px] py-4"><Badge tone={statusTone[b.status]}>{capitalise(b.status)}</Badge></td>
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
