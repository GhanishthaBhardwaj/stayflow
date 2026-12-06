import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatPrice } from '../utils/format';

const compact = (n) => (n >= 100000 ? `${(n / 100000).toFixed(1)}L` : n >= 1000 ? `${Math.round(n / 1000)}k` : n);

export function RevenueChart({ months }) {
  return (
    <div className="h-[240px]" role="img" aria-label="Revenue by month">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={months} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#EFEBE4" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#6B6F78' }} />
          <YAxis tickLine={false} axisLine={false} width={44} tick={{ fontSize: 12, fill: '#6B6F78' }} tickFormatter={compact} />
          <Tooltip cursor={{ fill: '#F4F1EC' }} formatter={(v) => [formatPrice(v), 'Revenue']} contentStyle={{ borderRadius: 12, border: '1px solid #E7E3DC', fontSize: 13 }} />
          <Bar dataKey="revenue" radius={[8, 8, 4, 4]} isAnimationActive={!window.matchMedia('(prefers-reduced-motion: reduce)').matches}>
            {months.map((m) => <Cell key={m.month} fill={m.current ? '#C8A97E' : '#0F1B2D'} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const statusColor = { pending: '#C8A97E', confirmed: '#2F6B4F', completed: '#0F1B2D', cancelled: '#A33A2E', rejected: '#D9A199' };

export function StatusChart({ counts }) {
  const data = counts.map((c) => ({ ...c, label: c.status[0].toUpperCase() + c.status.slice(1) }));
  return (
    <div className="h-[240px]" role="img" aria-label="Bookings by status">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="label" tickLine={false} axisLine={false} width={80} tick={{ fontSize: 13, fill: '#3E4450' }} />
          <Tooltip cursor={{ fill: '#F4F1EC' }} formatter={(v) => [v, 'Bookings']} contentStyle={{ borderRadius: 12, border: '1px solid #E7E3DC', fontSize: 13 }} />
          <Bar dataKey="count" radius={[0, 8, 8, 0]} isAnimationActive={!window.matchMedia('(prefers-reduced-motion: reduce)').matches} label={{ position: 'right', fontSize: 12, fill: '#3E4450' }}>
            {data.map((d) => <Cell key={d.status} fill={statusColor[d.status]} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
