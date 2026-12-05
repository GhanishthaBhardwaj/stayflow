import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { navItemsFor } from './navItems';
import { homePathFor } from '../../routes/paths';

export default function Sidebar({ onNavigate }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const dark = user.role === 'admin';
  const roleLabel = { provider: 'Partner', admin: 'Admin' }[user.role];

  const base = 'flex gap-3 items-center px-3 py-[11px] rounded-md text-sm';
  const idle = dark ? 'text-white/70 hover:text-white' : 'text-mut hover:text-ink';
  const active = dark ? 'bg-white/10 text-white font-semibold' : 'bg-sand text-ink font-semibold';

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    navigate('/login');
  };

  return (
    <nav className="flex flex-col gap-1 flex-1">
      {roleLabel && <p className={`eyebrow px-3 pb-3 ${dark ? 'text-sunl' : ''}`}>{roleLabel}</p>}
      {navItemsFor(user.role).map(({ label, icon: Icon, to, exclude }) =>
        to ? (
          <NavLink key={label} to={to} end={to === homePathFor(user.role) || to === '/profile'} onClick={onNavigate} className={({ isActive }) => `${base} ${isActive && !(exclude && pathname.startsWith(exclude)) ? active : idle}`}>
            <Icon size={18} strokeWidth={1.7} />{label}
          </NavLink>
        ) : (
          <span key={label} className={`${base} ${idle} opacity-50 cursor-not-allowed`} aria-disabled="true">
            <Icon size={18} strokeWidth={1.7} />{label}
          </span>
        )
      )}
      <button onClick={handleLogout} className={`${base} ${idle} mt-auto text-left bg-transparent border-0`}>
        <LogOut size={18} strokeWidth={1.7} />Log out
      </button>
    </nav>
  );
}
