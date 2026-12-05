import { Link } from 'react-router-dom';
import useTitle from '../../hooks/useTitle';
import useWishlist from '../../hooks/useWishlist';
import Button from '../../components/ui/Button';
import PackageCard from '../../components/PackageCard';
import DestinationCard from '../../components/DestinationCard';
import { EmptyState, SkeletonGrid } from '../../components/ListState';

export default function Wishlist() {
  useTitle('Wishlist');
  const { entries, loaded, toggle } = useWishlist();

  return (
    <div>
      <p className="eyebrow">Traveller</p>
      <h1 className="serif text-[34px] leading-[1.15] mt-1.5 mb-8">Wishlist</h1>

      {!loaded && <SkeletonGrid count={3} />}
      {loaded && entries.length === 0 && (
        <EmptyState
          title="Nothing saved yet"
          text="Tap the heart on a stay, tour or destination to keep it here."
          action={<Link to="/packages"><Button small>Browse packages</Button></Link>}
        />
      )}
      {loaded && entries.length > 0 && (
        <div className="grid gap-7 grid-cols-[repeat(auto-fill,minmax(270px,1fr))]">
          {entries.map((entry) =>
            entry.itemType === 'package'
              ? <PackageCard key={entry._id} pkg={entry.item} saved onSave={() => toggle('package', entry.item)} />
              : <DestinationCard key={entry._id} destination={entry.item} saved onSave={() => toggle('destination', entry.item)} />
          )}
        </div>
      )}
    </div>
  );
}
