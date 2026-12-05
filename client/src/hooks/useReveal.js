import { useEffect } from 'react';

const selector = 'h2, article, .card, .lift';

export default function useReveal(ref, key) {
  useEffect(() => {
    const root = ref.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-in', '');
            io.unobserve(entry.target);
          }
        }),
      { threshold: 0.1 }
    );

    const scan = () => {
      root.querySelectorAll(selector).forEach((el) => {
        if (el.hasAttribute('data-fu') || el.closest('form') || el.closest('header') || el.closest('[role="dialog"]')) return;
        el.setAttribute('data-fu', '');
        const parent = el.parentElement;
        if (parent && getComputedStyle(parent).display === 'grid') {
          el.style.transitionDelay = `${([...parent.children].indexOf(el) % 4) * 0.09}s`;
        }
        io.observe(el);
      });
    };

    scan();
    const mo = new MutationObserver(scan);
    mo.observe(root, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [ref, key]);
}
