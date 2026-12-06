import { Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { useAuth } from '../../context/AuthContext';
import { myPackages } from '../../api/packages';
import { providerBookings, providerStats } from '../../api/bookings';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { RevenueChart, StatusChart } from '../../components/Charts';
import Heading from '../../components/ui/Heading';
import StatCard from '../../components/StatCard';
import ProviderBookingTable from '../../components/ProviderBookingTable';
import { SkeletonRows, ErrorState } from '../../components/ListState';
import { formatPrice, typeLabel } from '../../utils/format';

const statusTone = { published: 'ok', draft: 'warn', paused: 'muted' };

const load = () => Promise.all([myPackages({ limit: 4 }), providerBookings({ limit: 5 }), providerStats()]).then(([packages, bookings, stats]) => ({
  data: { data: { packages: packages.data.data.packages, packagesTotal: packages.data.data.pagination.total, bookings: bookings.data.data.bookings, summary: bookings.data.data.summary, stats: stats.data.data } },
}));

export default function Dashboard() {
  useTitle('Partner dashboard');
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(load, []);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Heading as="h1" title={`${user.name}.`} second={data ? `${data.summary.pending} ${data.summary.pending === 1 ? 'request needs' : 'requests need'} you.` : 'Your listings at a glance.'} className="[&_h1]:!text-[32px] min-[901px]:[&_h1]:!text-[44px] [&_h1]:!leading-[1.05]" />
        <Link to="/partner/packages/new"><Button>+ Add package</Button></Link>
      </div>

      {loading && <div className="mt-8"><SkeletonRows count={3} /></div>}
      {error && <div className="mt-8"><ErrorState message={error} onRetry={reload} /></div>}
      {!loading && !error && (
        <>
          <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(200px,1fr))] mt-8">
            <StatCard label="Revenue this month" value={data.stats.revenueThisMonth} money />
            <StatCard label="Occupancy" value={data.stats.occupancy} suffix="%" />
            <StatCard label="Average booking" value={data.stats.averageBooking} money />
            <StatCard label="Cancellation rate" value={data.stats.cancellationRate} suffix="%" />
          </div>
          <div className="flex flex-wrap gap-5 mt-5">
            <div className="card flex-[2_1_480px] min-w-0 p-6 grid gap-4">
              <div className="flex justify-between items-center"><b className="text-lg">Revenue by month</b><span className="text-[13px] text-mut">Paid bookings</span></div>
              <RevenueChart months={data.stats.revenueByMonth} />
            </div>
            <div className="card flex-[1_1_280px] min-w-0 p-6 grid gap-4 content-start">
              <b className="text-lg">Bookings by status</b>
              <StatusChart counts={data.stats.bookingsByStatus} />
            </div>
          </div>

          <div className="flex items-end justify-between mt-12 mb-5">
            <h2 className="serif text-[26px]">Booking requests</h2>
            <Link to="/partner/bookings" className="link text-sm">All requests</Link>
          </div>
          {data.bookings.length === 0 ? (
            <div className="card p-8 text-mut">No booking requests yet. They appear here once a traveller books and pays.</div>
          ) : (
            <ProviderBookingTable bookings={data.bookings} onChanged={reload} />
          )}

          <div className="flex items-end justify-between mt-12 mb-5">
            <h2 className="serif text-[26px]">My packages</h2>
            <Link to="/partner/packages" className="link text-sm">All packages</Link>
          </div>
          {data.packages.length === 0 ? (
            <div className="card p-8 text-mut">You have no packages yet. <Link to="/partner/packages/new" className="link">Add one</Link>.</div>
          ) : (
            <div className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
              {data.packages.map((pkg) => (
                <div key={pkg._id} className="card flex items-center gap-4 p-3.5">
                  <div className="ph relative rounded-photo w-24 h-[76px] shrink-0"><img src={pkg.imageUrls[0]} alt={pkg.title} loading="lazy" /></div>
                  <div className="flex-1 min-w-0">
                    <b>{pkg.title}</b>
                    <p className="text-[13px] text-mut">{typeLabel[pkg.type]} · {formatPrice(pkg.price)} / {pkg.priceUnit.replace('per ', '')}</p>
                    <span className="mt-1.5 inline-block"><Badge tone={statusTone[pkg.status]}>{pkg.status.charAt(0).toUpperCase() + pkg.status.slice(1)}</Badge></span>
                  </div>
                  <Link to={`/partner/packages/${pkg._id}/edit`}><Button variant="outline" small>Edit</Button></Link>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
