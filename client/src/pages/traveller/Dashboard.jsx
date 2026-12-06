import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { useAuth } from '../../context/AuthContext';
import { listTrips } from '../../api/trips';
import { myBookings } from '../../api/bookings';
import { listWishlist } from '../../api/wishlist';
import { recommendedPackages } from '../../api/packages';
import PackageCard from '../../components/PackageCard';
import Heading from '../../components/ui/Heading';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import StatCard from '../../components/StatCard';
import BookingActions, { needsPayment } from '../../components/BookingActions';
import { SkeletonRows, ErrorState } from '../../components/ListState';
import { capitalise, dateSpan, formatPrice, formatRange, statusTone, tripStatus } from '../../utils/format';

const load = () => Promise.all([listTrips({ limit: 50 }), myBookings({ limit: 50 }), listWishlist(), recommendedPackages()]).then(([trips, bookings, wishlist, recommended]) => ({
  data: { data: { trips: trips.data.data.trips, bookings: bookings.data.data.bookings, wishlist: wishlist.data.data.wishlist, recommended: recommended.data.data } },
}));

export default function Dashboard() {
  useTitle('Traveller dashboard');
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(load, []);

  const trips = data?.trips || [];
  const bookings = data?.bookings || [];
  const upcoming = trips.filter((t) => tripStatus(t).label !== 'Past');
  const completed = trips.filter((t) => tripStatus(t).label === 'Past');
  const active = bookings.filter((b) => ['pending', 'confirmed'].includes(b.status));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Heading as="h1" title={`Welcome back, ${user.name.split(' ')[0]}.`} second={format(new Date(), 'EEEE, d MMMM')} className="[&_h1]:!text-[32px] min-[901px]:[&_h1]:!text-[44px] [&_h1]:!leading-[1.05]" />
        <Link to="/traveller/trips/new"><Button>Plan a new trip</Button></Link>
      </div>

      {loading && <div className="mt-8"><SkeletonRows count={3} /></div>}
      {error && <div className="mt-8"><ErrorState message={error} onRetry={reload} /></div>}
      {!loading && !error && (
        <>
          <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(180px,1fr))] mt-8">
            <StatCard label="Upcoming trips" value={upcoming.length} />
            <StatCard label="Active bookings" value={active.length} />
            <StatCard label="Wishlist" value={data.wishlist.length} />
            <StatCard label="Completed trips" value={completed.length} />
          </div>

          <div className="flex items-end justify-between mt-12 mb-5">
            <h2 className="serif text-[26px]">Upcoming trips</h2>
            <Link to="/traveller/trips" className="link text-sm">All trips</Link>
          </div>
          {upcoming.length === 0 ? (
            <div className="card p-8 text-mut">No upcoming trips. <Link to="/traveller/trips/new" className="link">Plan one</Link> and add activities day by day.</div>
          ) : (
            <div className="grid gap-5 grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
              {upcoming.slice(0, 3).map((trip) => {
                const status = tripStatus(trip);
                return (
                  <Link key={trip._id} to={`/traveller/trips/${trip._id}`} className="lift bg-white rounded-3xl overflow-hidden block">
                    <div className="ph relative h-[170px]"><img src={trip.destination?.imageUrls?.[0]} alt={trip.destination?.name} loading="lazy" /></div>
                    <div className="px-5 py-[18px]">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="serif text-[19px]">{trip.title}</h3>
                        <Badge tone={status.tone}>{status.label}</Badge>
                      </div>
                      <p className="text-[13px] text-mut mt-1">{formatRange(trip.startDate, trip.endDate)} · {trip.dayCount} days · {trip.itemCount} {trip.itemCount === 1 ? 'item' : 'items'}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          <div className="flex items-end justify-between mt-12 mb-5">
            <h2 className="serif text-[26px]">My bookings</h2>
            <Link to="/traveller/bookings" className="link text-sm">All bookings</Link>
          </div>
          {bookings.length === 0 ? (
            <div className="card p-8 text-mut">No bookings yet. <Link to="/packages" className="link">Browse packages</Link> and request your dates.</div>
          ) : (
            <div tabIndex={0} role="region" aria-label="Table" className="card overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="text-left text-[13px] font-medium text-mut">
                    {['Reference', 'Stay or experience', 'Dates', 'Amount', 'Status', ''].map((h) => <th key={h} className="px-[18px] py-3.5 border-b border-line font-medium whitespace-nowrap">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {bookings.slice(0, 4).map((b) => (
                    <tr key={b._id} className="border-b border-line last:border-0">
                      <td className="px-[18px] py-4 whitespace-nowrap"><Link to={`/traveller/bookings/${b._id}`} className="tap font-bold">{b.bookingRef}</Link></td>
                      <td className="px-[18px] py-4 min-w-[200px]">{b.package.title}, {b.package.destination?.name}</td>
                      <td className="px-[18px] py-4 whitespace-nowrap">{dateSpan(b.startDate, b.endDate)}</td>
                      <td className="px-[18px] py-4 whitespace-nowrap">{formatPrice(b.totalAmount)}</td>
                      <td className="px-[18px] py-4 whitespace-nowrap">
                        <Badge tone={statusTone[b.status]}>{capitalise(b.status)}</Badge>
                        {needsPayment(b) && <p className="text-xs text-wa mt-1.5">Payment due</p>}
                      </td>
                      <td className="px-[18px] py-4"><BookingActions booking={b} onChanged={reload} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-12 mb-5">
            <h2 className="serif text-[26px]">Recommended for you <span className="h2l inline">{data.recommended.personal ? '· based on your trips' : '· top rated'}</span></h2>
          </div>
          {data.recommended.packages.length > 0 && (
            <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(240px,1fr))]">
              {data.recommended.packages.map((p) => <PackageCard key={p._id} pkg={p} />)}
            </div>
          )}
        </>
      )}
    </div>
  );
}
