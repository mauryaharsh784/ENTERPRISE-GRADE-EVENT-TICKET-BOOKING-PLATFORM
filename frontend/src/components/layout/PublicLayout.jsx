import { Outlet, useLocation } from 'react-router-dom';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { BackToTopButton } from './ScrollHelpers';

export function PublicLayout() {
  const { pathname } = useLocation();
  const hasMobileBookingBar = pathname.startsWith('/events/') && pathname !== '/events';

  return (
    <div className={`min-h-screen flex flex-col bg-white text-[#111827] ${hasMobileBookingBar ? 'pb-20 lg:pb-0' : ''}`}>
      <Navbar />
      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
      <Footer />
      <BackToTopButton />
    </div>
  );
}
