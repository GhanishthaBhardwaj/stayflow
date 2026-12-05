import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/ui/Button';

const eyebrows = { provider: 'Partner dashboard', admin: 'Admin dashboard' };

export default function Dashboard() {
  const { user } = useAuth();
  const eyebrow = eyebrows[user.role] || format(new Date(), 'EEEE, d MMMM');

  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="serif text-[34px] leading-[1.15] mt-1.5">Welcome back, {user.name.split(' ')[0]}</h1>
      </div>
      <Link to="/profile"><Button>Edit profile</Button></Link>
    </div>
  );
}
