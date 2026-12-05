import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { myPackages, setPackageStatus, deletePackage } from '../../api/packages';
import { getErrorMessage } from '../../api/client';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/Pagination';
import { SkeletonRows, EmptyState, ErrorState } from '../../components/ListState';
import { formatPrice, typeLabel } from '../../utils/format';

const statusTone = { published: 'ok', draft: 'warn', paused: 'muted' };
const statusLabel = { published: 'Published', draft: 'Draft', paused: 'Paused' };
const filters = [{ label: 'All', value: '' }, ...Object.entries(statusLabel).map(([value, label]) => ({ label, value }))];

export default function MyPackages() {
  useTitle('My packages');
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const page = Number(params.get('page')) || 1;
  const { data, loading, error, reload } = useFetch(() => myPackages({ status: status || undefined, page, limit: 8 }), [status, page]);
  const items = data?.packages || [];
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: '', ...changes }).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next);
  };

  const toggle = async (pkg) => {
    const next = pkg.status === 'published' ? 'paused' : 'published';
    try {
      await setPackageStatus(pkg._id, next);
      toast.success(next === 'published' ? 'Package published' : 'Package paused');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await deletePackage(toDelete._id);
      toast.success('Package deleted');
      setToDelete(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setToDelete(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Partner</p>
          <h1 className="serif text-[34px] leading-[1.15] mt-1.5">My packages</h1>
        </div>
        <Link to="/partner/packages/new"><Button>Add a package</Button></Link>
      </div>

      <div className="flex flex-wrap gap-2 mt-8 mb-6">
        {filters.map((f) => <Chip key={f.label} active={status === f.value} onClick={() => update({ status: f.value })}>{f.label}</Chip>)}
      </div>

      {loading && <SkeletonRows count={4} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && items.length === 0 && (
        <EmptyState
          title={status ? 'No packages with this status' : 'You have no packages yet'}
          text="Add a stay, tour or activity and publish it so travellers can book."
          action={<Link to="/partner/packages/new"><Button small>Add a package</Button></Link>}
        />
      )}
      {!loading && !error && items.length > 0 && (
        <div className="grid gap-4 mb-8">
          {items.map((pkg) => (
            <div key={pkg._id} className="card flex flex-wrap items-center gap-4 p-3.5">
              <div className="ph relative rounded-photo w-24 h-[76px] shrink-0"><img src={pkg.imageUrls[0]} alt={pkg.title} loading="lazy" /></div>
              <div className="flex-1 min-w-[200px]">
                <b>{pkg.title}</b>
                <p className="text-[13px] text-mut">{typeLabel[pkg.type]} · {pkg.destination?.name} · {formatPrice(pkg.price)} / {pkg.priceUnit.replace('per ', '')}</p>
                <span className="mt-1.5 inline-block"><Badge tone={statusTone[pkg.status]}>{statusLabel[pkg.status]}</Badge></span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" small onClick={() => toggle(pkg)}>{pkg.status === 'published' ? 'Pause' : 'Publish'}</Button>
                <Link to={`/partner/packages/${pkg._id}/edit`}><Button variant="outline" small>Edit</Button></Link>
                <Button variant="outline" small onClick={() => setToDelete(pkg)}>Delete</Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <Pagination pagination={data?.pagination} onChange={(p) => update({ page: p > 1 ? String(p) : '' })} />

      <Modal
        open={Boolean(toDelete)}
        title="Delete this package?"
        message={toDelete ? `${toDelete.title} will be removed for good. Packages with upcoming bookings cannot be deleted. Pause them instead.` : ''}
        confirmText="Delete"
        loading={busy}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
