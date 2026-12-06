import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import useWishlist from '../../hooks/useWishlist';
import { listDestinations } from '../../api/destinations';
import { listPackages } from '../../api/packages';
import DestinationCard from '../../components/DestinationCard';
import PackageCard from '../../components/PackageCard';
import Chip from '../../components/ui/Chip';
import Button from '../../components/ui/Button';
import { SkeletonGrid, EmptyState, ErrorState } from '../../components/ListState';
import useTitle from '../../hooks/useTitle';
import { typePlural } from '../../utils/format';

const heading = 'Plan every day. Book every stay.'.split(' ');
const popular = ['Goa', 'Manali', 'Udaipur', 'Kerala'];
const tabs = [{ label: 'All', value: '' }, ...Object.entries(typePlural).map(([value, label]) => ({ label, value }))];

function Hero() {
  const navigate = useNavigate();
  const [shown, setShown] = useState(0);
  const [where, setWhere] = useState('');
  const [travellers, setTravellers] = useState('');

  useEffect(() => {
    const delay = document.querySelector('.intro') ? 3000 : 150;
    const timers = heading.map((_, i) => setTimeout(() => setShown(i + 1), delay + i * 110));
    return () => timers.forEach(clearTimeout);
  }, []);

  const search = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (where.trim()) params.set('search', where.trim());
    const guests = parseInt(travellers, 10);
    if (guests > 0) params.set('guests', guests);
    navigate(`/packages?${params.toString()}`);
  };

  const inputClass = 'block w-full border-0 p-0 mt-0.5 text-[15px] font-medium text-ink bg-transparent focus:outline-none';

  return (
    <div className="relative h-[min(92vh,860px)] min-h-[640px] overflow-hidden text-white">
      <div className="ph kb absolute inset-0 rounded-none">
        <img src="/images/kerala.jpg" alt="" />
      </div>
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg,rgba(10,18,32,.62) 0%,rgba(10,18,32,.25) 55%,rgba(10,18,32,0) 80%),linear-gradient(180deg,rgba(10,18,32,.5) 0%,rgba(10,18,32,.08) 30%,rgba(10,18,32,.2) 60%,rgba(10,18,32,.7) 100%)',
        }}
      />
      <div className="wrap relative z-[2] h-full flex flex-col justify-end pb-16">
        <p className="mb-4 text-[15px] text-white/85">Stays, tours and experiences across India</p>
        <h1 className="serif text-[clamp(46px,6.2vw,84px)] leading-none max-w-[820px]">
          {heading.map((word, i) => (
            <span key={i}>
              <span className={`hw ${i < shown ? 'in' : ''}`}><span>{word}</span></span>{' '}
            </span>
          ))}
        </h1>
        <p className="mt-5 mb-8 text-lg max-w-[520px] text-white/90">
          Find a place, build a day-by-day itinerary and book stays and experiences from local partners.
        </p>
        <form onSubmit={search} className="bg-white rounded-search p-2 flex flex-wrap gap-1 max-w-[900px] shadow-[0_24px_60px_rgba(0,0,0,.25)]">
          <label className="block text-xs font-semibold text-mut flex-[2_1_200px] px-6 py-1.5">
            Where to
            <input value={where} onChange={(e) => setWhere(e.target.value)} placeholder="Search a destination" className={inputClass} />
          </label>
          <label className="block text-xs font-semibold text-mut flex-[1_1_140px] px-5 py-1.5 min-[560px]:border-l border-line">
            Dates
            <input placeholder="Add dates" className={inputClass} />
          </label>
          <label className="block text-xs font-semibold text-mut flex-[1_1_130px] px-5 py-1.5 min-[560px]:border-l border-line">
            Travellers
            <input value={travellers} onChange={(e) => setTravellers(e.target.value)} placeholder="2 adults" className={inputClass} />
          </label>
          <Button type="submit" className="min-h-[56px] px-[34px] max-[559px]:w-full">Search</Button>
        </form>
        <div className="flex flex-wrap items-center gap-2 mt-4 text-[13px] text-white/85">
          <span>Popular:</span>
          {popular.map((name) => (
            <Link key={name} to={`/packages?search=${name}`} className="px-3 py-[5px] max-[900px]:min-h-10 max-[900px]:inline-flex max-[900px]:items-center rounded-chip bg-white/15 backdrop-blur-[6px]">{name}</Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function Destinations() {
  const { heartProps } = useWishlist();
  const { data, loading, error, reload } = useFetch(() => listDestinations({ limit: 5 }), []);
  const items = data?.destinations || [];

  return (
    <section className="wrap pt-24 pb-6">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-11">
        <div>
          <p className="eyebrow">Destinations</p>
          <h2 className="serif text-[clamp(32px,4vw,42px)] leading-[1.08] mt-3">Where will you go next?</h2>
        </div>
        <Link to="/destinations" className="link">View all destinations</Link>
      </div>
      {loading && <SkeletonGrid count={5} height={260} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && items.length === 0 && <EmptyState title="No destinations yet" text="Check back soon." />}
      {!loading && !error && items.length > 0 && (
        <div className="grid grid-cols-2 min-[700px]:grid-cols-4 auto-rows-[260px] min-[700px]:grid-rows-[300px_300px] gap-5">
          {items.map((d, i) => <DestinationCard key={d._id} destination={d} large={i === 0} {...heartProps('destination', d)} />)}
        </div>
      )}
    </section>
  );
}

function PlannerBand() {
  const steps = ['Pick a destination and dates', 'Build your day-by-day itinerary', 'Book and pay securely'];
  return (
    <section className="wrap py-20">
      <div className="bg-ink text-white rounded-[20px] p-8 min-[700px]:p-16 flex flex-wrap gap-12 min-[900px]:gap-16 items-center">
        <div className="flex-[1_1_380px]">
          <p className="eyebrow text-sunl">Trip planner</p>
          <h2 className="serif text-[clamp(32px,4vw,42px)] leading-[1.08] mt-3.5 mb-[22px]">Your trip, day by day.</h2>
          <p className="text-white/70 text-base max-w-[460px] mb-[34px]">
            Add activities to each day, reorder them in a tap, and book the stays and experiences that fit your plan.
          </p>
          <div className="grid gap-4 mb-10 text-[15px]">
            {steps.map((s) => (
              <div key={s} className="flex items-center gap-4"><Check size={20} strokeWidth={2} className="text-sunl shrink-0" />{s}</div>
            ))}
          </div>
          <Link to="/traveller/trips"><Button variant="light">Plan my trip</Button></Link>
        </div>
        <div className="flex-[1_1_440px] bg-white text-ink rounded-card p-7 shadow-[0_30px_60px_rgba(0,0,0,.3)]">
          <div className="flex items-center justify-between mb-[22px]">
            <div>
              <div className="serif text-[22px]">Kerala Escape</div>
              <div className="text-[13px] text-mut">12 – 15 Jan · 2 travellers</div>
            </div>
            <span className="tag bg-okb text-ok">2 booked</span>
          </div>
          <div className="border-t border-line py-[18px]">
            <p className="eyebrow mb-2.5">Day 1 · Kochi</p>
            <div className="flex justify-between py-[5px]"><span>Fort Kochi heritage walk</span><span className="text-[13px] text-mut">10:00</span></div>
            <div className="flex justify-between py-[5px]"><span>Kathakali evening show</span><span className="text-[13px] text-mut">18:30</span></div>
          </div>
          <div className="border-t border-line py-[18px]">
            <p className="eyebrow mb-2.5">Day 2 · Alleppey</p>
            <div className="flex justify-between py-[5px]"><span>Houseboat check-in</span><span className="text-[13px] text-mut">12:00</span></div>
            <div className="flex justify-between py-[5px]"><span>Sunset on the backwaters</span><span className="text-[13px] text-mut">17:45</span></div>
          </div>
          <div className="border-t border-line pt-4 text-[13px] text-mut">+ Add an activity to Day 3</div>
        </div>
      </div>
    </section>
  );
}

function FeaturedPackages() {
  const { heartProps } = useWishlist();
  const [type, setType] = useState('');
  const { data, loading, error, reload } = useFetch(() => listPackages({ limit: 4, type: type || undefined }), [type]);
  const items = data?.packages || [];

  return (
    <section className="wrap pt-10 pb-24">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
        <div>
          <p className="eyebrow">Stays &amp; experiences</p>
          <h2 className="serif text-[clamp(32px,4vw,42px)] leading-[1.08] mt-3">Handpicked by our partners</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => <Chip key={t.label} active={type === t.value} onClick={() => setType(t.value)}>{t.label}</Chip>)}
        </div>
      </div>
      {loading && <SkeletonGrid count={4} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && items.length === 0 && <EmptyState title="Nothing here yet" text="No packages of this type are published right now." />}
      {!loading && !error && items.length > 0 && (
        <div className="grid gap-7 grid-cols-[repeat(auto-fill,minmax(270px,1fr))]">
          {items.map((p) => <PackageCard key={p._id} pkg={p} {...heartProps('package', p)} />)}
        </div>
      )}
    </section>
  );
}

function PartnerBand() {
  return (
    <section className="grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] bg-sand max-w-[1176px] mx-5 min-[1216px]:mx-auto mb-24 rounded-[20px] overflow-hidden">
      <div className="ph rounded-none min-h-[420px] relative"><img src="/images/beach-huts.jpg" alt="" loading="lazy" /></div>
      <div className="py-16 min-[700px]:py-20 px-8 min-[700px]:px-[clamp(32px,6vw,96px)] flex flex-col justify-center">
        <p className="eyebrow">For travel partners</p>
        <h2 className="serif text-[clamp(30px,4vw,40px)] leading-[1.08] mt-3.5 mb-[18px]">Host stays and experiences with StayFlow.</h2>
        <p className="text-mut text-base max-w-[460px] mb-8">
          List your packages, accept or decline booking requests and manage every guest from one dashboard.
        </p>
        <div><Link to="/register"><Button variant="outline">Become a partner</Button></Link></div>
      </div>
    </section>
  );
}

export default function Home() {
  useTitle('Plan every day, book every stay');

  return (
    <>
      <Hero />
      <Destinations />
      <PlannerBand />
      <FeaturedPackages />
      <PartnerBand />
    </>
  );
}
