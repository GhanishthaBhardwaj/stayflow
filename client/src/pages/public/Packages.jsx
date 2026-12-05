import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { listPackages } from '../../api/packages';
import { listDestinations } from '../../api/destinations';
import { PackageRow } from '../../components/PackageCard';
import Pagination from '../../components/Pagination';
import Chip from '../../components/ui/Chip';
import Button from '../../components/ui/Button';
import { Select } from '../../components/ui/Input';
import useWishlist from '../../hooks/useWishlist';
import { SkeletonRows, EmptyState, ErrorState } from '../../components/ListState';
import { formatPrice, typePlural } from '../../utils/format';

const types = [{ label: 'All', value: '' }, ...Object.entries(typePlural).map(([value, label]) => ({ label, value }))];
const MAX_PRICE = 40000;

export default function Packages() {
  const { heartProps } = useWishlist();
  const [params, setParams] = useSearchParams();
  const type = params.get('type') || '';
  const destination = params.get('destination') || '';
  const search = params.get('search') || '';
  const sort = params.get('sort') || 'recommended';
  const maxPrice = params.get('maxPrice') || '';
  const minRating = params.get('minRating') || '';
  const guests = params.get('guests') || '';
  const page = Number(params.get('page')) || 1;

  const [price, setPrice] = useState(maxPrice ? Number(maxPrice) : MAX_PRICE);
  const [guestInput, setGuestInput] = useState(guests);
  useEffect(() => {
    setPrice(maxPrice ? Number(maxPrice) : MAX_PRICE);
    setGuestInput(guests);
  }, [maxPrice, guests]);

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
        maxPrice: maxPrice || undefined,
        minRating: minRating || undefined,
        guests: guests || undefined,
        page,
        limit: 6,
      }),
    [type, destination, search, sort, maxPrice, minRating, guests, page]
  );
  const items = data?.packages || [];

  const heading = `${type ? typePlural[type] : 'Stays & experiences'}${activeDestination ? ` in ${activeDestination.name}` : ''}`;
  useTitle(heading);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: '', ...changes }).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next);
  };

  const apply = () =>
    update({ maxPrice: price < MAX_PRICE ? String(price) : '', guests: Number(guestInput) > 0 ? String(parseInt(guestInput, 10)) : '' });

  const eyebrow = [activeDestination?.name || (search ? `"${search}"` : 'All of India'), guests ? `${guests} guests` : ''].filter(Boolean).join(' · ');

  return (
    <div className="wrap pt-11 pb-20">
      <p className="eyebrow">{eyebrow}</p>
      <div className="flex flex-wrap items-end justify-between gap-4 mt-2.5 mb-[30px]">
        <h1 className="serif text-[clamp(32px,4vw,40px)] leading-[1.08]">{heading}</h1>
        <div className="flex flex-wrap items-center gap-2">
          {types.map((t) => <Chip key={t.label} active={type === t.value} onClick={() => update({ type: t.value })}>{t.label}</Chip>)}
          <label className="block w-[190px] min-[560px]:ml-2">
            <span className="sr-only">Sort</span>
            <select
              value={sort}
              onChange={(e) => update({ sort: e.target.value === 'recommended' ? '' : e.target.value })}
              className="block w-full border border-line rounded-full px-3.5 py-[9px] text-[13px] font-medium bg-white focus:outline-2 focus:outline-pine"
            >
              <option value="recommended">Sort: Recommended</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="rating">Top rated</option>
              <option value="newest">Newest</option>
            </select>
          </label>
        </div>
      </div>

      <div className="flex flex-wrap gap-10">
        <aside className="flex-[1_1_100%] min-[900px]:flex-[0_0_250px]">
          <div className="border-t border-line py-5">
            <p className="text-[13px] font-semibold mb-3">Maximum price</p>
            <input
              type="range"
              min="1000"
              max={MAX_PRICE}
              step="500"
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              aria-label="Maximum price"
              className="w-full accent-ink"
            />
            <div className="flex justify-between text-[13px] text-mut">
              <span>{formatPrice(1000)}</span>
              <span>{price < MAX_PRICE ? formatPrice(price) : `${formatPrice(MAX_PRICE)}+`}</span>
            </div>
          </div>
          <div className="border-t border-line py-5">
            <Select label="Destination" value={destination} onChange={(e) => update({ destination: e.target.value })}>
              <option value="">All destinations</option>
              {destinationList.map((d) => <option key={d._id} value={d.slug}>{d.name}</option>)}
            </Select>
          </div>
          <div className="border-t border-line py-5">
            <label className="block text-[13px] font-semibold">
              Guests
              <input
                type="number"
                min="1"
                value={guestInput}
                onChange={(e) => setGuestInput(e.target.value)}
                placeholder="Any"
                className="block w-full mt-2 border border-line rounded-md px-3.5 py-2.5 text-[15px] font-medium bg-white focus:outline-2 focus:outline-pine"
              />
            </label>
          </div>
          <div className="border-t border-line py-5">
            <p className="text-[13px] font-semibold mb-3">Guest rating</p>
            <div className="flex gap-1.5">
              {['4', '4.5'].map((r) => (
                <Chip key={r} active={minRating === r} onClick={() => update({ minRating: minRating === r ? '' : r })}>{r}+</Chip>
              ))}
            </div>
          </div>
          <div className="border-t border-line pt-5 flex items-center gap-4">
            <Button variant="dark" small onClick={apply}>Apply</Button>
            <button type="button" className="text-[13px] text-mut bg-transparent border-0" onClick={() => setParams({})}>Clear all</button>
          </div>
        </aside>

        <div className="flex-[1_1_560px] min-w-0 grid gap-7 content-start">
          {loading && <SkeletonRows count={3} />}
          {error && <ErrorState message={error} onRetry={reload} />}
          {!loading && !error && items.length === 0 && (
            <EmptyState
              title="No packages match"
              text="Widen the price range or clear a filter to see more."
              action={<Button variant="outline" small onClick={() => setParams({})}>Clear all filters</Button>}
            />
          )}
          {!loading && !error && items.map((p) => <PackageRow key={p._id} pkg={p} {...heartProps('package', p)} />)}
          <Pagination pagination={data?.pagination} onChange={(p) => update({ page: p > 1 ? String(p) : '' })} />
        </div>
      </div>
    </div>
  );
}
