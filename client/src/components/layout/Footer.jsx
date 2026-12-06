import { Link } from 'react-router-dom';

const col = 'grid gap-2 text-sm content-start [&_a]:max-[900px]:py-3 [&_a]:max-[900px]:-my-1';

export default function Footer() {
  return (
    <footer className="px-6 py-12">
      <div className="max-w-[1240px] mx-auto flex flex-wrap gap-10 justify-between text-sm text-mut">
        <div className="grid gap-2 content-start">
          <Link to="/" className="logo text-ink">StayFlow</Link>
          <span>Capstone project by Ghanishtha Bhardwaj</span>
        </div>
        <div className={col}><b className="text-ink font-semibold">Explore</b><Link to="/destinations">Destinations</Link><Link to="/packages">Stays</Link><Link to="/packages?type=tour">Tours</Link></div>
        <div className={col}><b className="text-ink font-semibold">Hosts</b><Link to="/register">List your property</Link><Link to="/partner">Host dashboard</Link></div>
        <div className={col}><b className="text-ink font-semibold">Help</b><span>Cancellation policy</span><span>Contact</span></div>
      </div>
    </footer>
  );
}
