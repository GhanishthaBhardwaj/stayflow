import { Link, Outlet, useLocation } from 'react-router-dom';

export default function AuthLayout() {
  const location = useLocation();
  return (
    <div className="flex flex-wrap min-h-screen">
      <div className="flex-[1_1_460px] relative min-h-[340px] overflow-hidden bg-ink">
        <img src="/images/auth.jpg" alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/55 via-ink/20 to-ink/75" />
        <div className="absolute left-8 right-8 bottom-10 min-[901px]:left-14 min-[901px]:right-14 min-[901px]:bottom-14 text-white">
          <Link to="/" className="logo text-white">StayFlow</Link>
          <h2 className="serif text-[38px] min-[901px]:text-[52px] leading-[1.05] mt-5 max-w-[480px]">Every great journey<span className="block text-white/60">begins with a plan.</span></h2>
        </div>
      </div>
      <div key={location.pathname} className="page flex-[1_1_460px] grid place-items-center px-8 py-14 bg-white">
        <div className="w-full max-w-[420px]">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
