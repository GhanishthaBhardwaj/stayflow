import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { formatPrice, typeLabel } from '../utils/format';

export function RatingLabel({ pkg }) {
  if (!pkg.reviewCount) return null;
  return (
    <span className="absolute left-3.5 top-3.5 z-[2] bg-white/95 text-ink text-xs font-semibold px-[9px] py-1 rounded-chip">
      ★ {pkg.avgRating.toFixed(1)}
    </span>
  );
}

export function SaveHeart({ saved = false, onClick }) {
  return (
    <button
      type="button"
      aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
      onClick={onClick}
      className="absolute top-3.5 right-3.5 w-[38px] h-[38px] rounded-full bg-white/90 border-0 grid place-items-center z-[2]"
    >
      <Heart size={17} strokeWidth={1.8} className="text-ink" fill={saved ? '#0F1B2D' : 'none'} />
    </button>
  );
}

export default function PackageCard({ pkg, saved, onSave }) {
  return (
    <article>
      <Link to={`/packages/${pkg._id}`} className="block">
        <div className="ph relative rounded-photo h-[340px]">
          <img src={pkg.imageUrls[0]} alt={pkg.title} loading="lazy" />
          <RatingLabel pkg={pkg} />
          {onSave && <SaveHeart saved={saved} onClick={(e) => { e.preventDefault(); onSave(pkg); }} />}
        </div>
        <p className="text-[13px] text-mut mt-3.5">{pkg.destination?.name} · {typeLabel[pkg.type]}</p>
        <h3 className="serif text-[19px] mt-1 mb-1.5">{pkg.title}</h3>
        <p className="mt-2.5"><b>{formatPrice(pkg.price)}</b> <span className="text-mut text-[13px]">/ {pkg.priceUnit.replace('per ', '')}</span></p>
      </Link>
    </article>
  );
}

const viewLabel = { stay: 'View stay', tour: 'View tour', activity: 'View activity' };

export function PackageRow({ pkg, saved, onSave }) {
  const details =
    pkg.type === 'stay'
      ? [`${pkg.capacity} guests`, ...pkg.inclusions.slice(0, 3)]
      : [`Up to ${pkg.capacity} people`, `${pkg.durationDays} ${pkg.durationDays === 1 ? 'day' : 'days'}`, ...pkg.inclusions.slice(0, 2)];

  return (
    <Link
      to={`/packages/${pkg._id}`}
      className="lift flex flex-wrap items-stretch gap-x-7 gap-y-4 bg-pa rounded-lg p-3.5 border border-line"
    >
      <div className="ph relative rounded-photo flex-[1_1_100%] min-[700px]:flex-[0_0_300px] h-[220px]">
        <img src={pkg.imageUrls[0]} alt={pkg.title} loading="lazy" />
        {onSave && <SaveHeart saved={saved} onClick={(e) => { e.preventDefault(); onSave(pkg); }} />}
      </div>
      <div className="flex-1 min-w-[240px] flex flex-col py-2 pr-2">
        <div className="flex justify-between gap-3 text-[13px] text-mut">
          <span>{typeLabel[pkg.type]} · {pkg.destination?.name}</span>
          {pkg.reviewCount > 0 && <span><b className="text-ink">★ {pkg.avgRating.toFixed(1)}</b> ({pkg.reviewCount})</span>}
        </div>
        <h3 className="serif text-[22px] my-1.5">{pkg.title}</h3>
        <p className="text-[13px] text-mut">{details.join(' · ')}</p>
        <div className="flex items-center justify-between mt-auto pt-4">
          <span><b className="text-xl">{formatPrice(pkg.price)}</b> <span className="text-[13px] text-mut">/ {pkg.priceUnit.replace('per ', '')}</span></span>
          <span className="link">{viewLabel[pkg.type]}</span>
        </div>
      </div>
    </Link>
  );
}
