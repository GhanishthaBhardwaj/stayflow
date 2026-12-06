import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { SaveHeart } from './PackageCard';
import { formatPrice } from '../utils/format';

export default function DestinationCard({ destination, tall = false, saved, onSave }) {
  const price = destination.startingPrice ? `from ${formatPrice(destination.startingPrice)}` : 'coming soon';
  return (
    <Link
      to={`/destinations/${destination.slug}`}
      className={`lift relative flex flex-col justify-end rounded-3xl overflow-hidden ${tall ? 'h-[440px]' : 'h-[340px]'}`}
    >
      <div className="ph absolute inset-0 rounded-none">
        <img src={destination.imageUrls[0]} alt={destination.name} loading="lazy" />
      </div>
      {onSave && <SaveHeart saved={saved} onClick={(e) => { e.preventDefault(); onSave(destination); }} />}
      <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 via-55% to-ink/15 pointer-events-none" />
      <div className="relative z-[2] p-6 flex items-end justify-between gap-2.5">
        <div className="grid gap-1.5">
          <span className="text-xs font-medium tracking-[.1em] uppercase text-white/75">{destination.state}</span>
          <b className="text-[28px] font-semibold tracking-[-0.03em] text-white">{destination.name}</b>
          <span className="text-sm text-white/80">Stays {price}</span>
        </div>
        <span className="w-[42px] h-[42px] rounded-full bg-white text-ink grid place-items-center shrink-0"><ArrowUpRight size={18} strokeWidth={1.8} /></span>
      </div>
    </Link>
  );
}
