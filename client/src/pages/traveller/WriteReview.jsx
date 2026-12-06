import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { getBooking } from '../../api/bookings';
import { createReview } from '../../api/reviews';
import { getErrorMessage } from '../../api/client';
import Button from '../../components/ui/Button';
import { Textarea } from '../../components/ui/Input';
import Spinner from '../../components/ui/Spinner';
import { ErrorState } from '../../components/ListState';
import { dateSpan } from '../../utils/format';

export default function WriteReview() {
  useTitle('Write a review');
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(() => getBooking(id), [id]);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const booking = data.booking;
  if (booking.status !== 'completed' || booking.reviewed) return <Navigate to={`/traveller/bookings/${id}`} replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) {
      toast.error('Pick a rating from 1 to 5');
      return;
    }
    setSaving(true);
    try {
      await createReview({ booking: id, rating, comment });
      toast.success('Thanks, your review is posted');
      navigate(`/packages/${booking.package._id}`, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <div>
      <Link to={`/traveller/bookings/${id}`} className="tap text-[13px] text-mut">← Back to booking</Link>
      <p className="eyebrow mt-3.5">{booking.bookingRef}</p>
      <h1 className="serif text-[34px] leading-[1.15] mt-1.5">Write a review</h1>
      <p className="text-mut mt-2">{booking.package.title}, {booking.package.destination?.name} · {dateSpan(booking.startDate, booking.endDate)}</p>

      <form onSubmit={submit} className="card p-6 mt-8 max-w-[600px]">
        <fieldset>
          <legend className="text-xs font-semibold text-mut">Rating</legend>
          <div className="flex gap-1.5 mt-2" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`}
                onClick={() => setRating(n)}
                className={`w-11 h-11 rounded-md border text-xl transition-colors ${n <= rating ? 'bg-chip border-chipb text-ink' : 'bg-white border-line text-mut'}`}
              >
                ★
              </button>
            ))}
          </div>
        </fieldset>
        <Textarea className="mt-6" label="Your review (optional)" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} rows={5} placeholder="What was good, and what could be better?" />
        <div className="flex gap-3 mt-6">
          <Button type="submit" loading={saving}>Post review</Button>
          <Link to={`/traveller/bookings/${id}`}><Button type="button" variant="outline">Cancel</Button></Link>
        </div>
      </form>
    </div>
  );
}
