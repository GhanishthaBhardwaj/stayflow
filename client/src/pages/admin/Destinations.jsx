import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { listDestinations, deleteDestination } from '../../api/destinations';
import { getErrorMessage } from '../../api/client';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/Pagination';
import { SkeletonRows, EmptyState, ErrorState } from '../../components/ListState';
import { categoryLabel, shortBestTime } from '../../utils/format';

export default function Destinations() {
  useTitle('Destinations');
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page')) || 1;
  const { data, loading, error, reload } = useFetch(() => listDestinations({ page, limit: 8 }), [page]);
  const items = data?.destinations || [];
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await deleteDestination(toDelete._id);
      toast.success('Destination deleted');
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
          <p className="eyebrow">Admin</p>
          <h1 className="serif text-[34px] leading-[1.15] mt-1.5">Destinations</h1>
        </div>
        <Link to="/admin/destinations/new"><Button>Add a destination</Button></Link>
      </div>

      <div className="mt-8">
        {loading && <SkeletonRows count={5} />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {!loading && !error && items.length === 0 && (
          <EmptyState title="No destinations yet" text="Add the first one so partners can list packages there." action={<Link to="/admin/destinations/new"><Button small>Add a destination</Button></Link>} />
        )}
        {!loading && !error && items.length > 0 && (
          <div className="grid gap-4 mb-8">
            {items.map((d) => (
              <div key={d._id} className="card flex flex-wrap items-center gap-4 p-3.5">
                <div className="ph relative rounded-photo w-[60px] h-[46px] shrink-0"><img src={d.imageUrls[0]} alt={d.name} loading="lazy" /></div>
                <div className="flex-1 min-w-[180px]">
                  <b className="text-sm">{d.name}</b>
                  <p className="text-[13px] text-mut">{categoryLabel[d.category]} · {d.state} · Best {shortBestTime(d.bestTimeToVisit)}</p>
                </div>
                {!d.isActive && <Badge tone="no">Hidden</Badge>}
                <div className="flex gap-2">
                  <Link to={`/admin/destinations/${d.slug}/edit`}><Button variant="outline" small>Edit</Button></Link>
                  <Button variant="outline" small onClick={() => setToDelete(d)}>Delete</Button>
                </div>
              </div>
            ))}
          </div>
        )}
        <Pagination pagination={data?.pagination} onChange={(p) => setParams(p > 1 ? { page: String(p) } : {})} />
      </div>

      <Modal
        open={Boolean(toDelete)}
        title="Delete this destination?"
        message={toDelete ? `${toDelete.name} will be removed. A destination that still has packages cannot be deleted.` : ''}
        confirmText="Delete"
        loading={busy}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
