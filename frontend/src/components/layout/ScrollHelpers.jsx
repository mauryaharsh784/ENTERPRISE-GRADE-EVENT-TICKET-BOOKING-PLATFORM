import { ArrowUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

export function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const el = document.querySelector(hash);
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    try {
      if (typeof window?.scrollTo === 'function') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    } catch {
      // JSDOM may throw when window.scrollTo is unimplemented
    }
  }, [pathname, hash]);

  return null;
}

export function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const distanceFromBottom =
        document.documentElement.scrollHeight - (window.scrollY + window.innerHeight);
      setVisible(window.scrollY > 420 && distanceFromBottom > 140);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      className="fixed bottom-24 right-4 lg:bottom-6 lg:right-6 z-30 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/95 backdrop-blur border border-[#E5E7EB] text-xs font-semibold text-[#111827] hover:text-[#6D4AFF] hover:border-[#6D4AFF] shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/30"
    >
      <ArrowUp className="w-3.5 h-3.5" />
      <span>Top</span>
    </button>
  );
}
