import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { homePathFor } from '../../routes/paths';

const initials = (name) => name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/destinations', label: 'Destinations' },
  { to: '/packages', label: 'Stays' },
  { to: '/traveller/trips', label: 'Plan a trip' },
];

export default function Navbar({ overlay = false }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  const pill = ({ isActive }) =>
    `px-4 py-[9px] rounded-full text-sm ${isActive ? 'bg-white text-ink font-semibold' : 'text-white font-medium'}`;
  const plain = ({ isActive }) => `text-sm ${isActive ? 'font-semibold text-ink' : 'font-medium text-ink/80 hover:text-ink'}`;

  const account = user ? (
    <>
      <Link to={homePathFor(user.role)} className={`hidden min-[560px]:inline text-sm font-semibold ${overlay ? 'text-white' : ''}`}>Dashboard</Link>
      <span className="w-10 h-10 rounded-full bg-iv text-ink grid place-items-center text-[13px] font-bold">{initials(user.name)}</span>
    </>
  ) : (
    <>
      <Link to="/login" className={`btn-lift px-[22px] py-3 rounded-full text-sm font-semibold min-h-10 ${overlay ? 'bg-white text-ink' : 'bg-ink text-white'}`}>Log in</Link>
    </>
  );

  return (
    <header className={overlay ? 'relative z-10' : 'bg-white border-b border-line sticky top-0 z-40'}>
      <div className={`flex items-center justify-between gap-4 ${overlay ? 'px-5 py-4 min-[901px]:px-8 min-[901px]:py-[22px]' : 'max-w-[1240px] mx-auto px-6 py-4'}`}>
        <Link to="/" className={`logo ${overlay ? 'text-white' : ''}`}>StayFlow</Link>
        {overlay ? (
          <nav className="hidden min-[901px]:flex gap-1.5 p-1.5 rounded-full bg-white/[.14] border border-white/[.22]">
            {links.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={pill}>{l.label}</NavLink>)}
          </nav>
        ) : (
          <nav className="hidden min-[901px]:flex gap-6">
            {links.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={plain}>{l.label}</NavLink>)}
          </nav>
        )}
        <div className="flex items-center gap-2.5">
          {account}
          <button
            aria-label="Menu"
            onClick={() => setOpen(!open)}
            className={`min-[901px]:hidden w-11 h-11 rounded-full border-0 grid place-items-center ${overlay ? 'bg-white text-ink' : 'bg-iv text-ink'}`}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>
      {open && (
        <nav className={`min-[901px]:hidden grid gap-1 px-5 pb-4 ${overlay ? 'mx-3 mb-2 rounded-2xl bg-white/95 pt-3' : ''}`}>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} onClick={() => setOpen(false)} className="py-3 px-3 text-[15px] font-medium text-ink rounded-xl hover:bg-iv">{l.label}</NavLink>
          ))}
          {!user && <Link to="/register" onClick={() => setOpen(false)} className="py-3 px-3 text-[15px] font-semibold text-ink">Sign up</Link>}
        </nav>
      )}
    </header>
  );
}
