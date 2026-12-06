import { useState } from 'react';
import { Link } from 'react-router-dom';
import useTitle from '../../hooks/useTitle';
import useWishlist from '../../hooks/useWishlist';
import Button from '../../components/ui/Button';
import PackageCard from '../../components/PackageCard';
import DestinationCard from '../../components/DestinationCard';
import Pagination from '../../components/Pagination';
import { EmptyState, ErrorState, SkeletonGrid } from '../../components/ListState';

const PAGE_SIZE = 9;

export default function Wishlist() {
  useTitle('Wishlist');
  const { entries, loaded, error, reload, toggle } = useWishlist();
  const [page, setPage] = useState(1);
  const pages = Math.max(Math.ceil(entries.length / PAGE_SIZE), 1);
  const current = Math.min(page, pages);
  const shown = entries.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <div>
      <p className="eyebrow">Traveller</p>
      <h1 className="serif text-[34px] leading-[1.15] mt-1.5 mb-8">Wishlist</h1>

      {!loaded && <SkeletonGrid count={3} />}
      {loaded && error && <ErrorState message={error} onRetry={reload} />}
      {loaded && !error && entries.length === 0 && (
        <EmptyState
          title="Nothing saved yet"
          text="Tap the heart on a stay, tour or destination to keep it here."
          action={<Link to="/packages"><Button small>Browse packages</Button></Link>}
        />
      )}
      {loaded && !error && entries.length > 0 && (
        <div className="grid gap-7 grid-cols-[repeat(auto-fill,minmax(270px,1fr))]">
          {shown.map((entry) =>
            entry.itemType === 'package'
              ? <PackageCard key={entry._id} pkg={entry.item} saved onSave={() => toggle('package', entry.item)} />
              : <div key={entry._id} className="grid h-[300px]"><DestinationCard destination={entry.item} saved onSave={() => toggle('destination', entry.item)} /></div>
          )}
        </div>
      )}
      <div className="mt-8"><Pagination pagination={{ page: current, pages }} onChange={setPage} /></div>
    </div>
  );
}
