import { Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { useAuth } from '../../context/AuthContext';
import { myPackages } from '../../api/packages';
import { providerBookings } from '../../api/bookings';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import StatCard from '../../components/StatCard';
import ProviderBookingTable from '../../components/ProviderBookingTable';
import { SkeletonRows, ErrorState } from '../../components/ListState';
import { formatPrice, typeLabel } from '../../utils/format';

const statusTone = { published: 'ok', draft: 'warn', paused: 'muted' };

const load = () => Promise.all([myPackages({ limit: 4 }), providerBookings({ limit: 5 })]).then(([packages, bookings]) => ({
  data: { data: { packages: packages.data.data.packages, packagesTotal: packages.data.data.pagination.total, bookings: bookings.data.data.bookings, summary: bookings.data.data.summary } },
}));

export default function Dashboard() {
  useTitle('Partner dashboard');
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(load, []);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Partner dashboard</p>
          <h1 className="serif text-[34px] leading-[1.15] mt-1.5">{user.name}</h1>
        </div>
        <Link to="/partner/packages/new"><Button>Add a package</Button></Link>
      </div>

      {loading && <div className="mt-8"><SkeletonRows count={3} /></div>}
      {error && <div className="mt-8"><ErrorState message={error} onRetry={reload} /></div>}
      {!loading && !error && (
        <>
          <div className="flex flex-wrap gap-4 mt-8">
            <StatCard label="Packages" value={data.packagesTotal} />
            <StatCard label="Total bookings" value={data.summary.total} />
            <StatCard label="Awaiting your reply" value={data.summary.pending} highlight />
            <StatCard label="Earnings (test)" value={data.summary.earnings} money />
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
