import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import useWishlist from '../../hooks/useWishlist';
import useTitle from '../../hooks/useTitle';
import { listDestinations } from '../../api/destinations';
import { listPackages } from '../../api/packages';
import { getPublicStats } from '../../api/stats';
import DestinationCard from '../../components/DestinationCard';
import PackageCard from '../../components/PackageCard';
import Navbar from '../../components/layout/Navbar';
import Heading from '../../components/ui/Heading';
import { SkeletonGrid, EmptyState, ErrorState } from '../../components/ListState';

const heading = ['Discover', 'India', 'with', 'confidence'];
const popular = ['Udaipur', 'Munnar', 'Gokarna', 'Rishikesh'];

const delay = (base, step) => ({ animationDelay: `${base + step}s` });

const fieldClass = 'block w-full mt-2 border border-line rounded-xl px-4 py-[13px] text-[15px] font-normal text-ink bg-field focus:outline-2 focus:outline-ink';

function Hero({ stats }) {
  const navigate = useNavigate();
  const [where, setWhere] = useState('');
  const [guests, setGuests] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [base] = useState(() => (sessionStorage.getItem('introSeen') ? 0 : 2.4));

  const search = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (where.trim()) params.set('search', where.trim());
    const count = parseInt(guests, 10);
    if (count > 0) params.set('guests', count);
    if (from) {
      params.set('startDate', from);
      params.set('endDate', to && to >= from ? to : from);
    }
    navigate(`/packages?${params.toString()}`);
  };

  const items = [
    [stats?.packages, 'Stays, tours and activities'],
    [stats?.destinations, 'Destinations in India'],
    [stats?.averageRating ? stats.averageRating.toFixed(1) : '', 'Average guest rating'],
    [stats?.providers, 'Local hosts'],
  ];

  return (
    <section className="p-2.5 min-[901px]:p-4">
      <div className="max-w-[1408px] mx-auto bg-white rounded-[28px] min-[901px]:rounded-[32px] p-2 min-[901px]:p-3">
        <div className="grid min-[901px]:[&>*]:col-start-1 min-[901px]:[&>*]:row-start-1 gap-2">
          <div className="relative rounded-[22px] min-[901px]:rounded-3xl overflow-hidden min-h-[560px] min-[901px]:min-h-[700px] flex flex-col text-white">
            <div className="ph kb absolute inset-0 rounded-none"><img src="/images/kerala.jpg" alt="" /></div>
            <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg,rgba(15,27,45,.55) 0%,rgba(15,27,45,.2) 30%,rgba(15,27,45,.35) 65%,rgba(15,27,45,.75) 100%)' }} />
            <div className="absolute inset-0 max-[900px]:hidden" style={{ background: 'linear-gradient(90deg,rgba(15,27,45,.55) 0%,rgba(15,27,45,0) 55%)' }} />
            <Navbar overlay />
            <div className="relative flex-1 flex flex-col justify-end min-[901px]:justify-center gap-4 min-[901px]:gap-6 px-5 pt-5 pb-6 min-[901px]:pl-14 min-[901px]:pt-[70px] min-[901px]:pb-[210px] max-w-[820px]">
              <div className="rise self-start hidden min-[901px]:flex items-center gap-2.5 py-[5px] pl-[5px] pr-3.5 rounded-full bg-white/[.14] border border-white/[.28] text-[13px] font-medium" style={delay(base, 0.08)}>
                <span className="px-2.5 py-1 rounded-full bg-sun text-ink font-semibold">New</span>Plan your trip day by day <ArrowRight size={14} />
              </div>
              <h1 className="text-[42px] min-[901px]:text-[80px] leading-[1.02] min-[901px]:leading-none font-bold tracking-[-0.045em]">
                {heading.map((word, i) => (
                  <span key={word}><span className="hrise" style={delay(base, 0.08 + i * 0.1)}>{word}</span>{' '}</span>
                ))}
              </h1>
              <p className="rise max-w-[520px] text-[15px] min-[901px]:text-lg leading-[1.6] min-[901px]:leading-[1.65] text-white/85" style={delay(base, 0.5)}>
                <span className="min-[901px]:hidden">Plan each day, book trusted stays, travel without the guesswork.</span>
                <span className="max-[900px]:hidden">Lake palaces, tea hills and quiet coasts. Plan each day, book trusted stays, and travel without the guesswork.</span>
              </p>
              <div className="rise flex gap-2 min-[901px]:gap-3 flex-wrap" style={delay(base, 0.62)}>
                <Link to="/destinations" className="btn-lift flex-1 min-[901px]:flex-none flex items-center justify-center min-[901px]:justify-start gap-3 min-h-[48px] min-[901px]:pl-[22px] min-[901px]:pr-[7px] min-[901px]:py-[7px] rounded-full bg-white text-ink font-semibold text-sm min-[901px]:text-[15px]">
                  <span className="min-[901px]:hidden">Explore</span><span className="max-[900px]:hidden">Explore destinations</span>
                  <span className="max-[900px]:hidden w-[34px] h-[34px] rounded-full bg-ink text-white grid place-items-center"><ArrowUpRight size={16} /></span>
                </Link>
                <Link to="/traveller/trips" className="btn-lift flex-1 min-[901px]:flex-none flex items-center justify-center min-[901px]:justify-start gap-3 min-h-[48px] min-[901px]:pl-[22px] min-[901px]:pr-[7px] min-[901px]:py-[7px] rounded-full border border-white/55 font-semibold text-sm min-[901px]:text-[15px]">
                  <span className="min-[901px]:hidden">Plan a trip</span><span className="max-[900px]:hidden">Plan your trip</span>
                  <span className="max-[900px]:hidden w-[34px] h-[34px] rounded-full bg-white/[.18] grid place-items-center"><ArrowUpRight size={16} /></span>
                </Link>
              </div>
            </div>
          </div>

          <form onSubmit={search} className="rise relative z-10 self-end bg-white min-[901px]:rounded-[20px] min-[901px]:mx-6 min-[901px]:mb-6 p-3 min-[901px]:p-[22px] grid gap-4" style={delay(base, 0.76)}>
            <div className="flex flex-wrap gap-3.5 items-end">
              <label className="flex-[2_1_220px] text-[13px] font-semibold">Destination
                <input value={where} onChange={(e) => setWhere(e.target.value)} placeholder="Where are you going?" className={fieldClass} />
              </label>
              <label className="flex-[2_1_280px] text-[13px] font-semibold">When
                <span className="flex gap-2">
                  <input type="date" aria-label="From date" value={from} onChange={(e) => setFrom(e.target.value)} className={fieldClass} />
                  <input type="date" aria-label="To date" min={from} value={to} onChange={(e) => setTo(e.target.value)} className={fieldClass} />
                </span>
              </label>
              <label className="flex-[1_1_170px] text-[13px] font-semibold">Guests
                <input value={guests} onChange={(e) => setGuests(e.target.value)} placeholder="2 adults" className={fieldClass} />
              </label>
              <button type="submit" className="btn-lift max-[900px]:w-full min-h-[50px] px-[34px] rounded-xl bg-ink text-white font-semibold text-[15px] border-0">Search</button>
            </div>
            <div className="flex gap-2 flex-wrap items-center text-[13px] text-mut">
              <span className="mr-1">Popular:</span>
              {popular.map((name, i) => (
                <Link key={name} to={`/packages?search=${name}`} className={`px-3 py-1.5 max-[900px]:min-h-11 max-[900px]:inline-flex max-[900px]:items-center rounded-full ${i === 0 ? 'bg-ink text-white' : 'border border-line text-ink'}`}>{name}</Link>
              ))}
            </div>
          </form>
        </div>

        <div className="grid grid-cols-2 min-[901px]:grid-cols-4 gap-px min-[901px]:gap-0 max-[900px]:mt-2 max-[900px]:rounded-2xl max-[900px]:overflow-hidden max-[900px]:bg-[#EFEBE4] min-[901px]:px-5 min-[901px]:pt-7 min-[901px]:pb-4">
          {items.map(([value, label], i) => (
            <div key={label} className="rise bg-white max-[900px]:p-3.5 min-[901px]:px-6 min-[901px]:py-1 min-[901px]:border-l min-[901px]:border-line grid gap-1 content-start" style={delay(base, 0.9 + i * 0.1)}>
              <b className="text-2xl min-[901px]:text-[34px] font-semibold tracking-[-0.04em]">{value}</b>
              <span className="text-xs min-[901px]:text-sm text-mut">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Destinations() {
  const { heartProps } = useWishlist();
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(() => listDestinations({ limit: 4, page }), [page]);
  const items = data?.destinations || [];
  const pages = data?.pagination?.pages || 1;

  return (
    <section id="dest" className="px-6 py-14 min-[901px]:py-24">
      <div className="max-w-[1240px] mx-auto grid gap-10">
        <div className="flex flex-wrap gap-4 items-end justify-between">
          <Heading label="Destinations" title="Choose your next escape." second="Hand-picked across India." />
          <div className="flex gap-2.5">
            <button aria-label="Previous" disabled={page <= 1} onClick={() => setPage(page - 1)} className="w-[52px] h-[52px] rounded-full border border-line2 bg-transparent text-ink grid place-items-center disabled:opacity-40"><ArrowLeft size={18} /></button>
            <button aria-label="Next" disabled={page >= pages} onClick={() => setPage(page + 1)} className="w-[52px] h-[52px] rounded-full border-0 bg-ink text-white grid place-items-center disabled:opacity-40"><ArrowRight size={18} /></button>
          </div>
        </div>
        {loading && <SkeletonGrid count={4} height={440} min={260} />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {!loading && !error && items.length === 0 && <EmptyState title="No destinations yet" text="Check back soon." />}
        {!loading && !error && items.length > 0 && (
          <div className="grid gap-5 grid-cols-[repeat(auto-fit,minmax(260px,1fr))]">
            {items.map((d) => <DestinationCard key={d._id} destination={d} tall {...heartProps('destination', d)} />)}
          </div>
        )}
      </div>
    </section>
  );
}

function FeaturedStays() {
  const { heartProps } = useWishlist();
  const { data, loading, error, reload } = useFetch(() => listPackages({ limit: 3, type: 'stay', minRating: 4, sort: 'rating' }), []);
  const items = data?.packages || [];

  return (
    <section id="stays" className="px-6 py-14 min-[901px]:py-24 bg-white">
      <div className="max-w-[1240px] mx-auto grid gap-10">
        <div className="flex flex-wrap gap-4 items-end justify-between">
          <Heading label="Featured stays" title="Places guests love." second="Rated 4 and above." />
          <Link to="/packages?type=stay" className="btn-lift px-5 py-3 rounded-full border border-line2 text-[15px] font-semibold">View all stays</Link>
        </div>
        {loading && <SkeletonGrid count={3} height={280} min={300} />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {!loading && !error && items.length === 0 && <EmptyState title="Nothing here yet" text="No stays are published right now." />}
        {!loading && !error && items.length > 0 && (
          <div className="grid gap-6 grid-cols-[repeat(auto-fit,minmax(300px,1fr))]">
            {items.map((p) => <PackageCard key={p._id} pkg={p} plain {...heartProps('package', p)} />)}
          </div>
        )}
      </div>
    </section>
  );
}

function Stories({ reviews }) {
  if (!reviews?.length) return null;
  return (
    <section className="px-6 py-14 min-[901px]:py-24">
      <div className="max-w-[1240px] mx-auto grid gap-10">
        <Heading center label="Guest stories" title="Trips that went right." second="In their own words." />
        <div className="grid gap-5 grid-cols-[repeat(auto-fit,minmax(280px,1fr))]">
          {reviews.map((r) => (
            <div key={r._id} className="card p-8 grid gap-6 content-start">
              <span className="text-[15px] tracking-[3px] text-cink" aria-label={`${r.rating} stars`}>{'★'.repeat(r.rating)}</span>
              <p className="text-lg leading-[1.6] tracking-[-0.01em]">{r.comment}</p>
              <div className="flex items-center gap-3 pt-5 border-t border-[#EFEBE4]">
                <span className="w-11 h-11 rounded-full bg-iv grid place-items-center font-semibold">{r.user?.[0]}</span>
                <span className="grid"><b className="text-[15px] font-semibold">{r.user}</b><span className="text-[13px] text-mut">{r.package}{r.destination ? `, ${r.destination}` : ''}</span></span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Banner() {
  return (
    <section className="px-4 pb-4">
      <div className="max-w-[1408px] mx-auto px-6 py-16 min-[901px]:px-14 min-[901px]:py-20 rounded-[32px] bg-ink grid gap-6 justify-items-center text-center">
        <h2 className="max-w-[760px] text-[34px] min-[901px]:text-[56px] font-bold tracking-[-0.045em] leading-[1.05] text-white">Your next trip is five minutes away.</h2>
        <p className="text-lg text-white/70">Pick a place, plan the days, book the stay.</p>
        <Link to="/traveller/trips" className="btn-lift flex items-center gap-3 pl-[26px] pr-[7px] py-[7px] rounded-full bg-sun text-ink font-semibold text-base">
          Start planning <span className="w-[38px] h-[38px] rounded-full bg-ink text-white grid place-items-center"><ArrowUpRight size={17} /></span>
        </Link>
      </div>
    </section>
  );
}

export default function Home() {
  useTitle('Plan every day, book every stay');
  const { data: stats } = useFetch(() => getPublicStats(), []);

  return (
    <>
      <Hero stats={stats} />
      <Destinations />
      <FeaturedStays />
      <Stories reviews={stats?.reviews} />
      <Banner />
    </>
  );
}
