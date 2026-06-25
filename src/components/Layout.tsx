import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthStore, useCRMStore } from '../store';
import { Menu, X, LogOut, Moon, Sun } from 'lucide-react';

export default function Layout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const theme = useCRMStore((state) => state.theme);
  const setTheme = useCRMStore((state) => state.setTheme);
  const loading = useCRMStore((state) => state.loading);
  const error = useCRMStore((state) => state.error);
  const clearError = useCRMStore((state) => state.clearError);
  const location = useLocation();

  const menuItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/leads', label: 'Leads', icon: '👥' },
    { path: '/students', label: 'Students', icon: '🎓' },
    { path: '/attendance', label: 'Attendance', icon: '✓' },
    { path: '/fees', label: 'Fees', icon: '💰' },
    { path: '/tasks', label: 'Tasks', icon: '📋' },
    { path: '/analytics', label: 'Analytics', icon: '📈' },
    { path: '/settings', label: 'Settings', icon: '⚙️' },
  ];

  return (
    <div className={`flex h-screen ${theme === 'dark' ? 'dark' : ''}`}>
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-gradient-to-b from-blue-900 to-blue-800 text-white transition-all duration-300 flex flex-col`}>
        <div className="flex items-center justify-between p-4 border-b border-blue-700">
          {sidebarOpen && <h1 className="text-xl font-bold">PRESTA CRM</h1>}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="hover:bg-blue-700 p-2 rounded">
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition ${
                location.pathname === item.path ? 'bg-blue-600' : 'hover:bg-blue-700'
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              {sidebarOpen && <span>{item.label}</span>}
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-blue-700 space-y-2">
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="w-full flex items-center space-x-3 px-4 py-2 hover:bg-blue-700 rounded-lg"
          >
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            {sidebarOpen && <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>}
          </button>
          <button
            onClick={logout}
            className="w-full flex items-center space-x-3 px-4 py-2 hover:bg-blue-700 rounded-lg text-red-300"
          >
            <LogOut size={20} />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>

        {sidebarOpen && (
          <div className="p-4 bg-blue-700/50 text-sm">
            <p className="font-semibold">{user?.name}</p>
            <p className="text-blue-200">{user?.role}</p>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className={`flex-1 overflow-auto ${theme === 'dark' ? 'bg-gray-900 text-white' : 'bg-gray-50'}`}>
        {loading && (
          <div className="bg-blue-600 text-white text-sm text-center py-1">Loading data…</div>
        )}
        {error && (
          <div className="bg-red-100 text-red-800 text-sm px-4 py-2 border-b border-red-200 flex items-center justify-between">
            <span>{error}</span>
            <button onClick={clearError} className="ml-4 text-red-600 hover:text-red-900 font-semibold">
              <X size={16} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
