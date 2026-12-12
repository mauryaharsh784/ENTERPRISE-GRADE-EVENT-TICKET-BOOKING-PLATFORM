import {
  Bell,
  CalendarDays,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  Sparkles,
  Ticket,
  User,
  X
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Badge, Button } from '../ui/Primitives';

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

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
    `text-sm font-medium whitespace-nowrap transition-colors ${
      isActive ? 'text-[#6D4AFF]' : 'text-[#64748B] hover:text-[#111827]'
    }`;

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-[#6D4AFF] flex items-center justify-center text-white shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <span className="font-display font-bold text-lg tracking-tight text-[#111827]">
            EVENTIFY
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-6 lg:gap-7" aria-label="Primary navigation">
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
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard/notifications"
                aria-label="Notifications"
                className="p-2 rounded-xl text-[#64748B] hover:text-[#111827] hover:bg-[#F8FAFC] border border-transparent hover:border-[#E5E7EB] transition-colors"
              >
                <Bell className="w-4 h-4" />
              </Link>

              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  aria-label="Open workspace menu"
                  className="inline-flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E5E7EB] text-sm font-medium text-[#111827] transition-colors"
                >
                  <span className="w-7 h-7 rounded-full bg-[#6D4AFF] text-white text-xs font-bold flex items-center justify-center">
                    {initials}
                  </span>
                  <span className="max-w-[120px] truncate">{user.name}</span>
                  <span className="hidden lg:inline-flex px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide rounded-full bg-[#6D4AFF]/10 text-[#6D4AFF]">
                    {user.role}
                  </span>
                  <ChevronDown className={`w-3.5 h-3.5 text-[#64748B] transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-64 bg-white border border-[#E5E7EB] rounded-2xl shadow-card py-2 z-50"
                  >
                    <div className="px-4 py-2.5 border-b border-[#E5E7EB]">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#111827] truncate">{user.name}</p>
                        <Badge tone="primary">{user.role}</Badge>
                      </div>
                      <p className="text-xs text-[#64748B] truncate mt-0.5">{user.email}</p>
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
                        to="/dashboard/tickets"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[#111827] hover:bg-[#F8FAFC]"
                      >
                        <Ticket className="w-4 h-4 text-[#64748B]" />
                        Digital Tickets
                      </Link>
                      {(user.role === 'ORGANIZER' || user.role === 'ADMIN') && (
                        <Link
                          to="/organizer"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[#111827] hover:bg-[#F8FAFC]"
                        >
                          <CalendarDays className="w-4 h-4 text-[#6D4AFF]" />
                          Organizer Studio
                        </Link>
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
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Log in
                </Button>
              </Link>
              <Link to="/register">
                <Button size="sm">Get Started</Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="md:hidden p-2 rounded-xl text-[#64748B] hover:bg-[#F8FAFC]"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#E5E7EB] bg-white px-4 py-4 space-y-3">
          <div className="flex flex-col gap-2">
            <Link to="/events" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium">
              Explore Events
            </Link>
            <Link to="/categories" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium">
              Categories
            </Link>
            <Link to="/featured" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium">
              Featured
            </Link>
            <Link to="/trending" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium">
              Trending
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium">
              About
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium">
              Contact
            </Link>
          </div>
          <div className="pt-3 border-t border-[#E5E7EB] flex flex-wrap gap-2">
            {isAuthenticated ? (
              <>
                <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
                  <Button size="sm">
                    <User className="w-4 h-4" />
                    Customer Portal
                  </Button>
                </Link>
                {(user.role === 'ORGANIZER' || user.role === 'ADMIN') && (
                  <Link to="/organizer" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" size="sm">
                      Organizer Studio
                    </Button>
                  </Link>
                )}
                {user.role === 'ADMIN' && (
                  <Link to="/admin" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" size="sm">
                      Admin Console
                    </Button>
                  </Link>
                )}
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" size="sm">
                    Log in
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)}>
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
