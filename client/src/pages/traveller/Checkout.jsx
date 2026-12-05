import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { getPackage } from '../../api/packages';
import { createBooking } from '../../api/bookings';
import { getErrorMessage } from '../../api/client';
import BookingSummary from '../../components/BookingSummary';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import { ErrorState } from '../../components/ListState';
import { dateSpan, formatPrice, priceBreakdown } from '../../utils/format';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export default function Checkout() {
  useTitle('Your booking details');
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(() => getPackage(id), [id]);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');

  const start = params.get('start') || '';
  const end = params.get('end') || '';
  const guests = Number(params.get('guests')) || 0;

  if (!DATE.test(start) || !DATE.test(end) || guests < 1) return <Navigate to={`/packages/${id}`} replace />;
  if (loading) return <div className="wrap py-20"><Spinner /></div>;
  if (error) return <div className="wrap py-20"><ErrorState message={error} onRetry={reload} /></div>;

  const pkg = data.package;
  const breakdown = priceBreakdown(pkg, start, end, guests);

  const submit = async () => {
    setSaving(true);
    setProblem('');
    try {
      const res = await createBooking({ package: pkg._id, startDate: start, endDate: end, guests });
      navigate(`/bookings/${res.data.data.booking._id}/pay`, { replace: true });
    } catch (err) {
      const message = getErrorMessage(err);
      setProblem(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="wrap pt-11 pb-24 flex flex-wrap gap-14">
      <div className="flex-[1_1_540px] min-w-0">
        <Link to={`/packages/${pkg._id}`} className="text-[13px] text-mut">← Back to {pkg.type === 'stay' ? 'stay' : 'package'}</Link>
        <h1 className="serif text-[clamp(32px,4vw,40px)] leading-[1.08] mt-3.5 mb-8">Your booking details</h1>

        <h2 className="serif text-[22px] mb-4">Guest details</h2>
        <div className="grid gap-4 min-[560px]:grid-cols-2">
          <Input label="Full name" value={user.name} readOnly />
          <Input label="Phone" value={user.phone || ''} placeholder="Add a phone number in your profile" readOnly />
        </div>
        <p className="text-[13px] text-mut mt-3">These come from your profile. <Link to="/profile" className="link">Edit profile</Link></p>

        <h2 className="serif text-[22px] mt-10 mb-4">Your trip</h2>
        <div className="card p-5 grid gap-3 text-sm">
          <div className="flex justify-between gap-4"><span className="text-mut">Dates</span><span>{dateSpan(start, end)}</span></div>
          <div className="flex justify-between gap-4"><span className="text-mut">Guests</span><span>{guests}</span></div>
          <Link to={`/packages/${pkg._id}`} className="link self-start">Change dates or guests</Link>
        </div>

        {problem && <p role="alert" className="mt-6 px-4 py-3 rounded-lg bg-nob text-no text-sm font-medium">{problem}</p>}
        <Button className="w-full mt-6 min-h-[54px] text-[15px]" onClick={submit} loading={saving}>Continue to payment</Button>
      </div>

      <aside className="flex-[0_1_400px] self-start w-full">
        <BookingSummary
          image={pkg.imageUrls[0]}
          title={pkg.title}
          subtitle={`${pkg.destination.name}, ${pkg.destination.state}${pkg.reviewCount ? ` · ★ ${pkg.avgRating.toFixed(1)}` : ''}`}
          rows={[
            ['Dates', dateSpan(start, end)],
            ['Guests', guests],
            [breakdown.label, formatPrice(breakdown.total)],
          ]}
          total={formatPrice(breakdown.total)}
          note="You can cancel before the start date. The host confirms your booking after payment."
        />
      </aside>
    </div>
  );
}
