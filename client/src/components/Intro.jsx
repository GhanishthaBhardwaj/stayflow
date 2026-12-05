import { useEffect, useState } from 'react';

const words = ['Discover', 'Plan', 'Book', 'Travel'];

export default function Intro() {
  const [show, setShow] = useState(() => !sessionStorage.getItem('introSeen'));
  const [index, setIndex] = useState(0);
  const [out, setOut] = useState(false);

  useEffect(() => {
    if (!show) return;
    sessionStorage.setItem('introSeen', '1');
  }, [show]);

  useEffect(() => {
    if (!show) return;
    if (index < words.length) {
      const t = setTimeout(() => setIndex(index + 1), 620);
      return () => clearTimeout(t);
    }
    setOut(true);
    const t = setTimeout(() => setShow(false), 1000);
    return () => clearTimeout(t);
  }, [show, index]);

  if (!show) return null;

  return (
    <div className={`intro ${out ? 'out' : ''}`} aria-hidden="true">
      <div>
        <div className="w">
          <span key={index}>{words[Math.min(index, words.length - 1)]}</span>
        </div>
        <div className="text-center mt-1.5 text-[15px] text-white/60">StayFlow</div>
      </div>
      <div className="ln" />
    </div>
  );
}
