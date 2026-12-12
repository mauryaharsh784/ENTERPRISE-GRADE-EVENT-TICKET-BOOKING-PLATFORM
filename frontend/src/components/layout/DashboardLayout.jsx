import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { BackToTopButton } from './ScrollHelpers';

export function DashboardLayout({ title, subtitle, navItems }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
      isActive
        ? 'bg-[#F3F1FF] text-[#6D4AFF] font-semibold shadow-sm'
        : 'text-[#64748B] hover:text-[#111827] hover:bg-[#F8FAFC]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#111827]">
      <Navbar />

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 flex flex-col lg:flex-row gap-8">
        {/* Mobile sidebar toggle */}
        <div className="lg:hidden flex items-center justify-between bg-white border border-[#E5E7EB] rounded-2xl px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-[#111827]">{title}</p>
            {subtitle && <p className="text-xs text-[#64748B]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen((p) => !p)}
            className="p-2 rounded-xl border border-[#E5E7EB] text-[#64748B]"
            aria-label="Toggle dashboard navigation"
          >
            {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {/* Sidebar */}
        <aside
          className={`${
            sidebarOpen ? 'block' : 'hidden'
          } lg:block w-full lg:w-64 shrink-0`}
        >
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 shadow-soft sticky top-24 space-y-4">
            <div className="px-2 pt-1 pb-3 border-b border-[#E5E7EB]">
              <h2 className="text-sm font-bold text-[#111827]">{title}</h2>
              {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
            </div>

            <nav className="space-y-1" aria-label={`${title} navigation`}>
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={linkClass}
                  >
                    {Icon && <Icon className="w-4 h-4 shrink-0" />}
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
      <BackToTopButton />
    </div>
  );
}
