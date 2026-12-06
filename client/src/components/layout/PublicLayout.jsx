import { useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import useReveal from '../../hooks/useReveal';

export default function PublicLayout() {
  const location = useLocation();
  const pageRef = useRef(null);
  useReveal(pageRef, location.pathname);

  return (
    <>
      {location.pathname !== '/' && <Navbar />}
      <div key={location.pathname} ref={pageRef} className="page">
        <Outlet />
      </div>
      <Footer />
    </>
  );
}
