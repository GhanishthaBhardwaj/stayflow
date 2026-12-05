import { Link } from 'react-router-dom';
import { SaveHeart } from './PackageCard';
import { formatPrice, shortBestTime } from '../utils/format';

export default function DestinationCard({ destination, large = false, saved, onSave }) {
  const price = destination.startingPrice ? `from ${formatPrice(destination.startingPrice)}` : 'coming soon';
  return (
    <Link
      to={`/destinations/${destination.slug}`}
      className={`relative block ${large ? 'col-span-2 min-[700px]:row-span-2' : ''}`}
    >
      <div className="ph absolute inset-0 rounded-[6px]">
        <img src={destination.imageUrls[0]} alt={destination.name} loading="lazy" />
      </div>
      {onSave && <SaveHeart saved={saved} onClick={(e) => { e.preventDefault(); onSave(destination); }} />}
      <div className={`absolute inset-0 rounded-[6px] bg-gradient-to-b from-transparent ${large ? 'from-55%' : 'from-50%'} to-black/55 pointer-events-none`} />
      <div className={`absolute text-white z-[2] ${large ? 'left-7 bottom-[26px]' : 'left-5 bottom-[18px]'}`}>
        {large && <p className="text-[13px] text-white/85">Best {shortBestTime(destination.bestTimeToVisit)} · stays {price}</p>}
        <h3 className={`serif ${large ? 'text-4xl leading-[1.12]' : 'text-[22px]'}`}>{destination.name}</h3>
        {!large && <p className="text-[13px] text-white/85">Stays {price}</p>}
      </div>
    </Link>
  );
}
