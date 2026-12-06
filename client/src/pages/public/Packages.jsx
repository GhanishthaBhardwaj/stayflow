import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import useWishlist from '../../hooks/useWishlist';
import { listPackages } from '../../api/packages';
import { listDestinations } from '../../api/destinations';
import PackageCard from '../../components/PackageCard';
import Pagination from '../../components/Pagination';
import Chip from '../../components/ui/Chip';
import Button from '../../components/ui/Button';
import Heading from '../../components/ui/Heading';
import { SkeletonGrid, EmptyState, ErrorState } from '../../components/ListState';
import { formatPrice, typePlural } from '../../utils/format';

const MIN = 500;
const MAX = 40000;
const amenityList = ['Pool', 'Breakfast', 'Wi-Fi', 'Parking', 'Air conditioning', 'Lake view', 'Sea view', 'Mountain view', 'Pickup', 'Guide'];
const sorts = [
  ['recommended', 'Recommended'],
  ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'],
  ['rating', 'Rating'],
  ['newest', 'Newest'],
];

const Group = ({ title, children }) => (
  <div className="grid gap-2.5"><b className="text-sm">{title}</b>{children}</div>
);

function Toggle({ label, on, onChange }) {
  return (
    <label className="flex justify-between items-center text-sm cursor-pointer">
      {label}
      <input type="checkbox" role="switch" checked={on} onChange={(e) => onChange(e.target.checked)} className="sr-only peer" />
      <span className="w-10 h-6 rounded-full bg-line relative peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-ink transition-colors after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:w-[18px] after:h-[18px] after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4" />
    </label>
  );
}

