import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { listTrips, deleteTrip } from '../../api/trips';
import { getErrorMessage } from '../../api/client';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/Pagination';
import { SkeletonGrid, EmptyState, ErrorState } from '../../components/ListState';
import { formatRange, tripStatus } from '../../utils/format';

export default function MyTrips() {
  useTitle('My trips');
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page')) || 1;
  const { data, loading, error, reload } = useFetch(() => listTrips({ page, limit: 6 }), [page]);
  const trips = data?.trips || [];
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await deleteTrip(toDelete._id);
      toast.success('Trip deleted');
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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Traveller</p>
          <h1 className="serif text-[34px] leading-[1.15] mt-1.5">My trips</h1>
        </div>
        <Link to="/traveller/trips/new"><Button>Plan a new trip</Button></Link>
      </div>

      <div className="mt-8">
        {loading && <SkeletonGrid count={3} height={170} min={300} />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {!loading && !error && trips.length === 0 && (
          <EmptyState
            title="No trips yet"
            text="Pick a destination and dates, then add activities day by day."
            action={<Link to="/traveller/trips/new"><Button small>Plan a new trip</Button></Link>}
          />
        )}
        {!loading && !error && trips.length > 0 && (
          <div className="grid gap-5 grid-cols-[repeat(auto-fill,minmax(300px,1fr))] mb-8">
            {trips.map((trip) => {
              const status = tripStatus(trip);
              return (
                <div key={trip._id} className="lift bg-pa border border-line rounded-lg overflow-hidden flex flex-col">
                  <Link to={`/traveller/trips/${trip._id}`} className="block">
                    <div className="ph relative h-[170px]"><img src={trip.destination?.imageUrls?.[0]} alt={trip.destination?.name} loading="lazy" /></div>
                    <div className="px-5 pt-[18px]">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="serif text-[19px]">{trip.title}</h3>
                        <Badge tone={status.tone}>{status.label}</Badge>
                      </div>
                      <p className="text-[13px] text-mut mt-1">
                        {trip.destination?.name} · {formatRange(trip.startDate, trip.endDate)} · {trip.dayCount} days · {trip.itemCount} {trip.itemCount === 1 ? 'item' : 'items'}
                      </p>
                    </div>
                  </Link>
                  <div className="flex gap-2 px-5 pt-4 pb-[18px] mt-auto">
                    <Link to={`/traveller/trips/${trip._id}`}><Button variant="outline" small>Open plan</Button></Link>
                    <Button variant="outline" small onClick={() => setToDelete(trip)}>Delete</Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <Pagination pagination={data?.pagination} onChange={(p) => setParams(p > 1 ? { page: String(p) } : {})} />
      </div>

      <Modal
        open={Boolean(toDelete)}
        title="Delete this trip?"
        message={toDelete ? `${toDelete.title} and all its itinerary items will be removed.` : ''}
        confirmText="Delete"
        loading={busy}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
