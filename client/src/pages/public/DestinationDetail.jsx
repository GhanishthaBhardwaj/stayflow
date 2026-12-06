import { Link, useParams } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import useWishlist from '../../hooks/useWishlist';
import useTitle from '../../hooks/useTitle';
import { getDestination } from '../../api/destinations';
import PackageCard from '../../components/PackageCard';
import LocationMap from '../../components/LocationMap';
import WeatherCard from '../../components/WeatherCard';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import { EmptyState, ErrorState } from '../../components/ListState';
import { categoryLabel, formatPrice } from '../../utils/format';

export default function DestinationDetail() {
  const { heartProps } = useWishlist();
  const { slug } = useParams();
  const { data, loading, error, reload } = useFetch(() => getDestination(slug), [slug]);
  const destination = data?.destination;
  const packages = data?.packages || [];
  useTitle(destination ? destination.name : 'Destination');

  if (loading) return <div className="wrap py-20"><Spinner /></div>;
  if (error) {
    return (
      <div className="wrap py-20">
        <h1 className="serif text-[34px] mb-6">Destination</h1>
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }

  const [main, ...rest] = destination.imageUrls;
  const extras = rest.slice(0, 2);

  return (
    <div className="wrap pt-9 pb-24">
      <p className="text-[13px] text-mut"><Link to="/destinations" className="tap">Destinations</Link> / {destination.name}</p>
      <div className="mt-2.5 mb-6">
        <h1 className="serif text-[clamp(34px,4.4vw,42px)] leading-[1.08]">{destination.name}</h1>
        <p className="text-mut mt-2">
          {destination.state}, {destination.country} · {categoryLabel[destination.category]}
          {destination.startingPrice ? ` · Stays from ${formatPrice(destination.startingPrice)}` : ''}
        </p>
      </div>

      {main && (
        <div className={`grid gap-2.5 h-[260px] min-[700px]:h-[420px] ${extras.length ? 'min-[700px]:grid-cols-[2fr_1fr]' : ''}`}>
          <div className={`ph relative rounded-photo ${extras.length ? 'min-[700px]:row-span-2' : ''}`}><img src={main} alt={destination.name} /></div>
          {extras.map((url) => (
            <div key={url} className="ph relative rounded-photo hidden min-[700px]:block"><img src={url} alt="" /></div>
          ))}
        </div>
      )}

      <div className="mt-12 max-w-[720px]">
        <h2 className="serif text-2xl mb-3">About {destination.name}</h2>
        <p className="text-mut text-base leading-[1.8]">{destination.description}</p>
        <div className="mt-8 px-7 py-6 bg-sand rounded-lg">
          <p className="eyebrow">Best time to visit {destination.name}</p>
          <p className="mt-1.5">{destination.bestTimeToVisit}</p>
        </div>
        <div className="mt-4"><WeatherCard slug={destination.slug} name={destination.name} /></div>
      </div>

      {destination.location && (
        <div className="mt-12">
          <h2 className="serif text-2xl mb-4">Where {destination.name} is</h2>
          <LocationMap location={destination.location} name={destination.name} />
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4 mt-16 mb-8">
        <h2 className="serif text-[clamp(26px,3.4vw,32px)]">Stays and experiences in {destination.name}</h2>
        <Link to={`/packages?destination=${destination.slug}`} className="link">See all with filters</Link>
      </div>
      {packages.length === 0 ? (
        <EmptyState
          title="Nothing to book here yet"
          text="Partners have not published a package for this destination."
          action={<Link to="/packages"><Button variant="outline" small>Browse all packages</Button></Link>}
        />
      ) : (
        <div className="grid gap-7 grid-cols-[repeat(auto-fill,minmax(270px,1fr))]">
          {packages.map((p) => <PackageCard key={p._id} pkg={p} {...heartProps('package', p)} />)}
        </div>
      )}
    </div>
  );
}
