import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { getPackage } from '../../api/packages';
import Button from '../../components/ui/Button';
import BookingWidget from '../../components/BookingWidget';
import PhotoGallery from '../../components/PhotoGallery';
import LocationMap from '../../components/LocationMap';
import AvailabilityCalendar from '../../components/AvailabilityCalendar';
import { Heart } from 'lucide-react';
import useWishlist from '../../hooks/useWishlist';
import Spinner from '../../components/ui/Spinner';
import { ErrorState } from '../../components/ListState';
import { formatPrice, typeLabel } from '../../utils/format';

const initials = (name = 'Guest') => name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

function Gallery({ images, title }) {
  const [showAll, setShowAll] = useState(false);
  const [main, ...rest] = images;
  const others = rest.slice(0, 4);
  if (!main) return null;

  const mosaic = others.length === 4;
  const layout = mosaic
    ? 'min-[700px]:grid-cols-[2fr_1fr_1fr] min-[700px]:grid-rows-2'
    : others.length
      ? 'min-[700px]:grid-cols-[2fr_1fr]'
      : '';

  return (
    <div className="relative">
      <div className={`grid gap-2.5 h-[260px] min-[700px]:h-[490px] ${layout}`} style={!mosaic && others.length ? { gridTemplateRows: `repeat(${others.length}, 1fr)` } : undefined}>
        <div className="ph relative rounded-photo" style={others.length ? { gridRow: `span ${mosaic ? 2 : others.length}` } : undefined}><img src={main} alt={title} /></div>
        {others.map((url) => (
          <div key={url} className="ph relative rounded-photo hidden min-[700px]:block"><img src={url} alt="" loading="lazy" /></div>
        ))}
      </div>
      {images.length > 1 && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="absolute right-4 bottom-4 bg-white text-ink text-sm font-semibold px-4 min-h-[40px] rounded-btn border border-line transition-colors duration-200 hover:bg-iv"
        >
          Show all photos
        </button>
      )}
      <PhotoGallery open={showAll} images={images} title={title} onClose={() => setShowAll(false)} />
    </div>
  );
}

