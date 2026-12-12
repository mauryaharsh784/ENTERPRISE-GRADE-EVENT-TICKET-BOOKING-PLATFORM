import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="bg-[#F8FAFC] border-t border-[#E5E7EB] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="space-y-3">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#6D4AFF] flex items-center justify-center text-white">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-base text-[#111827]">EVENTIFY</span>
          </Link>
          <p className="text-xs text-[#64748B] leading-relaxed">
            Enterprise-grade event discovery, atomic ticket booking, Razorpay checkout, and verifiable QR passes.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#111827] mb-3">
            Discover
          </h4>
          <ul className="space-y-2 text-sm text-[#64748B]">
            <li><Link to="/events" className="hover:text-[#111827]">Explore Events</Link></li>
            <li><Link to="/categories" className="hover:text-[#111827]">Categories</Link></li>
            <li><Link to="/featured" className="hover:text-[#111827]">Featured</Link></li>
            <li><Link to="/trending" className="hover:text-[#111827]">Trending</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#111827] mb-3">
            Platform
          </h4>
          <ul className="space-y-2 text-sm text-[#64748B]">
            <li><Link to="/dashboard" className="hover:text-[#111827]">Customer Dashboard</Link></li>
            <li><Link to="/dashboard/tickets" className="hover:text-[#111827]">Digital Tickets</Link></li>
            <li><Link to="/dashboard/profile" className="hover:text-[#111827]">Become an Organizer</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#111827] mb-3">
            Company
          </h4>
          <ul className="space-y-2 text-sm text-[#64748B]">
            <li><Link to="/about" className="hover:text-[#111827]">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-[#111827]">Contact Support</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#E5E7EB] py-5 text-center text-xs text-[#64748B]">
        © {new Date().getFullYear()} Eventify Platform. Built with transactional precision.
      </div>
    </footer>
  );
}
