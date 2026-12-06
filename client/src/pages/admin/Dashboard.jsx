import { Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { getStats } from '../../api/admin';
import { listDestinations } from '../../api/destinations';
import Button from '../../components/ui/Button';
import { RevenueChart, StatusChart } from '../../components/Charts';
import Heading from '../../components/ui/Heading';
import StatCard from '../../components/StatCard';
import UsersTable from '../../components/UsersTable';
import { SkeletonRows, ErrorState } from '../../components/ListState';
import { categoryLabel, shortBestTime } from '../../utils/format';

const load = () => Promise.all([getStats(), listDestinations({ limit: 3, sort: 'newest' })]).then(([stats, destinations]) => ({
  data: { data: { stats: stats.data.data, destinations: destinations.data.data.destinations } },
}));

export default function Dashboard() {
  useTitle('Admin dashboard');
  const { data, loading, error, reload } = useFetch(load, []);

  return (
    <div>
      <Heading as="h1" title="Platform overview." second="Users, listings and bookings." className="[&_h1]:!text-[32px] min-[901px]:[&_h1]:!text-[44px] [&_h1]:!leading-[1.05]" />

      {loading && <div className="mt-8"><SkeletonRows count={3} /></div>}
      {error && <div className="mt-8"><ErrorState message={error} onRetry={reload} /></div>}
      {!loading && !error && (
        <>
          <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(170px,1fr))] mt-8">
            <StatCard label="Users" value={data.stats.users.total} />
            <StatCard label="Partners" value={data.stats.users.provider} />
            <StatCard label="Destinations" value={data.stats.destinations} />
            <StatCard label="Packages" value={data.stats.packages.total} />
            <StatCard label="Bookings" value={data.stats.bookings.total} />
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

          <div className="flex flex-wrap gap-6 mt-5 items-start">
            <section className="card flex-[2_1_480px] min-w-0 p-6">
              <UsersTable limit={4} paginated={false} heading="Users" />
            </section>
            <section className="card flex-[1_1_300px] min-w-0 p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="serif text-[24px]">Destinations</h2>
                <Link to="/admin/destinations/new"><Button variant="dark" small>Add</Button></Link>
              </div>
              <div className="grid gap-4">
                {data.destinations.map((d) => (
                  <div key={d._id} className="flex items-center gap-3.5">
                    <div className="ph relative rounded-[10px] w-[60px] h-[46px] shrink-0"><img src={d.imageUrls?.[0]} alt={d.name} loading="lazy" /></div>
                    <div className="flex-1 min-w-0">
                      <b className="block">{d.name}</b>
                      <span className="text-[13px] text-mut">{categoryLabel[d.category]} · {shortBestTime(d.bestTimeToVisit)}</span>
                    </div>
                    <Link to={`/admin/destinations/${d.slug}/edit`}><Button variant="outline" small>Edit</Button></Link>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