export default function PackageDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { heartProps } = useWishlist();
  const [dates, setDates] = useState({ start: '', end: '' });
  const { data, loading, error, reload } = useFetch(() => getPackage(id), [id]);
  const pkg = data?.package;
  const reviews = data?.reviews || [];
  useTitle(pkg ? pkg.title : 'Package');

  if (loading) return <div className="wrap py-20"><Spinner /></div>;
  if (error) {
    return (
      <div className="wrap py-20">
        <h1 className="serif text-[34px] mb-6">Package</h1>
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied');
    } catch {
      toast.error('Could not copy the link');
    }
  };

  const isOwner = user && pkg.provider?._id === user._id;
  const canBook = pkg.status === 'published' && (!user || user.role === 'traveller');
  const unit = pkg.priceUnit.replace('per ', '');
  const stats = [
    [pkg.capacity, 'Guests'],
    ...(pkg.type === 'stay' ? [] : [[pkg.durationDays, pkg.durationDays === 1 ? 'Day' : 'Days']]),
    [typeLabel[pkg.type], 'Type'],
  ];

  return (
    <div className="wrap pt-9 pb-24">
      <p className="text-[13px] text-mut">
        <Link to={`/destinations/${pkg.destination.slug}`} className="tap min-w-10">{pkg.destination.name}</Link> / {pkg.title}
      </p>
      <div className="flex flex-wrap items-end justify-between gap-4 mt-2.5 mb-[26px]">
        <div>
          <h1 className="serif text-[clamp(32px,4.4vw,42px)] leading-[1.08]">{pkg.title}</h1>
          <p className="text-mut mt-2">
            {pkg.reviewCount > 0 && <><b className="text-ink">★ {pkg.avgRating.toFixed(1)}</b> · {pkg.reviewCount} {pkg.reviewCount === 1 ? 'review' : 'reviews'} · </>}
            {[...new Set([pkg.destination.name, pkg.destination.state])].join(', ')} · Hosted by {pkg.provider.name}
          </p>
        </div>
        <div className="flex gap-2.5">
          <Button variant="outline" small onClick={share}>Share</Button>
          {heartProps('package', pkg).onSave && (
            <Button variant="outline" small onClick={heartProps('package', pkg).onSave}>
              <Heart size={15} fill={heartProps('package', pkg).saved ? '#0F1B2D' : 'none'} /> {heartProps('package', pkg).saved ? 'Saved' : 'Save'}
            </Button>
          )}
        </div>
      </div>

      <Gallery images={pkg.imageUrls} title={pkg.title} />

      <div className="flex flex-wrap gap-16 mt-12">
        <div className="flex-[1_1_540px] min-w-0">
          <div className="flex flex-wrap gap-7 pb-7 border-b border-line text-[15px]">
            {stats.map(([value, label]) => (
              <span key={label}><b>{value}</b> {label.toLowerCase()}</span>
            ))}
          </div>
          <h2 className="serif text-2xl mt-8 mb-3">About this {typeLabel[pkg.type].toLowerCase()}</h2>
          <p className="text-mut text-base leading-[1.8] max-w-[620px]">{pkg.description}</p>
          {pkg.inclusions.length > 0 && (
            <>
              <h2 className="serif text-2xl mt-9 mb-4">What this {typeLabel[pkg.type].toLowerCase()} offers</h2>
              <div className="grid grid-cols-2 min-[700px]:grid-cols-3 gap-3.5 text-[15px]">
                {pkg.inclusions.map((item) => <span key={item}>◦ {item}</span>)}
              </div>
            </>
          )}
          {canBook && <div className="mt-10"><AvailabilityCalendar packageId={pkg._id} start={dates.start} end={dates.end} /></div>}
          <div className="my-10 px-7 py-6 bg-sand rounded-[20px]">
            <p className="eyebrow">Best time to visit {pkg.destination.name}</p>
            <p className="mt-1.5">{pkg.destination.bestTimeToVisit}</p>
          </div>
          {pkg.destination.location && (
            <>
              <h2 className="serif text-2xl mb-4">Where you will be</h2>
              <div className="mb-10"><LocationMap location={pkg.destination.location} name={pkg.destination.name} /></div>
            </>
          )}
          <h2 className="serif text-2xl mb-4">
            Reviews{' '}
            {pkg.reviewCount > 0 && <span className="text-mut text-[22px]">★ {pkg.avgRating.toFixed(1)} · {pkg.reviewCount}</span>}
          </h2>
          {reviews.length === 0 && (
            <div className="border-t border-line pt-5">
              <p className="text-mut max-w-[600px]">No reviews yet. Only guests with a completed booking can leave a review.</p>
            </div>
          )}
          {reviews.map((review) => (
            <div key={review._id} className="border-t border-line pt-5 pb-5">
              <div className="flex items-center gap-3.5">
                <span className="w-11 h-11 rounded-full bg-iv grid place-items-center font-semibold">{initials(review.user?.name)}</span>
                <div>
                  <b>{review.user?.name || 'Guest'}</b>
                  <p className="text-[13px] text-mut">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</p>
                </div>
              </div>
              {review.comment && <p className="mt-3 max-w-[600px] text-mut">{review.comment}</p>}
            </div>
          ))}
        </div>

        <aside className="flex-[0_1_380px] min-[900px]:sticky min-[900px]:top-16 self-start w-full">
          {canBook ? (
            <BookingWidget pkg={pkg} onDates={setDates} />
          ) : (
            <div className="card p-7 shadow-[0_20px_50px_rgba(15,27,45,.08)]">
              <p><span className="serif text-4xl">{formatPrice(pkg.price)}</span> <span className="text-mut">/ {unit}</span></p>
              <p className="text-[13px] text-mut mt-3">Up to {pkg.capacity} guests{pkg.type !== 'stay' ? ` · ${pkg.durationDays} ${pkg.durationDays === 1 ? 'day' : 'days'}` : ''}</p>
              {pkg.status !== 'published' && <p className="text-[13px] mt-3 text-wa">This package is {pkg.status} and not visible to the public.</p>}
              {user && <p className="text-[13px] text-mut mt-3">{isOwner ? 'This is your package.' : 'Only travellers can book.'}</p>}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
