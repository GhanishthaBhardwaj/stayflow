import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { homePathFor } from '../../routes/paths';
import Button from '../ui/Button';

const initials = (name) => name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

export default function Navbar() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const menuClass = ({ isActive }) => (isActive ? 'text-ink' : 'text-mut hover:text-ink');

  return (
    <header className={`sticky top-0 z-40 border-b border-line transition-colors duration-200 ${scrolled ? 'nav-blur' : 'bg-iv'}`}>
      <div className="wrap flex items-center justify-between gap-5 h-[76px]">
        <Link to="/" className="logo">StayFlow</Link>
        <nav className="hidden min-[901px]:flex gap-8 text-sm">
          <NavLink to="/destinations" className={menuClass}>Destinations</NavLink>
          <NavLink to="/packages" className={menuClass}>Stays &amp; Experiences</NavLink>
          <NavLink to="/trips" className={menuClass}>Plan a Trip</NavLink>
          <NavLink to="/register" className={menuClass}>For Partners</NavLink>
        </nav>
        <div className="flex items-center gap-4">
          {user ? (
            <>
              <Link to={homePathFor(user.role)} className="text-[13px] font-semibold">Dashboard</Link>
              <span className="w-[38px] h-[38px] rounded-full bg-pine text-white grid place-items-center text-[13px] font-semibold">
                {initials(user.name)}
              </span>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm">Log in</Link>
              <Link to="/register"><Button small>Sign up</Button></Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
