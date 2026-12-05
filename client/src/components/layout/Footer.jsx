import { Link } from 'react-router-dom';

const col = 'grid gap-2.5 text-sm content-start';

export default function Footer() {
  return (
    <footer className="bg-ink text-white/65">
      <div className="wrap pt-[72px] pb-8">
        <div className="grid gap-10 grid-cols-2 min-[901px]:grid-cols-[2fr_repeat(3,1fr)]">
          <div className="col-span-2 min-[901px]:col-span-1">
            <Link to="/" className="logo text-white">StayFlow</Link>
            <p className="mt-3 max-w-[300px] text-sm">Plan the trip, book the stays, all in one place.</p>
          </div>
          <div className={col}><b className="text-white font-semibold">Explore</b><span>Destinations</span><span>Stays</span><span>Experiences</span></div>
          <div className={col}><b className="text-white font-semibold">Company</b><span>About</span><span>Partners</span><span>Help centre</span></div>
          <div className={col}><b className="text-white font-semibold">Legal</b><span>Privacy</span><span>Terms</span></div>
        </div>
        <div className="border-t border-white/10 mt-14 pt-6 text-[13px]">© 2026 StayFlow. A capstone project.</div>
      </div>
    </footer>
  );
}
