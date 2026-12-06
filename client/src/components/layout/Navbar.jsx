import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { homePathFor } from '../../routes/paths';
import Button from '../ui/Button';

const initials = (name) => name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

export default function Navbar() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const home = pathname === '/';
  const overlay = home && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const menuClass = ({ isActive }) =>
    overlay ? (isActive ? 'text-white' : 'text-white/85 hover:text-white') : isActive ? 'text-ink' : 'text-mut hover:text-ink';

  const position = home ? 'fixed inset-x-0' : 'sticky';
  const look = overlay ? 'border-transparent' : `border-line ${scrolled ? 'nav-blur' : 'bg-iv'}`;

  return (
    <header className={`${position} top-0 z-40 border-b transition-colors duration-200 ${look}`}>
      <div className={`wrap flex items-center justify-between gap-5 ${overlay ? 'h-[88px]' : 'h-[76px]'}`}>
        <Link to="/" className={`logo ${overlay ? 'text-white' : ''}`}>StayFlow</Link>
        <nav className="hidden min-[901px]:flex gap-8 text-sm">
          <NavLink to="/destinations" className={menuClass}>Destinations</NavLink>
          <NavLink to="/packages" className={menuClass}>Stays &amp; Experiences</NavLink>
          <NavLink to="/traveller/trips" className={menuClass}>Plan a Trip</NavLink>
          <NavLink to="/register" className={menuClass}>For Partners</NavLink>
        </nav>
        <div className="flex items-center gap-4">
          {overlay && <span className="hidden min-[560px]:inline text-sm text-white/85">₹ INR</span>}
          {user ? (
            <>
              <Link to={homePathFor(user.role)} className={`text-[13px] font-semibold ${overlay ? 'text-white' : ''}`}>Dashboard</Link>
              <span className="w-[38px] h-[38px] rounded-full bg-pine text-white grid place-items-center text-[13px] font-semibold">
                {initials(user.name)}
              </span>
            </>
          ) : (
            <>
              <Link to="/login" className={`tap min-w-10 text-center text-sm ${overlay ? 'text-white' : ''}`}>Log in</Link>
              <Link to="/register"><Button small variant={overlay ? 'light' : 'primary'}>Sign up</Button></Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
