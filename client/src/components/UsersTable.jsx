import { useState } from 'react';
import toast from 'react-hot-toast';
import useFetch from '../hooks/useFetch';
import { listUsers, setUserActive } from '../api/admin';
import { getErrorMessage } from '../api/client';
import Badge from './ui/Badge';
import Button from './ui/Button';
import Modal from './ui/Modal';
import Pagination from './Pagination';
import { SkeletonRows, EmptyState, ErrorState } from './ListState';
import { capitalise } from '../utils/format';

const roleLabel = { traveller: 'Traveller', provider: 'Partner', admin: 'Admin' };

export default function UsersTable({ limit = 8, paginated = true, heading }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(() => listUsers({ search: search || undefined, page, limit }), [search, page, limit]);
  const users = data?.users || [];
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const confirmToggle = async () => {
    setBusy(true);
    try {
      await setUserActive(target._id, !target.isActive);
      toast.success(target.isActive ? 'User deactivated' : 'User activated');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setTarget(null);
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        {heading && <h2 className="serif text-[24px]">{heading}</h2>}
        <input
          type="search"
          aria-label="Search users"
          placeholder="Search users"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="w-full sm:w-[260px] border border-line rounded-[20px] px-4 py-2.5 text-sm bg-white focus:outline-2 focus:outline-pine"
        />
      </div>
      {loading && <SkeletonRows count={3} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && users.length === 0 && <EmptyState title="No users found" text="Try a different name or email." />}
      {!loading && !error && users.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="text-left text-[13px] font-medium text-mut">
                {['Name', 'Role', 'Status', ''].map((h) => <th key={h} className="px-3 py-3 border-b border-line font-medium">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id} className="border-b border-line last:border-0">
                  <td className="px-3 py-[17px]"><b className="block">{u.name}</b><span className="text-[13px] text-mut">{u.email}</span></td>
                  <td className="px-3 py-[17px] whitespace-nowrap">{roleLabel[u.role] || capitalise(u.role)}</td>
                  <td className="px-3 py-[17px]"><Badge tone={u.isActive ? 'ok' : 'no'}>{u.isActive ? 'Active' : 'Inactive'}</Badge></td>
                  <td className="px-3 py-[17px]">
                    {u.role !== 'admin' && (
                      u.isActive
                        ? <Button variant="outline" small onClick={() => setTarget(u)}>Deactivate</Button>
                        : <Button variant="dark" small onClick={() => setTarget(u)}>Activate</Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {paginated && <div className="mt-5"><Pagination pagination={data?.pagination} onChange={setPage} /></div>}

      <Modal
        open={Boolean(target)}
        title={target?.isActive ? 'Deactivate this user?' : 'Activate this user?'}
        message={target ? (target.isActive ? `${target.name} will not be able to log in, and their packages are hidden from travellers.` : `${target.name} will be able to log in again.`) : ''}
        confirmText={target?.isActive ? 'Deactivate' : 'Activate'}
        loading={busy}
        onConfirm={confirmToggle}
        onClose={() => setTarget(null)}
      />
    </div>
  );
}
