import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { listAllReviews, setReviewHidden } from '../../api/admin';
import { deleteReview } from '../../api/reviews';
import { getErrorMessage } from '../../api/client';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/Pagination';
import { SkeletonRows, EmptyState, ErrorState } from '../../components/ListState';

export default function Reviews() {
  useTitle('Reviews');
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page')) || 1;
  const { data, loading, error, reload } = useFetch(() => listAllReviews({ page, limit: 8 }), [page]);
  const reviews = data?.reviews || [];
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const toggleHidden = async (review) => {
    try {
      await setReviewHidden(review._id, !review.isHidden);
      toast.success(review.isHidden ? 'Review is visible again' : 'Review hidden');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await deleteReview(toDelete._id);
      toast.success('Review deleted');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setToDelete(null);
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="eyebrow">Admin</p>
      <h1 className="serif text-[34px] leading-[1.15] mt-1.5 mb-8">Reviews</h1>

      {loading && <SkeletonRows count={4} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && reviews.length === 0 && <EmptyState title="No reviews yet" text="Reviews appear here after guests finish a stay or experience." />}
      {!loading && !error && reviews.length > 0 && (
        <div className="grid gap-4 mb-8">
          {reviews.map((r) => (
            <div key={r._id} className="card p-5 flex flex-wrap items-start justify-between gap-4">
              <div className="flex-1 min-w-[240px]">
                <div className="flex flex-wrap items-center gap-3">
                  <b>{r.user?.name}</b>
                  <span className="text-[13px] text-mut">on {r.package?.title} · {format(new Date(r.createdAt), 'd MMM yyyy')}</span>
                  {r.isHidden && <Badge tone="no">Hidden</Badge>}
                </div>
                <p className="text-[13px] text-mut mt-1">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</p>
                {r.comment && <p className="mt-2 max-w-[640px]">{r.comment}</p>}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" small onClick={() => toggleHidden(r)}>{r.isHidden ? 'Show' : 'Hide'}</Button>
                <Button variant="outline" small onClick={() => setToDelete(r)}>Delete</Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <Pagination pagination={data?.pagination} onChange={(p) => setParams(p > 1 ? { page: String(p) } : {})} />

      <Modal
        open={Boolean(toDelete)}
        title="Delete this review?"
        message="The review is removed for good and the package rating is recalculated. Hide it instead if you may want it back."
        confirmText="Delete"
        loading={busy}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
