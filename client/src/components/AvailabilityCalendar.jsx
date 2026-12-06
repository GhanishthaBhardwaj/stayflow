import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import useFetch from '../hooks/useFetch';
import { getBookedDates } from '../api/packages';
import { toInputDate } from '../utils/format';

const week = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const monthName = (d) => d.toLocaleString('en-IN', { month: 'long', year: 'numeric' });

export default function AvailabilityCalendar({ packageId, start, end }) {
  const now = new Date();
  const [month, setMonth] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
  const { data } = useFetch(() => getBookedDates(packageId, key), [packageId, key]);
  const booked = new Set(data?.dates || []);
  const today = toInputDate(now);

  const lead = month.getDay();
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: count }, (_, i) => {
    const iso = `${key}-${String(i + 1).padStart(2, '0')}`;
    return { n: i + 1, iso, booked: booked.has(iso), past: iso < today, chosen: Boolean(start && end && iso >= start && iso <= end) };
  });
  const atStart = month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth();

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <h2 className="serif text-2xl">Availability <span className="h2l inline">{monthName(month)}</span></h2>
        <div className="flex gap-2">
          <button type="button" aria-label="Previous month" disabled={atStart} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="w-10 h-10 rounded-full border border-line2 bg-transparent grid place-items-center disabled:opacity-40"><ChevronLeft size={16} /></button>
          <button type="button" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="w-10 h-10 rounded-full border border-line2 bg-transparent grid place-items-center"><ChevronRight size={16} /></button>
        </div>
      </div>
      <div className="p-5 rounded-[20px] bg-white grid grid-cols-7 gap-1.5 text-center text-sm">
        {week.map((w) => <span key={w} className="text-xs text-mut p-1">{w}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
        {days.map((d) => (
          <span
            key={d.iso}
            className={`py-2.5 rounded-[10px] ${d.chosen ? 'bg-ink text-white font-bold' : 'font-medium'} ${d.booked ? 'line-through text-[#6F737C]' : ''} ${d.past && !d.chosen ? 'text-[#A7ABB3]' : ''}`}
          >
            {d.n}
          </span>
        ))}
      </div>
      <div className="flex gap-4 text-[13px] text-mut"><span>■ Your dates</span><span><s>12</s> Booked or full</span></div>
    </div>
  );
}
