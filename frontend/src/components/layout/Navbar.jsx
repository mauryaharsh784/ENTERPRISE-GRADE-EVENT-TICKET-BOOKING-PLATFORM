import { Bell, CalendarDays, LayoutDashboard, LogOut, Menu, Shield, Sparkles, User, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Primitives';

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-[#6D4AFF]' : 'text-[#64748B] hover:text-[#111827]'
    }`;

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

        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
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

        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              {(user.role === 'ORGANIZER' || user.role === 'ADMIN') && (
                <Link
                  to="/organizer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#F8FAFC] hover:bg-[#F1F5F9] text-[#111827] border border-[#E5E7EB]"
                >
                  <CalendarDays className="w-3.5 h-3.5 text-[#6D4AFF]" />
                  Organizer
                </Link>
              )}
              {user.role === 'ADMIN' && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#F8FAFC] hover:bg-[#F1F5F9] text-[#111827] border border-[#E5E7EB]"
                >
                  <Shield className="w-3.5 h-3.5 text-[#6D4AFF]" />
                  Admin
                </Link>
              )}
              <Link
                to="/dashboard/notifications"
                aria-label="Notifications"
                className="p-2 rounded-xl text-[#64748B] hover:text-[#111827] hover:bg-[#F8FAFC]"
              >
                <Bell className="w-4 h-4" />
              </Link>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#6D4AFF] text-white text-sm font-medium hover:bg-[#5B38F2]"
              >
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Log out"
                className="p-2 rounded-xl text-[#64748B] hover:text-[#DC2626] hover:bg-[#F8FAFC]"
              >
                <LogOut className="w-4 h-4" />
              </button>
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
                    My Dashboard
                  </Button>
                </Link>
                {(user.role === 'ORGANIZER' || user.role === 'ADMIN') && (
                  <Link to="/organizer" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" size="sm">
                      Organizer
                    </Button>
                  </Link>
                )}
                {user.role === 'ADMIN' && (
                  <Link to="/admin" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" size="sm">
                      Admin
                    </Button>
                  </Link>
                )}
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  Log out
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