export default function Packages() {
  const { heartProps } = useWishlist();
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);

  const type = params.get('type') || '';
  const destination = params.get('destination') || '';
  const search = params.get('search') || '';
  const sort = params.get('sort') || 'recommended';
  const minPrice = Number(params.get('minPrice')) || MIN;
  const maxPrice = Number(params.get('maxPrice')) || MAX;
  const minRating = params.get('minRating') || '';
  const guests = params.get('guests') || '';
  const startDate = params.get('startDate') || '';
  const endDate = params.get('endDate') || '';
  const amenities = params.get('amenities') ? params.get('amenities').split(',') : [];
  const instant = params.get('instantBooking') === 'true';
  const free = params.get('freeCancellation') === 'true';
  const page = Number(params.get('page')) || 1;

  const [range, setRange] = useState([minPrice, maxPrice]);
  useEffect(() => setRange([minPrice, maxPrice]), [minPrice, maxPrice]);

  const destinations = useFetch(() => listDestinations({ limit: 50 }), []);
  const destinationList = destinations.data?.destinations || [];
  const activeDestination = destinationList.find((d) => d.slug === destination);

  const { data, loading, error, reload } = useFetch(
    () =>
      listPackages({
        type: type || undefined,
        destination: destination || undefined,
        search: search || undefined,
        sort,
        minPrice: params.get('minPrice') || undefined,
        maxPrice: params.get('maxPrice') || undefined,
        minRating: minRating || undefined,
        guests: guests || undefined,
        startDate: startDate || undefined,
        endDate: startDate ? endDate || startDate : undefined,
        amenities: amenities.length ? amenities.join(',') : undefined,
        instantBooking: instant ? 'true' : undefined,
        freeCancellation: free ? 'true' : undefined,
        page,
        limit: 9,
      }),
    [params.toString()]
  );
  const items = data?.packages || [];
  const total = data?.pagination?.total;

  const noun = type ? typePlural[type].toLowerCase() : 'stays and experiences';
  useTitle(`${noun} ${activeDestination ? `in ${activeDestination.name}` : ''}`);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: '', ...changes }).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next);
  };

  const commitRange = () =>
    update({ minPrice: range[0] > MIN ? String(range[0]) : '', maxPrice: range[1] < MAX ? String(range[1]) : '' });

  const toggleAmenity = (name) =>
    update({ amenities: (amenities.includes(name) ? amenities.filter((a) => a !== name) : [...amenities, name]).join(',') });

  const active = [
    search && { label: `"${search}"`, clear: { search: '' } },
    activeDestination && { label: activeDestination.name, clear: { destination: '' } },
    type && { label: typePlural[type], clear: { type: '' } },
    (params.get('minPrice') || params.get('maxPrice')) && { label: `${formatPrice(minPrice)} to ${maxPrice < MAX ? formatPrice(maxPrice) : `${formatPrice(MAX)}+`}`, clear: { minPrice: '', maxPrice: '' } },
    guests && { label: `${guests} guests`, clear: { guests: '' } },
    startDate && { label: `${startDate}${endDate && endDate !== startDate ? ` to ${endDate}` : ''}`, clear: { startDate: '', endDate: '' } },
    ...amenities.map((a) => ({ label: a, clear: { amenities: amenities.filter((x) => x !== a).join(',') } })),
    minRating && { label: `${minRating}+ rating`, clear: { minRating: '' } },
    instant && { label: 'Instant booking', clear: { instantBooking: '' } },
    free && { label: 'Free cancellation', clear: { freeCancellation: '' } },
  ].filter(Boolean);

  const filters = (
    <aside className="flex-[1_1_280px] max-w-[300px] max-[900px]:max-w-none w-full p-6 rounded-3xl bg-white grid gap-[26px]">
      <div className="flex justify-between items-center">
        <b className="text-[17px]">Filters</b>
        <button type="button" onClick={() => setParams({})} className="bg-transparent border-0 text-[13px] text-mut underline py-2">Clear all</button>
      </div>
      <Group title="Destination">
        <select aria-label="Destination" value={destination} onChange={(e) => update({ destination: e.target.value })} className="w-full border border-line rounded-xl px-3.5 py-3 text-sm bg-field">
          <option value="">All destinations</option>
          {destinationList.map((d) => <option key={d._id} value={d.slug}>{d.name}</option>)}
        </select>
      </Group>
      <Group title="Price">
        <div className="grid gap-2">
          <input type="range" aria-label="Minimum price" min={MIN} max={MAX} step="500" value={range[0]} onChange={(e) => setRange([Math.min(Number(e.target.value), range[1] - 500), range[1]])} onPointerUp={commitRange} onKeyUp={commitRange} className="w-full accent-ink" />
          <input type="range" aria-label="Maximum price" min={MIN} max={MAX} step="500" value={range[1]} onChange={(e) => setRange([range[0], Math.max(Number(e.target.value), range[0] + 500)])} onPointerUp={commitRange} onKeyUp={commitRange} className="w-full accent-ink" />
          <div className="flex justify-between text-[13px] text-mut"><span>{formatPrice(range[0])}</span><span>{range[1] < MAX ? formatPrice(range[1]) : `${formatPrice(MAX)}+`}</span></div>
        </div>
      </Group>
      <Group title="Type">
        <div className="flex gap-2 flex-wrap">
          <Chip active={!type} onClick={() => update({ type: '' })}>All</Chip>
          {Object.entries(typePlural).map(([value, label]) => <Chip key={value} active={type === value} onClick={() => update({ type: type === value ? '' : value })}>{label}</Chip>)}
        </div>
      </Group>
      <Group title="Dates">
        <input type="date" aria-label="From date" value={startDate} onChange={(e) => update({ startDate: e.target.value, endDate: endDate && endDate < e.target.value ? '' : endDate })} className="w-full border border-line rounded-xl px-3.5 py-3 text-sm bg-field" />
        <input type="date" aria-label="To date" min={startDate} value={endDate} onChange={(e) => update({ endDate: e.target.value })} className="w-full border border-line rounded-xl px-3.5 py-3 text-sm bg-field" />
      </Group>
      <Group title="Guests">
        <input type="number" min="1" aria-label="Guests" placeholder="Any" value={guests} onChange={(e) => update({ guests: e.target.value && Number(e.target.value) > 0 ? String(parseInt(e.target.value, 10)) : '' })} className="w-full border border-line rounded-xl px-3.5 py-3 text-sm bg-field" />
      </Group>
      <Group title="Amenities">
        {amenityList.map((a) => (
          <label key={a} className="flex gap-2.5 text-sm items-center min-h-6">
            <input type="checkbox" checked={amenities.includes(a)} onChange={() => toggleAmenity(a)} className="w-[18px] h-[18px] accent-ink" />{a}
          </label>
        ))}
      </Group>
      <Group title="Guest rating">
        <div className="flex gap-2">
          {['3.5', '4', '4.5'].map((r) => <Chip key={r} active={minRating === r} onClick={() => update({ minRating: minRating === r ? '' : r })}>{r}+</Chip>)}
        </div>
      </Group>
      <div className="grid gap-3 pt-[18px] border-t border-[#EFEBE4]">
        <Toggle label="Instant booking" on={instant} onChange={(v) => update({ instantBooking: v ? 'true' : '' })} />
        <Toggle label="Free cancellation" on={free} onChange={(v) => update({ freeCancellation: v ? 'true' : '' })} />
      </div>
    </aside>
  );

  return (
    <div className="max-w-[1320px] mx-auto px-6 pt-9 pb-16">
      <div className="grid gap-1.5 mb-7">
        <span className="text-[13px] text-mut">Home / {activeDestination ? activeDestination.name : 'All of India'} / {type ? typePlural[type] : 'Stays and experiences'}</span>
        <Heading as="h1" title={total !== undefined ? `${total} ${noun}` : 'Stays and experiences'} second={activeDestination ? `in ${activeDestination.name}` : 'across India'} className="[&_h1]:!text-[32px] min-[901px]:[&_h1]:!text-[44px] [&_h1]:!leading-[1.1]" />
      </div>

      <div className="flex flex-wrap gap-7 items-start">
        <div className="min-[901px]:hidden w-full">
          <Button variant="outline" small onClick={() => setShowFilters(!showFilters)}><SlidersHorizontal size={15} /> Filters{active.length ? ` (${active.length})` : ''}</Button>
        </div>
        <div className={`${showFilters ? 'block' : 'max-[900px]:hidden'} min-[901px]:contents max-[900px]:w-full`}>{filters}</div>

        <div className="flex-[999_1_600px] min-w-0 grid gap-5 content-start">
          <div className="flex flex-wrap gap-3 justify-between items-center">
            <div className="flex gap-2 flex-wrap text-[13px]">
              {active.map((f) => (
                <button key={f.label} type="button" onClick={() => update(f.clear)} aria-label={`Remove ${f.label}`} className="inline-flex items-center gap-1.5 px-3 py-[7px] max-[900px]:min-h-10 rounded-full bg-white border-0">
                  {f.label} <X size={13} />
                </button>
              ))}
            </div>
            <label className="flex gap-2.5 items-center text-sm">
              <span className="text-mut">Sort by</span>
              <select value={sort} onChange={(e) => update({ sort: e.target.value === 'recommended' ? '' : e.target.value })} className="px-4 py-2.5 rounded-full bg-white font-semibold border-0 focus:outline-2 focus:outline-ink">
                {sorts.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </div>

          {loading && <SkeletonGrid count={6} height={200} min={280} />}
          {error && <ErrorState message={error} onRetry={reload} />}
          {!loading && !error && items.length === 0 && (
            <EmptyState
              title="No packages match"
              text="Widen the price range or clear a filter to see more."
              action={<Button variant="outline" small onClick={() => setParams({})}>Clear all filters</Button>}
            />
          )}
          {!loading && !error && items.length > 0 && (
            <div className="grid gap-5 grid-cols-[repeat(auto-fill,minmax(280px,1fr))]">
              {items.map((p) => <PackageCard key={p._id} pkg={p} {...heartProps('package', p)} />)}
            </div>
          )}
          <Pagination pagination={data?.pagination} onChange={(p) => update({ page: p > 1 ? String(p) : '' })} />
        </div>
      </div>
    </div>
  );
}
