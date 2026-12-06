import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { listPackages, setPackageStatus, deletePackage } from '../../api/packages';
import { getErrorMessage } from '../../api/client';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/Pagination';
import { SkeletonRows, EmptyState, ErrorState } from '../../components/ListState';
import { formatPrice, typeLabel } from '../../utils/format';

const statusTone = { published: 'ok', draft: 'warn', paused: 'muted' };
const filters = ['all', 'published', 'paused', 'draft'];

export default function Packages() {
  useTitle('All packages');
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || 'all';
  const page = Number(params.get('page')) || 1;
  const { data, loading, error, reload } = useFetch(() => listPackages({ status, page, limit: 8 }), [status, page]);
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
      <h1 className="serif text-[34px] leading-[1.15] mt-1.5">All packages</h1>

      <div className="flex flex-wrap gap-2 mt-8 mb-6">
        {filters.map((f) => <Chip key={f} active={status === f} onClick={() => update({ status: f === 'all' ? '' : f })}>{f.charAt(0).toUpperCase() + f.slice(1)}</Chip>)}
      </div>

      {loading && <SkeletonRows count={4} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && items.length === 0 && <EmptyState title="No packages here" text="Packages added by partners appear in this list." />}
      {!loading && !error && items.length > 0 && (
        <div tabIndex={0} role="region" aria-label="Table" className="card overflow-x-auto mb-8">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="text-left text-[13px] font-medium text-mut">
                {['Package', 'Partner', 'Price', 'Status', 'Action'].map((h) => <th key={h} className="px-[18px] py-3.5 border-b border-line font-medium whitespace-nowrap">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {items.map((pkg) => (
                <tr key={pkg._id} className="border-b border-line last:border-0">
                  <td className="px-[18px] py-4 min-w-[220px]">
                    <Link to={`/packages/${pkg._id}`} className="tap font-bold">{pkg.title}</Link>
                    <p className="text-[13px] text-mut">{typeLabel[pkg.type]} · {pkg.destination?.name}</p>
                  </td>
                  <td className="px-[18px] py-4 whitespace-nowrap">{pkg.provider?.name}</td>
                  <td className="px-[18px] py-4 whitespace-nowrap">{formatPrice(pkg.price)} / {pkg.priceUnit.replace('per ', '')}</td>
                  <td className="px-[18px] py-4"><Badge tone={statusTone[pkg.status]}>{pkg.status.charAt(0).toUpperCase() + pkg.status.slice(1)}</Badge></td>
                  <td className="px-[18px] py-4">
                    <div className="flex gap-2">
                      <Button variant="outline" small onClick={() => toggle(pkg)}>{pkg.status === 'published' ? 'Pause' : 'Publish'}</Button>
                      <Button variant="outline" small onClick={() => setToDelete(pkg)}>Delete</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
