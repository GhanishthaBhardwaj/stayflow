import { Link, Outlet, useLocation } from 'react-router-dom';
import { Check } from 'lucide-react';

const steps = ['Details', 'Payment', 'Confirmed'];

export default function CheckoutLayout() {
  const { pathname } = useLocation();
  const current = pathname.endsWith('/pay') ? 1 : 0;

  return (
    <div className="min-h-screen">
      <header className="bg-white border-b border-line">
        <div className="max-w-[1120px] mx-auto px-6 py-4 flex items-center justify-between gap-3 flex-wrap">
          <Link to="/" className="logo">StayFlow</Link>
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            {steps.map((label, i) => (
              <span key={label} className="flex items-center gap-2.5">
                {i > 0 && <span className="w-6 min-[560px]:w-10 h-px bg-line2" />}
                <span className={`flex items-center gap-2 ${i > current ? 'text-mut' : ''}`}>
                  <span className={`w-[26px] h-[26px] rounded-full grid place-items-center text-xs ${i <= current ? 'bg-ink text-white' : 'border border-line2'}`}>
                    {i < current ? <Check size={13} /> : i + 1}
                  </span>
                  <span className="hidden min-[560px]:inline">{label}</span>
                </span>
              </span>
            ))}
          </div>
          <span className="hidden min-[900px]:block text-[13px] text-mut">Secure checkout</span>
        </div>
      </header>
      <div key={pathname} className="page">
        <Outlet />
      </div>
    </div>
  );
}
