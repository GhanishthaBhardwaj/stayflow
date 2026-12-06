import useCountUp from '../hooks/useCountUp';
import { formatPrice } from '../utils/format';

export default function StatCard({ label, value, money = false, suffix = '', note, highlight = false }) {
  const shown = useCountUp(value);
  return (
    <div className={`rounded-[20px] p-[22px] grid gap-1.5 content-start ${highlight ? 'bg-wab' : 'bg-white'}`}>
      <p className={`text-sm ${highlight ? 'text-wa' : 'text-mut'}`}>{label}</p>
      <p className="text-[34px] font-bold tracking-[-0.04em] leading-[1.1]">{money ? formatPrice(shown) : shown}{suffix}</p>
      {note && <p className="text-[13px] font-semibold text-mut">{note}</p>}
    </div>
  );
}
