import useCountUp from '../hooks/useCountUp';
import { formatPrice } from '../utils/format';

export default function StatCard({ label, value, money = false, highlight = false, narrow = false }) {
  const shown = useCountUp(value);
  return (
    <div className={`border rounded-card px-6 py-[22px] flex-[1_1_140px] ${narrow ? 'max-w-[170px]' : 'max-w-[208px]'} ${highlight ? 'bg-[#F6ECD9] border-[#EBD9B4]' : 'bg-white border-line'}`}>
      <p className={`text-[13px] ${highlight ? 'text-wa' : 'text-mut'}`}>{label}</p>
      <p className="serif text-[28px] leading-[1.2] mt-2">{money ? formatPrice(shown) : shown}</p>
    </div>
  );
}
