import { Link, Outlet, useLocation } from 'react-router-dom';

const steps = ['1 · Details', '2 · Payment', '3 · Confirmed'];

export default function CheckoutLayout() {
  const { pathname } = useLocation();
  const current = pathname.endsWith('/pay') ? 1 : 0;

  return (
    <div className="min-h-screen">
      <header className="bg-iv border-b border-line">
        <div className="wrap flex items-center justify-between gap-5 h-[76px]">
          <Link to="/" className="logo">StayFlow</Link>
          <div className="flex gap-4 min-[560px]:gap-7 text-[13px]">
            {steps.map((label, i) => (
              <span key={label} className={i === current ? 'font-semibold border-b-2 border-ink pb-1' : 'text-mut'}>{label}</span>
            ))}
          </div>
          <span className="hidden min-[900px]:block w-[120px]" />
        </div>
      </header>
      <div key={pathname} className="page">
        <Outlet />
      </div>
    </div>
  );
}
