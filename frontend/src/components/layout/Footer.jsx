import { ArrowRight, ArrowUp, HelpCircle, MessageSquare, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#F8FAFC] border-t border-[#E5E7EB]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-10">
        <div className="lg:col-span-2 space-y-5">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#6D4AFF] to-[#8B5CF6] flex items-center justify-center text-white shadow-sm">
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5" aria-hidden="true">
                <path
                  d="M4.5 7.5A2 2 0 0 1 6.5 5.5h11a2 2 0 0 1 2 2v2a2 2 0 0 0 0 5v2a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-5v-2Z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M9.5 9.5h5M9.5 14.5h3.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <span className="font-display font-extrabold text-lg tracking-tight text-[#111827]">
              EVENTIFY
            </span>
          </Link>

          <p className="text-sm text-[#64748B] leading-relaxed max-w-sm">
            Curated live events, instant digital QR passes, atomic seat availability, and transparent pre-event cancellations.
          </p>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E5E7EB] text-xs font-semibold text-[#111827] hover:border-[#6D4AFF] hover:text-[#6D4AFF] transition-colors shadow-sm"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#6D4AFF]" />
              Contact Support
            </Link>
            <Link
              to="/help"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F3F1FF] text-xs font-semibold text-[#6D4AFF] hover:bg-[#EAE5FF] transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Help Center
            </Link>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#111827] mb-4">
            Discover
          </h4>
          <ul className="space-y-2.5 text-sm text-[#64748B]">
            <li><Link to="/events" className="hover:text-[#6D4AFF] transition-colors">Explore Events</Link></li>
            <li><Link to="/categories" className="hover:text-[#6D4AFF] transition-colors">Categories</Link></li>
            <li><Link to="/featured" className="hover:text-[#6D4AFF] transition-colors">Featured Events</Link></li>
            <li><Link to="/trending" className="hover:text-[#6D4AFF] transition-colors">Trending Events</Link></li>
            <li><Link to="/events?sort=date_asc" className="hover:text-[#6D4AFF] transition-colors">Upcoming Events</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#111827] mb-4">
            Platform
          </h4>
          <ul className="space-y-2.5 text-sm text-[#64748B]">
            <li><Link to="/dashboard" className="hover:text-[#6D4AFF] transition-colors">Customer Portal</Link></li>
            <li><Link to="/dashboard/bookings" className="hover:text-[#6D4AFF] transition-colors">My Bookings</Link></li>
            <li><Link to="/dashboard/tickets" className="hover:text-[#6D4AFF] transition-colors">Digital Tickets</Link></li>
            <li><Link to="/dashboard/profile" className="hover:text-[#6D4AFF] transition-colors">Become an Organizer</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#111827] mb-4">
            Support
          </h4>
          <ul className="space-y-2.5 text-sm text-[#64748B]">
            <li><Link to="/about" className="hover:text-[#6D4AFF] transition-colors">About Eventify</Link></li>
            <li><Link to="/contact" className="hover:text-[#6D4AFF] transition-colors">Contact Us</Link></li>
            <li><Link to="/help" className="hover:text-[#6D4AFF] transition-colors">Help Center</Link></li>
            <li><Link to="/faq" className="hover:text-[#6D4AFF] transition-colors">FAQs</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#111827] mb-4">
            Policies
          </h4>
          <ul className="space-y-2.5 text-sm text-[#64748B]">
            <li><Link to="/privacy" className="hover:text-[#6D4AFF] transition-colors">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-[#6D4AFF] transition-colors">Terms &amp; Conditions</Link></li>
            <li><Link to="/cancellation-policy" className="hover:text-[#6D4AFF] transition-colors">Cancellation Policy</Link></li>
            <li><Link to="/refund-policy" className="hover:text-[#6D4AFF] transition-colors">Refund Policy</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#E5E7EB] bg-white/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <p>© {year} Eventify Demonstration Platform. Built for interactive event discovery &amp; ticketing.</p>
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Verified checkout &amp; QR pass validation</span>
            </span>
            <Link to="/events" className="hidden sm:inline-flex items-center gap-1 font-semibold text-[#6D4AFF] hover:underline">
              Browse events <ArrowRight className="w-3 h-3" />
            </Link>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1 font-semibold text-[#111827] hover:text-[#6D4AFF] transition-colors"
            >
              <ArrowUp className="w-3 h-3" /> Back to top
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
