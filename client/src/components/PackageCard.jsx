import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { formatPrice, typeLabel } from '../utils/format';

export function SaveHeart({ saved = false, onClick }) {
  return (
    <button
      type="button"
      aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
      onClick={onClick}
      className="absolute top-3.5 right-3.5 w-[38px] h-[38px] max-[900px]:w-10 max-[900px]:h-10 rounded-full bg-white border-0 grid place-items-center z-[2]"
    >
      <Heart size={18} strokeWidth={1.8} className="text-ink" fill={saved ? '#0F1B2D' : 'none'} />
    </button>
  );
}

const noteFor = (pkg) => (pkg.freeCancellation ? 'Free cancellation' : pkg.instantBooking ? 'Instant booking' : '');

export default function PackageCard({ pkg, saved, onSave, plain = false }) {
  const place = [...new Set([pkg.destination?.name, pkg.destination?.state].filter(Boolean))].join(', ');
  const rating = pkg.reviewCount > 0 && (
    <span className="text-sm font-semibold whitespace-nowrap"><span className="text-cink">★</span> {pkg.avgRating.toFixed(1)}</span>
  );

  if (plain) {
    return (
      <article className="lift">
        <Link to={`/packages/${pkg._id}`} className="flex flex-col gap-4">
          <div className="ph relative h-[280px] rounded-[22px]">
            <img src={pkg.imageUrls[0]} alt={pkg.title} loading="lazy" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/25 to-transparent to-50% pointer-events-none" />
            <span className="absolute left-3.5 top-3.5 z-[2] text-xs font-semibold px-3 py-[7px] rounded-full bg-white text-ink">{noteFor(pkg) || typeLabel[pkg.type]}</span>
            {onSave && <SaveHeart saved={saved} onClick={(e) => { e.preventDefault(); onSave(pkg); }} />}
          </div>
          <div className="px-1 grid gap-1.5">
            <div className="flex justify-between gap-3"><b className="text-xl font-semibold tracking-[-0.02em]">{pkg.title}</b>{rating}</div>
            <span className="text-sm text-mut">{place}</span>
            <span className="mt-1.5 text-sm text-mut"><b className="text-xl font-semibold text-ink">{formatPrice(pkg.price)}</b> {pkg.priceUnit}</span>
          </div>
        </Link>
      </article>
    );
  }

  return (
    <article className="lift bg-white rounded-[22px] p-2.5">
      <Link to={`/packages/${pkg._id}`} className="flex flex-col gap-3">
        <div className="ph relative h-[200px] rounded-2xl">
          <img src={pkg.imageUrls[0]} alt={pkg.title} loading="lazy" />
          {onSave && <SaveHeart saved={saved} onClick={(e) => { e.preventDefault(); onSave(pkg); }} />}
        </div>
        <div className="px-2 pb-2 grid gap-1.5">
          <div className="flex justify-between gap-2"><b className="text-[17px] font-semibold">{pkg.title}</b>{rating}</div>
          <span className="text-[13px] text-mut">{place} · {typeLabel[pkg.type]}</span>
          {pkg.amenities?.length > 0 && <span className="text-[13px] text-body">{pkg.amenities.slice(0, 3).join(' · ')}</span>}
          <div className="mt-2 flex justify-between items-baseline gap-2">
            <span className="text-[13px] text-mut"><b className="text-[19px] text-ink">{formatPrice(pkg.price)}</b> / {pkg.priceUnit.replace('per ', '')}</span>
            <span className="text-xs font-semibold text-ok">{noteFor(pkg)}</span>
          </div>
        </div>
      </Link>
    </article>
  );
}
