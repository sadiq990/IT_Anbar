import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Package, Radio, MapPin, ClipboardList } from 'lucide-react';
import clsx from 'clsx';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Home' },
  { to: '/assets', icon: Package, label: 'Assets' },
  { to: '/repeaters', icon: Radio, label: 'Repeaters' },
  { to: '/locations', icon: MapPin, label: 'Locations' },
  { to: '/audit', icon: ClipboardList, label: 'Audit' },
];

export function MobileNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 flex border-t border-gray-200 bg-white/95 backdrop-blur md:hidden dark:border-gray-800 dark:bg-gray-900/95">
      {navItems.map(({ to, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            clsx(
              'flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium',
              isActive ? 'text-maven-600' : 'text-gray-500'
            )
          }
        >
          <Icon className="h-5 w-5" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
