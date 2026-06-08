import { Moon, Sun, LogOut, User } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { GlobalSearch } from './GlobalSearch';
import { ROLE_LABELS } from '../lib/constants';
import { useNavigate } from 'react-router-dom';

export function Header() {
  const { user, logout } = useAuthStore();
  const { isDark, toggle } = useThemeStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-gray-200 bg-white/80 px-6 backdrop-blur-md dark:border-gray-800 dark:bg-gray-900/80">
      <GlobalSearch />

      <div className="flex items-center gap-3">
        <button
          onClick={toggle}
          className="rounded-xl p-2.5 text-gray-500 transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
          aria-label="Toggle theme"
        >
          {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>

        <div className="hidden items-center gap-3 rounded-xl border border-gray-200 px-3 py-1.5 dark:border-gray-700 sm:flex">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-maven-100 text-maven-700 dark:bg-maven-900/50 dark:text-maven-300">
            <User className="h-4 w-4" />
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-gray-900 dark:text-white">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-xs text-gray-500">{user?.role && ROLE_LABELS[user.role]}</p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="rounded-xl p-2.5 text-gray-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
          aria-label="Logout"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}
