import useTitle from '../../hooks/useTitle';
import UsersTable from '../../components/UsersTable';

export default function Users() {
  useTitle('Users');
  return (
    <div>
      <p className="eyebrow">Admin</p>
      <h1 className="serif text-[34px] leading-[1.15] mt-1.5 mb-8">Users</h1>
      <div className="card p-6"><UsersTable /></div>
    </div>
  );
}
