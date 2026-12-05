import { Link, Outlet, useLocation } from 'react-router-dom';

export default function AuthLayout() {
  const location = useLocation();
  return (
    <div className="flex flex-wrap min-h-screen">
      <div className="flex-[1_1_460px] relative min-h-[340px] overflow-hidden bg-ink">
        <img src="/images/auth.jpg" alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/25 to-black/60" />
        <div className="absolute left-8 right-8 bottom-10 min-[901px]:left-14 min-[901px]:right-14 min-[901px]:bottom-14 text-white">
          <Link to="/" className="logo text-white">StayFlow</Link>
          <h2 className="serif text-[38px] leading-[1.1] mt-5 max-w-[440px]">Every great journey begins with a plan.</h2>
        </div>
      </div>
      <div key={location.pathname} className="page flex-[1_1_460px] grid place-items-center px-8 py-14 bg-iv">
        <div className="w-full max-w-[420px]">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
