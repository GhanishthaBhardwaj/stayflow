import { useSearchParams } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import useWishlist from '../../hooks/useWishlist';
import useTitle from '../../hooks/useTitle';
import { listDestinations } from '../../api/destinations';
import DestinationCard from '../../components/DestinationCard';
import Pagination from '../../components/Pagination';
import Chip from '../../components/ui/Chip';
import Button from '../../components/ui/Button';
import { SkeletonGrid, EmptyState, ErrorState } from '../../components/ListState';
import { categoryLabel } from '../../utils/format';

const categories = [{ label: 'All', value: '' }, ...Object.entries(categoryLabel).map(([value, label]) => ({ label, value }))];

export default function Destinations() {
  const { heartProps } = useWishlist();
  useTitle('Destinations');
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || '';
  const search = params.get('search') || '';
  const page = Number(params.get('page')) || 1;

  const { data, loading, error, reload } = useFetch(
    () => listDestinations({ category: category || undefined, search: search || undefined, page, limit: 9 }),
    [category, search, page]
  );
  const items = data?.destinations || [];

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: '', ...changes }).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next);
  };

  return (
    <div className="wrap pt-11 pb-20">
      <p className="eyebrow">Destinations</p>
      <div className="flex flex-wrap items-end justify-between gap-4 mt-2.5 mb-8">
        <h1 className="serif text-[clamp(32px,4vw,40px)] leading-[1.08]">Where will you go next?</h1>
        <label className="block w-full min-[560px]:w-[260px]">
          <span className="sr-only">Search destinations</span>
          <input
            defaultValue={search}
            key={search}
            onKeyDown={(e) => e.key === 'Enter' && update({ search: e.target.value.trim() })}
            onBlur={(e) => e.target.value.trim() !== search && update({ search: e.target.value.trim() })}
            placeholder="Search a destination"
            className="block w-full border border-line rounded-full px-4 py-2.5 text-sm font-medium bg-white focus:outline-2 focus:outline-pine"
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-2 mb-10">
        {categories.map((c) => <Chip key={c.label} active={category === c.value} onClick={() => update({ category: c.value })}>{c.label}</Chip>)}
      </div>

      {loading && <SkeletonGrid count={6} height={300} min={300} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && items.length === 0 && (
        <EmptyState
          title="No destinations match"
          text="Try another category or a different search."
          action={<Button variant="outline" small onClick={() => setParams({})}>Clear filters</Button>}
        />
      )}
      {!loading && !error && items.length > 0 && (
        <div className="grid grid-cols-1 min-[560px]:grid-cols-2 min-[900px]:grid-cols-3 auto-rows-[300px] gap-5 mb-10">
          {items.map((d) => <DestinationCard key={d._id} destination={d} {...heartProps('destination', d)} />)}
        </div>
      )}
      <Pagination pagination={data?.pagination} onChange={(p) => update({ page: p > 1 ? String(p) : '' })} />
    </div>
  );
}
