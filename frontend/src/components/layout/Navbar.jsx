import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  CalendarDays,
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  Shield,
  Ticket,
  User,
  X
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { notificationsApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import { Badge, Button, buttonClasses } from '../ui/Primitives';

function EventifyLogoMark() {
  return (
    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#6D4AFF] to-[#8B5CF6] flex items-center justify-center text-white shadow-sm ring-1 ring-[#6D4AFF]/20 shrink-0">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="w-5 h-5"
        aria-hidden="true"
      >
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
  );
}

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const { data: notifRes } = useQuery({
    queryKey: ['notifications', 'nav'],
    queryFn: () =>
      notificationsApi?.list
        ? notificationsApi.list({ limit: 5 })
        : Promise.resolve({ data: { unreadCount: 0 } }),
    enabled: Boolean(isAuthenticated)
  });

  const unreadCount = notifRes?.data?.unreadCount || 0;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `relative text-sm font-medium whitespace-nowrap transition-colors py-1.5 px-2.5 rounded-lg ${
      isActive
        ? 'text-[#6D4AFF] bg-[#F3F1FF]'
        : 'text-[#64748B] hover:text-[#111827] hover:bg-[#F8FAFC]'
    }`;

  const organizerTarget =
    user?.role === 'ADMIN'
      ? '/admin'
      : user?.role === 'ORGANIZER'
        ? '/organizer'
        : isAuthenticated
          ? '/dashboard/profile'
          : '/about#for-organizers';

  const organizerLabel =
    user?.role === 'ADMIN'
      ? 'Admin Console'
      : user?.role === 'ORGANIZER'
        ? 'Organizer Studio'
        : 'Host Events';

  const initials = (user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-200 border-b ${
        scrolled
          ? 'bg-white/95 backdrop-blur-md border-[#E5E7EB] shadow-soft'
          : 'bg-white/90 backdrop-blur-sm border-[#E5E7EB]/80'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center gap-2.5 shrink-0 focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/30 rounded-xl group"
        >
          <EventifyLogoMark />
          <div className="flex items-baseline gap-1.5">
            <span className="font-display font-extrabold text-lg tracking-tight text-[#111827] group-hover:text-[#6D4AFF] transition-colors">
              EVENTIFY
            </span>
            <span className="hidden xl:inline-block w-1.5 h-1.5 rounded-full bg-[#6D4AFF]" aria-hidden="true" />
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1" aria-label="Primary navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/events" className={navLinkClass}>
            Explore Events
          </NavLink>
          <NavLink to="/categories" className={navLinkClass}>
            Categories
          </NavLink>
          <NavLink to="/featured" className={navLinkClass}>
            Featured
          </NavLink>
          <NavLink to="/trending" className={navLinkClass}>
            Trending
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            About
          </NavLink>
        </nav>

        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <Link
            to={organizerTarget}
            className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#6D4AFF] bg-[#F3F1FF] hover:bg-[#EAE5FF] transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            {organizerLabel}
          </Link>

          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard/notifications"
                aria-label="Notifications"
                className="relative p-2 rounded-xl text-[#64748B] hover:text-[#111827] hover:bg-[#F8FAFC] border border-transparent hover:border-[#E5E7EB] transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#6D4AFF] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>

              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  aria-label="Open workspace menu"
                  className="inline-flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E5E7EB] text-sm font-medium text-[#111827] transition-colors focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/30"
                >
                  <span className="w-7 h-7 rounded-full bg-[#6D4AFF] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {initials}
                  </span>
                  <span className="max-w-[140px] xl:max-w-none truncate">{user.name}</span>
                  <span className="hidden xl:inline-flex px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide rounded-full bg-[#6D4AFF]/10 text-[#6D4AFF]">
                    {user.role}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#64748B] transition-transform ${
                      menuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-72 bg-white border border-[#E5E7EB] rounded-2xl shadow-elevated py-2 z-50"
                  >
                    <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-start gap-3">
                      <span className="w-9 h-9 rounded-full bg-[#6D4AFF] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {initials}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-[#111827] break-words">
                            {user.name}
                          </p>
                          <Badge tone="primary">{user.role}</Badge>
                        </div>
                        <p className="text-xs text-[#64748B] break-all mt-0.5">{user.email}</p>
                      </div>
                    </div>

                    <div className="py-1.5 px-1.5 space-y-0.5">
                      <Link
                        to="/dashboard"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[#111827] hover:bg-[#F8FAFC]"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[#6D4AFF]" />
                        Customer Portal
                      </Link>
                      <Link
                        to="/dashboard/profile"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[#111827] hover:bg-[#F8FAFC]"
                      >
                        <User className="w-4 h-4 text-[#64748B]" />
                        My Profile
                      </Link>
                      <Link
                        to="/dashboard/bookings"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[#111827] hover:bg-[#F8FAFC]"
                      >
                        <CalendarDays className="w-4 h-4 text-[#64748B]" />
                        My Bookings
                      </Link>
                      <Link
                        to="/dashboard/tickets"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[#111827] hover:bg-[#F8FAFC]"
                      >
                        <Ticket className="w-4 h-4 text-[#64748B]" />
                        Digital Tickets
                      </Link>
                      <Link
                        to="/dashboard/wishlist"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[#111827] hover:bg-[#F8FAFC]"
                      >
                        <Heart className="w-4 h-4 text-[#64748B]" />
                        Wishlist
                      </Link>
                      <Link
                        to="/dashboard/settings"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[#111827] hover:bg-[#F8FAFC]"
                      >
                        <Settings className="w-4 h-4 text-[#64748B]" />
                        Settings
                      </Link>

                      {(user.role === 'ORGANIZER' || user.role === 'ADMIN') && (
                        <div className="pt-1 mt-1 border-t border-[#E5E7EB]">
                          <Link
                            to="/organizer"
                            role="menuitem"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[#111827] hover:bg-[#F8FAFC]"
                          >
                            <CalendarDays className="w-4 h-4 text-[#6D4AFF]" />
                            Organizer Studio
                          </Link>
                        </div>
                      )}
                      {user.role === 'ADMIN' && (
                        <Link
                          to="/admin"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[#111827] hover:bg-[#F8FAFC]"
                        >
                          <Shield className="w-4 h-4 text-[#6D4AFF]" />
                          Admin Console
                        </Link>
                      )}
                    </div>

                    <div className="pt-1.5 mt-1 border-t border-[#E5E7EB] px-1.5">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-[#DC2626] hover:bg-[#DC2626]/5"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={buttonClasses({ variant: 'ghost', size: 'sm' })}
              >
                Log in
              </Link>
              <Link
                to="/register"
                className={buttonClasses({ variant: 'primary', size: 'sm' })}
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="lg:hidden p-2 rounded-xl text-[#64748B] hover:text-[#111827] hover:bg-[#F8FAFC] border border-transparent hover:border-[#E5E7EB] transition-colors"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E5E7EB] bg-white px-4 py-5 space-y-5 max-h-[calc(100vh-4rem)] overflow-y-auto shadow-card">
          <div className="grid grid-cols-2 gap-2">
            <Link to="/" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-[#F8FAFC]">
              Home
            </Link>
            <Link to="/events" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-[#F8FAFC]">
              Explore Events
            </Link>
            <Link to="/categories" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-[#F8FAFC]">
              Categories
            </Link>
            <Link to="/featured" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-[#F8FAFC]">
              Featured
            </Link>
            <Link to="/trending" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-[#F8FAFC]">
              Trending
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-[#F8FAFC]">
              About Us
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-[#F8FAFC]">
              Contact
            </Link>
            <Link to={organizerTarget} onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl text-sm font-semibold text-[#6D4AFF] bg-[#F3F1FF]">
              {organizerLabel}
            </Link>
          </div>

          <div className="pt-4 border-t border-[#E5E7EB] space-y-3">
            {isAuthenticated ? (
              <>
                <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB] flex items-center gap-3">
                  <span className="w-9 h-9 rounded-full bg-[#6D4AFF] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-[#111827] break-words">{user.name}</p>
                      <Badge tone="primary">{user.role}</Badge>
                    </div>
                    <p className="text-xs text-[#64748B] break-all">{user.email}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
                    <Button size="sm">Dashboard</Button>
                  </Link>
                  <Link to="/dashboard/bookings" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" size="sm">My Bookings</Button>
                  </Link>
                  <Link to="/dashboard/tickets" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" size="sm">Tickets</Button>
                  </Link>
                  <Link to="/dashboard/notifications" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" size="sm">
                      Alerts {unreadCount > 0 ? `(${unreadCount})` : ''}
                    </Button>
                  </Link>
                  {(user.role === 'ORGANIZER' || user.role === 'ADMIN') && (
                    <Link to="/organizer" onClick={() => setMobileOpen(false)}>
                      <Button variant="softViolet" size="sm">Organizer Studio</Button>
                    </Link>
                  )}
                  {user.role === 'ADMIN' && (
                    <Link to="/admin" onClick={() => setMobileOpen(false)}>
                      <Button variant="softViolet" size="sm">Admin Console</Button>
                    </Link>
                  )}
                  <Button variant="ghost" size="sm" onClick={handleLogout} className="text-[#DC2626]">
                    Sign out
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex flex-wrap gap-2.5">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses({ variant: 'outline', size: 'sm', className: 'flex-1 min-w-[110px]' })}
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses({ variant: 'primary', size: 'sm', className: 'flex-1 min-w-[120px]' })}
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
