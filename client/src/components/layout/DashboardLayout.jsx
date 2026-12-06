import { useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from './Sidebar';
import useReveal from '../../hooks/useReveal';

export default function DashboardLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const mainRef = useRef(null);
  useReveal(mainRef, location.pathname);
  const dark = user.role === 'provider';

  const sideColors = dark ? 'bg-ink border-0' : 'bg-pa border-r border-line';

  return (
    <div className="flex min-h-screen">
      <aside className={`hidden min-[901px]:flex flex-col w-[248px] shrink-0 px-[18px] py-7 ${sideColors}`}>
        <Link to="/" className={`logo px-3 pb-6 ${dark ? 'text-iv' : ''}`}>StayFlow</Link>
        <Sidebar />
      </aside>
      <div className="flex-1 min-w-0">
        <div className={`min-[901px]:hidden flex items-center justify-between px-5 h-16 border-b border-line ${dark ? 'bg-ink' : 'bg-pa'}`}>
          <Link to="/" className={`logo ${dark ? 'text-iv' : ''}`}>StayFlow</Link>
          <button aria-label="Menu" onClick={() => setOpen(!open)} className={`bg-transparent border-0 w-11 h-11 grid place-items-center -mr-2 ${dark ? 'text-white' : 'text-ink'}`}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
        {open && (
          <div className={`min-[901px]:hidden px-5 py-4 border-b border-line ${dark ? 'bg-ink' : 'bg-pa'}`}>
            <Sidebar onNavigate={() => setOpen(false)} />
          </div>
        )}
        {user.emailVerified === false && (
          <p className="px-5 min-[901px]:px-11 py-3 bg-wab text-wa text-sm font-semibold">Verify your email to book. <Link to="/verify-email" className="underline">Enter your code</Link></p>
        )}
        <main key={location.pathname} ref={mainRef} className="page px-5 py-6 min-[901px]:px-11 min-[901px]:py-9">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
