import { Mail, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#F8FAFC] border-t border-[#E5E7EB]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-10">
        <div className="lg:col-span-2 space-y-4">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#6D4AFF] flex items-center justify-center text-white shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-lg text-[#111827]">EVENTIFY</span>
          </Link>
          <p className="text-sm text-[#64748B] leading-relaxed max-w-sm">
            Discover concerts, developer summits, creative workshops, and local experiences across India with instant digital QR passes and reliable checkout.
          </p>
          <div className="space-y-1.5 text-xs text-[#64748B]">
            <p className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-[#6D4AFF]" />
              <a href="mailto:support@eventify.com" className="hover:text-[#111827]">
                support@eventify.com
              </a>
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#6D4AFF]" />
              <span>Bengaluru, India</span>
            </p>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#111827] mb-3.5">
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
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#111827] mb-3.5">
            Platform
          </h4>
          <ul className="space-y-2.5 text-sm text-[#64748B]">
            <li><Link to="/dashboard" className="hover:text-[#6D4AFF] transition-colors">Customer Dashboard</Link></li>
            <li><Link to="/dashboard/bookings" className="hover:text-[#6D4AFF] transition-colors">My Bookings</Link></li>
            <li><Link to="/dashboard/tickets" className="hover:text-[#6D4AFF] transition-colors">Digital Tickets</Link></li>
            <li><Link to="/dashboard/profile" className="hover:text-[#6D4AFF] transition-colors">Become an Organizer</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#111827] mb-3.5">
            Company
          </h4>
          <ul className="space-y-2.5 text-sm text-[#64748B]">
            <li><Link to="/about" className="hover:text-[#6D4AFF] transition-colors">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-[#6D4AFF] transition-colors">Contact Us</Link></li>
            <li><Link to="/help" className="hover:text-[#6D4AFF] transition-colors">Help Center</Link></li>
            <li><Link to="/faq" className="hover:text-[#6D4AFF] transition-colors">FAQ</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#111827] mb-3.5">
            Legal
          </h4>
          <ul className="space-y-2.5 text-sm text-[#64748B]">
            <li><Link to="/privacy" className="hover:text-[#6D4AFF] transition-colors">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-[#6D4AFF] transition-colors">Terms &amp; Conditions</Link></li>
            <li><Link to="/cancellation-policy" className="hover:text-[#6D4AFF] transition-colors">Cancellation Policy</Link></li>
            <li><Link to="/refund-policy" className="hover:text-[#6D4AFF] transition-colors">Refund Policy</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <p>© {year} Eventify. All rights reserved.</p>
          <p className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>Verified seats, protected payments &amp; scannable QR tickets</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
