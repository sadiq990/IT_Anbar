import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { MobileNav } from './MobileNav';

export function Layout() {
  return (
    <div className="min-h-screen bg-gray-50 pb-16 dark:bg-gray-950 md:pb-0">
      <Sidebar />
      <div className="pl-0 transition-all duration-300 md:pl-64">
        <Header />
        <main className="p-4 md:p-6">
          <Outlet />
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
